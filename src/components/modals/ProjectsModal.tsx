import { useRef, useState } from 'react';
import { Folder, FolderOpen, Plus, Trash2, Upload, X } from 'lucide-react';
import type { StudioProject } from '../../types/studio';
import { createBlankProject } from '../../engine/animationEngine';
import { parseProjectFile } from '../../engine/storageEngine';

interface ProjectsModalProps {
  projects: StudioProject[];
  activeProjectId: string;
  onClose: () => void;
  onOpenProject: (project: StudioProject) => void;
  onCreateProject: (project: StudioProject) => void;
  onDeleteProject: (id: string) => void;
}

const SIZE_PRESETS = [
  { label: 'HD 1280×720', w: 1280, h: 720 },
  { label: 'Full HD 1920×1080', w: 1920, h: 1080 },
  { label: 'Boceto 960×540', w: 960, h: 540 },
  { label: 'Cuadrado 1080×1080', w: 1080, h: 1080 },
  { label: 'Vertical 1080×1920', w: 1080, h: 1920 },
  { label: 'Chibi 640×640', w: 640, h: 640 },
];

export function ProjectsModal({
  projects,
  activeProjectId,
  onClose,
  onOpenProject,
  onCreateProject,
  onDeleteProject,
}: ProjectsModalProps) {
  const [tab, setTab] = useState<'library' | 'new'>('library');
  const [folderFilter, setFolderFilter] = useState<string>('Todas');
  const [name, setName] = useState('Nueva animación');
  const [folder, setFolder] = useState('Mis animaciones');
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [fps, setFps] = useState<12 | 24 | 30 | 60>(12);
  const [totalFrames, setTotalFrames] = useState(24);
  const [bgColor, setBgColor] = useState('#FFFDF9');
  const [bgTransp, setBgTransp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const folders = [
    'Todas',
    ...Array.from(new Set(projects.map((p) => p.folder || 'Mis animaciones'))),
  ];
  const visibleProjects =
    folderFilter === 'Todas'
      ? projects
      : projects.filter((p) => (p.folder || 'Mis animaciones') === folderFilter);

  const handleCreate = () => {
    const proj = createBlankProject({
      name,
      folder,
      width: Math.max(128, Math.min(4096, width)),
      height: Math.max(128, Math.min(4096, height)),
      fps,
      totalFrames: Math.max(1, Math.min(600, totalFrames)),
      backgroundColor: bgColor,
      backgroundTransparent: bgTransp,
    });
    onCreateProject(proj);
    onClose();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setError(null);
      const proj = await parseProjectFile(file);
      onCreateProject(proj);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo abrir el archivo.');
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[var(--studio-border)] bg-[var(--studio-panel)] shadow-2xl text-[var(--studio-text)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--studio-border)] px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-4">
            <h2 className="text-sm font-semibold">Proyectos</h2>
            <div className="flex items-center gap-1 rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] p-0.5">
              <button
                type="button"
                onClick={() => setTab('library')}
                className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  tab === 'library'
                    ? 'bg-[var(--studio-panel)] text-[var(--studio-accent-text)] shadow-xs'
                    : 'text-[var(--studio-text-muted)]'
                }`}
              >
                Biblioteca
              </button>
              <button
                type="button"
                onClick={() => setTab('new')}
                className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  tab === 'new'
                    ? 'bg-[var(--studio-panel)] text-[var(--studio-accent-text)] shadow-xs'
                    : 'text-[var(--studio-text-muted)]'
                }`}
              >
                Nuevo proyecto
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 rounded-md border border-[var(--studio-border-strong)] bg-[var(--studio-panel-alt)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--studio-hover)] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Abrir .pms.json
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,.pms"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="border-b border-rose-300 bg-rose-50 px-5 py-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        )}

        {/* Body */}
        {tab === 'library' ? (
          <div className="flex flex-1 min-h-[340px] overflow-hidden">
            {/* Folder list */}
            <aside className="hidden sm:block w-44 shrink-0 border-r border-[var(--studio-border)] bg-[var(--studio-panel-alt)] p-3 space-y-1">
              <div className="px-2 pb-1 text-[10px] font-semibold text-[var(--studio-text-muted)]">
                Carpetas
              </div>
              {folders.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFolderFilter(f)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs cursor-pointer ${
                    folderFilter === f
                      ? 'bg-[var(--studio-accent-soft)] font-medium text-[var(--studio-accent-text)]'
                      : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)]'
                  }`}
                >
                  {folderFilter === f ? (
                    <FolderOpen className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Folder className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">{f}</span>
                </button>
              ))}
            </aside>

            {/* Project cards */}
            <div className="flex-1 overflow-y-auto studio-scroll p-4">
              {visibleProjects.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-xs text-[var(--studio-text-muted)]">
                  <p>No hay proyectos guardados en esta carpeta todavía.</p>
                  <button
                    type="button"
                    onClick={() => setTab('new')}
                    className="flex items-center gap-1.5 rounded-md bg-[var(--studio-accent)] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Crear primer proyecto
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {visibleProjects.map((p) => {
                    const isActive = p.id === activeProjectId;
                    return (
                      <div
                        key={p.id}
                        className={`group flex flex-col overflow-hidden rounded-lg border transition-colors ${
                          isActive
                            ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)]/30'
                            : 'border-[var(--studio-border)] bg-[var(--studio-panel-alt)] hover:border-[var(--studio-border-strong)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onOpenProject(p);
                            onClose();
                          }}
                          className="flex flex-1 flex-col text-left cursor-pointer"
                        >
                          <div className="flex h-28 w-full items-center justify-center border-b border-[var(--studio-border)] checkerboard-bg overflow-hidden">
                            {p.thumbnailDataUrl ? (
                              <img
                                src={p.thumbnailDataUrl}
                                alt={p.name}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <span className="font-mono-num text-xs text-[var(--studio-text-muted)]">
                                {p.width} × {p.height}
                              </span>
                            )}
                          </div>
                          <div className="p-3">
                            <div className="truncate text-xs font-semibold text-[var(--studio-text)]">
                              {p.name}
                            </div>
                            <div className="mt-1 font-mono-num text-[10px] text-[var(--studio-text-muted)]">
                              {p.width}×{p.height} · {p.fps} FPS · {p.totalFrames} f · {p.layers.length} capas
                            </div>
                          </div>
                        </button>
                        <div className="flex items-center justify-between border-t border-[var(--studio-border)] px-3 py-1.5 text-[10px] text-[var(--studio-text-muted)]">
                          <span className="truncate">{p.folder || 'Mis animaciones'}</span>
                          <button
                            type="button"
                            disabled={isActive}
                            onClick={() => onDeleteProject(p.id)}
                            className="hover:text-rose-600 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            title={isActive ? 'Proyecto abierto actualmente' : 'Eliminar proyecto'}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-4 overflow-y-auto studio-scroll">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-medium text-[var(--studio-text-muted)]">Nombre</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--studio-accent)]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[var(--studio-text-muted)]">Carpeta</span>
                <input
                  type="text"
                  value={folder}
                  onChange={(e) => setFolder(e.target.value)}
                  className="w-full rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--studio-accent)]"
                />
              </label>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-medium text-[var(--studio-text-muted)]">
                Plantillas de lienzo
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SIZE_PRESETS.map((sp) => (
                  <button
                    key={sp.label}
                    type="button"
                    onClick={() => {
                      setWidth(sp.w);
                      setHeight(sp.h);
                    }}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      width === sp.w && height === sp.h
                        ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                        : 'border-[var(--studio-border)] bg-[var(--studio-panel-alt)] text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[var(--studio-text-muted)]">Ancho (px)</span>
                <input
                  type="number"
                  min={128}
                  max={4096}
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2 py-1.5 font-mono-num text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--studio-text-muted)]">Alto (px)</span>
                <input
                  type="number"
                  min={128}
                  max={4096}
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2 py-1.5 font-mono-num text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--studio-text-muted)]">FPS</span>
                <select
                  value={fps}
                  onChange={(e) => setFps(Number(e.target.value) as 12 | 24 | 30 | 60)}
                  className="w-full rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2 py-1.5 font-mono-num text-xs"
                >
                  <option value={12}>12 FPS</option>
                  <option value={24}>24 FPS</option>
                  <option value={30}>30 FPS</option>
                  <option value={60}>60 FPS</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[var(--studio-text-muted)]">Fotogramas</span>
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={totalFrames}
                  onChange={(e) => setTotalFrames(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2 py-1.5 font-mono-num text-xs"
                />
              </label>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-2">
                <span className="text-[var(--studio-text-muted)]">Color de papel</span>
                <input
                  type="color"
                  disabled={bgTransp}
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-7 w-9 cursor-pointer rounded border border-[var(--studio-border)] bg-transparent p-0 disabled:opacity-35"
                />
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bgTransp}
                  onChange={(e) => setBgTransp(e.target.checked)}
                  className="accent-[var(--studio-accent)]"
                />
                <span>Fondo transparente</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--studio-border)] pt-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[var(--studio-border)] px-3 py-1.5 text-xs hover:bg-[var(--studio-hover)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCreate}
                className="rounded-md bg-[var(--studio-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--studio-accent-hover)] cursor-pointer"
              >
                Crear proyecto
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
