import type { ToolId } from '../types/studio';
import { TOOL_HINTS } from '../themes/shortcuts';

interface StatusBarProps {
  tool: ToolId;
  cursorX: number;
  cursorY: number;
  pressure: number;
  canvasWidth: number;
  canvasHeight: number;
  zoomPct: number;
  activeLayerName: string;
  currentFrame: number;
  totalFrames: number;
  fps: number;
  dirty: boolean;
}

export function StatusBar({
  tool,
  cursorX,
  cursorY,
  pressure,
  canvasWidth,
  canvasHeight,
  zoomPct,
  activeLayerName,
  currentFrame,
  totalFrames,
  fps,
  dirty,
}: StatusBarProps) {
  return (
    <footer className="hidden sm:flex h-6 shrink-0 items-center justify-between gap-4 border-t border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-3 text-[10px] text-[var(--studio-text-muted)] select-none">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="truncate max-w-[440px]">{TOOL_HINTS[tool]}</span>
      </div>

      <div className="flex items-center gap-3 font-mono-num shrink-0">
        <span className="hidden md:inline">
          Capa: <span className="text-[var(--studio-text)] font-sans">{activeLayerName}</span>
        </span>
        <span aria-hidden="true" className="hidden md:inline opacity-40">·</span>
        <span>
          F{currentFrame}/{totalFrames} · {fps} FPS
        </span>
        <span aria-hidden="true" className="opacity-40">·</span>
        <span>
          {Math.round(cursorX)}, {Math.round(cursorY)} px
        </span>
        <span aria-hidden="true" className="hidden lg:inline opacity-40">·</span>
        <span className="hidden lg:inline">
          Presión {Math.round(pressure * 100)}%
        </span>
        <span aria-hidden="true" className="opacity-40">·</span>
        <span>
          {canvasWidth}×{canvasHeight} · {zoomPct}%
        </span>
        <span aria-hidden="true" className="opacity-40">·</span>
        <span className={dirty ? 'text-[var(--studio-accent-text)] font-sans' : 'font-sans'}>
          {dirty ? 'Sin guardar' : 'Guardado'}
        </span>
      </div>
    </footer>
  );
}
