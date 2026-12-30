import type { BrushPreset, SymmetryMode, ToolId } from '../types/studio';

interface SubToolPanelProps {
  brushes: BrushPreset[];
  activeBrushId: string;
  activeBrush: BrushPreset;
  tool: ToolId;
  primaryColor: string;
  symmetry: SymmetryMode;
  onSelectBrush: (id: string) => void;
  onUpdateBrush: (patch: Partial<BrushPreset>) => void;
  onChangeSymmetry: (mode: SymmetryMode) => void;
}

const QUICK_SIZES = [2, 5, 10, 18, 32, 56, 90];

function BrushStrokePreview({ brush, color }: { brush: BrushPreset; color: string }) {
  const strokeW = Math.max(1.5, Math.min(8, brush.size * 0.24));
  const opacity = Math.max(0.35, brush.opacity);
  const dash =
    brush.engine === 'texture'
      ? '2 2.2'
      : brush.engine === 'pencil'
        ? '5 1.2'
        : undefined;

  return (
    <svg viewBox="0 0 110 18" className="h-4 w-full shrink-0" aria-hidden="true">
      <path
        d="M 4 12 C 26 2, 46 16, 72 8 C 88 3, 98 11, 106 7"
        fill="none"
        stroke={brush.engine === 'eraser' ? '#9C94A6' : color}
        strokeWidth={strokeW}
        strokeLinecap="round"
        strokeDasharray={dash}
        opacity={brush.engine === 'airbrush' ? opacity * 0.55 : opacity}
      />
    </svg>
  );
}

export function SubToolPanel({
  brushes,
  activeBrushId,
  activeBrush,
  tool,
  primaryColor,
  symmetry,
  onSelectBrush,
  onUpdateBrush,
  onChangeSymmetry,
}: SubToolPanelProps) {
  return (
    <div className="flex flex-col gap-3 p-2.5 text-xs select-none">
      {/* Sub-tool brush cards with live SVG stroke preview */}
      <div className="space-y-1">
        <div className="px-0.5 text-[10px] font-semibold text-[var(--studio-text-muted)]">
          Subherramientas
        </div>
        <div className="space-y-1">
          {brushes.slice(0, 8).map((b) => {
            const active =
              b.id === activeBrushId && (tool === 'brush' || tool === 'eraser');
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBrush(b.id)}
                className={`flex w-full flex-col gap-0.5 rounded-md border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--studio-accent)]/60 bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                    : 'border-[var(--studio-border)] bg-[var(--studio-panel-alt)] text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="truncate font-medium">{b.name}</span>
                  <span className="font-mono-num text-[9px] opacity-65">
                    {Math.round(b.size)}px
                  </span>
                </div>
                <BrushStrokePreview brush={b} color={primaryColor} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Size Presets Grid (Clip Studio / ibis Paint style) */}
      <div className="space-y-1.5 border-t border-[var(--studio-border)] pt-2.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[10px] font-semibold text-[var(--studio-text-muted)]">
            Tamaño rápido
          </span>
          <span className="font-mono-num text-[10px] text-[var(--studio-text)]">
            {Math.round(activeBrush.size)} px
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {QUICK_SIZES.map((sz) => {
            const dot = Math.max(3, Math.min(14, sz * 0.22));
            const active = Math.abs(activeBrush.size - sz) <= 1;
            return (
              <button
                key={sz}
                type="button"
                onClick={() => onUpdateBrush({ size: sz })}
                title={`${sz} px`}
                className={`flex aspect-square items-center justify-center rounded border cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)]'
                    : 'border-[var(--studio-border)] bg-[var(--studio-panel-alt)] hover:bg-[var(--studio-hover)]'
                }`}
              >
                <span
                  className="rounded-full bg-[var(--studio-text)]"
                  style={{ width: dot, height: dot }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Live Property Sliders */}
      <div className="space-y-2 border-t border-[var(--studio-border)] pt-2.5">
        {(
          [
            ['Tamaño', activeBrush.size, 1, 200, 'px', (v: number) => onUpdateBrush({ size: v })],
            [
              'Opacidad',
              Math.round(activeBrush.opacity * 100),
              5,
              100,
              '%',
              (v: number) =>
                onUpdateBrush({
                  opacity: v / 100,
                  flow: Math.min(1, (v / 100) * 1.05),
                }),
            ],
            [
              'Estabilizador',
              activeBrush.stabilizer,
              0,
              10,
              '',
              (v: number) => onUpdateBrush({ stabilizer: v }),
            ],
            [
              'Dureza',
              Math.round(activeBrush.hardness * 100),
              0,
              100,
              '%',
              (v: number) => onUpdateBrush({ hardness: v / 100 }),
            ],
          ] as const
        ).map(([lbl, val, min, max, unit, onChange]) => (
          <label key={lbl} className="block space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--studio-text-muted)]">{lbl}</span>
              <span className="font-mono-num text-[var(--studio-text)]">
                {Math.round(val)}
                {unit}
              </span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              value={val}
              onChange={(e) => onChange(Number(e.target.value))}
              className="studio-range w-full"
            />
          </label>
        ))}

        {/* Quick Symmetry Rule Chips */}
        <div className="pt-1 space-y-1">
          <div className="text-[10px] font-semibold text-[var(--studio-text-muted)]">
            Regla de simetría
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['none', 'Libre'],
                ['vertical', 'Vert.'],
                ['horizontal', 'Horiz.'],
                ['quad', '4 ejes'],
                ['radial', 'Radial'],
              ] as Array<[SymmetryMode, string]>
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeSymmetry(m)}
                className={`rounded border py-1 text-[10px] font-medium cursor-pointer transition-colors ${
                  symmetry === m
                    ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                    : 'border-[var(--studio-border)] bg-[var(--studio-panel-alt)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
