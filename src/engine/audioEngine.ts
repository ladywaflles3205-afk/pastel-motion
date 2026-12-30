import type { AudioTrack } from '../types/studio';
import { uid } from './drawingEngine';

class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private activeSources: AudioBufferSourceNode[] = [];
  private playSeq = 0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  async decodeDataUrl(trackId: string, dataUrl: string): Promise<AudioBuffer> {
    const cached = this.bufferCache.get(trackId);
    if (cached) return cached;
    const ctx = this.ensureContext();
    const res = await fetch(dataUrl);
    const arr = await res.arrayBuffer();
    const buffer = await ctx.decodeAudioData(arr);
    this.bufferCache.set(trackId, buffer);
    return buffer;
  }

  computePeaks(buffer: AudioBuffer, bars = 120): number[] {
    const raw = buffer.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(raw.length / bars));
    const peaks: number[] = [];
    let maxPeak = 0.001;
    for (let i = 0; i < bars; i++) {
      let max = 0;
      const start = i * blockSize;
      const end = Math.min(raw.length, start + blockSize);
      for (let j = start; j < end; j++) {
        const val = Math.abs(raw[j]);
        if (val > max) max = val;
      }
      peaks.push(max);
      if (max > maxPeak) maxPeak = max;
    }
    return peaks.map((p) => Number((p / maxPeak).toFixed(3)));
  }

  async importAudioFile(file: File): Promise<AudioTrack> {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('No se pudo leer el archivo de audio.'));
      reader.readAsDataURL(file);
    });
    const id = uid('audio');
    const buffer = await this.decodeDataUrl(id, dataUrl);
    const peaks = this.computePeaks(buffer, 140);
    return {
      id,
      name: file.name.replace(/\.[^/.]+$/, ''),
      dataUrl,
      mimeType: file.type || 'audio/mpeg',
      durationSec: buffer.duration,
      startFrame: 1,
      trimStartSec: 0,
      trimEndSec: buffer.duration,
      volume: 0.85,
      muted: false,
      peaks,
      markers: [],
    };
  }

  async startSyncedPlayback(
    tracks: AudioTrack[],
    currentFrame: number,
    fps: number,
    playbackSpeed = 1
  ): Promise<void> {
    this.stop();
    const mySeq = this.playSeq;
    if (!tracks.length) return;
    const speed = Math.max(0.25, Math.min(4, playbackSpeed));
    const ctx = this.ensureContext();
    const playTimeSec = (currentFrame - 1) / fps;

    for (const track of tracks) {
      if (track.muted || track.volume <= 0) continue;
      try {
        const buffer = await this.decodeDataUrl(track.id, track.dataUrl);
        if (mySeq !== this.playSeq) return;
        const trackStartSec = (track.startFrame - 1) / fps;
        const effectiveDuration = Math.max(0, track.trimEndSec - track.trimStartSec);
        if (effectiveDuration <= 0) continue;

        const trackEndSec = trackStartSec + effectiveDuration;
        if (playTimeSec >= trackEndSec) continue;

        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.playbackRate.value = speed;
        const gain = ctx.createGain();
        gain.gain.value = Math.max(0, Math.min(1, track.volume));
        src.connect(gain);
        gain.connect(ctx.destination);

        if (playTimeSec >= trackStartSec) {
          const offset = track.trimStartSec + (playTimeSec - trackStartSec);
          const remaining = Math.max(0, trackEndSec - playTimeSec);
          src.start(ctx.currentTime, offset, remaining);
        } else {
          const delay = (trackStartSec - playTimeSec) / speed;
          src.start(ctx.currentTime + delay, track.trimStartSec, effectiveDuration);
        }
        this.activeSources.push(src);
      } catch {
        // Ignore individual corrupt/unsupported audio clips gracefully
      }
    }
  }

  stop(): void {
    this.playSeq++;
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // Already stopped
      }
    }
    this.activeSources = [];
  }

  evictTrack(trackId: string): void {
    this.bufferCache.delete(trackId);
  }
}

export const audioEngine = new StudioAudioEngine();
