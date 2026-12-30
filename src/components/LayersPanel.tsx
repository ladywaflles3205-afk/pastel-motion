import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Merge,
  Plus,
  RotateCcw,
  Scissors,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { BlendMode, LayerEffects, StudioLayer } from '../types/studio';
import { createDefaultEffects, getCelAtFrame } from '../engine/animationEngine';

interface LayersPanelProps {
  layers: StudioLayer[];
  activeLayerId: string;
  currentFrame: number;
  onSelectLayer: (id: string) => void;
  onAddLayer: () => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onMergeDown: (id: string) => void;
  onMoveLayer: (id: string, dir: 'up' | 'down') => void;
  onUpdateLayer: (id: string, patch: Partial<StudioLayer>) => void;
  onUpdateEffects: (id: string, patch: Partial<LayerEffects>) => void;
  backgroundColor: string;
  backgroundTransparent: boolean;
  onChangeBackground: (color: string, transparent: boolean) => void;
}

const BLEND_MODES: Array<{ value: BlendMode; label: string }> = [
  { value: 'source-over', label: 'Normal' },
  { value: 'multiply', label: 'Multiplicar' },
  { value: 'screen', label: 'Trama' },
  { value: 'overlay', label: 'Superponer' },
  { value: 'darken', label: 'Oscurecer' },
  { value: 'lighten', label: 'Aclarar' },
  { value: 'color-dodge', label: 'Sobreexponer' },
  { value: 'color-burn', label: 'Subexponer' },
  { value: 'soft-light', label: 'Luz suave' },
  { value: 'hard-light', label: 'Luz fuerte' },
  { value: 'difference', label: 'Diferencia' },
];

export function LayersPanel({
  layers,
  activeLayerId,
  currentFrame,
  onSelectLayer,
  onAddLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onMergeDown,
  onMoveLayer,
  onUpdateLayer,
  onUpdateEffects,
  backgroundColor,
  backgroundTransparent,
  onChangeBackground,
}: LayersPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [showEffects, setShowEffects] = useState(false);

  const activeLayer = layers.find((l) => l.id === activeLayerId) ?? layers[0];

  const startRename = (layer: StudioLayer) => {
    setEditingId(layer.id);
    setDraftName(layer.name);
  };

  const commitRename = (id: string) => {
    const trimmed = draftName.trim();
    if (trimmed) onUpdateLayer(id, { name: trimmed });
    setEditingId(null);
  };

  return (
    <div className="flex h-full flex-col text-xs">
      {/* Top actions toolbar */}
      <div className="flex items-center justify-between border-b border-[var(--studio-border)] px-2.5 py-2 shrink-0">
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onAddLayer}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--studio-hover)] text-[var(--studio-text)] cursor-pointer"
            title="Nueva capa"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => activeLayer && onDuplicateLayer(activeLayer.id)}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--studio-hover)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] cursor-pointer"
            title="Duplicar capa"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => activeLayer && onMoveLayer(activeLayer.id, 'up')}
            disabled={layers.findIndex((l) => l.id === activeLayerId) <= 0}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--studio-hover)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            title="Subir capa"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => activeLayer && onMoveLayer(activeLayer.id, 'down')}
            disabled={layers.findIndex((l) => l.id === activeLayerId) >= layers.length - 1}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--studio-hover)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            title="Bajar capa"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => activeLayer && onMergeDown(activeLayer.id)}
            disabled={layers.findIndex((l) => l.id === activeLayerId) >= layers.length - 1}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--studio-hover)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            title="Combinar con la capa inferior"
          >
            <Merge className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setShowEffects(!showEffects)}
            className={`flex h-6 items-center gap-1 rounded px-1.5 text-[10px] font-medium cursor-pointer ${
              showEffects
                ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
            }`}
            title="Efectos de luz, sombra y color"
          >
            <Sparkles className="h-3 w-3" />
            <span>FX</span>
          </button>
          <button
            type="button"
            onClick={() => activeLayer && onDeleteLayer(activeLayer.id)}
            disabled={layers.length <= 1}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-rose-500/10 text-[var(--studio-text-muted)] hover:text-rose-600 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            title="Eliminar capa"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Active Layer Properties */}
      {activeLayer && (
        <div className="space-y-2 border-b border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-3 py-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <select
              value={activeLayer.blendMode}
              onChange={(e) =>
                onUpdateLayer(activeLayer.id, { blendMode: e.target.value as BlendMode })
              }
              className="min-w-0 flex-1 rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel)] px-1.5 py-1 text-[11px] text-[var(--studio-text)] outline-none cursor-pointer"
              title="Modo de fusión"
            >
              {BLEND_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                onUpdateLayer(activeLayer.id, { alphaLock: !activeLayer.alphaLock })
              }
              className={`rounded-md border px-2 py-1 text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                activeLayer.alphaLock
                  ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                  : 'border-[var(--studio-border)] bg-[var(--studio-panel)] text-[var(--studio-text-muted)]'
              }`}
              title="Bloqueo alfa: pinta solo sobre píxeles existentes"
            >
              Alfa
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateLayer(activeLayer.id, { clippingMask: !activeLayer.clippingMask })
              }
              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                activeLayer.clippingMask
                  ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                  : 'border-[var(--studio-border)] bg-[var(--studio-panel)] text-[var(--studio-text-muted)]'
              }`}
              title="Máscara de recorte sobre la capa inferior"
            >
              <Scissors className="h-2.5 w-2.5" />
              Recorte
            </button>
          </div>

          <label className="flex items-center gap-2 text-[11px]">
            <span className="text-[var(--studio-text-muted)]">Opacidad</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(activeLayer.opacity * 100)}
              onChange={(e) =>
                onUpdateLayer(activeLayer.id, { opacity: Number(e.target.value) / 100 })
              }
              className="studio-range flex-1"
            />
            <span className="font-mono-num w-8 text-right text-[10px] text-[var(--studio-text)]">
              {Math.round(activeLayer.opacity * 100)}%
            </span>
          </label>
        </div>
      )}

      {/* Expandable Non-destructive Effects Editor */}
      {showEffects && activeLayer && (
        <div className="space-y-2 border-b border-[var(--studio-border)] bg-[var(--studio-panel)] px-3 py-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--studio-text)]">
              Efectos de capa
            </span>
            <button
              type="button"
              onClick={() => onUpdateEffects(activeLayer.id, createDefaultEffects())}
              className="flex items-center gap-1 text-[10px] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] cursor-pointer"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Restablecer
            </button>
          </div>

          {(
            [
              ['Brillo', activeLayer.effects.brightness, 20, 200, '%', 'brightness'],
              ['Contraste', activeLayer.effects.contrast, 20, 200, '%', 'contrast'],
              ['Saturación', activeLayer.effects.saturation, 0, 200, '%', 'saturation'],
              ['Tono', activeLayer.effects.hueRotate, -180, 180, '°', 'hueRotate'],
              ['Desenfoque', activeLayer.effects.blur, 0, 16, 'px', 'blur'],
            ] as const
          ).map(([lbl, val, min, max, unit, key]) => (
            <label key={key} className="flex items-center gap-2 text-[10px]">
              <span className="w-16 text-[var(--studio-text-muted)]">{lbl}</span>
              <input
                type="range"
                min={min}
                max={max}
                value={val}
                onChange={(e) =>
                  onUpdateEffects(activeLayer.id, { [key]: Number(e.target.value) })
                }
                className="studio-range flex-1"
              />
              <span className="font-mono-num w-9 text-right text-[var(--studio-text)]">
                {val}
                {unit}
              </span>
            </label>
          ))}

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-1.5 text-[10px] cursor-pointer">
              <input
                type="checkbox"
                checked={activeLayer.effects.shadowEnabled}
                onChange={(e) =>
                  onUpdateEffects(activeLayer.id, { shadowEnabled: e.target.checked })
                }
                className="accent-[var(--studio-accent)]"
              />
              <span>Sombra</span>
            </label>
            <input
              type="color"
              value={activeLayer.effects.shadowColor}
              onChange={(e) =>
                onUpdateEffects(activeLayer.id, { shadowColor: e.target.value })
              }
              className="h-5 w-7 cursor-pointer rounded border border-[var(--studio-border)] bg-transparent p-0"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-[10px] cursor-pointer">
              <input
                type="checkbox"
                checked={activeLayer.effects.glowEnabled}
                onChange={(e) =>
                  onUpdateEffects(activeLayer.id, { glowEnabled: e.target.checked })
                }
                className="accent-[var(--studio-accent)]"
              />
              <span>Resplandor (Glow)</span>
            </label>
            <input
              type="color"
              value={activeLayer.effects.glowColor}
              onChange={(e) =>
                onUpdateEffects(activeLayer.id, { glowColor: e.target.value })
              }
              className="h-5 w-7 cursor-pointer rounded border border-[var(--studio-border)] bg-transparent p-0"
            />
          </div>
        </div>
      )}

      {/* Layer Stack */}
      <div className="flex-1 overflow-y-auto studio-scroll p-2 space-y-1">
        {layers.map((layer) => {
          const active = layer.id === activeLayerId;
          const cel = getCelAtFrame(layer, currentFrame);
          return (
            <div
              key={layer.id}
              onClick={() => onSelectLayer(layer.id)}
              className={`flex items-center gap-2 rounded-md border px-2 py-1.5 transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--studio-accent)]/60 bg-[var(--studio-accent-soft)]'
                  : 'border-transparent hover:bg-[var(--studio-hover)]'
              }`}
            >
              {/* Thumbnail */}
              <div className="h-8 w-11 shrink-0 overflow-hidden rounded border border-[var(--studio-border-strong)] checkerboard-bg">
                {cel?.imageData && (
                  <img
                    src={cel.imageData}
                    alt={layer.name}
                    className="h-full w-full object-contain"
                  />
                )}
              </div>

              {/* Layer Name + Meta */}
              <div className="min-w-0 flex-1">
                {editingId === layer.id ? (
                  <input
                    type="text"
                    autoFocus
                    value={draftName}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={() => commitRename(layer.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(layer.id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    className="w-full rounded border border-[var(--studio-accent)] bg-[var(--studio-panel)] px-1 py-0.5 text-[11px] outline-none"
                  />
                ) : (
                  <div
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      startRename(layer);
                    }}
                    className={`truncate text-[11px] font-medium ${
                      active ? 'text-[var(--studio-accent-text)]' : 'text-[var(--studio-text)]'
                    }`}
                  >
                    {layer.clippingMask ? '↳ ' : ''}
                    {layer.name}
                  </div>
                )}
                <div className="text-[10px] text-[var(--studio-text-muted)] font-mono-num">
                  {Math.round(layer.opacity * 100)}%
                  {layer.alphaLock ? ' · Alfa' : ''}
                  {layer.effects.glowEnabled || layer.effects.shadowEnabled || layer.effects.blur > 0
                    ? ' · FX'
                    : ''}
                </div>
              </div>

              {/* Visibility & Lock buttons */}
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateLayer(layer.id, { visible: !layer.visible });
                  }}
                  className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/10 text-[var(--studio-text-muted)] cursor-pointer"
                  title={layer.visible ? 'Ocultar capa' : 'Mostrar capa'}
                >
                  {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 opacity-45" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateLayer(layer.id, { locked: !layer.locked });
                  }}
                  className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/10 text-[var(--studio-text-muted)] cursor-pointer"
                  title={layer.locked ? 'Desbloquear capa' : 'Bloquear capa'}
                >
                  {layer.locked ? <Lock className="h-3 w-3 text-[var(--studio-accent)]" /> : <Unlock className="h-3 w-3 opacity-45" />}
                </button>
              </div>
            </div>
          );
        })}

        {/* Canvas Paper Background row (independent from UI theme!) */}
        <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2.5 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <input
              type="color"
              disabled={backgroundTransparent}
              value={backgroundColor}
              onChange={(e) => onChangeBackground(e.target.value, false)}
              className="h-6 w-6 shrink-0 cursor-pointer rounded border border-[var(--studio-border-strong)] bg-transparent p-0 disabled:opacity-35"
              title="Color del papel / fondo del lienzo"
            />
            <span className="truncate text-[11px] font-medium text-[var(--studio-text)]">
              Fondo del lienzo
            </span>
          </div>
          <label className="flex items-center gap-1 text-[10px] text-[var(--studio-text-muted)] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={backgroundTransparent}
              onChange={(e) => onChangeBackground(backgroundColor, e.target.checked)}
              className="accent-[var(--studio-accent)]"
            />
            Transp.
          </label>
        </div>
      </div>
    </div>
  );
}
