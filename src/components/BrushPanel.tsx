import { useState } from 'react';
import { BookmarkPlus, Trash2 } from 'lucide-react';
import type { BrushPreset } from '../types/studio';

interface BrushPanelProps {
  brushes: BrushPreset[];
  activeBrushId: string;
  activeBrush: BrushPreset;
  onSelectBrush: (id: string) => void;
  onUpdateBrush: (patch: Partial<BrushPreset>) => void;
  onSaveCustomBrush: (name: string) => void;
  onDeleteCustomBrush: (id: string) => void;
}

export function BrushPanel({
  brushes,
  activeBrushId,
  activeBrush,
  onSelectBrush,
  onUpdateBrush,
  onSaveCustomBrush,
  onDeleteCustomBrush,
}: BrushPanelProps) {
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onSaveCustomBrush(trimmed);
    setName('');
    setSaving(false);
  };

  return (
    <div className="flex flex-col gap-3 p-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[var(--studio-text)]">Biblioteca</span>
        <button
          type="button"
          onClick={() => setSaving(!saving)}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[var(--studio-accent-text)] bg-[var(--studio-accent-soft)] hover:opacity-90 cursor-pointer"
        >
          <BookmarkPlus className="h-3 w-3" />
          Guardar ajuste
        </button>
      </div>

      {saving && (
        <div className="flex items-center gap-1">
          <input
            type="text"
            placeholder="Nombre del pincel…"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            className="min-w-0 flex-1 rounded border border-[var(--studio-accent)] bg-[var(--studio-panel-alt)] px-2 py-1 text-[11px] outline-none"
          />
          <button
            type="button"
            onClick={handleSave}
            className="rounded bg-[var(--studio-accent)] px-2 py-1 text-[10px] font-semibold text-white cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {/* Brush preset list */}
      <div className="grid grid-cols-1 gap-1">
        {brushes.map((b) => {
          const active = b.id === activeBrushId;
          return (
            <div
              key={b.id}
              className={`group flex items-center justify-between rounded-md border px-2 py-1.5 transition-colors ${
                active
                  ? 'border-[var(--studio-accent)]/50 bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                  : 'border-[var(--studio-border)] bg-[var(--studio-panel-alt)] text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectBrush(b.id)}
                className="flex flex-1 items-center gap-2 text-left cursor-pointer min-w-0"
              >
                <span
                  className="inline-block shrink-0 rounded-full bg-current"
                  style={{
                    width: Math.max(4, Math.min(14, b.size * 0.45)),
                    height: Math.max(4, Math.min(14, b.size * 0.45)),
                    opacity: Math.max(0.35, b.opacity),
                  }}
                />
                <span className="truncate text-[11px] font-medium">{b.name}</span>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono-num text-[10px] opacity-65">
                  {Math.round(b.size)}
                </span>
                {b.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomBrush(b.id)}
                    className="opacity-60 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                    title="Eliminar pincel personalizado"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live brush settings */}
      <div className="space-y-2.5 border-t border-[var(--studio-border)] pt-3">
        <div className="text-[11px] font-semibold text-[var(--studio-text)]">
          Ajustes de {activeBrush.name}
        </div>

        {(
          [
            ['Tamaño', activeBrush.size, 1, 200, 'px', (v: number) => onUpdateBrush({ size: v })],
            [
              'Opacidad',
              Math.round(activeBrush.opacity * 100),
              5,
              100,
              '%',
              (v: number) => onUpdateBrush({ opacity: v / 100 }),
            ],
            [
              'Flujo',
              Math.round(activeBrush.flow * 100),
              5,
              100,
              '%',
              (v: number) => onUpdateBrush({ flow: v / 100 }),
            ],
            [
              'Dureza',
              Math.round(activeBrush.hardness * 100),
              0,
              100,
              '%',
              (v: number) => onUpdateBrush({ hardness: v / 100 }),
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
              'Dispersión',
              Math.round(activeBrush.scatter * 100),
              0,
              100,
              '%',
              (v: number) => onUpdateBrush({ scatter: v / 100 }),
            ],
            [
              'Espaciado',
              Math.round(activeBrush.spacing * 100),
              5,
              60,
              '%',
              (v: number) => onUpdateBrush({ spacing: v / 100 }),
            ],
          ] as const
        ).map(([lbl, val, min, max, unit, onChange]) => (
          <label key={lbl} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[var(--studio-text-muted)]">{lbl}</span>
              <span className="font-mono-num text-[10px] text-[var(--studio-text)]">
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

        {/* Pressure & Tilt toggles */}
        <div className="space-y-1.5 pt-1 text-[11px]">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-[var(--studio-text-muted)]">Presión → Tamaño</span>
            <input
              type="checkbox"
              checked={activeBrush.usePressureSize}
              onChange={(e) => onUpdateBrush({ usePressureSize: e.target.checked })}
              className="accent-[var(--studio-accent)] cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-[var(--studio-text-muted)]">Presión → Opacidad</span>
            <input
              type="checkbox"
              checked={activeBrush.usePressureOpacity}
              onChange={(e) => onUpdateBrush({ usePressureOpacity: e.target.checked })}
              className="accent-[var(--studio-accent)] cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-[var(--studio-text-muted)]">Inclinación del lápiz</span>
            <input
              type="checkbox"
              checked={activeBrush.useTiltAngle}
              onChange={(e) => onUpdateBrush({ useTiltAngle: e.target.checked })}
              className="accent-[var(--studio-accent)] cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
