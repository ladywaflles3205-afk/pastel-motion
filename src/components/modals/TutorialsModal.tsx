import { useState } from 'react';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
import { TUTORIALS, type TutorialItem } from '../../themes/tutorials';

interface TutorialsModalProps {
  onClose: () => void;
  onRunAction: (tutorial: TutorialItem) => void;
}

function TutorialDiagram({ kind }: { kind: TutorialItem['diagram'] }) {
  return (
    <svg
      viewBox="0 0 360 120"
      className="h-28 w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-panel-alt)]"
    >
      {kind === 'onion' && (
        <>
          <circle cx="110" cy="66" r="24" fill="#E87A90" fillOpacity="0.24" stroke="#E87A90" strokeDasharray="4 3" />
          <circle cx="180" cy="48" r="26" fill="#F2A3BE" stroke="#6E3B50" strokeWidth="2.5" />
          <circle cx="250" cy="70" r="24" fill="#5FA8D3" fillOpacity="0.24" stroke="#5FA8D3" strokeDasharray="4 3" />
          <text x="110" y="106" textAnchor="middle" fontSize="10" fill="#8C5A68">Previo (-1)</text>
          <text x="180" y="106" textAnchor="middle" fontSize="10" fill="#5B2D40" fontWeight="600">Actual</text>
          <text x="250" y="106" textAnchor="middle" fontSize="10" fill="#3B6E8C">Siguiente (+1)</text>
        </>
      )}
      {kind === 'framebyframe' && (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`translate(${36 + i * 60}, 28)`}>
              <rect width="46" height="46" rx="6" fill="var(--studio-panel)" stroke={i === 2 ? 'var(--studio-accent)' : 'var(--studio-border-strong)'} strokeWidth={i === 2 ? 2 : 1.2} />
              <circle cx="23" cy={30 - Math.sin((i / 4) * Math.PI) * 16} r="7" fill="#E58FA8" />
              <text x="23" y="64" textAnchor="middle" fontSize="9" fill="var(--studio-text-muted)">F{i + 1}</text>
            </g>
          ))}
        </>
      )}
      {kind === 'layers' && (
        <>
          {[
            { y: 20, label: 'Expresión', c: '#F8C6D8' },
            { y: 48, label: 'Color base', c: '#C2E0F7' },
            { y: 76, label: 'Boceto', c: '#DFC6F0' },
          ].map((l) => (
            <g key={l.label}>
              <rect x="70" y={l.y} width="220" height="22" rx="5" fill={l.c} fillOpacity="0.65" stroke="var(--studio-border-strong)" />
              <text x="84" y={l.y + 14} fontSize="10" fill="#27222D" fontWeight="600">{l.label}</text>
            </g>
          ))}
        </>
      )}
      {kind === 'audio' && (
        <>
          <rect x="28" y="34" width="304" height="52" rx="6" fill="var(--studio-accent-soft)" stroke="var(--studio-accent)" strokeOpacity="0.5" />
          {Array.from({ length: 48 }, (_, i) => {
            const h = 8 + Math.abs(Math.sin(i * 0.45) * Math.cos(i * 0.13)) * 32;
            return (
              <rect
                key={i}
                x={38 + i * 6}
                y={60 - h / 2}
                width="3"
                height={h}
                rx="1.5"
                fill="var(--studio-accent)"
              />
            );
          })}
        </>
      )}
      {kind === 'vector' && (
        <>
          <path d="M55 86 C115 14, 245 14, 305 86" fill="none" stroke="#7376CC" strokeWidth="3" />
          <line x1="55" y1="86" x2="115" y2="14" stroke="#E58FA8" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="305" y1="86" x2="245" y2="14" stroke="#E58FA8" strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx="55" cy="86" r="5" fill="#fff" stroke="#7376CC" strokeWidth="2" />
          <circle cx="305" cy="86" r="5" fill="#fff" stroke="#7376CC" strokeWidth="2" />
          <circle cx="115" cy="14" r="3.5" fill="#E58FA8" />
          <circle cx="245" cy="14" r="3.5" fill="#E58FA8" />
        </>
      )}
      {kind !== 'onion' &&
        kind !== 'framebyframe' &&
        kind !== 'layers' &&
        kind !== 'audio' &&
        kind !== 'vector' && (
          <>
            <rect x="44" y="26" width="110" height="68" rx="8" fill="var(--studio-panel)" stroke="var(--studio-accent)" strokeWidth="1.8" />
            <rect x="190" y="34" width="126" height="14" rx="4" fill="var(--studio-accent-soft)" />
            <rect x="190" y="56" width="96" height="10" rx="4" fill="var(--studio-border)" />
            <rect x="190" y="72" width="112" height="10" rx="4" fill="var(--studio-border)" />
            <circle cx="99" cy="60" r="18" fill="var(--studio-accent-soft)" stroke="var(--studio-accent)" strokeWidth="2" />
            <path d="M90 60 L96 66 L108 53" fill="none" stroke="var(--studio-accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
    </svg>
  );
}

export function TutorialsModal({ onClose, onRunAction }: TutorialsModalProps) {
  const [selectedId, setSelectedId] = useState(TUTORIALS[0].id);
  const [completed, setCompleted] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('pms-completed-tutorials') || '[]');
    } catch {
      return [];
    }
  });

  const current = TUTORIALS.find((t) => t.id === selectedId) ?? TUTORIALS[0];

  const toggleComplete = (id: string) => {
    const next = completed.includes(id)
      ? completed.filter((x) => x !== id)
      : [...completed, id];
    setCompleted(next);
    localStorage.setItem('pms-completed-tutorials', JSON.stringify(next));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[var(--studio-border)] bg-[var(--studio-panel)] shadow-2xl text-[var(--studio-text)]">
        <div className="flex items-center justify-between border-b border-[var(--studio-border)] px-5 py-3.5 shrink-0">
          <div>
            <h2 className="text-sm font-semibold">Centro de aprendizaje</h2>
            <p className="text-[11px] text-[var(--studio-text-muted)]">
              14 guías paso a paso · {completed.length} completadas
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-1 min-h-[400px] overflow-hidden">
          {/* Left Tutorial List */}
          <aside className="w-60 sm:w-64 shrink-0 overflow-y-auto studio-scroll border-r border-[var(--studio-border)] bg-[var(--studio-panel-alt)] p-2 space-y-0.5">
            {TUTORIALS.map((t) => {
              const active = t.id === selectedId;
              const done = completed.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                      : 'text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                  }`}
                >
                  <span className="font-mono-num text-[10px] pt-0.5 opacity-65 shrink-0">
                    {String(t.number).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium leading-snug">{t.title}</div>
                    <div className="text-[10px] text-[var(--studio-text-muted)]">
                      {t.category} · {t.duration}
                    </div>
                  </div>
                  {done && <CheckCircle2 className="h-3.5 w-3.5 text-[var(--studio-accent)] shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </aside>

          {/* Right Tutorial Content */}
          <div className="flex-1 overflow-y-auto studio-scroll p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[11px] text-[var(--studio-text-muted)]">
                  Tutorial {current.number} · {current.category} · {current.duration}
                </div>
                <h3 className="mt-1 text-lg font-semibold tracking-tight">
                  {current.title}
                </h3>
                <p className="mt-1 text-xs font-prose text-[var(--studio-text-muted)] leading-relaxed">
                  {current.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleComplete(current.id)}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium shrink-0 cursor-pointer ${
                  completed.includes(current.id)
                    ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                    : 'border-[var(--studio-border)] hover:bg-[var(--studio-hover)]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {completed.includes(current.id) ? 'Completado' : 'Marcar visto'}
              </button>
            </div>

            <TutorialDiagram kind={current.diagram} />

            <div className="space-y-2">
              <div className="text-xs font-semibold">Pasos recomendados</div>
              <ol className="space-y-2 pl-4 list-decimal text-xs font-prose text-[var(--studio-text)] leading-relaxed">
                {current.steps.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>
            </div>

            <div className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-accent-soft)]/50 px-3.5 py-2.5 text-xs font-prose text-[var(--studio-text)]">
              <strong>Consejo:</strong> {current.tip}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  onRunAction(current);
                  onClose();
                }}
                className="flex items-center gap-1.5 rounded-md bg-[var(--studio-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--studio-accent-hover)] cursor-pointer"
              >
                <span>{current.actionLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
