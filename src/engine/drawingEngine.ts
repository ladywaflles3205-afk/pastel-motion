import type { BrushPreset, ShapeFillMode, SymmetryMode } from '../types/studio';
import { hexToRgb } from './colorUtils';

export interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
  tiltX: number;
  tiltY: number;
  time: number;
}

export interface SymmetryPoint {
  x: number;
  y: number;
}

export function getSymmetryPoints(
  x: number,
  y: number,
  width: number,
  height: number,
  mode: SymmetryMode
): SymmetryPoint[] {
  const cx = width / 2;
  const cy = height / 2;
  if (mode === 'none') return [{ x, y }];
  if (mode === 'vertical') return [{ x, y }, { x: width - x, y }];
  if (mode === 'horizontal') return [{ x, y }, { x, y: height - y }];
  if (mode === 'quad') {
    return [
      { x, y },
      { x: width - x, y },
      { x, y: height - y },
      { x: width - x, y: height - y },
    ];
  }
  // radial 6-fold symmetry
  const dx = x - cx;
  const dy = y - cy;
  const pts: SymmetryPoint[] = [];
  const folds = 6;
  for (let i = 0; i < folds; i++) {
    const a = (i * Math.PI * 2) / folds;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    pts.push({
      x: cx + dx * cos - dy * sin,
      y: cy + dx * sin + dy * cos,
    });
  }
  return pts;
}

export function smoothPoint(
  prev: StrokePoint,
  target: StrokePoint,
  stabilizer: number
): StrokePoint {
  if (stabilizer <= 0) return target;
  // stabilizer 0..10 => exponential follow factor
  const alpha = Math.max(0.12, 1 - stabilizer * 0.082);
  return {
    x: prev.x + (target.x - prev.x) * alpha,
    y: prev.y + (target.y - prev.y) * alpha,
    pressure: prev.pressure + (target.pressure - prev.pressure) * 0.5,
    tiltX: prev.tiltX + (target.tiltX - prev.tiltX) * 0.4,
    tiltY: prev.tiltY + (target.tiltY - prev.tiltY) * 0.4,
    time: target.time,
  };
}

let cachedNoisePattern: HTMLCanvasElement | null = null;
function getTextureStamp(): HTMLCanvasElement {
  if (cachedNoisePattern) return cachedNoisePattern;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(64, 64);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const dx = (x - 31.5) / 31.5;
      const dy = (y - 31.5) / 31.5;
      const dist = Math.hypot(dx, dy);
      const edge = Math.max(0, 1 - dist);
      // Deterministic pastel chalk grain
      const grain = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + 1) % 1;
      const alpha = edge > 0 ? Math.min(255, Math.floor(Math.pow(edge, 0.9) * (0.35 + grain * 0.9) * 255)) : 0;
      const idx = (y * 64 + x) * 4;
      img.data[idx] = 255;
      img.data[idx + 1] = 255;
      img.data[idx + 2] = 255;
      img.data[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  cachedNoisePattern = c;
  return c;
}

const tintedStampCache = new Map<string, HTMLCanvasElement>();
function getTintedTextureStamp(color: string): HTMLCanvasElement {
  const key = color.toLowerCase();
  const cached = tintedStampCache.get(key);
  if (cached) return cached;
  if (tintedStampCache.size > 24) tintedStampCache.clear();
  const base = getTextureStamp();
  const c = document.createElement('canvas');
  c.width = base.width;
  c.height = base.height;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(base, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  tintedStampCache.set(key, c);
  return c;
}

export function drawBrushDab(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  brush: BrushPreset,
  pressure: number,
  tiltX: number,
  tiltY: number,
  isEraser: boolean,
  alphaLock: boolean
): void {
  const p = Math.max(0.08, Math.min(1, pressure));
  const sizeMult = brush.usePressureSize ? 0.28 + p * 0.72 : 1;
  const alphaMult = brush.usePressureOpacity ? 0.18 + p * 0.82 : 1;
  const radius = Math.max(0.6, (brush.size * sizeMult) / 2);
  const effectiveAlpha = Math.max(0.01, Math.min(1, brush.opacity * brush.flow * alphaMult));

  ctx.save();
  if (isEraser) {
    ctx.globalCompositeOperation = 'destination-out';
  } else if (alphaLock) {
    ctx.globalCompositeOperation = 'source-atop';
  } else {
    ctx.globalCompositeOperation = 'source-over';
  }

  // Slight calligraphic stretch when tilt is available
  let scaleX = 1;
  let scaleY = 1;
  let angle = 0;
  if (brush.useTiltAngle && (Math.abs(tiltX) > 4 || Math.abs(tiltY) > 4)) {
    const tiltMag = Math.min(1, Math.hypot(tiltX, tiltY) / 65);
    scaleX = 1 + tiltMag * 0.7;
    scaleY = Math.max(0.45, 1 - tiltMag * 0.28);
    angle = Math.atan2(tiltY, tiltX);
  }

  const scatterX = brush.scatter > 0 ? (Math.random() - 0.5) * radius * brush.scatter * 2.2 : 0;
  const scatterY = brush.scatter > 0 ? (Math.random() - 0.5) * radius * brush.scatter * 2.2 : 0;
  const px = x + scatterX;
  const py = y + scatterY;

  ctx.translate(px, py);
  if (angle !== 0) ctx.rotate(angle);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);

  const { r, g, b } = hexToRgb(color);
  const rgbStr = `${r}, ${g}, ${b}`;

  if (brush.engine === 'texture' && !isEraser) {
    ctx.globalAlpha = effectiveAlpha * 0.9;
    const stamp = getTintedTextureStamp(color);
    ctx.drawImage(stamp, -radius * 1.15, -radius * 1.15, radius * 2.3, radius * 2.3);
  } else if (brush.engine === 'airbrush' || (brush.hardness < 0.35 && brush.engine !== 'watercolor')) {
    const grad = ctx.createRadialGradient(0, 0, radius * Math.max(0.02, brush.hardness * 0.5), 0, 0, radius);
    grad.addColorStop(0, isEraser ? `rgba(0,0,0,${effectiveAlpha})` : `rgba(${rgbStr},${effectiveAlpha})`);
    grad.addColorStop(1, isEraser ? 'rgba(0,0,0,0)' : `rgba(${rgbStr},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  } else if (brush.engine === 'watercolor' && !isEraser) {
    // Layered soft watercolor pool with faint rim
    const grad = ctx.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius);
    grad.addColorStop(0, `rgba(${rgbStr},${effectiveAlpha * 0.38})`);
    grad.addColorStop(0.76, `rgba(${rgbStr},${effectiveAlpha * 0.55})`);
    grad.addColorStop(0.95, `rgba(${rgbStr},${effectiveAlpha * 0.72})`);
    grad.addColorStop(1, `rgba(${rgbStr},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  } else if (brush.engine === 'pencil' && !isEraser) {
    ctx.globalAlpha = effectiveAlpha * 0.85;
    const stamp = getTintedTextureStamp(color);
    ctx.drawImage(stamp, -radius * 1.05, -radius * 1.05, radius * 2.1, radius * 2.1);
    ctx.fillStyle = `rgba(${rgbStr},${effectiveAlpha * 0.45})`;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
    ctx.fill();
  } else if (brush.engine === 'marker' && !isEraser) {
    ctx.fillStyle = `rgba(${rgbStr},${effectiveAlpha * 0.65})`;
    ctx.beginPath();
    ctx.roundRect(-radius * 0.62, -radius, radius * 1.24, radius * 2, radius * 0.35);
    ctx.fill();
  } else {
    // Crisp pen, paint, or eraser
    if (brush.hardness >= 0.9) {
      ctx.fillStyle = isEraser ? `rgba(0,0,0,${effectiveAlpha})` : `rgba(${rgbStr},${effectiveAlpha})`;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const inner = radius * brush.hardness * 0.75;
      const grad = ctx.createRadialGradient(0, 0, inner, 0, 0, radius);
      grad.addColorStop(0, isEraser ? `rgba(0,0,0,${effectiveAlpha})` : `rgba(${rgbStr},${effectiveAlpha})`);
      grad.addColorStop(1, isEraser ? 'rgba(0,0,0,0)' : `rgba(${rgbStr},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawStrokeSegment(
  ctx: CanvasRenderingContext2D,
  from: StrokePoint,
  to: StrokePoint,
  color: string,
  brush: BrushPreset,
  symmetry: SymmetryMode,
  canvasWidth: number,
  canvasHeight: number,
  isEraser: boolean,
  alphaLock: boolean
): void {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const step = Math.max(0.8, brush.size * Math.max(0.05, brush.spacing));
  const steps = Math.max(1, Math.ceil(dist / step));

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = from.x + dx * t;
    const y = from.y + dy * t;
    const p = from.pressure + (to.pressure - from.pressure) * t;
    const tx = from.tiltX + (to.tiltX - from.tiltX) * t;
    const ty = from.tiltY + (to.tiltY - from.tiltY) * t;

    const symPts = getSymmetryPoints(x, y, canvasWidth, canvasHeight, symmetry);
    for (const sp of symPts) {
      drawBrushDab(ctx, sp.x, sp.y, color, brush, p, tx, ty, isEraser, alphaLock);
    }
  }
}

export function drawGeometricShape(
  ctx: CanvasRenderingContext2D,
  shape: 'shape-line' | 'shape-rect' | 'shape-ellipse',
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  secondaryColor: string,
  lineWidth: number,
  opacity: number,
  fillMode: ShapeFillMode,
  constrainShift: boolean,
  alphaLock: boolean
): void {
  let ex = x2;
  let ey = y2;
  if (constrainShift) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    if (shape === 'shape-line') {
      const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      const len = Math.hypot(dx, dy);
      ex = x1 + Math.cos(angle) * len;
      ey = y1 + Math.sin(angle) * len;
    } else {
      const size = Math.max(Math.abs(dx), Math.abs(dy));
      ex = x1 + Math.sign(dx || 1) * size;
      ey = y1 + Math.sign(dy || 1) * size;
    }
  }

  ctx.save();
  if (alphaLock) ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.fillStyle = fillMode === 'both' ? secondaryColor : color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (shape === 'shape-line') {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  } else if (shape === 'shape-rect') {
    const rx = Math.min(x1, ex);
    const ry = Math.min(y1, ey);
    const rw = Math.abs(ex - x1);
    const rh = Math.abs(ey - y1);
    if (fillMode === 'fill' || fillMode === 'both') ctx.fillRect(rx, ry, rw, rh);
    if (fillMode === 'stroke' || fillMode === 'both') ctx.strokeRect(rx, ry, rw, rh);
  } else if (shape === 'shape-ellipse') {
    const cx = (x1 + ex) / 2;
    const cy = (y1 + ey) / 2;
    const rx = Math.abs(ex - x1) / 2;
    const ry = Math.abs(ey - y1) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
    if (fillMode === 'fill' || fillMode === 'both') ctx.fill();
    if (fillMode === 'stroke' || fillMode === 'both') ctx.stroke();
  }

  ctx.restore();
}

/**
 * Stack-based flood fill operating on ImageData.
 */
export function floodFillCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillColorHex: string,
  fillAlpha: number,
  tolerance: number,
  alphaLock = false
): boolean {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return false;

  const img = ctx.getImageData(0, 0, width, height);
  const data = img.data;
  const startIdx = (sy * width + sx) * 4;
  const tr = data[startIdx];
  const tg = data[startIdx + 1];
  const tb = data[startIdx + 2];
  const ta = data[startIdx + 3];

  // With alpha lock active, transparent pixels cannot be painted
  if (alphaLock && ta === 0) return false;

  const { r: fr, g: fg, b: fb } = hexToRgb(fillColorHex);
  const fa = Math.round(Math.max(0, Math.min(1, fillAlpha)) * 255);

  if (
    Math.abs(tr - fr) <= 2 &&
    Math.abs(tg - fg) <= 2 &&
    Math.abs(tb - fb) <= 2 &&
    (alphaLock || Math.abs(ta - fa) <= 2)
  ) {
    return false;
  }

  const maxDiff = tolerance * 2.55;
  const visited = new Uint8Array(width * height);
  const stack: number[] = [sx, sy];

  const matches = (pIdx: number): boolean => {
    const pa = data[pIdx + 3];
    if (alphaLock && pa === 0) return false;
    if (ta === 0 && pa === 0) return true;
    const dr = Math.abs(data[pIdx] - tr);
    const dg = Math.abs(data[pIdx + 1] - tg);
    const db = Math.abs(data[pIdx + 2] - tb);
    const da = Math.abs(pa - ta);
    return dr <= maxDiff && dg <= maxDiff && db <= maxDiff && da <= maxDiff;
  };

  while (stack.length > 0) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    if (x < 0 || y < 0 || x >= width || y >= height) continue;
    const rowOff = y * width;
    if (visited[rowOff + x] || !matches((rowOff + x) * 4)) continue;

    // Expand horizontally for speed
    let lx = x;
    while (lx >= 0 && !visited[rowOff + lx] && matches((rowOff + lx) * 4)) {
      lx--;
    }
    lx++;

    let rx = x;
    while (rx < width && !visited[rowOff + rx] && matches((rowOff + rx) * 4)) {
      rx++;
    }
    rx--;

    let pushAbove = false;
    let pushBelow = false;
    for (let cx = lx; cx <= rx; cx++) {
      const f = rowOff + cx;
      visited[f] = 1;
      const idx = f * 4;
      data[idx] = fr;
      data[idx + 1] = fg;
      data[idx + 2] = fb;
      if (!alphaLock) data[idx + 3] = fa;

      if (y > 0) {
        const upF = f - width;
        const upMatch = !visited[upF] && matches(upF * 4);
        if (upMatch && !pushAbove) {
          stack.push(cx, y - 1);
          pushAbove = true;
        } else if (!upMatch) {
          pushAbove = false;
        }
      }
      if (y < height - 1) {
        const dnF = f + width;
        const dnMatch = !visited[dnF] && matches(dnF * 4);
        if (dnMatch && !pushBelow) {
          stack.push(cx, y + 1);
          pushBelow = true;
        } else if (!dnMatch) {
          pushBelow = false;
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return true;
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
