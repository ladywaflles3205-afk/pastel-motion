import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import JSZip from 'jszip';
import type { StudioProject, VectorShape } from '../types/studio';
import { buildLayerFilterCSS, getCelAtFrame } from './animationEngine';
import { triggerDownload } from './storageEngine';

const imgCache = new Map<string, HTMLImageElement>();

export async function loadImageCached(dataUrl: string): Promise<HTMLImageElement | null> {
  if (!dataUrl) return null;
  const cached = imgCache.get(dataUrl);
  if (cached && cached.complete && cached.naturalWidth > 0) return cached;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (imgCache.size > 160) imgCache.clear();
      imgCache.set(dataUrl, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export function drawVectorShape(ctx: CanvasRenderingContext2D, shape: VectorShape): void {
  if (shape.points.length < 2) return;
  ctx.save();
  ctx.globalAlpha = shape.opacity;
  ctx.beginPath();
  ctx.moveTo(shape.points[0].x, shape.points[0].y);
  for (let i = 1; i < shape.points.length; i++) {
    const prev = shape.points[i - 1];
    const curr = shape.points[i];
    const cp1x = prev.cp2x ?? prev.x;
    const cp1y = prev.cp2y ?? prev.y;
    const cp2x = curr.cp1x ?? curr.x;
    const cp2y = curr.cp1y ?? curr.y;
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, curr.x, curr.y);
  }
  if (shape.closed) ctx.closePath();
  if (shape.fillEnabled) {
    ctx.fillStyle = shape.fillColor;
    ctx.fill();
  }
  if (shape.strokeWidth > 0) {
    ctx.strokeStyle = shape.strokeColor;
    ctx.lineWidth = shape.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

export function vectorShapesToSVG(
  shapes: VectorShape[],
  width: number,
  height: number,
  bgColor?: string
): string {
  const paths = shapes
    .filter((s) => s.points.length >= 2)
    .map((s) => {
      let d = `M ${s.points[0].x.toFixed(1)} ${s.points[0].y.toFixed(1)}`;
      for (let i = 1; i < s.points.length; i++) {
        const prev = s.points[i - 1];
        const curr = s.points[i];
        const cp1x = prev.cp2x ?? prev.x;
        const cp1y = prev.cp2y ?? prev.y;
        const cp2x = curr.cp1x ?? curr.x;
        const cp2y = curr.cp1y ?? curr.y;
        d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
      }
      if (s.closed) d += ' Z';
      return `  <path d="${d}" fill="${s.fillEnabled ? s.fillColor : 'none'}" stroke="${s.strokeColor}" stroke-width="${s.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${s.opacity}" />`;
    })
    .join('\n');

  const bg = bgColor
    ? `  <rect width="${width}" height="${height}" fill="${bgColor}" />\n`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n${bg}${paths}\n</svg>`;
}

export async function renderProjectFrame(
  project: StudioProject,
  frame: number,
  outWidth = project.width,
  outHeight = project.height,
  includeBg = true,
  extraVectors: VectorShape[] = []
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext('2d')!;
  const sx = outWidth / project.width;
  const sy = outHeight / project.height;

  if (includeBg && !project.backgroundTransparent) {
    ctx.fillStyle = project.backgroundColor;
    ctx.fillRect(0, 0, outWidth, outHeight);
  }

  // Layers are stored top-to-bottom; render bottom-to-top
  const ordered = [...project.layers].reverse();
  const clipTemp = document.createElement('canvas');
  clipTemp.width = outWidth;
  clipTemp.height = outHeight;
  const clipCtx = clipTemp.getContext('2d')!;

  let prevRendered: HTMLCanvasElement | null = null;

  for (const layer of ordered) {
    if (!layer.visible || layer.type === 'group') continue;
    const cel = getCelAtFrame(layer, frame);
    if (layer.type === 'raster' && (!cel || !cel.imageData)) {
      prevRendered = null;
      continue;
    }

    const layerCanvas = document.createElement('canvas');
    layerCanvas.width = outWidth;
    layerCanvas.height = outHeight;
    const lctx = layerCanvas.getContext('2d')!;
    lctx.scale(sx, sy);

    if (layer.type === 'raster' && cel?.imageData) {
      const img = await loadImageCached(cel.imageData);
      if (img) lctx.drawImage(img, 0, 0, project.width, project.height);
    } else if (layer.type === 'vector' && layer.vectors) {
      for (const vs of layer.vectors) drawVectorShape(lctx, vs);
    }

    if (layer.clippingMask && prevRendered) {
      clipCtx.clearRect(0, 0, outWidth, outHeight);
      clipCtx.drawImage(layerCanvas, 0, 0);
      clipCtx.globalCompositeOperation = 'destination-in';
      clipCtx.drawImage(prevRendered, 0, 0);
      clipCtx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = layer.blendMode;
      ctx.filter = buildLayerFilterCSS(layer.effects);
      ctx.drawImage(clipTemp, 0, 0);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = layer.blendMode;
      ctx.filter = buildLayerFilterCSS(layer.effects);
      ctx.drawImage(layerCanvas, 0, 0);
      ctx.restore();
      prevRendered = layerCanvas;
    }
  }

  if (extraVectors.length > 0) {
    ctx.save();
    ctx.scale(sx, sy);
    for (const vs of extraVectors) drawVectorShape(ctx, vs);
    ctx.restore();
  }

  return canvas;
}

export async function exportSinglePNG(
  project: StudioProject,
  frame: number,
  width: number,
  height: number,
  includeBg: boolean,
  extraVectors: VectorShape[] = []
): Promise<void> {
  const canvas = await renderProjectFrame(project, frame, width, height, includeBg, extraVectors);
  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b!), 'image/png')
  );
  const safe = project.name.toLowerCase().replace(/[^a-z0-9-_]+/gi, '-') || 'fotograma';
  triggerDownload(blob, `${safe}-f${String(frame).padStart(3, '0')}.png`);
}

export async function exportPNGSequenceZip(
  project: StudioProject,
  startFrame: number,
  endFrame: number,
  width: number,
  height: number,
  includeBg: boolean,
  onProgress?: (pct: number) => void,
  extraVectors: VectorShape[] = []
): Promise<void> {
  const zip = new JSZip();
  const safeStart = Math.max(1, Math.min(startFrame, endFrame));
  const safeEnd = Math.max(safeStart, Math.min(project.totalFrames, endFrame));
  const total = Math.max(1, safeEnd - safeStart + 1);
  for (let i = 0; i < total; i++) {
    const f = safeStart + i;
    const canvas = await renderProjectFrame(project, f, width, height, includeBg, extraVectors);
    const blob = await new Promise<Blob>((resolve) =>
      canvas.toBlob((b) => resolve(b!), 'image/png')
    );
    zip.file(`frame_${String(f).padStart(4, '0')}.png`, blob);
    onProgress?.(Math.round(((i + 1) / total) * 90));
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  onProgress?.(100);
  const safe = project.name.toLowerCase().replace(/[^a-z0-9-_]+/gi, '-') || 'secuencia';
  triggerDownload(zipBlob, `${safe}-png-sequence.zip`);
}

export async function exportAnimatedGIF(
  project: StudioProject,
  startFrame: number,
  endFrame: number,
  width: number,
  height: number,
  fps: number,
  onProgress?: (pct: number) => void,
  extraVectors: VectorShape[] = []
): Promise<void> {
  const gif = GIFEncoder();
  const safeStart = Math.max(1, Math.min(startFrame, endFrame));
  const safeEnd = Math.max(safeStart, Math.min(project.totalFrames, endFrame));
  const total = Math.max(1, safeEnd - safeStart + 1);
  const delay = Math.max(20, Math.round(1000 / fps));

  for (let i = 0; i < total; i++) {
    const f = safeStart + i;
    const canvas = await renderProjectFrame(project, f, width, height, true, extraVectors);
    const ctx = canvas.getContext('2d')!;
    const { data } = ctx.getImageData(0, 0, width, height);
    const palette = quantize(data, 256);
    const index = applyPalette(data, palette);
    gif.writeFrame(index, width, height, { palette, delay });
    onProgress?.(Math.round(((i + 1) / total) * 100));
    // Yield to UI thread so progress stays responsive
    await new Promise((r) => setTimeout(r, 0));
  }

  gif.finish();
  const bytes = gif.bytes();
  const safe = project.name.toLowerCase().replace(/[^a-z0-9-_]+/gi, '-') || 'animacion';
  triggerDownload(new Blob([bytes.buffer as ArrayBuffer], { type: 'image/gif' }), `${safe}.gif`);
}

export function getSupportedVideoMime(): { mime: string; ext: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mime: 'video/webm', ext: 'webm' };
  }
  const candidates: Array<{ mime: string; ext: 'mp4' | 'webm' }> = [
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
    { mime: 'video/mp4', ext: 'mp4' },
  ];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c.mime)) ?? { mime: 'video/webm', ext: 'webm' };
}

export async function exportVideo(
  project: StudioProject,
  startFrame: number,
  endFrame: number,
  width: number,
  height: number,
  fps: number,
  preferMp4: boolean,
  qualityMbps: number,
  onProgress?: (pct: number) => void,
  extraVectors: VectorShape[] = []
): Promise<'mp4' | 'webm'> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const mp4Supported =
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/mp4');
  const chosen =
    preferMp4 && mp4Supported
      ? { mime: 'video/mp4', ext: 'mp4' as const }
      : getSupportedVideoMime();

  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType: chosen.mime,
    videoBitsPerSecond: qualityMbps * 1_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: chosen.mime }));
  });

  recorder.start();
  const safeStart = Math.max(1, Math.min(startFrame, endFrame));
  const safeEnd = Math.max(safeStart, Math.min(project.totalFrames, endFrame));
  const total = Math.max(1, safeEnd - safeStart + 1);
  const frameMs = 1000 / fps;

  for (let i = 0; i < total; i++) {
    const f = safeStart + i;
    const rendered = await renderProjectFrame(project, f, width, height, true, extraVectors);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(rendered, 0, 0);
    onProgress?.(Math.round(((i + 1) / total) * 100));
    await new Promise((r) => setTimeout(r, frameMs));
  }

  recorder.stop();
  const blob = await done;
  const safe = project.name.toLowerCase().replace(/[^a-z0-9-_]+/gi, '-') || 'animacion';
  triggerDownload(blob, `${safe}.${chosen.ext}`);
  return chosen.ext;
}
