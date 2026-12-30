import { useEffect, useRef } from 'react';
import type { CanvasViewState } from '../types/studio';

interface CanvasRulersProps {
  width: number;
  height: number;
  view: CanvasViewState;
  viewportW: number;
  viewportH: number;
}

export function CanvasRulers({
  width,
  height,
  view,
  viewportW,
  viewportH,
}: CanvasRulersProps) {
  const topRef = useRef<HTMLCanvasElement>(null);
  const leftRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    const bg = style.getPropertyValue('--studio-panel-alt').trim() || '#FAF8FB';
    const text = style.getPropertyValue('--studio-text-muted').trim() || '#6C6275';
    const border = style.getPropertyValue('--studio-border').trim() || '#E5DFEA';
    const accent = style.getPropertyValue('--studio-accent').trim() || '#DF7F9D';

    // Choose clean step interval based on zoom
    const rawStep = 80 / Math.max(0.1, view.zoom);
    const step =
      rawStep <= 25
        ? 20
        : rawStep <= 60
          ? 50
          : rawStep <= 120
            ? 100
            : rawStep <= 250
              ? 200
              : 500;

    // Top horizontal ruler
    const top = topRef.current;
    if (top && viewportW > 0) {
      top.width = viewportW;
      top.height = 18;
      const ctx = top.getContext('2d')!;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, viewportW, 18);
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.moveTo(0, 17.5);
      ctx.lineTo(viewportW, 17.5);
      ctx.stroke();

      const originX = (viewportW + 20) / 2 - 20 + view.panX - (width * view.zoom) / 2;
      ctx.fillStyle = text;
      ctx.font = '9px "IBM Plex Mono", monospace';
      ctx.textBaseline = 'top';

      const startUnit = Math.floor(-originX / (view.zoom * step)) * step;
      const endUnit = Math.ceil((viewportW - originX) / (view.zoom * step)) * step;

      // Subtle highlight band for active canvas span
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(originX, 15, width * view.zoom, 3);
      ctx.globalAlpha = 1;

      for (let u = startUnit; u <= endUnit; u += step) {
        const px = originX + u * view.zoom;
        ctx.strokeStyle = u >= 0 && u <= width ? accent : text;
        ctx.globalAlpha = u >= 0 && u <= width ? 0.7 : 0.35;
        ctx.beginPath();
        ctx.moveTo(px + 0.5, 10);
        ctx.lineTo(px + 0.5, 18);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = text;
        ctx.fillText(String(u), px + 3, 2);
      }
    }

    // Left vertical ruler
    const left = leftRef.current;
    if (left && viewportH > 0) {
      left.width = 20;
      left.height = viewportH;
      const ctx = left.getContext('2d')!;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 20, viewportH);
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.moveTo(19.5, 0);
      ctx.lineTo(19.5, viewportH);
      ctx.stroke();

      const originY = (viewportH + 18) / 2 - 18 + view.panY - (height * view.zoom) / 2;
      const startUnit = Math.floor(-originY / (view.zoom * step)) * step;
      const endUnit = Math.ceil((viewportH - originY) / (view.zoom * step)) * step;

      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(17, originY, 3, height * view.zoom);
      ctx.globalAlpha = 1;

      for (let u = startUnit; u <= endUnit; u += step) {
        const py = originY + u * view.zoom;
        ctx.strokeStyle = u >= 0 && u <= height ? accent : text;
        ctx.globalAlpha = u >= 0 && u <= height ? 0.7 : 0.35;
        ctx.beginPath();
        ctx.moveTo(12, py + 0.5);
        ctx.lineTo(20, py + 0.5);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.translate(2, py + 3);
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = text;
        ctx.font = '9px "IBM Plex Mono", monospace';
        ctx.textBaseline = 'bottom';
        ctx.fillText(String(u), 0, 0);
        ctx.restore();
      }
    }
  }, [width, height, view, viewportW, viewportH]);

  return (
    <>
      <div className="pointer-events-none absolute left-0 top-0 z-20 h-[18px] w-[20px] border-b border-r border-[var(--studio-border)] bg-[var(--studio-panel-alt)]" />
      <canvas
        ref={topRef}
        className="pointer-events-none absolute left-[20px] right-0 top-0 z-20 h-[18px]"
      />
      <canvas
        ref={leftRef}
        className="pointer-events-none absolute bottom-0 left-0 top-[18px] z-20 w-[20px]"
      />
    </>
  );
}
