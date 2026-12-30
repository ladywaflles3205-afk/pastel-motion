import { FlipHorizontal2, FlipVertical2, Grid3X3, HelpCircle, Maximize2, RotateCcw } from 'lucide-react';
import type {
  BrushPreset,
  CanvasViewState,
  ShapeFillMode,
  SymmetryMode,
  ToolId,
} from '../types/studio';
import { TOOL_HINTS } from '../themes/shortcuts';

interface ToolOptionsBarProps {
  tool: ToolId;
  activeBrush: BrushPreset;
  onUpdateBrush: (patch: Partial<BrushPreset>) => void;
  fillTolerance: number;
  onChangeFillTolerance: (val: number) => void;
  shapeFillMode: ShapeFillMode;
  onChangeShapeFillMode: (mode: ShapeFillMode) => void;
  symmetry: SymmetryMode;
  onChangeSymmetry: (mode: SymmetryMode) => void;
  view: CanvasViewState;
  onChangeView: (patch: Partial<CanvasViewState>) => void;
  onFitView: () => void;
  onResetRotation: () => void;
  onCommitSelection?: () => void;
  onClearSelection?: () => void;
  hasSelection: boolean;
  onOpenHelp: () => void;
}

export function ToolOptionsBar({
  tool,
  activeBrush,
  onUpdateBrush,
  fillTolerance,
  onChangeFillTolerance,
  shapeFillMode,
  onChangeShapeFillMode,
  symmetry,
  onChangeSymmetry,
  view,
  onChangeView,
  onFitView,
  onResetRotation,
  onCommitSelection,
  onClearSelection,
  hasSelection,
  onOpenHelp,
}: ToolOptionsBarProps) {
  const isStrokeTool =
    tool === 'brush' ||
    tool === 'eraser' ||
    tool === 'shape-line' ||
    tool === 'shape-rect' ||
    tool === 'shape-ellipse';

  return (
    <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-3 overflow-x-auto studio-scroll select-none">
      {/* Left: Tool-specific live controls */}
      <div className="flex items-center gap-4 shrink-0">
        {isStrokeTool && (
          <>
            <label className="flex items-center gap-2 text-[11px] text-[var(--studio-text-muted)] whitespace-nowrap">
              <span>Tamaño</span>
              <input
                type="range"
                min={1}
                max={200}
                value={Math.round(activeBrush.size)}
                onChange={(e) => onUpdateBrush({ size: Number(e.target.value) })}
                className="studio-range w-20 sm:w-24"
              />
              <span className="font-mono-num w-8 text-right text-[11px] text-[var(--studio-text)]">
                {Math.round(activeBrush.size)}px
              </span>
            </label>

            <label className="flex items-center gap-2 text-[11px] text-[var(--studio-text-muted)] whitespace-nowrap">
              <span>Opacidad</span>
              <input
                type="range"
                min={5}
                max={100}
                value={Math.round(activeBrush.opacity * 100)}
                onChange={(e) =>
                  onUpdateBrush({
                    opacity: Number(e.target.value) / 100,
                    flow: Math.min(1, (Number(e.target.value) / 100) * 1.05),
                  })
                }
                className="studio-range w-16 sm:w-20"
              />
              <span className="font-mono-num w-8 text-right text-[11px] text-[var(--studio-text)]">
                {Math.round(activeBrush.opacity * 100)}%
              </span>
            </label>
          </>
        )}

        {(tool === 'brush' || tool === 'eraser') && (
          <label className="hidden md:flex items-center gap-2 text-[11px] text-[var(--studio-text-muted)] whitespace-nowrap">
            <span>Estabilizador</span>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={activeBrush.stabilizer}
              onChange={(e) => onUpdateBrush({ stabilizer: Number(e.target.value) })}
              className="studio-range w-16"
            />
            <span className="font-mono-num w-4 text-right text-[11px] text-[var(--studio-text)]">
              {activeBrush.stabilizer}
            </span>
          </label>
        )}

        {tool === 'fill' && (
          <label className="flex items-center gap-2 text-[11px] text-[var(--studio-text-muted)] whitespace-nowrap">
            <span>Tolerancia</span>
            <input
              type="range"
              min={0}
              max={100}
              value={fillTolerance}
              onChange={(e) => onChangeFillTolerance(Number(e.target.value))}
              className="studio-range w-24"
            />
            <span className="font-mono-num w-7 text-right text-[11px] text-[var(--studio-text)]">
              {fillTolerance}
            </span>
          </label>
        )}

        {(tool === 'shape-rect' || tool === 'shape-ellipse') && (
          <div className="flex items-center gap-1 rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel)] p-0.5">
            {(
              [
                ['stroke', 'Trazo'],
                ['fill', 'Relleno'],
                ['both', 'Ambos'],
              ] as Array<[ShapeFillMode, string]>
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeShapeFillMode(m)}
                className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                  shapeFillMode === m
                    ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                    : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {(tool === 'brush' || tool === 'eraser') && (
          <label className="flex items-center gap-1.5 text-[11px] text-[var(--studio-text-muted)] whitespace-nowrap">
            <span className="hidden sm:inline">Simetría</span>
            <select
              value={symmetry}
              onChange={(e) => onChangeSymmetry(e.target.value as SymmetryMode)}
              className="rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel)] px-1.5 py-0.5 text-[11px] text-[var(--studio-text)] outline-none cursor-pointer"
            >
              <option value="none">Ninguna</option>
              <option value="vertical">Vertical</option>
              <option value="horizontal">Horizontal</option>
              <option value="quad">Cuatro ejes</option>
              <option value="radial">Radial (6)</option>
            </select>
          </label>
        )}

        {hasSelection && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onCommitSelection}
              className="rounded-md bg-[var(--studio-accent)] px-2 py-0.5 text-[11px] font-medium text-white hover:bg-[var(--studio-accent-hover)] cursor-pointer whitespace-nowrap"
            >
              Aplicar
            </button>
            <button
              type="button"
              onClick={onClearSelection}
              className="rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel)] px-2 py-0.5 text-[11px] text-[var(--studio-text)] hover:bg-[var(--studio-hover)] cursor-pointer whitespace-nowrap"
            >
              Deseleccionar
            </button>
          </div>
        )}

        {/* Contextual Hint (subtle desktop prose) */}
        <span className="hidden 2xl:inline-block max-w-[360px] truncate text-[11px] text-[var(--studio-text-muted)]">
          {TOOL_HINTS[tool]}
        </span>
      </div>

      {/* Right: Canvas View Controls (Zoom, Flip, Rotate, Grid) */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onChangeView({ flipX: !view.flipX })}
          className={`flex h-7 w-7 items-center justify-center rounded-md cursor-pointer ${
            view.flipX
              ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
              : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
          }`}
          title="Voltear vista horizontalmente"
        >
          <FlipHorizontal2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onChangeView({ flipY: !view.flipY })}
          className={`flex h-7 w-7 items-center justify-center rounded-md cursor-pointer ${
            view.flipY
              ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
              : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
          }`}
          title="Voltear vista verticalmente"
        >
          <FlipVertical2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onChangeView({ showGrid: !view.showGrid })}
          className={`flex h-7 w-7 items-center justify-center rounded-md cursor-pointer ${
            view.showGrid
              ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
              : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
          }`}
          title="Mostrar u ocultar cuadrícula"
        >
          <Grid3X3 className="h-3.5 w-3.5" />
        </button>
        <div className="mx-1 h-4 w-px bg-[var(--studio-border)]" />
        <button
          type="button"
          onClick={onResetRotation}
          className="hidden sm:flex h-7 items-center gap-1 rounded-md px-1.5 font-mono-num text-[11px] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
          title="Restablecer rotación del lienzo"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{Math.round(view.rotation)}°</span>
        </button>
        <button
          type="button"
          onClick={onFitView}
          className="flex h-7 items-center gap-1 rounded-md px-1.5 font-mono-num text-[11px] text-[var(--studio-text)] hover:bg-[var(--studio-hover)] cursor-pointer"
          title="Ajustar lienzo a la pantalla (0)"
        >
          <Maximize2 className="h-3 w-3 text-[var(--studio-text-muted)]" />
          <span>{Math.round(view.zoom * 100)}%</span>
        </button>
        <button
          type="button"
          onClick={onOpenHelp}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
          title="Ver tutorial de la herramienta actual"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
