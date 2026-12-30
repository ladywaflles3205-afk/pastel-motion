import { useState } from 'react';
import {
  Box,
  Check,
  Download,
  Layers,
  PenTool,
  Trash2,
} from 'lucide-react';
import type { VectorShape, WorkspaceId } from '../types/studio';
import { vectorShapesToSVG } from '../engine/exportEngine';
import { triggerDownload } from '../engine/storageEngine';

interface WorkspaceSidePanelProps {
  workspace: WorkspaceId;
  canvasWidth: number;
  canvasHeight: number;
  backgroundColor: string;
  vectorDraft: VectorShape | null;
  vectorShapes: VectorShape[];
  onCommitDraft: () => void;
  onDiscardDraft: () => void;
  onDeleteVectorShape: (id: string) => void;
  onRasterizeVectors: () => void;
  onUpdateDraftStyle: (patch: Partial<VectorShape>) => void;
  onActivateVectorTool: () => void;
}

const PSD_CHECKLIST = [
  'Cabeza',
  'Cabello',
  'Ojos',
  'Cejas',
  'Boca',
  'Cuello',
  'Torso',
  'Brazo izquierdo',
  'Brazo derecho',
  'Mano izquierda',
  'Mano derecha',
  'Pierna izquierda',
  'Pierna derecha',
];

export function WorkspaceSidePanel({
  workspace,
  canvasWidth,
  canvasHeight,
  backgroundColor,
  vectorDraft,
  vectorShapes,
  onCommitDraft,
  onDiscardDraft,
  onDeleteVectorShape,
  onRasterizeVectors,
  onUpdateDraftStyle,
  onActivateVectorTool,
}: WorkspaceSidePanelProps) {
  const [checkedParts, setCheckedParts] = useState<string[]>(['Cabeza', 'Torso']);

  const togglePart = (part: string) => {
    setCheckedParts((prev) =>
      prev.includes(part) ? prev.filter((p) => p !== part) : [...prev, part]
    );
  };

  if (workspace === 'vector') {
    return (
      <div className="space-y-3 p-3 text-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-[var(--studio-text)]">
            <PenTool className="h-3.5 w-3.5 text-[var(--studio-accent)]" />
            <span>Trazos Bézier (SVG)</span>
          </div>
          <p className="font-prose text-[11px] leading-relaxed text-[var(--studio-text-muted)]">
            Haz clic sobre el lienzo con la Pluma (P) para añadir nodos. Mantén Shift al arrastrar un nodo para curvar sus tiradores.
          </p>
        </div>

        <button
          type="button"
          onClick={onActivateVectorTool}
          className="w-full rounded-md bg-[var(--studio-accent-soft)] py-1.5 text-[11px] font-semibold text-[var(--studio-accent-text)] hover:opacity-90 cursor-pointer"
        >
          Activar Pluma Bézier (P)
        </button>

        {vectorDraft && (
          <div className="space-y-2 rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] p-2.5">
            <div className="text-[11px] font-medium text-[var(--studio-text)]">
              Trazo activo ({vectorDraft.points.length} nodos)
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-[var(--studio-text-muted)]">Trazo</span>
              <input
                type="color"
                value={vectorDraft.strokeColor}
                onChange={(e) => onUpdateDraftStyle({ strokeColor: e.target.value })}
                className="h-5 w-7 cursor-pointer rounded border border-[var(--studio-border)] bg-transparent p-0"
              />
              <span className="text-[var(--studio-text-muted)]">Grosor</span>
              <input
                type="number"
                min={0}
                max={40}
                value={vectorDraft.strokeWidth}
                onChange={(e) => onUpdateDraftStyle({ strokeWidth: Number(e.target.value) })}
                className="w-12 rounded border border-[var(--studio-border)] bg-[var(--studio-panel)] px-1 py-0.5 font-mono-num text-[11px]"
              />
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={vectorDraft.fillEnabled}
                  onChange={(e) => onUpdateDraftStyle({ fillEnabled: e.target.checked })}
                  className="accent-[var(--studio-accent)]"
                />
                <span>Relleno</span>
              </label>
              <input
                type="color"
                value={vectorDraft.fillColor}
                onChange={(e) => onUpdateDraftStyle({ fillColor: e.target.value })}
                className="h-5 w-7 cursor-pointer rounded border border-[var(--studio-border)] bg-transparent p-0"
              />
            </div>
            <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
              <input
                type="checkbox"
                checked={vectorDraft.closed}
                onChange={(e) => onUpdateDraftStyle({ closed: e.target.checked })}
                className="accent-[var(--studio-accent)]"
              />
              <span>Cerrar curva</span>
            </label>
            <div className="flex gap-1.5 pt-1">
              <button
                type="button"
                onClick={onCommitDraft}
                disabled={vectorDraft.points.length < 2}
                className="flex-1 rounded bg-[var(--studio-accent)] py-1 text-[11px] font-semibold text-white disabled:opacity-40 cursor-pointer"
              >
                Guardar forma
              </button>
              <button
                type="button"
                onClick={onDiscardDraft}
                className="rounded border border-[var(--studio-border)] px-2 py-1 text-[11px] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {vectorShapes.length > 0 && (
          <div className="space-y-1.5 border-t border-[var(--studio-border)] pt-2.5">
            <div className="text-[11px] font-semibold text-[var(--studio-text)]">
              Formas guardadas ({vectorShapes.length})
            </div>
            {vectorShapes.map((s, idx) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2 py-1"
              >
                <span className="text-[11px] text-[var(--studio-text)]">
                  Curva {idx + 1} · {s.points.length} pts
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteVectorShape(s.id)}
                  className="text-[var(--studio-text-muted)] hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            <div className="flex gap-1.5 pt-1">
              <button
                type="button"
                onClick={onRasterizeVectors}
                className="flex-1 rounded border border-[var(--studio-border-strong)] bg-[var(--studio-panel-alt)] py-1.5 text-[11px] font-medium text-[var(--studio-text)] hover:bg-[var(--studio-hover)] cursor-pointer"
              >
                Rasterizar a capa
              </button>
              <button
                type="button"
                onClick={() => {
                  const svg = vectorShapesToSVG(
                    vectorShapes,
                    canvasWidth,
                    canvasHeight,
                    backgroundColor
                  );
                  triggerDownload(new Blob([svg], { type: 'image/svg+xml' }), 'pastel-vector.svg');
                }}
                className="flex items-center justify-center gap-1 rounded bg-[var(--studio-accent)] px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
              >
                <Download className="h-3 w-3" />
                SVG
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (workspace === 'rigging') {
    return (
      <div className="space-y-3 p-3 text-xs">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-[var(--studio-text)]">
              <Layers className="h-3.5 w-3.5 text-[var(--studio-accent)]" />
              Rigging y PSD
            </span>
            <span className="text-[10px] text-[var(--studio-text-muted)]">Fase 3 · Próximo</span>
          </div>
          <p className="font-prose text-[11px] leading-relaxed text-[var(--studio-text-muted)]">
            El importador PSD con lectura de capas, huesos IK/FK y deformación de mallas está planificado para la Fase 3. Usa esta lista para preparar tu personaje desde Photoshop.
          </p>
        </div>

        <div className="space-y-1 border-t border-[var(--studio-border)] pt-2.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--studio-text)] mb-1.5">
            <span>Capas recomendadas</span>
            <span className="font-mono-num text-[10px] text-[var(--studio-text-muted)]">
              {checkedParts.length}/{PSD_CHECKLIST.length}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1">
            {PSD_CHECKLIST.map((part) => {
              const checked = checkedParts.includes(part);
              return (
                <button
                  key={part}
                  type="button"
                  onClick={() => togglePart(part)}
                  className={`flex items-center gap-2 rounded border px-2 py-1 text-left text-[11px] cursor-pointer transition-colors ${
                    checked
                      ? 'border-[var(--studio-accent)]/40 bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                      : 'border-[var(--studio-border)] bg-[var(--studio-panel-alt)] text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                  }`}
                >
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded border border-current shrink-0">
                    {checked && <Check className="h-2.5 w-2.5" />}
                  </span>
                  <span>{part}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (workspace === 'stage3d') {
    return (
      <div className="space-y-3 p-3 text-xs">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-[var(--studio-text)]">
              <Box className="h-3.5 w-3.5 text-[var(--studio-accent)]" />
              Escenarios 3D
            </span>
            <span className="text-[10px] text-[var(--studio-text-muted)]">Fase 4 · Próximo</span>
          </div>
          <p className="font-prose text-[11px] leading-relaxed text-[var(--studio-text-muted)]">
            El visor WebGL interactivo para GLB/GLTF/OBJ y cámaras animadas se incorporará en la Fase 4. Mientras tanto, puedes importar renders PNG como capa de fondo.
          </p>
        </div>

        <div className="space-y-2 border-t border-[var(--studio-border)] pt-2.5 font-prose text-[11px] text-[var(--studio-text-muted)] leading-relaxed">
          <div className="font-semibold text-[var(--studio-text)]">Exportar desde Blender</div>
          <ol className="list-decimal pl-4 space-y-1">
            <li>Aplica escala y rotación (Ctrl + A).</li>
            <li>Exporta como glTF 2.0 (.glb).</li>
            <li>Usa texturas PNG ≤ 2048 px e incluye la cámara.</li>
          </ol>

          <div className="font-semibold text-[var(--studio-text)] pt-1">Exportar desde Prisma3D (Android)</div>
          <ol className="list-decimal pl-4 space-y-1">
            <li>Simplifica la malla (&lt; 40k triángulos).</li>
            <li>Exporta como .GLTF o .OBJ junto a sus texturas.</li>
          </ol>
        </div>
      </div>
    );
  }

  return null;
}
