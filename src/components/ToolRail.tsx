import {
  ArrowLeftRight,
  Brush,
  Circle,
  Eraser,
  Hand,
  Lasso,
  Minus,
  MousePointer2,
  PaintBucket,
  PenTool,
  Pipette,
  Search,
  Square,
  BoxSelect,
} from 'lucide-react';
import type { ToolId } from '../types/studio';

interface ToolRailProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  primaryColor: string;
  secondaryColor: string;
  onSwapColors: () => void;
  onOpenColorTab: () => void;
}

const TOOL_GROUPS: Array<
  Array<{ id: ToolId; label: string; shortcut?: string; icon: typeof Brush }>
> = [
  [
    { id: 'brush', label: 'Pincel', shortcut: 'B', icon: Brush },
    { id: 'eraser', label: 'Borrador', shortcut: 'E', icon: Eraser },
    { id: 'fill', label: 'Relleno', shortcut: 'G', icon: PaintBucket },
    { id: 'eyedropper', label: 'Cuentagotas', shortcut: 'I', icon: Pipette },
  ],
  [
    { id: 'select-rect', label: 'Selección rectangular', shortcut: 'M', icon: BoxSelect },
    { id: 'select-ellipse', label: 'Selección elíptica', icon: Circle },
    { id: 'select-lasso', label: 'Lazo libre', icon: Lasso },
    { id: 'transform', label: 'Mover / Transformar', shortcut: 'V', icon: MousePointer2 },
  ],
  [
    { id: 'shape-line', label: 'Línea recta', icon: Minus },
    { id: 'shape-rect', label: 'Rectángulo', icon: Square },
    { id: 'shape-ellipse', label: 'Elipse / Círculo', icon: Circle },
    { id: 'vector-pen', label: 'Pluma Bézier (SVG)', shortcut: 'P', icon: PenTool },
  ],
  [
    { id: 'hand', label: 'Mano (Mover lienzo)', shortcut: 'H / Espacio', icon: Hand },
    { id: 'zoom', label: 'Zoom', shortcut: 'Z', icon: Search },
  ],
];

export function ToolRail({
  activeTool,
  onSelectTool,
  primaryColor,
  secondaryColor,
  onSwapColors,
  onOpenColorTab,
}: ToolRailProps) {
  return (
    <aside className="flex h-full w-12 shrink-0 flex-col items-center justify-between border-r border-[var(--studio-border)] bg-[var(--studio-panel)] py-2 select-none overflow-y-auto studio-scroll">
      <div className="flex flex-col items-center gap-1">
        {TOOL_GROUPS.map((group, gIdx) => (
          <div key={gIdx} className="flex flex-col items-center gap-1">
            {gIdx > 0 && <div className="my-1 h-px w-6 bg-[var(--studio-border)]" />}
            {group.map((item) => {
              const Icon = item.icon;
              const active = activeTool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTool(item.id)}
                  title={item.shortcut ? `${item.label} (${item.shortcut})` : item.label}
                  aria-label={item.label}
                  aria-pressed={active}
                  className={`flex h-9 w-9 lg:h-8 lg:w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)] ring-1 ring-[var(--studio-accent)]/40'
                      : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)]'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={active ? 2.1 : 1.75} />
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Primary / Secondary Color Swatches */}
      <div className="flex flex-col items-center gap-1.5 pt-2">
        <div className="relative h-9 w-9">
          <button
            type="button"
            onClick={onOpenColorTab}
            title={`Color secundario: ${secondaryColor}`}
            aria-label="Color secundario"
            className="absolute bottom-0 right-0 h-5 w-5 rounded-md border border-[var(--studio-border-strong)] shadow-xs cursor-pointer"
            style={{ backgroundColor: secondaryColor }}
          />
          <button
            type="button"
            onClick={onOpenColorTab}
            title={`Color primario: ${primaryColor}`}
            aria-label="Color primario"
            className="absolute left-0 top-0 h-6 w-6 rounded-md border-2 border-[var(--studio-panel)] ring-1 ring-[var(--studio-border-strong)] shadow-xs cursor-pointer"
            style={{ backgroundColor: primaryColor }}
          />
        </div>
        <button
          type="button"
          onClick={onSwapColors}
          title="Intercambiar colores (X)"
          aria-label="Intercambiar colores"
          className="flex h-6 w-6 items-center justify-center rounded text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
        >
          <ArrowLeftRight className="h-3 w-3" />
        </button>
      </div>
    </aside>
  );
}
