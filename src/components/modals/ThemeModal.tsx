import { useState } from 'react';
import { Moon, RotateCcw, Sun, X } from 'lucide-react';
import type {
  PanelVisibility,
  ShortcutAction,
  ThemeConfig,
} from '../../types/studio';
import { THEME_PRESETS } from '../../themes/themes';
import { DEFAULT_SHORTCUTS, SHORTCUT_LABELS } from '../../themes/shortcuts';

interface ThemeModalProps {
  theme: ThemeConfig;
  onChangeTheme: (patch: Partial<ThemeConfig>) => void;
  panels: PanelVisibility;
  onChangePanels: (patch: Partial<PanelVisibility>) => void;
  shortcuts: Record<ShortcutAction, string>;
  onChangeShortcut: (action: ShortcutAction, combo: string) => void;
  onResetShortcuts: () => void;
  onClose: () => void;
}

export function ThemeModal({
  theme,
  onChangeTheme,
  panels,
  onChangePanels,
  shortcuts,
  onChangeShortcut,
  onResetShortcuts,
  onClose,
}: ThemeModalProps) {
  const [tab, setTab] = useState<'temas' | 'paneles' | 'atajos'>('temas');
  const [recordingAction, setRecordingAction] = useState<ShortcutAction | null>(null);

  const handleKeyCapture = (e: React.KeyboardEvent, action: ShortcutAction) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      setRecordingAction(null);
      return;
    }
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
    const parts: string[] = [];
    if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
    if (e.shiftKey) parts.push('Shift');
    if (e.altKey) parts.push('Alt');
    const keyName = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    parts.push(keyName);
    onChangeShortcut(action, parts.join('+'));
    setRecordingAction(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--studio-border)] bg-[var(--studio-panel)] shadow-2xl text-[var(--studio-text)]">
        <div className="flex items-center justify-between border-b border-[var(--studio-border)] px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-4">
            <h2 className="text-sm font-semibold">Personalización</h2>
            <div className="flex items-center gap-1 rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] p-0.5">
              {(
                [
                  ['temas', 'Temas pastel'],
                  ['paneles', 'Paneles'],
                  ['atajos', 'Atajos'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    tab === id
                      ? 'bg-[var(--studio-panel)] text-[var(--studio-accent-text)] shadow-xs'
                      : 'text-[var(--studio-text-muted)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-5 text-xs space-y-5">
          {tab === 'temas' && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold">Modo de apariencia</div>
                  <div className="text-[11px] text-[var(--studio-text-muted)]">
                    Los colores de la interfaz nunca afectan el color del lienzo de dibujo.
                  </div>
                </div>
                <div className="flex items-center gap-1 rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] p-0.5">
                  <button
                    type="button"
                    onClick={() => onChangeTheme({ mode: 'light' })}
                    className={`flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium cursor-pointer ${
                      theme.mode === 'light'
                        ? 'bg-[var(--studio-panel)] text-[var(--studio-text)] shadow-xs'
                        : 'text-[var(--studio-text-muted)]'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    Claro
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTheme({ mode: 'dark' })}
                    className={`flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium cursor-pointer ${
                      theme.mode === 'dark'
                        ? 'bg-[var(--studio-panel)] text-[var(--studio-text)] shadow-xs'
                        : 'text-[var(--studio-text-muted)]'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    Oscuro
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-2 font-semibold">Paletas pastel del estudio</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {THEME_PRESETS.map((p) => {
                    const active = theme.preset === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onChangeTheme({ preset: p.id })}
                        className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)]'
                            : 'border-[var(--studio-border)] bg-[var(--studio-panel-alt)] hover:bg-[var(--studio-hover)]'
                        }`}
                      >
                        <span
                          className="h-5 w-5 shrink-0 rounded-full border border-black/10"
                          style={{ backgroundColor: p.swatch }}
                        />
                        <span className="text-[11px] font-medium truncate">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[var(--studio-border)] pt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Combinación personalizada</span>
                  <button
                    type="button"
                    onClick={() => onChangeTheme({ preset: 'custom' })}
                    className={`rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      theme.preset === 'custom'
                        ? 'bg-[var(--studio-accent)] text-white'
                        : 'border border-[var(--studio-border)] bg-[var(--studio-panel-alt)]'
                    }`}
                  >
                    Usar personalizado
                  </button>
                </div>
                <div className="flex flex-wrap gap-5">
                  <label className="flex items-center gap-2">
                    <input
                      type="color"
                      value={theme.customAccent}
                      onChange={(e) =>
                        onChangeTheme({ preset: 'custom', customAccent: e.target.value })
                      }
                      className="h-7 w-9 cursor-pointer rounded border border-[var(--studio-border)] bg-transparent p-0"
                    />
                    <span className="text-[11px] text-[var(--studio-text-muted)]">
                      Color de acento
                    </span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="color"
                      value={theme.customSoft}
                      onChange={(e) =>
                        onChangeTheme({ preset: 'custom', customSoft: e.target.value })
                      }
                      className="h-7 w-9 cursor-pointer rounded border border-[var(--studio-border)] bg-transparent p-0"
                    />
                    <span className="text-[11px] text-[var(--studio-text-muted)]">
                      Superficie suave
                    </span>
                  </label>
                </div>
              </div>
            </>
          )}

          {tab === 'paneles' && (
            <div className="space-y-3">
              <p className="text-[11px] text-[var(--studio-text-muted)] font-prose">
                Muestra u oculta paneles del estudio. También puedes arrastrar los bordes del panel derecho y la línea de tiempo para ajustar su tamaño.
              </p>
              {(
                [
                  ['leftRail', 'Barra lateral de herramientas (izquierda)'],
                  ['toolOptions', 'Barra contextual de opciones (superior)'],
                  ['rightPanel', 'Inspector derecho (Color, Pinceles, Capas)'],
                  ['timeline', 'Línea de tiempo de animación (inferior)'],
                ] as Array<[keyof PanelVisibility, string]>
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between rounded-lg border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-3.5 py-2.5 cursor-pointer"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={panels[key]}
                    onChange={(e) => onChangePanels({ [key]: e.target.checked })}
                    className="accent-[var(--studio-accent)] h-4 w-4"
                  />
                </label>
              ))}
            </div>
          )}

          {tab === 'atajos' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-[var(--studio-text-muted)]">
                  Haz clic en un atajo y presiona la nueva combinación de teclas.
                </p>
                <button
                  type="button"
                  onClick={onResetShortcuts}
                  className="flex items-center gap-1 rounded border border-[var(--studio-border)] px-2 py-1 text-[11px] hover:bg-[var(--studio-hover)] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {(Object.keys(DEFAULT_SHORTCUTS) as ShortcutAction[]).map((action) => {
                  const isRec = recordingAction === action;
                  return (
                    <div
                      key={action}
                      className="flex items-center justify-between rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2.5 py-1.5"
                    >
                      <span className="truncate pr-2 text-[11px]">
                        {SHORTCUT_LABELS[action]}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRecordingAction(isRec ? null : action)}
                        onKeyDown={(e) => isRec && handleKeyCapture(e, action)}
                        className={`rounded border px-2 py-0.5 font-mono-num text-[10px] shrink-0 cursor-pointer ${
                          isRec
                            ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-white'
                            : 'border-[var(--studio-border-strong)] bg-[var(--studio-panel)] text-[var(--studio-text)]'
                        }`}
                      >
                        {isRec ? 'Pulsa…' : shortcuts[action]}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
