import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  FolderOpen,
  Menu,
  Moon,
  Palette,
  Redo2,
  Save,
  Sun,
  Undo2,
} from 'lucide-react';
import type { ThemeConfig, WorkspaceId } from '../types/studio';
import { WORKSPACE_META } from '../themes/shortcuts';
import { PWAInstallButton } from './PWAWidgets';

interface TopBarProps {
  projectName: string;
  onRenameProject: (name: string) => void;
  workspace: WorkspaceId;
  onChangeWorkspace: (ws: WorkspaceId) => void;
  theme: ThemeConfig;
  onToggleDarkMode: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onOpenProjects: () => void;
  onOpenFilePMS: () => void;
  onDownloadPMS: () => void;
  onOpenExport: () => void;
  onOpenThemeModal: () => void;
  onOpenTutorials: () => void;
  onNewProject: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onClearCel: () => void;
  onFitView: () => void;
  onFlipX: () => void;
  onFlipY: () => void;
  onToggleGrid: () => void;
  onToggleOnion: () => void;
  onAddFrame: () => void;
  onDuplicateFrame: () => void;
  onPlayToggle: () => void;
  onToggleLeftRail: () => void;
  onToggleRightPanel: () => void;
  onToggleTimeline: () => void;
  showRightPanel: boolean;
  showTimeline: boolean;
  dirty: boolean;
  onImportImageLayer: () => void;
}

type MenuKey = 'archivo' | 'editar' | 'lienzo' | 'animacion' | 'ver' | null;

export function TopBar(props: TopBarProps) {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(props.projectName);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftName(props.projectName);
  }, [props.projectName]);

  useEffect(() => {
    if (!openMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', onDocClick);
    return () => window.removeEventListener('mousedown', onDocClick);
  }, [openMenu]);

  const commitName = () => {
    setEditingName(false);
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== props.projectName) {
      props.onRenameProject(trimmed);
    } else {
      setDraftName(props.projectName);
    }
  };

  const renderMenuButton = (key: Exclude<MenuKey, null>, label: string, items: Array<{ label: string; shortcut?: string; action: () => void; divider?: boolean; disabled?: boolean }>) => (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpenMenu(openMenu === key ? null : key)}
        className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          openMenu === key
            ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
            : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)]'
        }`}
      >
        {label}
      </button>
      {openMenu === key && (
        <div className="absolute left-0 top-full mt-1 z-50 min-w-[215px] rounded-lg border border-[var(--studio-border)] bg-[var(--studio-panel)] py-1 shadow-lg">
          {items.map((item, idx) =>
            item.divider ? (
              <div key={idx} className="my-1 border-t border-[var(--studio-border)]" />
            ) : (
              <button
                key={idx}
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  setOpenMenu(null);
                  item.action();
                }}
                className="flex w-full items-center justify-between gap-4 px-3 py-1.5 text-left text-xs text-[var(--studio-text)] hover:bg-[var(--studio-hover)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <span className="whitespace-nowrap">{item.label}</span>
                {item.shortcut && (
                  <span className="font-mono-num text-[10px] text-[var(--studio-text-muted)] shrink-0">
                    {item.shortcut}
                  </span>
                )}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );

  return (
    <header className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-[var(--studio-border)] bg-[var(--studio-panel)] px-2.5 lg:px-3 select-none">
      {/* Left: Brand + Mobile rail toggle + Desktop menus */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={props.onToggleLeftRail}
          className="flex lg:hidden h-8 w-8 items-center justify-center rounded-md text-[var(--studio-text)] hover:bg-[var(--studio-hover)] cursor-pointer shrink-0"
          title="Mostrar u ocultar herramientas"
          aria-label="Herramientas"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <img
            src="/icon.svg"
            alt="Pastel Motion Studio"
            className="h-6 w-6 rounded-md shrink-0"
          />
          <span className="hidden sm:inline text-[13px] font-semibold tracking-tight text-[var(--studio-text)] whitespace-nowrap shrink-0">
            Pastel Motion
          </span>
        </div>

        <span className="hidden md:inline text-[var(--studio-border-strong)]" aria-hidden="true">
          /
        </span>

        {/* Project Name Inline Rename */}
        <div className="hidden md:flex items-center min-w-0">
          {editingName ? (
            <input
              type="text"
              autoFocus
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitName();
                if (e.key === 'Escape') {
                  setDraftName(props.projectName);
                  setEditingName(false);
                }
              }}
              className="w-40 rounded border border-[var(--studio-accent)] bg-[var(--studio-panel-alt)] px-1.5 py-0.5 text-xs text-[var(--studio-text)] outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingName(true)}
              className="max-w-[165px] truncate rounded px-1.5 py-0.5 text-xs font-medium text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
              title="Haz clic para renombrar el proyecto"
            >
              {props.projectName}
              {props.dirty ? ' *' : ''}
            </button>
          )}
        </div>

        {/* Classic PC Studio Menus */}
        <nav ref={menuRef} className="hidden xl:flex items-center gap-0.5 ml-1">
          {renderMenuButton('archivo', 'Archivo', [
            { label: 'Nuevo proyecto…', shortcut: 'Ctrl+N', action: props.onNewProject },
            { label: 'Gestor de proyectos…', shortcut: 'Ctrl+O', action: props.onOpenProjects },
            { label: 'Abrir archivo .pms.json…', action: props.onOpenFilePMS },
            { label: '', action: () => {}, divider: true },
            { label: 'Guardar en el estudio', shortcut: 'Ctrl+S', action: props.onSave },
            { label: 'Descargar copia .pms.json', action: props.onDownloadPMS },
            { label: 'Importar imagen como capa…', action: props.onImportImageLayer },
            { label: '', action: () => {}, divider: true },
            { label: 'Exportar PNG / GIF / WebM…', action: props.onOpenExport },
          ])}
          {renderMenuButton('editar', 'Editar', [
            { label: 'Deshacer', shortcut: 'Ctrl+Z', action: props.onUndo, disabled: !props.canUndo },
            { label: 'Rehacer', shortcut: 'Ctrl+Shift+Z', action: props.onRedo, disabled: !props.canRedo },
            { label: '', action: () => {}, divider: true },
            { label: 'Copiar selección / cel', shortcut: 'Ctrl+C', action: props.onCopy },
            { label: 'Pegar', shortcut: 'Ctrl+V', action: props.onPaste },
            { label: 'Limpiar fotograma activo', action: props.onClearCel },
          ])}
          {renderMenuButton('lienzo', 'Lienzo', [
            { label: 'Ajustar a pantalla', shortcut: '0', action: props.onFitView },
            { label: 'Voltear horizontalmente', action: props.onFlipX },
            { label: 'Voltear verticalmente', action: props.onFlipY },
            { label: 'Mostrar / ocultar cuadrícula', action: props.onToggleGrid },
          ])}
          {renderMenuButton('animacion', 'Animación', [
            { label: 'Reproducir / Pausar', shortcut: 'Enter', action: props.onPlayToggle },
            { label: 'Nuevo fotograma en blanco', action: props.onAddFrame },
            { label: 'Duplicar fotograma actual', action: props.onDuplicateFrame },
            { label: 'Alternar papel cebolla', shortcut: 'O', action: props.onToggleOnion },
          ])}
          {renderMenuButton('ver', 'Ver', [
            { label: 'Panel derecho (Capas / Color)', action: props.onToggleRightPanel },
            { label: 'Línea de tiempo', action: props.onToggleTimeline },
            { label: 'Temas pastel y atajos…', action: props.onOpenThemeModal },
          ])}
        </nav>
      </div>

      {/* Center: Workspace switcher (Desktop & Tablet) */}
      <div className="hidden lg:flex items-center gap-0.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] p-0.5">
        {WORKSPACE_META.map((ws) => {
          const active = props.workspace === ws.id;
          return (
            <button
              key={ws.id}
              type="button"
              onClick={() => props.onChangeWorkspace(ws.id)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[var(--studio-panel)] text-[var(--studio-accent-text)] shadow-xs ring-1 ring-[var(--studio-border)]'
                  : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
              }`}
              title={`${ws.label} — ${ws.description}`}
            >
              {ws.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Right: Core Quick Actions */}
      <div className="flex items-center gap-1 shrink-0">
        <div className="hidden sm:flex items-center gap-0.5 mr-1">
          <button
            type="button"
            onClick={props.onUndo}
            disabled={!props.canUndo}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            title="Deshacer (Ctrl+Z)"
            aria-label="Deshacer"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={props.onRedo}
            disabled={!props.canRedo}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            title="Rehacer (Ctrl+Shift+Z)"
            aria-label="Rehacer"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={props.onOpenProjects}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
          title="Gestor de proyectos (Ctrl+O)"
          aria-label="Proyectos"
        >
          <FolderOpen className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={props.onSave}
          className="flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-[var(--studio-text)] hover:bg-[var(--studio-hover)] cursor-pointer whitespace-nowrap shrink-0"
          title="Guardar proyecto (Ctrl+S)"
        >
          <Save className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Guardar</span>
        </button>

        <button
          type="button"
          onClick={props.onOpenTutorials}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
          title="Centro de aprendizaje y tutoriales"
          aria-label="Tutoriales"
        >
          <BookOpen className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={props.onOpenThemeModal}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
          title="Temas pastel, paneles y atajos"
          aria-label="Temas y personalización"
        >
          <Palette className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={props.onToggleDarkMode}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer"
          title={props.theme.mode === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          aria-label="Alternar modo oscuro"
        >
          {props.theme.mode === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        <PWAInstallButton compact />

        <button
          type="button"
          onClick={props.onOpenExport}
          className="flex h-7 items-center gap-1.5 rounded-md bg-[var(--studio-accent)] px-2.5 text-xs font-semibold text-white hover:bg-[var(--studio-accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-0.5"
          title="Exportar imagen, GIF, secuencia PNG o video"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Exportar</span>
        </button>
      </div>
    </header>
  );
}
