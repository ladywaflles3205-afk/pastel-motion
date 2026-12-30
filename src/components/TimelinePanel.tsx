import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Diamond,
  Flag,
  Layers,
  Minus,
  Music,
  Pause,
  Play,
  Plus,
  Repeat,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AudioTrack,
  OnionSkinSettings,
  StudioProject,
} from '../types/studio';
import { getCelAtFrame } from '../engine/animationEngine';

interface TimelinePanelProps {
  project: StudioProject;
  activeLayerId: string;
  currentFrame: number;
  isPlaying: boolean;
  loop: boolean;
  playbackSpeed: number;
  onionSkin: OnionSkinSettings;
  onSelectFrame: (frame: number) => void;
  onSelectLayer: (layerId: string) => void;
  onTogglePlay: () => void;
  onToggleLoop: () => void;
  onChangeFPS: (fps: 12 | 24 | 30 | 60) => void;
  onChangePlaybackSpeed: (speed: number) => void;
  onChangeRange: (startFrame: number, endFrame: number) => void;
  onChangeTotalFrames: (total: number) => void;
  onChangeOnionSkin: (patch: Partial<OnionSkinSettings>) => void;
  onAddCel: () => void;
  onDuplicateCel: () => void;
  onDeleteCel: () => void;
  onClearCel: () => void;
  onToggleKeyframe: () => void;
  onResizeCelDuration: (layerId: string, celId: string, newDuration: number) => void;
  onAddMarker: (frame: number, label: string) => void;
  onDeleteMarker: (markerId: string) => void;
  onImportAudio: (file: File) => void;
  onUpdateAudioTrack: (id: string, patch: Partial<AudioTrack>) => void;
  onDeleteAudioTrack: (id: string) => void;
}

export function TimelinePanel({
  project,
  activeLayerId,
  currentFrame,
  isPlaying,
  loop,
  playbackSpeed,
  onionSkin,
  onSelectFrame,
  onSelectLayer,
  onTogglePlay,
  onToggleLoop,
  onChangeFPS,
  onChangePlaybackSpeed,
  onChangeRange,
  onChangeTotalFrames,
  onChangeOnionSkin,
  onAddCel,
  onDuplicateCel,
  onDeleteCel,
  onClearCel,
  onToggleKeyframe,
  onResizeCelDuration,
  onAddMarker,
  onDeleteMarker,
  onImportAudio,
  onUpdateAudioTrack,
  onDeleteAudioTrack,
}: TimelinePanelProps) {
  const [cellWidth, setCellWidth] = useState(32);
  const [showOnionPopover, setShowOnionPopover] = useState(false);
  const [onionPos, setOnionPos] = useState<{ left: number; bottom: number }>({ left: 16, bottom: 200 });
  const [showMarkerInput, setShowMarkerInput] = useState(false);
  const [markerLabel, setMarkerLabel] = useState('');
  const audioInputRef = useRef<HTMLInputElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const onionBtnRef = useRef<HTMLButtonElement>(null);
  const onionPopoverRef = useRef<HTMLDivElement>(null);
  const justResizedRef = useRef(false);
  const resizingRef = useRef<{
    layerId: string;
    celId: string;
    startX: number;
    origDuration: number;
  } | null>(null);

  useEffect(() => {
    if (!showOnionPopover) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        onionPopoverRef.current &&
        !onionPopoverRef.current.contains(target) &&
        onionBtnRef.current &&
        !onionBtnRef.current.contains(target)
      ) {
        setShowOnionPopover(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [showOnionPopover]);

  const frames = Array.from({ length: project.totalFrames }, (_, i) => i + 1);
  const totalWidth = project.totalFrames * cellWidth;

  const activeLayer =
    project.layers.find((l) => l.id === activeLayerId) ?? project.layers[0];
  const activeCel = activeLayer ? getCelAtFrame(activeLayer, currentFrame) : null;

  const handleRulerPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const f = Math.max(1, Math.min(project.totalFrames, Math.floor(x / cellWidth) + 1));
    onSelectFrame(f);
  };

  const handleCelResizeStart = (
    e: React.PointerEvent<HTMLDivElement>,
    layerId: string,
    celId: string,
    origDuration: number
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizingRef.current = { layerId, celId, startX: e.clientX, origDuration };
  };

  const handleCelResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizingRef.current) return;
    const dx = e.clientX - resizingRef.current.startX;
    const deltaFrames = Math.round(dx / cellWidth);
    if (deltaFrames !== 0) justResizedRef.current = true;
    const nextDur = Math.max(1, resizingRef.current.origDuration + deltaFrames);
    onResizeCelDuration(
      resizingRef.current.layerId,
      resizingRef.current.celId,
      nextDur
    );
  };

  const handleCelResizeEnd = () => {
    resizingRef.current = null;
    if (justResizedRef.current) {
      window.setTimeout(() => {
        justResizedRef.current = false;
      }, 60);
    }
  };

  const handleAudioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportAudio(file);
    e.target.value = '';
  };

  return (
    <section className="flex h-full w-full flex-col border-t border-[var(--studio-border)] bg-[var(--studio-panel)] select-none">
      {/* Transport & Timeline Toolbar */}
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2.5 overflow-x-auto studio-scroll">
        {/* Left: Playback transport */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onSelectFrame(project.startFrame)}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--studio-hover)] text-[var(--studio-text-muted)] cursor-pointer"
            title="Primer fotograma"
          >
            <ChevronFirst className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectFrame(Math.max(1, currentFrame - 1))}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--studio-hover)] text-[var(--studio-text-muted)] cursor-pointer"
            title="Fotograma anterior (←)"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            className="flex h-6 w-7 items-center justify-center rounded-md bg-[var(--studio-accent)] text-white hover:bg-[var(--studio-accent-hover)] cursor-pointer"
            title="Reproducir / Pausar (Enter)"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={() => onSelectFrame(Math.min(project.totalFrames, currentFrame + 1))}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--studio-hover)] text-[var(--studio-text-muted)] cursor-pointer"
            title="Fotograma siguiente (→)"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectFrame(project.endFrame)}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--studio-hover)] text-[var(--studio-text-muted)] cursor-pointer"
            title="Último fotograma"
          >
            <ChevronLast className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleLoop}
            className={`ml-0.5 flex h-6 w-6 items-center justify-center rounded cursor-pointer ${
              loop
                ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
            }`}
            title="Repetición en bucle"
          >
            <Repeat className="h-3.5 w-3.5" />
          </button>

          <div className="mx-1 h-4 w-px bg-[var(--studio-border)]" />

          <span className="font-mono-num text-[11px] font-medium text-[var(--studio-text)] whitespace-nowrap">
            {String(currentFrame).padStart(2, '0')}
            <span className="text-[var(--studio-text-muted)]">
              /{String(project.totalFrames).padStart(2, '0')}
            </span>
          </span>

          <select
            value={project.fps}
            onChange={(e) => onChangeFPS(Number(e.target.value) as 12 | 24 | 30 | 60)}
            className="ml-1 rounded border border-[var(--studio-border)] bg-[var(--studio-panel)] px-1.5 py-0.5 font-mono-num text-[10px] text-[var(--studio-text)] outline-none cursor-pointer"
            title="Velocidad de animación (FPS)"
          >
            <option value={12}>12 FPS</option>
            <option value={24}>24 FPS</option>
            <option value={30}>30 FPS</option>
            <option value={60}>60 FPS</option>
          </select>

          <select
            value={playbackSpeed}
            onChange={(e) => onChangePlaybackSpeed(Number(e.target.value))}
            className="hidden sm:inline rounded border border-[var(--studio-border)] bg-[var(--studio-panel)] px-1 py-0.5 font-mono-num text-[10px] text-[var(--studio-text-muted)] outline-none cursor-pointer"
            title="Velocidad de reproducción"
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
          </select>

          <div className="hidden md:flex items-center gap-1 ml-1 text-[10px] text-[var(--studio-text-muted)]">
            <span>Rango</span>
            <input
              type="number"
              min={1}
              max={project.endFrame}
              value={project.startFrame}
              onChange={(e) =>
                onChangeRange(
                  Math.max(1, Math.min(project.endFrame, Number(e.target.value) || 1)),
                  project.endFrame
                )
              }
              className="w-10 rounded border border-[var(--studio-border)] bg-[var(--studio-panel)] px-1 py-0.5 text-center font-mono-num text-[10px] text-[var(--studio-text)]"
              title="Fotograma de inicio"
            />
            <span>–</span>
            <input
              type="number"
              min={project.startFrame}
              max={project.totalFrames}
              value={project.endFrame}
              onChange={(e) =>
                onChangeRange(
                  project.startFrame,
                  Math.max(project.startFrame, Math.min(project.totalFrames, Number(e.target.value) || 1))
                )
              }
              className="w-10 rounded border border-[var(--studio-border)] bg-[var(--studio-panel)] px-1 py-0.5 text-center font-mono-num text-[10px] text-[var(--studio-text)]"
              title="Fotograma final"
            />
          </div>
        </div>

        {/* Center/Right: Cel editing, Onion Skin, Audio, Markers, Zoom */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onAddCel}
            className="flex h-6 items-center gap-1 rounded px-2 text-[10px] font-medium text-[var(--studio-text)] hover:bg-[var(--studio-hover)] cursor-pointer whitespace-nowrap"
            title="Crear nuevo fotograma en blanco en esta posición"
          >
            <Plus className="h-3 w-3" />
            <span>Cel</span>
          </button>
          <button
            type="button"
            onClick={onDuplicateCel}
            className="flex h-6 items-center gap-1 rounded px-1.5 text-[10px] font-medium text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer whitespace-nowrap"
            title="Duplicar fotograma actual"
          >
            <Copy className="h-3 w-3" />
            <span className="hidden lg:inline">Duplicar</span>
          </button>
          <button
            type="button"
            onClick={onToggleKeyframe}
            className={`flex h-6 w-6 items-center justify-center rounded cursor-pointer ${
              activeCel?.isKeyframe
                ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
            }`}
            title="Marcar / desmarcar como fotograma clave"
          >
            <Diamond className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onClearCel}
            className="hidden sm:flex h-6 items-center rounded px-1.5 text-[10px] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer whitespace-nowrap"
            title="Limpiar dibujo del fotograma actual"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={onDeleteCel}
            className="flex h-6 w-6 items-center justify-center rounded text-[var(--studio-text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
            title="Eliminar fotograma actual"
          >
            <Trash2 className="h-3 w-3" />
          </button>

          {/* One-click exposure hold presets (1s, 2s, 3s, 4s) */}
          <div className="hidden xl:flex items-center gap-0.5 ml-1 rounded border border-[var(--studio-border)] bg-[var(--studio-panel)] p-0.5">
            {[1, 2, 3, 4].map((dur) => {
              const isActive = activeCel?.duration === dur;
              return (
                <button
                  key={dur}
                  type="button"
                  disabled={!activeCel || !activeLayer}
                  onClick={() =>
                    activeLayer &&
                    activeCel &&
                    onResizeCelDuration(activeLayer.id, activeCel.id, dur)
                  }
                  className={`rounded px-1.5 py-0.5 font-mono-num text-[9px] font-medium cursor-pointer disabled:opacity-35 ${
                    isActive
                      ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                      : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                  }`}
                  title={`Fijar exposición del cel actual en ${dur} fotograma${dur > 1 ? 's' : ''}`}
                >
                  {dur}f
                </button>
              );
            })}
          </div>

          <div className="mx-1 h-4 w-px bg-[var(--studio-border)]" />

          {/* Onion Skin toggle + settings popover */}
          <div className="relative">
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => onChangeOnionSkin({ enabled: !onionSkin.enabled })}
                className={`flex h-6 items-center gap-1 rounded-l px-2 text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                  onionSkin.enabled
                    ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                    : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
                }`}
                title="Papel cebolla (O)"
              >
                <Layers className="h-3 w-3" />
                <span>Cebolla</span>
              </button>
              <button
                ref={onionBtnRef}
                type="button"
                onClick={() => {
                  if (!showOnionPopover && onionBtnRef.current) {
                    const r = onionBtnRef.current.getBoundingClientRect();
                    const popW = 240;
                    const left = Math.max(8, Math.min(window.innerWidth - popW - 8, r.right - popW));
                    const bottom = Math.max(8, window.innerHeight - r.top + 6);
                    setOnionPos({ left, bottom });
                  }
                  setShowOnionPopover(!showOnionPopover);
                }}
                className="flex h-6 w-4 items-center justify-center rounded-r border-l border-[var(--studio-border)] text-[9px] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] cursor-pointer"
                title="Ajustes del papel cebolla"
              >
                ▾
              </button>
            </div>

            {showOnionPopover && (
              <div
                ref={onionPopoverRef}
                style={{ left: onionPos.left, bottom: onionPos.bottom }}
                className="fixed z-50 w-60 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-panel)] p-3 shadow-xl space-y-2.5 text-[11px]"
              >
                <div className="flex items-center justify-between font-semibold text-[var(--studio-text)]">
                  <span>Papel cebolla</span>
                  <button
                    type="button"
                    onClick={() => setShowOnionPopover(false)}
                    className="text-[var(--studio-text-muted)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <label className="flex items-center justify-between gap-2">
                  <span className="text-[var(--studio-text-muted)]">Previos ({onionSkin.prevFrames})</span>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    value={onionSkin.prevFrames}
                    onChange={(e) => onChangeOnionSkin({ prevFrames: Number(e.target.value) })}
                    className="studio-range w-24"
                  />
                </label>
                <label className="flex items-center justify-between gap-2">
                  <span className="text-[var(--studio-text-muted)]">Opacidad prev.</span>
                  <input
                    type="range"
                    min={10}
                    max={80}
                    value={Math.round(onionSkin.prevOpacity * 100)}
                    onChange={(e) =>
                      onChangeOnionSkin({ prevOpacity: Number(e.target.value) / 100 })
                    }
                    className="studio-range w-24"
                  />
                </label>
                <label className="flex items-center justify-between gap-2">
                  <span className="text-[var(--studio-text-muted)]">Posteriores ({onionSkin.nextFrames})</span>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    value={onionSkin.nextFrames}
                    onChange={(e) => onChangeOnionSkin({ nextFrames: Number(e.target.value) })}
                    className="studio-range w-24"
                  />
                </label>
                <label className="flex items-center justify-between gap-2">
                  <span className="text-[var(--studio-text-muted)]">Opacidad post.</span>
                  <input
                    type="range"
                    min={10}
                    max={80}
                    value={Math.round(onionSkin.nextOpacity * 100)}
                    onChange={(e) =>
                      onChangeOnionSkin({ nextOpacity: Number(e.target.value) / 100 })
                    }
                    className="studio-range w-24"
                  />
                </label>
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-1.5 text-[10px]">
                    <input
                      type="color"
                      value={onionSkin.prevColor}
                      onChange={(e) => onChangeOnionSkin({ prevColor: e.target.value })}
                      className="h-4 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    Anterior
                  </label>
                  <label className="flex items-center gap-1.5 text-[10px]">
                    <input
                      type="color"
                      value={onionSkin.nextColor}
                      onChange={(e) => onChangeOnionSkin({ nextColor: e.target.value })}
                      className="h-4 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    Posterior
                  </label>
                </div>
                <label className="flex items-center gap-1.5 text-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onionSkin.loopWrap}
                    onChange={(e) => onChangeOnionSkin({ loopWrap: e.target.checked })}
                    className="accent-[var(--studio-accent)]"
                  />
                  <span>Envolver en bucle</span>
                </label>
              </div>
            )}
          </div>

          {/* Marker button */}
          <button
            type="button"
            onClick={() => setShowMarkerInput(!showMarkerInput)}
            className="flex h-6 w-6 items-center justify-center rounded text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
            title="Añadir marcador en este fotograma"
          >
            <Flag className="h-3 w-3" />
          </button>

          {/* Audio import */}
          <button
            type="button"
            onClick={() => audioInputRef.current?.click()}
            className="flex h-6 items-center gap-1 rounded px-1.5 text-[10px] font-medium text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer whitespace-nowrap"
            title="Importar pista de audio (WAV, MP3, OGG)"
          >
            <Music className="h-3 w-3" />
            <span className="hidden lg:inline">Audio</span>
          </button>
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/wav,audio/mpeg,audio/ogg,audio/mp3,audio/*"
            onChange={handleAudioChange}
            className="hidden"
          />

          <div className="hidden sm:flex items-center gap-1 ml-1">
            <button
              type="button"
              onClick={() => setCellWidth((w) => Math.max(18, w - 6))}
              className="flex h-5 w-5 items-center justify-center rounded text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] cursor-pointer"
              title="Reducir escala de línea de tiempo"
            >
              <Minus className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => setCellWidth((w) => Math.min(64, w + 6))}
              className="flex h-5 w-5 items-center justify-center rounded text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] cursor-pointer"
              title="Ampliar escala de línea de tiempo"
            >
              <Plus className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onChangeTotalFrames(project.totalFrames + 12)}
              className="ml-0.5 rounded border border-[var(--studio-border)] px-1.5 py-0.5 font-mono-num text-[10px] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer whitespace-nowrap"
              title="Añadir 12 fotogramas al proyecto"
            >
              +12 F
            </button>
          </div>
        </div>
      </div>

      {/* Inline Marker Creator */}
      {showMarkerInput && (
        <div className="flex items-center gap-2 border-b border-[var(--studio-border)] bg-[var(--studio-accent-soft)]/50 px-3 py-1 text-[11px]">
          <span className="font-mono-num text-[var(--studio-text-muted)]">
            Marcador F{currentFrame}:
          </span>
          <input
            type="text"
            autoFocus
            placeholder="Ej. Pose clave, Salto, Beat…"
            value={markerLabel}
            onChange={(e) => setMarkerLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && markerLabel.trim()) {
                onAddMarker(currentFrame, markerLabel.trim());
                setMarkerLabel('');
                setShowMarkerInput(false);
              }
              if (e.key === 'Escape') setShowMarkerInput(false);
            }}
            className="w-52 rounded border border-[var(--studio-border-strong)] bg-[var(--studio-panel)] px-2 py-0.5 text-[11px] outline-none"
          />
          <button
            type="button"
            onClick={() => {
              if (markerLabel.trim()) {
                onAddMarker(currentFrame, markerLabel.trim());
                setMarkerLabel('');
                setShowMarkerInput(false);
              }
            }}
            className="rounded bg-[var(--studio-accent)] px-2 py-0.5 text-[10px] font-semibold text-white cursor-pointer"
          >
            Añadir
          </button>
          <button
            type="button"
            onClick={() => setShowMarkerInput(false)}
            className="text-[10px] text-[var(--studio-text-muted)] cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Timeline Grid Body */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Sticky Left Track Labels */}
        <div className="w-36 sm:w-44 shrink-0 border-r border-[var(--studio-border)] bg-[var(--studio-panel-alt)] overflow-y-auto studio-scroll">
          <div className="flex h-7 items-center justify-between border-b border-[var(--studio-border)] px-2.5 text-[10px] font-semibold text-[var(--studio-text-muted)]">
            <span>Capas</span>
            <span className="font-mono-num">{project.fps} FPS</span>
          </div>
          {project.layers.map((layer) => {
            const active = layer.id === activeLayerId;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => onSelectLayer(layer.id)}
                className={`flex h-9 w-full items-center justify-between gap-2 border-b border-[var(--studio-border)] px-2.5 text-left text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--studio-accent-soft)] font-semibold text-[var(--studio-accent-text)]'
                    : 'text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                }`}
              >
                <span className="truncate">{layer.name}</span>
                {!layer.visible && (
                  <span className="text-[9px] opacity-55 shrink-0">Oculta</span>
                )}
              </button>
            );
          })}

          {/* Audio Track Labels */}
          {project.audioTracks.map((track) => (
            <div
              key={track.id}
              className="flex h-10 items-center justify-between gap-1 border-b border-[var(--studio-border)] px-2 text-[10px] bg-[var(--studio-panel)]"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium text-[var(--studio-text)]">
                  {track.name}
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(track.volume * 100)}
                    onChange={(e) =>
                      onUpdateAudioTrack(track.id, { volume: Number(e.target.value) / 100 })
                    }
                    className="studio-range w-14"
                    title="Volumen"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateAudioTrack(track.id, { muted: !track.muted })}
                className="p-0.5 text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] cursor-pointer"
                title={track.muted ? 'Activar sonido' : 'Silenciar'}
              >
                {track.muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
              </button>
              <button
                type="button"
                onClick={() => onDeleteAudioTrack(track.id)}
                className="p-0.5 text-[var(--studio-text-muted)] hover:text-rose-500 cursor-pointer"
                title="Quitar pista de audio"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>

        {/* Horizontally Scrollable Frame Tracks */}
        <div
          ref={scrollAreaRef}
          className="relative flex-1 overflow-auto studio-scroll bg-[var(--studio-panel)]"
        >
          <div className="relative" style={{ width: totalWidth, minWidth: '100%' }}>
            {/* Frame Number Ruler + Markers */}
            <div
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                handleRulerPointer(e);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1) handleRulerPointer(e);
              }}
              className="sticky top-0 z-20 flex h-7 items-end border-b border-[var(--studio-border)] bg-[var(--studio-panel-alt)] cursor-ew-resize"
            >
              {frames.map((f) => {
                const inRange = f >= project.startFrame && f <= project.endFrame;
                const marker = project.markers.find((m) => m.frame === f);
                const showLabel = f === 1 || f % 4 === 0 || cellWidth >= 30;
                return (
                  <div
                    key={f}
                    style={{ width: cellWidth }}
                    className={`relative flex h-full shrink-0 flex-col items-center justify-end border-r border-[var(--studio-border)]/60 pb-0.5 font-mono-num text-[9px] ${
                      f === currentFrame
                        ? 'bg-[var(--studio-accent)] text-white font-semibold'
                        : inRange
                          ? 'text-[var(--studio-text-muted)]'
                          : 'opacity-40 text-[var(--studio-text-muted)]'
                    }`}
                  >
                    {marker && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteMarker(marker.id);
                        }}
                        title={`${marker.label} (clic para quitar)`}
                        className="absolute left-0.5 top-0.5 h-2 w-2 rounded-full cursor-pointer"
                        style={{ backgroundColor: marker.color }}
                      />
                    )}
                    {showLabel ? f : ''}
                  </div>
                );
              })}
            </div>

            {/* Layer Cel Rows */}
            {project.layers.map((layer) => {
              const isRowActive = layer.id === activeLayerId;
              return (
                <div
                  key={layer.id}
                  onClick={() => onSelectLayer(layer.id)}
                  className={`relative flex h-9 border-b border-[var(--studio-border)] ${
                    isRowActive ? 'bg-[var(--studio-accent-soft)]/30' : ''
                  }`}
                >
                  {/* Background frame slots */}
                  {frames.map((f) => (
                    <div
                      key={f}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLayer(layer.id);
                        onSelectFrame(f);
                      }}
                      style={{ width: cellWidth }}
                      className="h-full shrink-0 border-r border-[var(--studio-border)]/45 hover:bg-[var(--studio-hover)] cursor-pointer"
                    />
                  ))}

                  {/* Cel exposure bars */}
                  {layer.cels.map((cel) => {
                    const left = (cel.startFrame - 1) * cellWidth + 1;
                    const width = Math.max(cellWidth - 2, cel.duration * cellWidth - 2);
                    const hasArt = Boolean(cel.imageData);
                    const isCurrent =
                      currentFrame >= cel.startFrame &&
                      currentFrame < cel.startFrame + cel.duration;
                    return (
                      <div
                        key={cel.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (justResizedRef.current) return;
                          onSelectLayer(layer.id);
                          const rect = e.currentTarget.getBoundingClientRect();
                          const relX = Math.max(0, e.clientX - rect.left);
                          const offsetFrames = Math.floor(relX / cellWidth);
                          const targetFrame = Math.min(
                            cel.startFrame + cel.duration - 1,
                            cel.startFrame + offsetFrames
                          );
                          onSelectFrame(Math.max(1, targetFrame));
                        }}
                        style={{ left, width }}
                        className={`absolute top-1 bottom-1 flex items-center justify-between rounded border px-1.5 transition-colors cursor-pointer ${
                          isCurrent && isRowActive
                            ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                            : hasArt
                              ? 'border-[var(--studio-border-strong)] bg-[var(--studio-panel-alt)] text-[var(--studio-text)]'
                              : 'border-dashed border-[var(--studio-border-strong)] bg-transparent text-[var(--studio-text-muted)]'
                        }`}
                        title={
                          cel.label
                            ? `${cel.label} (F${cel.startFrame}, ${cel.duration} fotogramas)`
                            : `F${cel.startFrame} · ${cel.duration} f`
                        }
                      >
                        <div className="flex items-center gap-1 min-w-0">
                          {cel.isKeyframe ? (
                            <span
                              className="h-2 w-2 shrink-0 rotate-45 bg-[var(--studio-accent)]"
                              title="Fotograma clave"
                            />
                          ) : hasArt ? (
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--studio-text-muted)]" />
                          ) : null}
                          {cel.label && width > 52 && (
                            <span className="truncate text-[9px] font-medium">
                              {cel.label}
                            </span>
                          )}
                        </div>

                        {/* Exposure duration drag handle */}
                        <div
                          onPointerDown={(e) =>
                            handleCelResizeStart(e, layer.id, cel.id, cel.duration)
                          }
                          onPointerMove={handleCelResizeMove}
                          onPointerUp={handleCelResizeEnd}
                          onPointerCancel={handleCelResizeEnd}
                          className="h-full w-2 -mr-1 cursor-ew-resize rounded-r hover:bg-[var(--studio-accent)]/40"
                          title="Arrastra para ajustar duración (exposición)"
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {/* Audio Track Waveform Lanes */}
            {project.audioTracks.map((track) => {
              const effDurSec = Math.max(0.1, track.trimEndSec - track.trimStartSec);
              const frameSpan = Math.max(1, Math.round(effDurSec * project.fps));
              const left = (track.startFrame - 1) * cellWidth;
              const width = frameSpan * cellWidth;
              return (
                <div
                  key={track.id}
                  className="relative h-10 border-b border-[var(--studio-border)] bg-[var(--studio-panel-alt)]/60"
                >
                  <div
                    style={{ left, width }}
                    className={`absolute top-1 bottom-1 flex items-center overflow-hidden rounded border border-[var(--studio-accent)]/45 bg-[var(--studio-accent-soft)] px-1 ${
                      track.muted ? 'opacity-40' : ''
                    }`}
                    title={`${track.name} (${effDurSec.toFixed(1)}s)`}
                  >
                    <svg
                      viewBox={`0 0 ${track.peaks.length} 40`}
                      preserveAspectRatio="none"
                      className="h-full w-full"
                    >
                      {track.peaks.map((p, i) => {
                        const h = Math.max(2, p * 34);
                        return (
                          <rect
                            key={i}
                            x={i}
                            y={(40 - h) / 2}
                            width={0.7}
                            height={h}
                            fill="var(--studio-accent)"
                            opacity={0.85}
                          />
                        );
                      })}
                    </svg>
                  </div>
                </div>
              );
            })}

            {/* Vertical Playhead Scrubber Line */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 z-10 w-[1.5px] bg-[var(--studio-accent)]"
              style={{ left: (currentFrame - 1) * cellWidth + cellWidth / 2 }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
