import { Redo2, RotateCcw, Undo2 } from 'lucide-react';
import type { HistoryEntry } from '../types/studio';

interface HistoryPanelProps {
  history: HistoryEntry[];
  redoStack: HistoryEntry[];
  onUndo: () => void;
  onRedo: () => void;
  onJumpToIndex: (targetCount: number) => void;
}

export function HistoryPanel({
  history,
  redoStack,
  onUndo,
  onRedo,
  onJumpToIndex,
}: HistoryPanelProps) {
  const totalEntries = history.length + redoStack.length;

  return (
    <div className="flex flex-col gap-2 p-2.5 text-xs">
      <div className="flex items-center justify-between gap-1">
        <span className="text-[11px] font-semibold text-[var(--studio-text)]">
          Historial ({history.length})
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={history.length === 0}
            onClick={onUndo}
            className="flex h-6 w-6 items-center justify-center rounded border border-[var(--studio-border)] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            title="Deshacer (Ctrl+Z)"
          >
            <Undo2 className="h-3 w-3" />
          </button>
          <button
            type="button"
            disabled={redoStack.length === 0}
            onClick={onRedo}
            className="flex h-6 w-6 items-center justify-center rounded border border-[var(--studio-border)] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            title="Rehacer (Ctrl+Shift+Z)"
          >
            <Redo2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="space-y-0.5 max-h-[260px] overflow-y-auto studio-scroll">
        <button
          type="button"
          onClick={() => onJumpToIndex(0)}
          className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11px] cursor-pointer ${
            history.length === 0
              ? 'bg-[var(--studio-accent-soft)] font-semibold text-[var(--studio-accent-text)]'
              : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
          }`}
        >
          <RotateCcw className="h-3 w-3 shrink-0" />
          <span>Estado inicial</span>
        </button>

        {history.map((entry, idx) => {
          const isCurrent = idx === history.length - 1;
          return (
            <button
              key={`h-${idx}-${entry.startFrame}`}
              type="button"
              onClick={() => onJumpToIndex(idx + 1)}
              className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[11px] cursor-pointer transition-colors ${
                isCurrent
                  ? 'bg-[var(--studio-accent-soft)] font-semibold text-[var(--studio-accent-text)]'
                  : 'text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
              }`}
            >
              <span className="truncate">{entry.label}</span>
              <span className="font-mono-num text-[9px] opacity-65 shrink-0">
                F{entry.startFrame}
              </span>
            </button>
          );
        })}

        {[...redoStack].reverse().map((entry, idx) => (
          <button
            key={`r-${idx}-${entry.startFrame}`}
            type="button"
            onClick={() => onJumpToIndex(history.length + idx + 1)}
            className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[11px] text-[var(--studio-text-muted)] opacity-55 hover:opacity-100 hover:bg-[var(--studio-hover)] cursor-pointer"
          >
            <span className="truncate">{entry.label}</span>
            <span className="font-mono-num text-[9px] shrink-0">F{entry.startFrame}</span>
          </button>
        ))}

        {totalEntries === 0 && (
          <p className="px-2 py-3 text-[11px] text-[var(--studio-text-muted)] font-prose leading-relaxed">
            Cada trazo, relleno o transformación en el lienzo aparecerá aquí para poder volver atrás con un clic.
          </p>
        )}
      </div>
    </div>
  );
}
