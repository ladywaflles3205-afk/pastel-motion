import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Brush,
  Film,
  History,
  Layers,
  Maximize2,
  Minimize2,
  Palette,
  PanelLeft,
  PanelRight,
  Plus,
  Ruler,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AudioTrack,
  BrushPreset,
  CanvasViewState,
  ColorPalette,
  HistoryEntry,
  LayerEffects,
  OnionSkinSettings,
  PanelVisibility,
  SelectionState,
  ShapeFillMode,
  ShortcutAction,
  StudioLayer,
  StudioProject,
  SymmetryMode,
  ThemeConfig,
  ToolId,
  VectorShape,
  WorkspaceId,
} from './types/studio';
import { DEFAULT_BRUSHES } from './themes/brushes';
import { PRESET_PALETTES } from './themes/palettes';
import { DEFAULT_SHORTCUTS, WORKSPACE_META } from './themes/shortcuts';
import { applyThemeToDocument } from './themes/themes';
import type { TutorialItem } from './themes/tutorials';
import {
  createBlankLayer,
  createDefaultEffects,
  createDefaultOnionSkin,
  createStarterProject,
  getCelAtFrame,
} from './engine/animationEngine';
import { audioEngine } from './engine/audioEngine';
import { uid } from './engine/drawingEngine';
import { renderProjectFrame } from './engine/exportEngine';
import {
  deleteProjectFromDB,
  downloadProjectFile,
  listProjectsFromDB,
  loadAutosave,
  parseProjectFile,
  saveAutosave,
  saveProjectToDB,
} from './engine/storageEngine';
import { TopBar } from './components/TopBar';
import { ToolOptionsBar } from './components/ToolOptionsBar';
import { ToolRail } from './components/ToolRail';
import { CanvasViewport } from './components/CanvasViewport';
import { ColorPanel } from './components/ColorPanel';
import { BrushPanel } from './components/BrushPanel';
import { LayersPanel } from './components/LayersPanel';
import { TimelinePanel } from './components/TimelinePanel';
import { WorkspaceSidePanel } from './components/WorkspaceSidePanel';
import { NavigatorPanel } from './components/NavigatorPanel';
import { SubToolPanel } from './components/SubToolPanel';
import { HistoryPanel } from './components/HistoryPanel';
import { EffectsPanel } from './components/EffectsPanel';
import { StatusBar } from './components/StatusBar';
import { OfflineIndicator } from './components/PWAWidgets';
import { ProjectsModal } from './components/modals/ProjectsModal';
import { ExportModal } from './components/modals/ExportModal';
import { ThemeModal } from './components/modals/ThemeModal';
import { TutorialsModal } from './components/modals/TutorialsModal';

type RightTab = 'color' | 'brushes' | 'history' | 'layers' | 'effects' | 'workspace';
type RightTopTab = 'color' | 'brushes' | 'history';
type RightBottomTab = 'layers' | 'effects' | 'workspace';

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Persisted UI preferences
  const [theme, setTheme] = useState<ThemeConfig>(() =>
    readJSON<ThemeConfig>('pms-theme', {
      mode: 'light',
      preset: 'rosa',
      customAccent: '#DC7495',
      customSoft: '#FDEEF3',
    })
  );
  const [shortcuts, setShortcuts] = useState<Record<ShortcutAction, string>>(() => ({
    ...DEFAULT_SHORTCUTS,
    ...readJSON<Partial<Record<ShortcutAction, string>>>('pms-shortcuts', {}),
  }));
  const [panels, setPanels] = useState<PanelVisibility>(() =>
    readJSON<PanelVisibility>('pms-panels', {
      leftRail: true,
      rightPanel: true,
      timeline: true,
      toolOptions: true,
    })
  );
  const [rightWidth, setRightWidth] = useState<number>(() =>
    readJSON<number>('pms-right-width', 286)
  );
  const [timelineHeight, setTimelineHeight] = useState<number>(() =>
    readJSON<number>('pms-timeline-height', 236)
  );
  const [showLeftDock, setShowLeftDock] = useState<boolean>(() =>
    readJSON<boolean>('pms-show-left-dock', true)
  );
  const [showRulers, setShowRulers] = useState<boolean>(() =>
    readJSON<boolean>('pms-show-rulers', true)
  );
  const [rightSplitPct, setRightSplitPct] = useState<number>(() =>
    readJSON<number>('pms-right-split', 47)
  );
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [customBrushes, setCustomBrushes] = useState<BrushPreset[]>(() =>
    readJSON<BrushPreset[]>('pms-custom-brushes', [])
  );
  const [customPalettes, setCustomPalettes] = useState<ColorPalette[]>(() =>
    readJSON<ColorPalette[]>('pms-custom-palettes', [])
  );
  const [favoriteColors, setFavoriteColors] = useState<string[]>(() =>
    readJSON<string[]>('pms-fav-colors', ['#E58FA8', '#B590D6', '#7BB5DF', '#72C2A1', '#4D4254'])
  );
  const [recentColors, setRecentColors] = useState<string[]>(() =>
    readJSON<string[]>('pms-recent-colors', ['#6E3B50', '#E58FA8', '#F2A3BE', '#9294DC', '#7BB5DF'])
  );

  // Project state
  const [projects, setProjects] = useState<StudioProject[]>([]);
  const [project, setProject] = useState<StudioProject>(() => createStarterProject());
  const [activeLayerId, setActiveLayerId] = useState<string>('layer-ball');
  const [currentFrame, setCurrentFrame] = useState<number>(1);
  const [dirty, setDirty] = useState<boolean>(false);

  // Workspace & tool state
  const [workspace, setWorkspace] = useState<WorkspaceId>('animation');
  const [rightTab, setRightTab] = useState<RightTab>('layers');
  const [rightTopTab, setRightTopTab] = useState<RightTopTab>('color');
  const [rightBottomTab, setRightBottomTab] = useState<RightBottomTab>('layers');
  const [tool, setTool] = useState<ToolId>('brush');
  const [brushOverrides, setBrushOverrides] = useState<Record<string, Partial<BrushPreset>>>({});
  const [activeBrushId, setActiveBrushId] = useState<string>('brush-pen');
  const [primaryColor, setPrimaryColor] = useState<string>('#6E3B50');
  const [secondaryColor, setSecondaryColor] = useState<string>('#FDEEF3');
  const [fillTolerance, setFillTolerance] = useState<number>(28);
  const [shapeFillMode, setShapeFillMode] = useState<ShapeFillMode>('stroke');
  const [symmetry, setSymmetry] = useState<SymmetryMode>('none');
  const [onionSkin, setOnionSkin] = useState<OnionSkinSettings>(() =>
    createDefaultOnionSkin()
  );
  const [view, setView] = useState<CanvasViewState>({
    zoom: 0.72,
    panX: 0,
    panY: 0,
    rotation: 0,
    flipX: false,
    flipY: false,
    showGrid: false,
    gridSize: 48,
  });
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [spaceHeld, setSpaceHeld] = useState(false);

  // Vector overlay state (Fase 2 live mini-editor)
  const [vectorShapes, setVectorShapes] = useState<VectorShape[]>([]);
  const [vectorDraft, setVectorDraft] = useState<VectorShape | null>(null);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [pointerMetrics, setPointerMetrics] = useState({ x: 0, y: 0, pressure: 0 });
  const [navVersion, setNavVersion] = useState(0);

  // Undo / Redo & clipboard
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [redoStack, setRedoStack] = useState<HistoryEntry[]>([]);
  const clipboardRef = useRef<string>('');

  // Modals & toast
  const [modal, setModal] = useState<'projects' | 'export' | 'theme' | 'tutorials' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [recoveryCandidate, setRecoveryCandidate] = useState<StudioProject | null>(null);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);

  const canvasAPIRef = useRef<{
    getActiveCelData: () => string;
    commitSelection: () => void;
    clearSelection: () => void;
    rasterizeVectors: (shapes: VectorShape[]) => void;
  } | null>(null);
  const pmsFileInputRef = useRef<HTMLInputElement>(null);
  const imgLayerInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const currentFrameRef = useRef<number>(currentFrame);
  const historyRef = useRef<HistoryEntry[]>(history);
  const redoRef = useRef<HistoryEntry[]>(redoStack);
  currentFrameRef.current = currentFrame;
  historyRef.current = history;
  redoRef.current = redoStack;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Apply pastel theme + dark/light mode to root document
  useEffect(() => {
    applyThemeToDocument(theme);
    localStorage.setItem('pms-theme', JSON.stringify(theme));
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('pms-shortcuts', JSON.stringify(shortcuts));
  }, [shortcuts]);

  useEffect(() => {
    localStorage.setItem('pms-panels', JSON.stringify(panels));
  }, [panels]);

  useEffect(() => {
    localStorage.setItem('pms-custom-brushes', JSON.stringify(customBrushes));
  }, [customBrushes]);

  useEffect(() => {
    localStorage.setItem('pms-custom-palettes', JSON.stringify(customPalettes));
  }, [customPalettes]);

  useEffect(() => {
    localStorage.setItem('pms-fav-colors', JSON.stringify(favoriteColors));
  }, [favoriteColors]);

  useEffect(() => {
    localStorage.setItem('pms-recent-colors', JSON.stringify(recentColors));
  }, [recentColors]);

  useEffect(() => {
    localStorage.setItem('pms-right-width', JSON.stringify(rightWidth));
  }, [rightWidth]);

  useEffect(() => {
    localStorage.setItem('pms-timeline-height', JSON.stringify(timelineHeight));
  }, [timelineHeight]);

  useEffect(() => {
    localStorage.setItem('pms-show-left-dock', JSON.stringify(showLeftDock));
  }, [showLeftDock]);

  useEffect(() => {
    localStorage.setItem('pms-show-rulers', JSON.stringify(showRulers));
  }, [showRulers]);

  useEffect(() => {
    localStorage.setItem('pms-right-split', JSON.stringify(rightSplitPct));
  }, [rightSplitPct]);

  // Initial load from IndexedDB + autosave check
  useEffect(() => {
    let mounted = true;
    (async () => {
      const savedList = await listProjectsFromDB();
      if (!mounted) return;
      if (savedList.length > 0) {
        setProjects(savedList);
        const latest = savedList[0];
        setProject(latest);
        setActiveLayerId(latest.layers[0]?.id ?? '');
        setCurrentFrame(latest.startFrame || 1);

        const auto = await loadAutosave();
        if (
          mounted &&
          auto &&
          auto.project &&
          auto.project.id === latest.id &&
          auto.savedAt > (latest.updatedAt || 0) + 15000
        ) {
          setRecoveryCandidate(auto.project);
        }
      } else {
        const starter = createStarterProject();
        await saveProjectToDB(starter);
        if (!mounted) return;
        setProjects([starter]);
        setProject(starter);
        setActiveLayerId('layer-ball');
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Periodic autosave to IndexedDB every 20 seconds when dirty
  useEffect(() => {
    if (!dirty) return;
    const id = window.setInterval(() => {
      void saveAutosave(project);
    }, 20000);
    return () => window.clearInterval(id);
  }, [dirty, project]);

  // Compute responsive initial zoom to fit nicely inside viewport
  const fitCanvasToScreen = useCallback(() => {
    const isDesktop = window.innerWidth >= 1024;
    const isWide = window.innerWidth >= 1280;
    const leftDockW = isWide && showLeftDock && !focusMode ? 210 : 0;
    const rightDockW = isDesktop && panels.rightPanel && !focusMode ? rightWidth : 0;
    const availW = Math.max(240, window.innerWidth - leftDockW - rightDockW - 92);
    const availH = Math.max(
      200,
      window.innerHeight - (panels.timeline && !focusMode ? timelineHeight + 178 : 178)
    );
    const z = Math.max(
      0.2,
      Math.min(2, Math.min(availW / project.width, availH / project.height) * 0.88)
    );
    setView((v) => ({ ...v, zoom: z, panX: 0, panY: 0, rotation: 0 }));
  }, [project.width, project.height, panels.timeline, panels.rightPanel, rightWidth, timelineHeight, showLeftDock, focusMode]);

  // Auto-fit when opening a project of a different resolution
  useEffect(() => {
    fitCanvasToScreen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  // Animation playback loop + Web Audio API sync
  useEffect(() => {
    if (!isPlaying) {
      audioEngine.stop();
      return;
    }
    void audioEngine.startSyncedPlayback(
      project.audioTracks,
      currentFrameRef.current,
      project.fps,
      playbackSpeed
    );

    let rafId = 0;
    let lastTime = performance.now();
    const intervalMs = 1000 / Math.max(1, project.fps * playbackSpeed);
    let acc = 0;

    const tick = (now: number) => {
      acc += now - lastTime;
      lastTime = now;
      if (acc >= intervalMs) {
        acc %= intervalMs;
        const next = currentFrameRef.current + 1;
        if (next > project.endFrame) {
          if (loop) {
            currentFrameRef.current = project.startFrame;
            setCurrentFrame(project.startFrame);
            void audioEngine.startSyncedPlayback(
              project.audioTracks,
              project.startFrame,
              project.fps,
              playbackSpeed
            );
          } else {
            currentFrameRef.current = project.endFrame;
            setCurrentFrame(project.endFrame);
            setIsPlaying(false);
            return;
          }
        } else {
          currentFrameRef.current = next;
          setCurrentFrame(next);
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      audioEngine.stop();
    };
  }, [isPlaying, project.fps, playbackSpeed, project.startFrame, project.endFrame, loop, project.audioTracks]);

  const allBrushes = useMemo(
    () => [...DEFAULT_BRUSHES, ...customBrushes],
    [customBrushes]
  );

  const activeBrush = useMemo<BrushPreset>(() => {
    const base = allBrushes.find((b) => b.id === activeBrushId) ?? DEFAULT_BRUSHES[1];
    return { ...base, ...(brushOverrides[base.id] ?? {}) };
  }, [allBrushes, activeBrushId, brushOverrides]);

  const allPalettes = useMemo(
    () => [...PRESET_PALETTES, ...customPalettes],
    [customPalettes]
  );

  const updateBrush = useCallback(
    (patch: Partial<BrushPreset>) => {
      setBrushOverrides((prev) => ({
        ...prev,
        [activeBrush.id]: { ...(prev[activeBrush.id] ?? {}), ...patch },
      }));
    },
    [activeBrush.id]
  );

  const selectColor = useCallback((hex: string) => {
    setPrimaryColor(hex);
    setRecentColors((prev) => {
      const next = [hex, ...prev.filter((c) => c.toLowerCase() !== hex.toLowerCase())];
      return next.slice(0, 12);
    });
  }, []);

  // Workspace switching smoothly reconfigures panel layout
  const handleWorkspaceChange = (ws: WorkspaceId) => {
    setWorkspace(ws);
    setFocusMode(false);
    if (ws === 'draw') {
      setPanels((p) => ({ ...p, leftRail: true, rightPanel: true, timeline: false }));
      setShowLeftDock(true);
      setRightTopTab('color');
      setRightBottomTab('layers');
    } else if (ws === 'animation') {
      setPanels((p) => ({ ...p, leftRail: true, rightPanel: true, timeline: true }));
      setShowLeftDock(true);
      setRightTopTab('color');
      setRightBottomTab('layers');
    } else if (ws === 'audio') {
      setPanels((p) => ({ ...p, timeline: true, rightPanel: true }));
      setRightBottomTab('layers');
      setTimelineHeight((h) => Math.max(h, 256));
    } else if (ws === 'vector') {
      setPanels((p) => ({ ...p, leftRail: true, rightPanel: true }));
      setRightBottomTab('workspace');
      setRightTab('workspace');
      setTool('vector-pen');
    } else if (ws === 'rigging' || ws === 'stage3d') {
      setPanels((p) => ({ ...p, rightPanel: true }));
      setRightBottomTab('workspace');
      setRightTab('workspace');
    }
  };

  // Mutate a cel on a specific layer/frame, optionally splitting exposure so previous frames stay untouched
  const applyCelImage = useCallback(
    (layerId: string, frame: number, newData: string) => {
      setProject((prev) => {
        const layers = prev.layers.map((layer) => {
          if (layer.id !== layerId) return layer;
          const existing = getCelAtFrame(layer, frame);
          if (!existing) {
            return {
              ...layer,
              cels: [
                ...layer.cels,
                {
                  id: uid('cel'),
                  startFrame: frame,
                  duration: 1,
                  isKeyframe: true,
                  imageData: newData,
                },
              ].sort((a, b) => a.startFrame - b.startFrame),
            };
          }
          // Replace cel artwork directly
          return {
            ...layer,
            cels: layer.cels.map((c) =>
              c.id === existing.id ? { ...c, imageData: newData } : c
            ),
          };
        });
        return { ...prev, layers, updatedAt: Date.now() };
      });
      setDirty(true);
    },
    []
  );

  const handleCommitCel = useCallback(
    (layerId: string, frame: number, beforeData: string, afterData: string, label: string) => {
      if (beforeData === afterData) return;
      const layer = project.layers.find((l) => l.id === layerId);
      const cel = layer ? getCelAtFrame(layer, frame) : null;
      setHistory((prev) => [
        ...prev.slice(-59),
        {
          label,
          layerId,
          celId: cel?.id ?? '',
          startFrame: frame,
          beforeData,
          afterData,
        },
      ]);
      setRedoStack([]);
      applyCelImage(layerId, frame, afterData);
      setNavVersion((v) => v + 1);
    },
    [project.layers, applyCelImage]
  );

  const handleUndo = useCallback(() => {
    const prev = historyRef.current;
    if (prev.length === 0) return;
    const entry = prev[prev.length - 1];
    setHistory(prev.slice(0, -1));
    setRedoStack((r) => [...r, entry]);
    applyCelImage(entry.layerId, entry.startFrame, entry.beforeData);
    setSelection(null);
    setNavVersion((v) => v + 1);
  }, [applyCelImage]);

  const handleRedo = useCallback(() => {
    const prev = redoRef.current;
    if (prev.length === 0) return;
    const entry = prev[prev.length - 1];
    setRedoStack(prev.slice(0, -1));
    setHistory((h) => [...h, entry]);
    applyCelImage(entry.layerId, entry.startFrame, entry.afterData);
    setSelection(null);
    setNavVersion((v) => v + 1);
  }, [applyCelImage]);

  const handleJumpHistory = useCallback(
    (targetCount: number) => {
      const curHist = historyRef.current;
      const curRedo = redoRef.current;
      if (targetCount === curHist.length) return;
      const nextHist = [...curHist];
      const nextRedo = [...curRedo];
      if (targetCount < curHist.length) {
        const steps = curHist.length - targetCount;
        for (let i = 0; i < steps; i++) {
          const entry = nextHist.pop();
          if (!entry) break;
          applyCelImage(entry.layerId, entry.startFrame, entry.beforeData);
          nextRedo.push(entry);
        }
      } else {
        const steps = targetCount - curHist.length;
        for (let i = 0; i < steps; i++) {
          const entry = nextRedo.pop();
          if (!entry) break;
          applyCelImage(entry.layerId, entry.startFrame, entry.afterData);
          nextHist.push(entry);
        }
      }
      setHistory(nextHist);
      setRedoStack(nextRedo);
      setSelection(null);
      setNavVersion((v) => v + 1);
    },
    [applyCelImage]
  );

  // Save current project + thumbnail into IndexedDB
  const handleSaveProject = useCallback(async () => {
    try {
      const thumbCanvas = await renderProjectFrame(
        project,
        currentFrame,
        Math.min(360, project.width),
        Math.min(240, Math.round((project.height / project.width) * Math.min(360, project.width))),
        true
      );
      const toSave: StudioProject = {
        ...project,
        updatedAt: Date.now(),
        thumbnailDataUrl: thumbCanvas.toDataURL('image/png'),
      };
      await saveProjectToDB(toSave);
      setProject(toSave);
      setProjects((prev) => {
        const filtered = prev.filter((p) => p.id !== toSave.id);
        return [toSave, ...filtered];
      });
      setDirty(false);
      showToast('Proyecto guardado localmente.');
    } catch {
      showToast('No se pudo guardar el proyecto en el navegador.');
    }
  }, [project, currentFrame, showToast]);

  // Layer actions
  const handleAddLayer = () => {
    const newLayer = createBlankLayer(
      `Capa ${project.layers.length + 1}`,
      project.totalFrames
    );
    setProject((prev) => ({
      ...prev,
      layers: [newLayer, ...prev.layers],
      updatedAt: Date.now(),
    }));
    setActiveLayerId(newLayer.id);
    setDirty(true);
  };

  const handleDuplicateLayer = (id: string) => {
    const orig = project.layers.find((l) => l.id === id);
    if (!orig) return;
    const dup: StudioLayer = {
      ...orig,
      id: uid('layer'),
      name: `${orig.name} copia`,
      effects: { ...orig.effects },
      cels: orig.cels.map((c) => ({ ...c, id: uid('cel') })),
    };
    const idx = project.layers.findIndex((l) => l.id === id);
    const next = [...project.layers];
    next.splice(idx, 0, dup);
    setProject((prev) => ({ ...prev, layers: next, updatedAt: Date.now() }));
    setActiveLayerId(dup.id);
    setDirty(true);
  };

  const handleDeleteLayer = (id: string) => {
    if (project.layers.length <= 1) return;
    const next = project.layers.filter((l) => l.id !== id);
    setProject((prev) => ({ ...prev, layers: next, updatedAt: Date.now() }));
    if (activeLayerId === id) setActiveLayerId(next[0].id);
    setDirty(true);
  };

  const handleMoveLayer = (id: string, dir: 'up' | 'down') => {
    const idx = project.layers.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= project.layers.length) return;
    const next = [...project.layers];
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    setProject((prev) => ({ ...prev, layers: next, updatedAt: Date.now() }));
    setDirty(true);
  };

  const handleMergeDown = async (id: string) => {
    const idx = project.layers.findIndex((l) => l.id === id);
    if (idx < 0 || idx >= project.layers.length - 1) return;
    const top = project.layers[idx];
    const bottom = project.layers[idx + 1];
    const topCel = getCelAtFrame(top, currentFrame);
    const botCel = getCelAtFrame(bottom, currentFrame);

    const canvas = document.createElement('canvas');
    canvas.width = project.width;
    canvas.height = project.height;
    const ctx = canvas.getContext('2d')!;

    const drawUrl = async (url: string, alpha: number, mode: GlobalCompositeOperation) => {
      if (!url) return;
      await new Promise<void>((res) => {
        const img = new Image();
        img.onload = () => {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.globalCompositeOperation = mode;
          ctx.drawImage(img, 0, 0, project.width, project.height);
          ctx.restore();
          res();
        };
        img.onerror = () => res();
        img.src = url;
      });
    };
    const topMode = top.blendMode;
    if (botCel?.imageData) {
      await drawUrl(
        botCel.imageData,
        bottom.cels.length <= 1 ? bottom.opacity : 1,
        'source-over'
      );
    }
    if (topCel?.imageData) {
      const scaledTopAlpha =
        bottom.cels.length <= 1
          ? top.opacity
          : Math.min(1, top.opacity / Math.max(0.05, bottom.opacity));
      await drawUrl(topCel.imageData, scaledTopAlpha, topMode);
    }
    const mergedUrl = canvas.toDataURL('image/png');

    setProject((prev) => {
      const next = prev.layers
        .filter((l) => l.id !== top.id)
        .map((l) => {
          if (l.id !== bottom.id) return l;
          const nextOpacity = l.cels.length <= 1 ? 1 : l.opacity;
          if (!botCel) {
            return {
              ...l,
              opacity: nextOpacity,
              cels: [
                ...l.cels,
                { id: uid('cel'), startFrame: currentFrame, duration: 1, isKeyframe: true, imageData: mergedUrl },
              ].sort((a, b) => a.startFrame - b.startFrame),
            };
          }
          return {
            ...l,
            opacity: nextOpacity,
            cels: l.cels.map((c) => (c.id === botCel.id ? { ...c, imageData: mergedUrl } : c)),
          };
        });
      return { ...prev, layers: next, updatedAt: Date.now() };
    });
    setActiveLayerId(bottom.id);
    setSelection(null);
    setNavVersion((v) => v + 1);
    setDirty(true);
    showToast('Capas combinadas.');
  };

  const handleUpdateLayer = (id: string, patch: Partial<StudioLayer>) => {
    setProject((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      updatedAt: Date.now(),
    }));
    setDirty(true);
  };

  const handleUpdateEffects = (id: string, patch: Partial<LayerEffects>) => {
    setProject((prev) => ({
      ...prev,
      layers: prev.layers.map((l) =>
        l.id === id ? { ...l, effects: { ...l.effects, ...patch } } : l
      ),
      updatedAt: Date.now(),
    }));
    setDirty(true);
  };

  // Timeline Cel Actions
  const handleAddCel = useCallback(() => {
    setProject((prev) => {
      const layers = prev.layers.map((layer) => {
        if (layer.id !== activeLayerId) return layer;
        const existing = getCelAtFrame(layer, currentFrame);
        if (!existing) {
          return {
            ...layer,
            cels: [
              ...layer.cels,
              {
                id: uid('cel'),
                startFrame: currentFrame,
                duration: 1,
                isKeyframe: true,
                imageData: '',
              },
            ].sort((a, b) => a.startFrame - b.startFrame),
          };
        }
        // Split existing cel at currentFrame or advance next
        if (currentFrame > existing.startFrame) {
          const leftDur = currentFrame - existing.startFrame;
          const rightDur = existing.duration - leftDur;
          const rest = layer.cels.filter((c) => c.id !== existing.id);
          return {
            ...layer,
            cels: [
              ...rest,
              { ...existing, duration: leftDur },
              {
                id: uid('cel'),
                startFrame: currentFrame,
                duration: Math.max(1, rightDur),
                isKeyframe: true,
                imageData: '',
              },
            ].sort((a, b) => a.startFrame - b.startFrame),
          };
        }
        // Otherwise insert a blank cel immediately after the current cel, shifting subsequent cels to prevent overlap
        const insertAt = existing.startFrame + existing.duration;
        const shifted = layer.cels.map((c) =>
          c.startFrame >= insertAt ? { ...c, startFrame: c.startFrame + 1 } : c
        );
        return {
          ...layer,
          cels: [
            ...shifted,
            {
              id: uid('cel'),
              startFrame: insertAt,
              duration: 1,
              isKeyframe: true,
              imageData: '',
            },
          ].sort((a, b) => a.startFrame - b.startFrame),
        };
      });
      const nextTotal = Math.max(
        prev.totalFrames,
        ...layers.flatMap((l) => l.cels.map((c) => c.startFrame + c.duration - 1))
      );
      return {
        ...prev,
        layers,
        totalFrames: nextTotal,
        endFrame: Math.max(prev.endFrame, nextTotal),
        updatedAt: Date.now(),
      };
    });
    setSelection(null);
    setDirty(true);
    showToast('Nuevo fotograma creado.');
  }, [activeLayerId, currentFrame, showToast]);

  const handleDuplicateCel = useCallback(() => {
    const activeLayer = project.layers.find((l) => l.id === activeLayerId);
    const existing = activeLayer ? getCelAtFrame(activeLayer, currentFrame) : null;
    const targetFrame = existing ? existing.startFrame + existing.duration : currentFrame + 1;
    const dupDuration = existing?.duration ?? 1;

    setProject((prev) => {
      const layers = prev.layers.map((layer) => {
        if (layer.id !== activeLayerId) return layer;
        const cur = getCelAtFrame(layer, currentFrame);
        const dup = {
          id: uid('cel'),
          startFrame: targetFrame,
          duration: dupDuration,
          isKeyframe: true,
          imageData: cur?.imageData ?? '',
          label: cur?.label,
        };
        const shifted = layer.cels.map((c) =>
          c.startFrame >= targetFrame ? { ...c, startFrame: c.startFrame + dupDuration } : c
        );
        return {
          ...layer,
          cels: [...shifted, dup].sort((a, b) => a.startFrame - b.startFrame),
        };
      });
      const nextTotal = Math.max(
        prev.totalFrames,
        ...layers.flatMap((l) => l.cels.map((c) => c.startFrame + c.duration - 1))
      );
      return {
        ...prev,
        layers,
        totalFrames: nextTotal,
        endFrame: nextTotal > prev.endFrame ? nextTotal : prev.endFrame,
        updatedAt: Date.now(),
      };
    });
    setCurrentFrame(targetFrame);
    setSelection(null);
    setDirty(true);
    showToast('Fotograma duplicado.');
  }, [project.layers, activeLayerId, currentFrame, showToast]);

  const handleDeleteCel = useCallback(() => {
    setProject((prev) => ({
      ...prev,
      layers: prev.layers.map((layer) => {
        if (layer.id !== activeLayerId) return layer;
        const existing = getCelAtFrame(layer, currentFrame);
        if (!existing || layer.cels.length <= 1) return layer;
        return {
          ...layer,
          cels: layer.cels.filter((c) => c.id !== existing.id),
        };
      }),
      updatedAt: Date.now(),
    }));
    setDirty(true);
  }, [activeLayerId, currentFrame]);

  const handleClearCel = useCallback(() => {
    const layer = project.layers.find((l) => l.id === activeLayerId);
    const existing = layer ? getCelAtFrame(layer, currentFrame) : null;
    if (!layer || !existing || !existing.imageData) return;
    handleCommitCel(activeLayerId, currentFrame, existing.imageData, '', 'Limpiar fotograma');
  }, [project.layers, activeLayerId, currentFrame, handleCommitCel]);

  const handleToggleKeyframe = () => {
    setProject((prev) => ({
      ...prev,
      layers: prev.layers.map((layer) => {
        if (layer.id !== activeLayerId) return layer;
        const existing = getCelAtFrame(layer, currentFrame);
        if (!existing) return layer;
        return {
          ...layer,
          cels: layer.cels.map((c) =>
            c.id === existing.id ? { ...c, isKeyframe: !c.isKeyframe } : c
          ),
        };
      }),
    }));
    setDirty(true);
  };

  const handleResizeCelDuration = (layerId: string, celId: string, newDuration: number) => {
    const safeDur = Math.max(1, newDuration);
    setProject((prev) => {
      const layers = prev.layers.map((layer) => {
        if (layer.id !== layerId) return layer;
        const sorted = [...layer.cels].sort((a, b) => a.startFrame - b.startFrame);
        const idx = sorted.findIndex((c) => c.id === celId);
        if (idx < 0) return layer;
        const updated = sorted.map((c) => ({ ...c }));
        updated[idx].duration = safeDur;
        // Ripple-push subsequent cels right if extending would overlap them (never shrink/destroy drawings)
        for (let i = idx + 1; i < updated.length; i++) {
          const prevEnd = updated[i - 1].startFrame + updated[i - 1].duration;
          if (updated[i].startFrame < prevEnd) {
            updated[i].startFrame = prevEnd;
          }
        }
        return { ...layer, cels: updated };
      });
      const maxEnd = Math.max(
        prev.totalFrames,
        ...layers.flatMap((l) => l.cels.map((c) => c.startFrame + c.duration - 1))
      );
      return {
        ...prev,
        layers,
        totalFrames: maxEnd,
        endFrame: maxEnd > prev.endFrame ? maxEnd : prev.endFrame,
        updatedAt: Date.now(),
      };
    });
    setDirty(true);
  };

  // Copy / Paste active cel
  const handleCopy = useCallback(() => {
    const data = canvasAPIRef.current?.getActiveCelData() || '';
    if (data) {
      clipboardRef.current = data;
      showToast('Fotograma copiado.');
    }
  }, [showToast]);

  const handlePaste = useCallback(() => {
    if (!clipboardRef.current) return;
    const before = canvasAPIRef.current?.getActiveCelData() || '';
    handleCommitCel(activeLayerId, currentFrame, before, clipboardRef.current, 'Pegar');
    showToast('Pegado en la capa activa.');
  }, [activeLayerId, currentFrame, handleCommitCel, showToast]);

  // Audio import & update
  const handleImportAudio = async (file: File) => {
    try {
      const track = await audioEngine.importAudioFile(file);
      const neededFrames = Math.ceil(track.durationSec * project.fps) + 1;
      setProject((prev) => ({
        ...prev,
        audioTracks: [...prev.audioTracks, track],
        totalFrames: Math.max(prev.totalFrames, Math.min(600, neededFrames)),
        endFrame: Math.max(prev.endFrame, Math.min(600, neededFrames)),
        updatedAt: Date.now(),
      }));
      setPanels((p) => ({ ...p, timeline: true }));
      setDirty(true);
      showToast(`Audio "${track.name}" añadido a la línea de tiempo.`);
    } catch {
      showToast('No se pudo decodificar el archivo de audio.');
    }
  };

  const handleUpdateAudioTrack = (id: string, patch: Partial<AudioTrack>) => {
    setProject((prev) => ({
      ...prev,
      audioTracks: prev.audioTracks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
    setDirty(true);
  };

  const handleDeleteAudioTrack = (id: string) => {
    audioEngine.evictTrack(id);
    setProject((prev) => ({
      ...prev,
      audioTracks: prev.audioTracks.filter((t) => t.id !== id),
    }));
    setDirty(true);
  };

  // Import static image (e.g. Prisma3D / Blender render) as a new background layer
  const handleImportImageLayer = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      const newLayer = createBlankLayer(file.name.replace(/\.[^/.]+$/, ''), project.totalFrames);
      newLayer.cels[0].imageData = url;
      setProject((prev) => ({
        ...prev,
        layers: [...prev.layers, newLayer],
        updatedAt: Date.now(),
      }));
      setDirty(true);
      showToast('Imagen importada como capa.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Open portable .pms.json directly
  const handleOpenPMSFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const loaded = await parseProjectFile(file);
      await saveProjectToDB(loaded);
      setProject(loaded);
      setProjects((prev) => [loaded, ...prev.filter((p) => p.id !== loaded.id)]);
      setActiveLayerId(loaded.layers[0]?.id ?? '');
      setCurrentFrame(loaded.startFrame || 1);
      setSelection(null);
      setVectorDraft(null);
      setHistory([]);
      setRedoStack([]);
      setDirty(false);
      showToast(`Proyecto "${loaded.name}" abierto.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Archivo inválido.');
    }
    e.target.value = '';
  };

  // Keyboard shortcuts handler (respects user customization)
  useEffect(() => {
    const buildCombo = (e: KeyboardEvent): string => {
      const parts: string[] = [];
      if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
      if (e.shiftKey) parts.push('Shift');
      if (e.altKey) parts.push('Alt');
      const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      parts.push(k);
      return parts.join('+');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (modal) {
          setModal(null);
        } else if (selection && !selection.floatingImage) {
          setSelection(null);
        }
        return;
      }

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setSpaceHeld(true);
        return;
      }

      const combo = buildCombo(e);
      const match = (action: ShortcutAction) =>
        shortcuts[action].toLowerCase() === combo.toLowerCase();

      if (match('undo')) {
        e.preventDefault();
        handleUndo();
      } else if (match('redo')) {
        e.preventDefault();
        handleRedo();
      } else if (match('save')) {
        e.preventDefault();
        void handleSaveProject();
      } else if (match('open')) {
        e.preventDefault();
        setModal('projects');
      } else if (match('new')) {
        e.preventDefault();
        setModal('projects');
      } else if (match('copy')) {
        e.preventDefault();
        handleCopy();
      } else if (match('paste')) {
        e.preventDefault();
        handlePaste();
      } else if (match('play-toggle')) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (match('prev-frame')) {
        e.preventDefault();
        setCurrentFrame((f) => Math.max(1, f - 1));
      } else if (match('next-frame')) {
        e.preventDefault();
        setCurrentFrame((f) => Math.min(project.totalFrames, f + 1));
      } else if (match('tool-brush')) setTool('brush');
      else if (match('tool-eraser')) setTool('eraser');
      else if (match('tool-fill')) setTool('fill');
      else if (match('tool-eyedropper')) setTool('eyedropper');
      else if (match('tool-select-rect')) setTool('select-rect');
      else if (match('tool-transform')) setTool('transform');
      else if (match('tool-hand')) setTool('hand');
      else if (match('tool-zoom')) setTool('zoom');
      else if (match('tool-vector')) setTool('vector-pen');
      else if (match('zoom-in') || e.key === '=') {
        setView((v) => ({ ...v, zoom: Math.min(8, v.zoom * 1.15) }));
      } else if (match('zoom-out')) {
        setView((v) => ({ ...v, zoom: Math.max(0.15, v.zoom * 0.87) }));
      } else if (match('zoom-fit')) {
        fitCanvasToScreen();
      } else if (match('brush-smaller')) {
        updateBrush({ size: Math.max(1, activeBrush.size - 4) });
      } else if (match('brush-larger')) {
        updateBrush({ size: Math.min(200, activeBrush.size + 4) });
      } else if (match('swap-colors')) {
        const tmp = primaryColor;
        setPrimaryColor(secondaryColor);
        setSecondaryColor(tmp);
      } else if (match('toggle-onion')) {
        setOnionSkin((o) => ({ ...o, enabled: !o.enabled }));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceHeld(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    shortcuts,
    handleUndo,
    handleRedo,
    handleSaveProject,
    handleCopy,
    handlePaste,
    project.totalFrames,
    fitCanvasToScreen,
    updateBrush,
    activeBrush.size,
    primaryColor,
    secondaryColor,
    modal,
    selection,
  ]);

  // Resizable panel splitters
  const startRightResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const origW = rightWidth;
    const onMove = (ev: PointerEvent) => {
      setRightWidth(Math.max(230, Math.min(400, origW + (startX - ev.clientX))));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startTimelineResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const origH = timelineHeight;
    const onMove = (ev: PointerEvent) => {
      setTimelineHeight(Math.max(150, Math.min(420, origH + (startY - ev.clientY))));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startRightSplitResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const container = (e.currentTarget as HTMLElement).parentElement;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const onMove = (ev: PointerEvent) => {
      const pct = ((ev.clientY - rect.top) / Math.max(100, rect.height)) * 100;
      setRightSplitPct(Math.max(25, Math.min(75, Math.round(pct))));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleTutorialAction = (t: TutorialItem) => {
    if (t.openModal) {
      setModal(t.openModal);
      return;
    }
    if (t.targetWorkspace) handleWorkspaceChange(t.targetWorkspace);
    if (t.targetTool) setTool(t.targetTool);
    if (t.enableOnion) setOnionSkin((o) => ({ ...o, enabled: true }));
  };

  const activeWsMeta =
    WORKSPACE_META.find((w) => w.id === workspace) ?? WORKSPACE_META[0];

  const renderRightContent = () => {
    if (rightTab === 'color') {
      return (
        <ColorPanel
          primaryColor={primaryColor}
          secondaryColor={secondaryColor}
          onSelectColor={selectColor}
          onSwapColors={() => {
            const tmp = primaryColor;
            setPrimaryColor(secondaryColor);
            setSecondaryColor(tmp);
          }}
          recentColors={recentColors}
          favoriteColors={favoriteColors}
          onToggleFavorite={(hex) =>
            setFavoriteColors((prev) =>
              prev.some((c) => c.toLowerCase() === hex.toLowerCase())
                ? prev.filter((c) => c.toLowerCase() !== hex.toLowerCase())
                : [...prev, hex]
            )
          }
          palettes={allPalettes}
          onAddPalette={(pal) => setCustomPalettes((prev) => [...prev, pal])}
          onDeletePalette={(id) =>
            setCustomPalettes((prev) => prev.filter((p) => p.id !== id))
          }
          onAddColorToPalette={(palId, hex) =>
            setCustomPalettes((prev) =>
              prev.map((p) =>
                p.id === palId && !p.colors.includes(hex)
                  ? { ...p, colors: [...p.colors, hex] }
                  : p
              )
            )
          }
        />
      );
    }
    if (rightTab === 'brushes') {
      return (
        <BrushPanel
          brushes={allBrushes}
          activeBrushId={activeBrushId}
          activeBrush={activeBrush}
          onSelectBrush={(id) => {
            setActiveBrushId(id);
            const chosen = allBrushes.find((b) => b.id === id);
            setTool(chosen?.engine === 'eraser' ? 'eraser' : 'brush');
          }}
          onUpdateBrush={updateBrush}
          onSaveCustomBrush={(name) => {
            const custom: BrushPreset = {
              ...activeBrush,
              id: uid('custom-brush'),
              name,
              isCustom: true,
            };
            setCustomBrushes((prev) => [...prev, custom]);
            setActiveBrushId(custom.id);
            showToast(`Pincel "${name}" guardado.`);
          }}
          onDeleteCustomBrush={(id) => {
            setCustomBrushes((prev) => prev.filter((b) => b.id !== id));
            if (activeBrushId === id) setActiveBrushId('brush-pen');
          }}
        />
      );
    }
    if (rightTab === 'workspace') {
      return (
        <WorkspaceSidePanel
          workspace={workspace}
          canvasWidth={project.width}
          canvasHeight={project.height}
          backgroundColor={project.backgroundColor}
          vectorDraft={vectorDraft}
          vectorShapes={vectorShapes}
          onActivateVectorTool={() => setTool('vector-pen')}
          onUpdateDraftStyle={(patch) =>
            setVectorDraft((d) => (d ? { ...d, ...patch } : null))
          }
          onCommitDraft={() => {
            if (!vectorDraft || vectorDraft.points.length < 2) return;
            setVectorShapes((prev) => [...prev, vectorDraft]);
            setVectorDraft(null);
            showToast('Forma vectorial guardada.');
          }}
          onDiscardDraft={() => setVectorDraft(null)}
          onDeleteVectorShape={(id) =>
            setVectorShapes((prev) => prev.filter((s) => s.id !== id))
          }
          onRasterizeVectors={() => {
            canvasAPIRef.current?.rasterizeVectors(vectorShapes);
            setVectorShapes([]);
            showToast('Vectores rasterizados en la capa activa.');
          }}
        />
      );
    }
    if (rightTab === 'history') {
      return (
        <HistoryPanel
          history={history}
          redoStack={redoStack}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onJumpToIndex={handleJumpHistory}
        />
      );
    }
    if (rightTab === 'effects') {
      return (
        <EffectsPanel
          layer={activeLayerObj}
          onUpdateEffects={handleUpdateEffects}
        />
      );
    }
    return renderLayersModule();
  };

  const hasWorkspacePanel =
    workspace === 'vector' || workspace === 'rigging' || workspace === 'stage3d';

  const activeLayerObj =
    project.layers.find((l) => l.id === activeLayerId) ?? project.layers[0];

  const renderColorModule = () => (
    <ColorPanel
      primaryColor={primaryColor}
      secondaryColor={secondaryColor}
      onSelectColor={selectColor}
      onSwapColors={() => {
        const tmp = primaryColor;
        setPrimaryColor(secondaryColor);
        setSecondaryColor(tmp);
      }}
      recentColors={recentColors}
      favoriteColors={favoriteColors}
      onToggleFavorite={(hex) =>
        setFavoriteColors((prev) =>
          prev.some((c) => c.toLowerCase() === hex.toLowerCase())
            ? prev.filter((c) => c.toLowerCase() !== hex.toLowerCase())
            : [...prev, hex]
        )
      }
      palettes={allPalettes}
      onAddPalette={(pal) => setCustomPalettes((prev) => [...prev, pal])}
      onDeletePalette={(id) =>
        setCustomPalettes((prev) => prev.filter((p) => p.id !== id))
      }
      onAddColorToPalette={(palId, hex) =>
        setCustomPalettes((prev) =>
          prev.map((p) =>
            p.id === palId && !p.colors.includes(hex)
              ? { ...p, colors: [...p.colors, hex] }
              : p
          )
        )
      }
    />
  );

  const renderBrushesModule = () => (
    <BrushPanel
      brushes={allBrushes}
      activeBrushId={activeBrushId}
      activeBrush={activeBrush}
      onSelectBrush={(id) => {
        setActiveBrushId(id);
        const chosen = allBrushes.find((b) => b.id === id);
        setTool(chosen?.engine === 'eraser' ? 'eraser' : 'brush');
      }}
      onUpdateBrush={updateBrush}
      onSaveCustomBrush={(name) => {
        const custom: BrushPreset = {
          ...activeBrush,
          id: uid('custom-brush'),
          name,
          isCustom: true,
        };
        setCustomBrushes((prev) => [...prev, custom]);
        setActiveBrushId(custom.id);
        showToast(`Pincel "${name}" guardado.`);
      }}
      onDeleteCustomBrush={(id) => {
        setCustomBrushes((prev) => prev.filter((b) => b.id !== id));
        if (activeBrushId === id) setActiveBrushId('brush-pen');
      }}
    />
  );

  const renderWorkspaceModule = () => (
    <WorkspaceSidePanel
      workspace={workspace}
      canvasWidth={project.width}
      canvasHeight={project.height}
      backgroundColor={project.backgroundColor}
      vectorDraft={vectorDraft}
      vectorShapes={vectorShapes}
      onActivateVectorTool={() => setTool('vector-pen')}
      onUpdateDraftStyle={(patch) =>
        setVectorDraft((d) => (d ? { ...d, ...patch } : null))
      }
      onCommitDraft={() => {
        if (!vectorDraft || vectorDraft.points.length < 2) return;
        setVectorShapes((prev) => [...prev, vectorDraft]);
        setVectorDraft(null);
        showToast('Forma vectorial guardada.');
      }}
      onDiscardDraft={() => setVectorDraft(null)}
      onDeleteVectorShape={(id) =>
        setVectorShapes((prev) => prev.filter((s) => s.id !== id))
      }
      onRasterizeVectors={() => {
        canvasAPIRef.current?.rasterizeVectors(vectorShapes);
        setVectorShapes([]);
        setNavVersion((v) => v + 1);
        showToast('Vectores rasterizados en la capa activa.');
      }}
    />
  );

  const renderLayersModule = () => (
    <LayersPanel
      layers={project.layers}
      activeLayerId={activeLayerId}
      currentFrame={currentFrame}
      onSelectLayer={(id) => {
        if (id === activeLayerId) return;
        if (selection?.floatingImage) {
          canvasAPIRef.current?.commitSelection();
        } else if (selection) {
          setSelection(null);
        }
        setActiveLayerId(id);
      }}
      onAddLayer={handleAddLayer}
      onDuplicateLayer={handleDuplicateLayer}
      onDeleteLayer={handleDeleteLayer}
      onMergeDown={(id) => void handleMergeDown(id)}
      onMoveLayer={handleMoveLayer}
      onUpdateLayer={handleUpdateLayer}
      onUpdateEffects={handleUpdateEffects}
      backgroundColor={project.backgroundColor}
      backgroundTransparent={project.backgroundTransparent}
      onChangeBackground={(color, transparent) => {
        setProject((prev) => ({
          ...prev,
          backgroundColor: color,
          backgroundTransparent: transparent,
          updatedAt: Date.now(),
        }));
        setDirty(true);
        setNavVersion((v) => v + 1);
      }}
    />
  );

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--studio-bg)] text-[var(--studio-text)]">
      {/* Hidden File Inputs */}
      <input
        ref={pmsFileInputRef}
        type="file"
        accept=".json,.pms"
        onChange={handleOpenPMSFile}
        className="hidden"
      />
      <input
        ref={imgLayerInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleImportImageLayer}
        className="hidden"
      />

      {/* Top Desktop Studio Bar */}
      <TopBar
        projectName={project.name}
        onRenameProject={(name) => {
          setProject((prev) => ({ ...prev, name, updatedAt: Date.now() }));
          setDirty(true);
        }}
        workspace={workspace}
        onChangeWorkspace={handleWorkspaceChange}
        theme={theme}
        onToggleDarkMode={() =>
          setTheme((t) => ({ ...t, mode: t.mode === 'dark' ? 'light' : 'dark' }))
        }
        canUndo={history.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSave={() => void handleSaveProject()}
        onOpenProjects={() => setModal('projects')}
        onOpenFilePMS={() => pmsFileInputRef.current?.click()}
        onDownloadPMS={() => downloadProjectFile(project)}
        onOpenExport={() => setModal('export')}
        onOpenThemeModal={() => setModal('theme')}
        onOpenTutorials={() => setModal('tutorials')}
        onNewProject={() => setModal('projects')}
        onCopy={handleCopy}
        onPaste={handlePaste}
        onClearCel={handleClearCel}
        onFitView={fitCanvasToScreen}
        onFlipX={() => setView((v) => ({ ...v, flipX: !v.flipX }))}
        onFlipY={() => setView((v) => ({ ...v, flipY: !v.flipY }))}
        onToggleGrid={() => setView((v) => ({ ...v, showGrid: !v.showGrid }))}
        onToggleOnion={() => setOnionSkin((o) => ({ ...o, enabled: !o.enabled }))}
        onAddFrame={handleAddCel}
        onDuplicateFrame={handleDuplicateCel}
        onPlayToggle={() => setIsPlaying((p) => !p)}
        onToggleLeftRail={() => setPanels((p) => ({ ...p, leftRail: !p.leftRail }))}
        onToggleRightPanel={() => {
          if (window.innerWidth < 1024) {
            setMobileRightOpen((o) => !o);
          } else {
            setPanels((p) => ({ ...p, rightPanel: !p.rightPanel }));
          }
        }}
        onToggleTimeline={() => setPanels((p) => ({ ...p, timeline: !p.timeline }))}
        showRightPanel={panels.rightPanel}
        showTimeline={panels.timeline}
        dirty={dirty}
        onImportImageLayer={() => imgLayerInputRef.current?.click()}
      />

      {/* Document Tab Strip & Quick Studio Dock Toggles (Desktop PC) */}
      <div className="hidden md:flex h-8 shrink-0 items-center justify-between gap-2 border-b border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2 select-none">
        <div className="flex items-center gap-1 min-w-0 overflow-x-auto studio-scroll">
          {projects.slice(0, 4).map((p) => {
            const isCurrent = p.id === project.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  if (isCurrent) return;
                  setProject(p);
                  setActiveLayerId(p.layers[0]?.id ?? '');
                  setCurrentFrame(p.startFrame || 1);
                  setSelection(null);
                  setVectorDraft(null);
                  setHistory([]);
                  setRedoStack([]);
                  setDirty(false);
                }}
                className={`flex h-6 items-center gap-1.5 rounded-t-md border-x border-t px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isCurrent
                    ? 'border-[var(--studio-border)] bg-[var(--studio-panel)] text-[var(--studio-text)]'
                    : 'border-transparent text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)]'
                }`}
              >
                <span className="truncate max-w-[140px]">
                  {isCurrent ? project.name : p.name}
                  {isCurrent && dirty ? ' *' : ''}
                </span>
                <span className="font-mono-num text-[9px] opacity-55">
                  {isCurrent ? project.fps : p.fps}fps
                </span>
              </button>
            );
          })}
          {projects.length === 0 && (
            <div className="flex h-6 items-center gap-1.5 rounded-t-md border-x border-t border-[var(--studio-border)] bg-[var(--studio-panel)] px-2.5 text-[11px] font-medium text-[var(--studio-text)]">
              <span>{project.name}{dirty ? ' *' : ''}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setModal('projects')}
            className="flex h-6 w-6 items-center justify-center rounded text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-text)] cursor-pointer shrink-0"
            title="Nuevo o abrir proyecto"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right Quick Studio Dock Toggles */}
        <div className="flex items-center gap-1 shrink-0 text-[10px]">
          <button
            type="button"
            onClick={() => setShowLeftDock((v) => !v)}
            className={`hidden xl:flex h-6 items-center gap-1 rounded px-2 font-medium cursor-pointer ${
              showLeftDock && !focusMode
                ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
            }`}
            title="Mostrar u ocultar panel de Navegador y Subherramientas"
          >
            <PanelLeft className="h-3 w-3" />
            <span>Navegador</span>
          </button>
          <button
            type="button"
            onClick={() => setShowRulers((v) => !v)}
            className={`flex h-6 items-center gap-1 rounded px-2 font-medium cursor-pointer ${
              showRulers
                ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
            }`}
            title="Mostrar u ocultar reglas en píxeles"
          >
            <Ruler className="h-3 w-3" />
            <span>Reglas</span>
          </button>
          <button
            type="button"
            onClick={() => setPanels((p) => ({ ...p, timeline: !p.timeline }))}
            className={`flex h-6 items-center gap-1 rounded px-2 font-medium cursor-pointer ${
              panels.timeline && !focusMode
                ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
            }`}
            title="Mostrar u ocultar línea de tiempo"
          >
            <Film className="h-3 w-3" />
            <span>Timeline</span>
          </button>
          <button
            type="button"
            onClick={() => setPanels((p) => ({ ...p, rightPanel: !p.rightPanel }))}
            className={`hidden lg:flex h-6 items-center gap-1 rounded px-2 font-medium cursor-pointer ${
              panels.rightPanel && !focusMode
                ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
            }`}
            title="Mostrar u ocultar inspector derecho"
          >
            <PanelRight className="h-3 w-3" />
            <span>Inspector</span>
          </button>
          <button
            type="button"
            onClick={() => setFocusMode((f) => !f)}
            className={`flex h-6 items-center gap-1 rounded px-2 font-medium cursor-pointer ${
              focusMode
                ? 'bg-[var(--studio-accent)] text-white'
                : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
            }`}
            title={focusMode ? 'Salir del modo foco' : 'Modo foco (solo lienzo)'}
          >
            {focusMode ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            <span>{focusMode ? 'Mostrar paneles' : 'Foco'}</span>
          </button>
        </div>
      </div>

      {/* Tool Options Bar */}
      {panels.toolOptions && !focusMode && (
        <ToolOptionsBar
          tool={tool}
          activeBrush={activeBrush}
          onUpdateBrush={updateBrush}
          fillTolerance={fillTolerance}
          onChangeFillTolerance={setFillTolerance}
          shapeFillMode={shapeFillMode}
          onChangeShapeFillMode={setShapeFillMode}
          symmetry={symmetry}
          onChangeSymmetry={setSymmetry}
          view={view}
          onChangeView={(patch) => setView((v) => ({ ...v, ...patch }))}
          onFitView={fitCanvasToScreen}
          onResetRotation={() => setView((v) => ({ ...v, rotation: 0 }))}
          hasSelection={Boolean(selection)}
          onCommitSelection={() => canvasAPIRef.current?.commitSelection()}
          onClearSelection={() => canvasAPIRef.current?.clearSelection()}
          onOpenHelp={() => setModal('tutorials')}
        />
      )}

      {/* Autosave Recovery Banner */}
      {recoveryCandidate && (
        <div className="flex items-center justify-between gap-3 border-b border-[var(--studio-border)] bg-[var(--studio-accent-soft)] px-4 py-1.5 text-xs text-[var(--studio-accent-text)]">
          <span>
            Se encontró una copia de autoguardado más reciente de «{recoveryCandidate.name}».
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setProject(recoveryCandidate);
                setRecoveryCandidate(null);
                showToast('Autoguardado recuperado.');
              }}
              className="rounded bg-[var(--studio-accent)] px-2.5 py-0.5 text-[11px] font-semibold text-white cursor-pointer"
            >
              Recuperar
            </button>
            <button
              type="button"
              onClick={() => setRecoveryCandidate(null)}
              className="text-[11px] underline cursor-pointer"
            >
              Ignorar
            </button>
          </div>
        </div>
      )}

      {/* Main Studio Body (Tool Rail + Left Dock + Canvas + Split Right Inspector) */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {panels.leftRail && !focusMode && (
          <ToolRail
            activeTool={tool}
            onSelectTool={setTool}
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            onSwapColors={() => {
              const tmp = primaryColor;
              setPrimaryColor(secondaryColor);
              setSecondaryColor(tmp);
            }}
            onOpenColorTab={() => {
              setRightTopTab('color');
              setRightTab('color');
              if (window.innerWidth < 1024) setMobileRightOpen(true);
              else setPanels((p) => ({ ...p, rightPanel: true }));
            }}
          />
        )}

        {/* Desktop Left Dock: Live Navigator + Sub-Tool Brush Cards */}
        {showLeftDock && !focusMode && (
          <aside className="hidden xl:flex h-full w-[212px] shrink-0 flex-col border-r border-[var(--studio-border)] bg-[var(--studio-panel)] overflow-hidden">
            <div className="border-b border-[var(--studio-border)] shrink-0">
              <div className="flex h-7 items-center justify-between border-b border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2.5 text-[10px] font-semibold text-[var(--studio-text-muted)]">
                <span>Navegador</span>
                <span className="font-mono-num">
                  {project.width}×{project.height}
                </span>
              </div>
              <NavigatorPanel
                project={project}
                currentFrame={currentFrame}
                view={view}
                renderVersion={navVersion}
                onChangeView={(patch) => setView((v) => ({ ...v, ...patch }))}
                onFitView={fitCanvasToScreen}
              />
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto studio-scroll">
              <SubToolPanel
                brushes={allBrushes}
                activeBrushId={activeBrushId}
                activeBrush={activeBrush}
                tool={tool}
                primaryColor={primaryColor}
                symmetry={symmetry}
                onSelectBrush={(id) => {
                  setActiveBrushId(id);
                  const chosen = allBrushes.find((b) => b.id === id);
                  setTool(chosen?.engine === 'eraser' ? 'eraser' : 'brush');
                }}
                onUpdateBrush={updateBrush}
                onChangeSymmetry={setSymmetry}
              />
            </div>
          </aside>
        )}

        {/* Center Canvas + Timeline Column */}
        <div className="flex flex-1 flex-col min-w-0 min-h-0">
          <CanvasViewport
            project={project}
            activeLayerId={activeLayerId}
            currentFrame={currentFrame}
            isPlaying={isPlaying}
            tool={tool}
            activeBrush={activeBrush}
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            fillTolerance={fillTolerance}
            shapeFillMode={shapeFillMode}
            symmetry={symmetry}
            onionSkin={onionSkin}
            view={view}
            spaceHeld={spaceHeld}
            selection={selection}
            onChangeSelection={setSelection}
            onChangeView={(patch) => setView((v) => ({ ...v, ...patch }))}
            onPickColor={(hex) => {
              selectColor(hex);
              showToast(`Color capturado: ${hex}`);
            }}
            onCommitCel={handleCommitCel}
            vectorDraft={vectorDraft}
            vectorShapes={vectorShapes}
            onUpdateVectorDraft={setVectorDraft}
            showRulers={showRulers && !focusMode}
            onPointerMetrics={setPointerMetrics}
            onRegisterCanvasAPI={(api) => {
              canvasAPIRef.current = api;
            }}
          />

          {/* Bottom Resizable Timeline */}
          {panels.timeline && !focusMode && (
            <>
              <div
                onPointerDown={startTimelineResize}
                className="h-1 shrink-0 cursor-ns-resize bg-transparent hover:bg-[var(--studio-accent)]/50 transition-colors"
                title="Arrastra para redimensionar la línea de tiempo"
              />
              <div style={{ height: timelineHeight }} className="shrink-0 min-h-[140px]">
                <TimelinePanel
                  project={project}
                  activeLayerId={activeLayerId}
                  currentFrame={currentFrame}
                  isPlaying={isPlaying}
                  loop={loop}
                  playbackSpeed={playbackSpeed}
                  onionSkin={onionSkin}
                  onSelectFrame={(f) => {
                    if (f === currentFrame) return;
                    if (selection?.floatingImage) {
                      canvasAPIRef.current?.commitSelection();
                    } else if (selection) {
                      setSelection(null);
                    }
                    setCurrentFrame(f);
                  }}
                  onSelectLayer={(id) => {
                    if (id === activeLayerId) return;
                    if (selection?.floatingImage) {
                      canvasAPIRef.current?.commitSelection();
                    } else if (selection) {
                      setSelection(null);
                    }
                    setActiveLayerId(id);
                  }}
                  onTogglePlay={() => setIsPlaying((p) => !p)}
                  onToggleLoop={() => setLoop((l) => !l)}
                  onChangeFPS={(fps) => {
                    setProject((p) => ({ ...p, fps, updatedAt: Date.now() }));
                    setDirty(true);
                  }}
                  onChangePlaybackSpeed={setPlaybackSpeed}
                  onChangeRange={(startFrame, endFrame) => {
                    setProject((p) => ({ ...p, startFrame, endFrame }));
                    setDirty(true);
                  }}
                  onChangeTotalFrames={(totalFrames) => {
                    setProject((p) => ({
                      ...p,
                      totalFrames: Math.min(600, totalFrames),
                      endFrame: Math.min(600, totalFrames),
                    }));
                    setDirty(true);
                  }}
                  onChangeOnionSkin={(patch) =>
                    setOnionSkin((o) => ({ ...o, ...patch }))
                  }
                  onAddCel={handleAddCel}
                  onDuplicateCel={handleDuplicateCel}
                  onDeleteCel={handleDeleteCel}
                  onClearCel={handleClearCel}
                  onToggleKeyframe={handleToggleKeyframe}
                  onResizeCelDuration={handleResizeCelDuration}
                  onAddMarker={(frame, label) => {
                    setProject((p) => ({
                      ...p,
                      markers: [
                        ...p.markers.filter((m) => m.frame !== frame),
                        { id: uid('mk'), frame, label, color: theme.customAccent || '#E58FA8' },
                      ],
                    }));
                    setDirty(true);
                  }}
                  onDeleteMarker={(id) => {
                    setProject((p) => ({
                      ...p,
                      markers: p.markers.filter((m) => m.id !== id),
                    }));
                    setDirty(true);
                  }}
                  onImportAudio={(file) => void handleImportAudio(file)}
                  onUpdateAudioTrack={handleUpdateAudioTrack}
                  onDeleteAudioTrack={handleDeleteAudioTrack}
                />
              </div>
            </>
          )}
        </div>

        {/* Desktop Right Split Stacked Inspector (Resizable horizontally & vertically!) */}
        {panels.rightPanel && !focusMode && (
          <>
            <div
              onPointerDown={startRightResize}
              className="hidden lg:block w-1 shrink-0 cursor-ew-resize bg-transparent hover:bg-[var(--studio-accent)]/50 transition-colors"
              title="Arrastra para redimensionar el panel derecho"
            />
            <aside
              style={{ width: rightWidth }}
              className="hidden lg:flex h-full shrink-0 flex-col border-l border-[var(--studio-border)] bg-[var(--studio-panel)] overflow-hidden"
            >
              {/* UPPER RIGHT DOCK: Color / Pinceles / Historial */}
              <div
                style={{ height: `${rightSplitPct}%` }}
                className="flex flex-col min-h-[160px] overflow-hidden"
              >
                <div className="flex h-8 shrink-0 items-center border-b border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-1 gap-0.5">
                  {(
                    [
                      ['color', 'Color', Palette],
                      ['brushes', 'Pinceles', Brush],
                      ['history', 'Historial', History],
                    ] as Array<[RightTopTab, string, typeof Palette]>
                  ).map(([tabId, label, Icon]) => {
                    const active = rightTopTab === tabId;
                    return (
                      <button
                        key={tabId}
                        type="button"
                        onClick={() => setRightTopTab(tabId)}
                        className={`flex flex-1 items-center justify-center gap-1 rounded-md py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[var(--studio-panel)] text-[var(--studio-accent-text)] shadow-xs ring-1 ring-[var(--studio-border)]'
                            : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                        }`}
                      >
                        <Icon className="h-3 w-3 shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto studio-scroll">
                  {rightTopTab === 'color' && renderColorModule()}
                  {rightTopTab === 'brushes' && renderBrushesModule()}
                  {rightTopTab === 'history' && (
                    <HistoryPanel
                      history={history}
                      redoStack={redoStack}
                      onUndo={handleUndo}
                      onRedo={handleRedo}
                      onJumpToIndex={handleJumpHistory}
                    />
                  )}
                </div>
              </div>

              {/* Horizontal Drag Splitter */}
              <div
                onPointerDown={startRightSplitResize}
                className="h-1.5 shrink-0 cursor-ns-resize border-y border-[var(--studio-border)] bg-[var(--studio-panel-alt)] hover:bg-[var(--studio-accent)]/40 transition-colors"
                title="Arrastra para ajustar el tamaño entre Color y Capas"
              />

              {/* LOWER RIGHT DOCK: Capas / Efectos / Espacio */}
              <div className="flex flex-1 flex-col min-h-[160px] overflow-hidden">
                <div className="flex h-8 shrink-0 items-center border-b border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-1 gap-0.5">
                  {(
                    [
                      ['layers', 'Capas', Layers],
                      ['effects', 'Efectos', Sparkles],
                      ...(hasWorkspacePanel
                        ? [['workspace', activeWsMeta.shortLabel, Sliders] as const]
                        : []),
                    ] as Array<[RightBottomTab, string, typeof Layers]>
                  ).map(([tabId, label, Icon]) => {
                    const active = rightBottomTab === tabId;
                    return (
                      <button
                        key={tabId}
                        type="button"
                        onClick={() => setRightBottomTab(tabId)}
                        className={`flex flex-1 items-center justify-center gap-1 rounded-md py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[var(--studio-panel)] text-[var(--studio-accent-text)] shadow-xs ring-1 ring-[var(--studio-border)]'
                            : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                        }`}
                      >
                        <Icon className="h-3 w-3 shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto studio-scroll">
                  {rightBottomTab === 'layers' && renderLayersModule()}
                  {rightBottomTab === 'effects' && (
                    <EffectsPanel
                      layer={activeLayerObj}
                      onUpdateEffects={handleUpdateEffects}
                    />
                  )}
                  {rightBottomTab === 'workspace' && renderWorkspaceModule()}
                </div>
              </div>
            </aside>
          </>
        )}

        {/* Mobile / Tablet Slide-over Inspector Drawer */}
        {mobileRightOpen && (
          <div className="lg:hidden absolute inset-0 z-40 flex justify-end bg-black/35">
            <aside className="flex h-full w-72 max-w-[85vw] flex-col border-l border-[var(--studio-border)] bg-[var(--studio-panel)] shadow-2xl">
              <div className="flex h-10 shrink-0 items-center justify-between border-b border-[var(--studio-border)] px-2">
                <div className="flex items-center gap-1 overflow-x-auto studio-scroll">
                  {(
                    [
                      ['layers', 'Capas'],
                      ['color', 'Color'],
                      ['brushes', 'Pinceles'],
                      ['effects', 'Efectos'],
                      ['history', 'Historial'],
                      ...(hasWorkspacePanel
                        ? [['workspace', activeWsMeta.shortLabel] as [RightTab, string]]
                        : []),
                    ] as Array<[RightTab, string]>
                  ).map(([id, lbl]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRightTab(id)}
                      className={`shrink-0 rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                        rightTab === id
                          ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                          : 'text-[var(--studio-text-muted)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setMobileRightOpen(false)}
                  className="p-1 text-[var(--studio-text-muted)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto studio-scroll">
                {renderRightContent()}
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* Desktop PC Studio Status Bar */}
      <StatusBar
        tool={tool}
        cursorX={pointerMetrics.x}
        cursorY={pointerMetrics.y}
        pressure={pointerMetrics.pressure}
        canvasWidth={project.width}
        canvasHeight={project.height}
        zoomPct={Math.round(view.zoom * 100)}
        activeLayerName={activeLayerObj?.name ?? '—'}
        currentFrame={currentFrame}
        totalFrames={project.totalFrames}
        fps={project.fps}
        dirty={dirty}
      />

      {/* Compact Mobile Bottom Quick Bar for Android Touch Ergonomics */}
      <nav className="flex lg:hidden h-11 shrink-0 items-center justify-around border-t border-[var(--studio-border)] bg-[var(--studio-panel)] px-2 text-[11px] font-medium">
        <button
          type="button"
          onClick={() => {
            setRightTab('brushes');
            setMobileRightOpen(true);
          }}
          className="flex flex-col items-center gap-0.5 text-[var(--studio-text-muted)]"
        >
          <Brush className="h-4 w-4" />
          <span>Pinceles</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setRightTab('color');
            setMobileRightOpen(true);
          }}
          className="flex flex-col items-center gap-0.5 text-[var(--studio-text-muted)]"
        >
          <Palette className="h-4 w-4" />
          <span>Color</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setRightTab('layers');
            setMobileRightOpen(true);
          }}
          className="flex flex-col items-center gap-0.5 text-[var(--studio-text-muted)]"
        >
          <Layers className="h-4 w-4" />
          <span>Capas</span>
        </button>
        <button
          type="button"
          onClick={() => setPanels((p) => ({ ...p, timeline: !p.timeline }))}
          className={`flex flex-col items-center gap-0.5 ${
            panels.timeline ? 'text-[var(--studio-accent-text)]' : 'text-[var(--studio-text-muted)]'
          }`}
        >
          <Sliders className="h-4 w-4" />
          <span>Timeline</span>
        </button>
      </nav>

      {/* Modals */}
      {modal === 'projects' && (
        <ProjectsModal
          projects={projects}
          activeProjectId={project.id}
          onClose={() => setModal(null)}
          onOpenProject={(p) => {
            setProject(p);
            setActiveLayerId(p.layers[0]?.id ?? '');
            setCurrentFrame(p.startFrame || 1);
            setSelection(null);
            setVectorDraft(null);
            setHistory([]);
            setRedoStack([]);
            setDirty(false);
            showToast(`Abierto: ${p.name}`);
          }}
          onCreateProject={(p) => {
            void saveProjectToDB(p);
            setProjects((prev) => [p, ...prev.filter((x) => x.id !== p.id)]);
            setProject(p);
            setActiveLayerId(p.layers[0]?.id ?? '');
            setCurrentFrame(1);
            setSelection(null);
            setVectorDraft(null);
            setHistory([]);
            setRedoStack([]);
            setDirty(false);
            showToast(`Proyecto "${p.name}" creado.`);
          }}
          onDeleteProject={(id) => {
            void deleteProjectFromDB(id);
            setProjects((prev) => prev.filter((p) => p.id !== id));
          }}
        />
      )}

      {modal === 'export' && (
        <ExportModal
          project={project}
          currentFrame={currentFrame}
          vectorShapes={vectorShapes}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'theme' && (
        <ThemeModal
          theme={theme}
          onChangeTheme={(patch) => setTheme((t) => ({ ...t, ...patch }))}
          panels={panels}
          onChangePanels={(patch) => setPanels((p) => ({ ...p, ...patch }))}
          shortcuts={shortcuts}
          onChangeShortcut={(action, combo) =>
            setShortcuts((s) => ({ ...s, [action]: combo }))
          }
          onResetShortcuts={() => setShortcuts(DEFAULT_SHORTCUTS)}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'tutorials' && (
        <TutorialsModal
          onClose={() => setModal(null)}
          onRunAction={handleTutorialAction}
        />
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed bottom-14 left-1/2 z-[80] -translate-x-1/2 rounded-lg border border-[var(--studio-border-strong)] bg-[var(--studio-panel)] px-3.5 py-2 text-xs font-medium text-[var(--studio-text)] shadow-lg">
          {toast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
