import { RotateCcw } from 'lucide-react';
import type { LayerEffects, StudioLayer } from '../types/studio';
import { createDefaultEffects } from '../engine/animationEngine';

interface EffectsPanelProps {
  layer: StudioLayer | undefined;
  onUpdateEffects: (id: string, patch: Partial<LayerEffects>) => void;
}

const PRESETS: Array<{ label: string; patch: Partial<LayerEffects> }> = [
  { label: 'Original', patch: createDefaultEffects() },
  {
    label: 'Atardecer pastel',
    patch: { brightness: 106, contrast: 104, saturation: 120, hueRotate: -12, glowEnabled: true, glowColor: '#F6B89E', glowBlur: 12 },
  },
  {
    label: 'Luz de luna',
    patch: { brightness: 94, contrast: 112, saturation: 85, hueRotate: 18, glowEnabled: true, glowColor: '#9AC6F0', glowBlur: 14 },
  },
  {
    label: 'Etéreo',
    patch: { brightness: 114, contrast: 92, saturation: 90, blur: 1, glowEnabled: true, glowColor: '#F9D6E5', glowBlur: 18 },
  },
  {
    label: 'Sombra suave',
    patch: { shadowEnabled: true, shadowColor: '#7A658C', shadowBlur: 14, shadowX: 4, shadowY: 8 },
  },
];

export function EffectsPanel({ layer, onUpdateEffects }: EffectsPanelProps) {
  if (!layer) {
    return (
      <div className="p-3 text-xs text-[var(--studio-text-muted)]">
        Selecciona una capa para editar sus efectos.
      </div>
    );
  }

  const fx = layer.effects;

  return (
    <div className="space-y-3 p-3 text-xs select-none">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate font-semibold text-[var(--studio-text)]">
            {layer.name}
          </div>
          <div className="text-[10px] text-[var(--studio-text-muted)]">
            Iluminación, sombras y color
          </div>
        </div>
        <button
          type="button"
          onClick={() => onUpdateEffects(layer.id, createDefaultEffects())}
          className="flex items-center gap-1 rounded border border-[var(--studio-border)] px-2 py-1 text-[10px] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer shrink-0"
          title="Restablecer efectos"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* One-click visual mood presets */}
      <div className="flex flex-wrap gap-1">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => onUpdateEffects(layer.id, p.patch)}
            className="rounded border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2 py-1 text-[10px] font-medium text-[var(--studio-text)] hover:border-[var(--studio-accent)]/60 hover:bg-[var(--studio-accent-soft)] cursor-pointer transition-colors"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Color Correction */}
      <div className="space-y-2 border-t border-[var(--studio-border)] pt-2.5">
        <div className="text-[10px] font-semibold text-[var(--studio-text-muted)]">
          Corrección de color
        </div>
        {(
          [
            ['Brillo', fx.brightness, 20, 200, '%', 'brightness'],
            ['Contraste', fx.contrast, 20, 200, '%', 'contrast'],
            ['Saturación', fx.saturation, 0, 200, '%', 'saturation'],
            ['Tono', fx.hueRotate, -180, 180, '°', 'hueRotate'],
            ['Desenfoque', fx.blur, 0, 18, 'px', 'blur'],
          ] as const
        ).map(([lbl, val, min, max, unit, key]) => (
          <label key={key} className="block space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[var(--studio-text-muted)]">{lbl}</span>
              <span className="font-mono-num text-[var(--studio-text)]">
                {val}
                {unit}
              </span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              value={val}
              onChange={(e) => onUpdateEffects(layer.id, { [key]: Number(e.target.value) })}
              className="studio-range w-full"
            />
          </label>
        ))}
      </div>

      {/* Drop Shadow */}
      <div className="space-y-2 border-t border-[var(--studio-border)] pt-2.5">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 font-semibold text-[11px] cursor-pointer">
            <input
              type="checkbox"
              checked={fx.shadowEnabled}
              onChange={(e) => onUpdateEffects(layer.id, { shadowEnabled: e.target.checked })}
              className="accent-[var(--studio-accent)]"
            />
            <span>Sombra proyectada</span>
          </label>
          <input
            type="color"
            value={fx.shadowColor}
            onChange={(e) => onUpdateEffects(layer.id, { shadowColor: e.target.value })}
            className="h-5 w-7 cursor-pointer rounded border border-[var(--studio-border)] bg-transparent p-0"
          />
        </div>
        {fx.shadowEnabled && (
          <div className="space-y-1.5 pl-1">
            <label className="flex items-center gap-2 text-[10px]">
              <span className="w-12 text-[var(--studio-text-muted)]">Difum.</span>
              <input
                type="range"
                min={0}
                max={36}
                value={fx.shadowBlur}
                onChange={(e) => onUpdateEffects(layer.id, { shadowBlur: Number(e.target.value) })}
                className="studio-range flex-1"
              />
              <span className="w-7 text-right font-mono-num">{fx.shadowBlur}px</span>
            </label>
            <label className="flex items-center gap-2 text-[10px]">
              <span className="w-12 text-[var(--studio-text-muted)]">Despl. X</span>
              <input
                type="range"
                min={-30}
                max={30}
                value={fx.shadowX}
                onChange={(e) => onUpdateEffects(layer.id, { shadowX: Number(e.target.value) })}
                className="studio-range flex-1"
              />
              <span className="w-7 text-right font-mono-num">{fx.shadowX}</span>
            </label>
            <label className="flex items-center gap-2 text-[10px]">
              <span className="w-12 text-[var(--studio-text-muted)]">Despl. Y</span>
              <input
                type="range"
                min={-30}
                max={30}
                value={fx.shadowY}
                onChange={(e) => onUpdateEffects(layer.id, { shadowY: Number(e.target.value) })}
                className="studio-range flex-1"
              />
              <span className="w-7 text-right font-mono-num">{fx.shadowY}</span>
            </label>
          </div>
        )}
      </div>

      {/* Glow */}
      <div className="space-y-2 border-t border-[var(--studio-border)] pt-2.5">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 font-semibold text-[11px] cursor-pointer">
            <input
              type="checkbox"
              checked={fx.glowEnabled}
              onChange={(e) => onUpdateEffects(layer.id, { glowEnabled: e.target.checked })}
              className="accent-[var(--studio-accent)]"
            />
            <span>Resplandor (Glow)</span>
          </label>
          <input
            type="color"
            value={fx.glowColor}
            onChange={(e) => onUpdateEffects(layer.id, { glowColor: e.target.value })}
            className="h-5 w-7 cursor-pointer rounded border border-[var(--studio-border)] bg-transparent p-0"
          />
        </div>
        {fx.glowEnabled && (
          <label className="flex items-center gap-2 text-[10px] pl-1">
            <span className="w-12 text-[var(--studio-text-muted)]">Radio</span>
            <input
              type="range"
              min={2}
              max={42}
              value={fx.glowBlur}
              onChange={(e) => onUpdateEffects(layer.id, { glowBlur: Number(e.target.value) })}
              className="studio-range flex-1"
            />
            <span className="w-7 text-right font-mono-num">{fx.glowBlur}px</span>
          </label>
        )}
      </div>
    </div>
  );
}
