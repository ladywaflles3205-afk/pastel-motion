import { useEffect, useRef } from 'react';
import {
  FlipHorizontal2,
  FlipVertical2,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import type { CanvasViewState, StudioProject } from '../types/studio';
import { renderProjectFrame } from '../engine/exportEngine';

interface NavigatorPanelProps {
  project: StudioProject;
  currentFrame: number;
  view: CanvasViewState;
  renderVersion: number;
  onChangeView: (patch: Partial<CanvasViewState>) => void;
  onFitView: () => void;
}

export function NavigatorPanel({
  project,
  currentFrame,
  view,
  renderVersion,
  onChangeView,
  onFitView,
}: NavigatorPanelProps) {
  const thumbRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const target = thumbRef.current;
      if (!target) return;
      const maxW = 196;
      const maxH = 112;
      const ratio = project.width / Math.max(1, project.height);
      let w = maxW;
      let h = Math.round(w / ratio);
      if (h > maxH) {
        h = maxH;
        w = Math.round(h * ratio);
      }
      const rendered = await renderProjectFrame(
        project,
        currentFrame,
        Math.max(40, w),
        Math.max(40, h),
        true
      );
      if (cancelled) return;
      target.width = rendered.width;
      target.height = rendered.height;
      const ctx = target.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, target.width, target.height);
        ctx.drawImage(rendered, 0, 0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [project, currentFrame, renderVersion]);

  const zoomPct = Math.round(view.zoom * 100);

  return (
    <div className="flex flex-col gap-2 p-2.5 text-xs select-none">
      {/* Live Mini Canvas Preview */}
      <div className="relative flex h-[118px] w-full items-center justify-center overflow-hidden rounded-md border border-[var(--studio-border-strong)] bg-[var(--studio-canvas-desk)] p-1.5">
        <div
          className="relative shadow-sm ring-1 ring-black/10 checkerboard-bg overflow-hidden"
          style={{
            transform: `scale(${view.flipX ? -1 : 1}, ${view.flipY ? -1 : 1}) rotate(${view.rotation}deg)`,
            transition: 'transform 140ms ease',
          }}
        >
          <canvas ref={thumbRef} className="block max-h-[102px] max-w-full" />
        </div>
      </div>

      {/* Zoom slider & quick +/- */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChangeView({ zoom: Math.max(0.15, view.zoom * 0.85) })}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
          title="Alejar (-)"
        >
          <Minus className="h-3 w-3" />
        </button>
        <input
          type="range"
          min={15}
          max={400}
          value={Math.min(400, Math.max(15, zoomPct))}
          onChange={(e) => onChangeView({ zoom: Number(e.target.value) / 100 })}
          className="studio-range min-w-0 flex-1"
          title="Zoom del lienzo"
        />
        <button
          type="button"
          onClick={() => onChangeView({ zoom: Math.min(8, view.zoom * 1.18) })}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
          title="Acercar (+)"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>

      {/* Zoom %, Fit, Flip & Rotate row */}
      <div className="flex items-center justify-between gap-1">
        <span className="font-mono-num text-[10px] font-medium text-[var(--studio-text)]">
          {zoomPct}%
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onChangeView({ rotation: view.rotation - 15 })}
            className="flex h-6 w-6 items-center justify-center rounded text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
            title="Rotar -15°"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onChangeView({ rotation: view.rotation + 15 })}
            className="flex h-6 w-6 items-center justify-center rounded text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
            title="Rotar +15°"
          >
            <RotateCw className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onChangeView({ flipX: !view.flipX })}
            className={`flex h-6 w-6 items-center justify-center rounded cursor-pointer ${
              view.flipX
                ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
            }`}
            title="Voltear horizontalmente"
          >
            <FlipHorizontal2 className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onChangeView({ flipY: !view.flipY })}
            className={`flex h-6 w-6 items-center justify-center rounded cursor-pointer ${
              view.flipY
                ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
            }`}
            title="Voltear verticalmente"
          >
            <FlipVertical2 className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onFitView}
            className="flex h-6 w-6 items-center justify-center rounded text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
            title="Ajustar a pantalla (0)"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Angle reset strip */}
      <label className="flex items-center gap-2 text-[10px] text-[var(--studio-text-muted)]">
        <span className="shrink-0">Rotación</span>
        <input
          type="range"
          min={-180}
          max={180}
          value={Math.round(((view.rotation + 180) % 360 + 360) % 360 - 180)}
          onChange={(e) => onChangeView({ rotation: Number(e.target.value) })}
          className="studio-range min-w-0 flex-1"
        />
        <button
          type="button"
          onClick={() => onChangeView({ rotation: 0 })}
          className="font-mono-num w-8 text-right text-[var(--studio-text)] hover:text-[var(--studio-accent-text)] cursor-pointer"
          title="Restablecer ángulo a 0°"
        >
          {Math.round(view.rotation)}°
        </button>
      </label>
    </div>
  );
}
