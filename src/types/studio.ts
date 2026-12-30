export type ToolId =
  | 'brush'
  | 'eraser'
  | 'fill'
  | 'eyedropper'
  | 'select-rect'
  | 'select-ellipse'
  | 'select-lasso'
  | 'transform'
  | 'hand'
  | 'zoom'
  | 'shape-line'
  | 'shape-rect'
  | 'shape-ellipse'
  | 'vector-pen';

export type BrushEngineType =
  | 'pencil'
  | 'pen'
  | 'marker'
  | 'airbrush'
  | 'paint'
  | 'watercolor'
  | 'texture'
  | 'eraser';

export type SymmetryMode = 'none' | 'vertical' | 'horizontal' | 'quad' | 'radial';

export type BlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference';

export type WorkspaceId =
  | 'draw'
  | 'animation'
  | 'rigging'
  | 'vector'
  | 'audio'
  | 'stage3d';

export type ThemePresetId =
  | 'rosa'
  | 'lila'
  | 'lavanda'
  | 'cielo'
  | 'menta'
  | 'crema'
  | 'durazno'
  | 'neutro'
  | 'custom';

export type ShapeFillMode = 'stroke' | 'fill' | 'both';

export interface BrushPreset {
  id: string;
  name: string;
  engine: BrushEngineType;
  size: number;
  minSize: number;
  maxSize: number;
  opacity: number;
  flow: number;
  spacing: number;
  stabilizer: number;
  hardness: number;
  scatter: number;
  usePressureSize: boolean;
  usePressureOpacity: boolean;
  useTiltAngle: boolean;
  isCustom?: boolean;
}

export interface LayerEffects {
  brightness: number; // 0..200 (%)
  contrast: number; // 0..200 (%)
  saturation: number; // 0..200 (%)
  hueRotate: number; // -180..180 (deg)
  blur: number; // 0..20 (px)
  shadowEnabled: boolean;
  shadowColor: string;
  shadowBlur: number;
  shadowX: number;
  shadowY: number;
  glowEnabled: boolean;
  glowColor: string;
  glowBlur: number;
}

export interface CelData {
  id: string;
  startFrame: number; // 1-indexed inclusive
  duration: number; // >= 1
  isKeyframe: boolean;
  /** Data URL PNG string of the cel raster image (empty string or omitted if blank). */
  imageData: string;
  label?: string;
}

export interface VectorPoint {
  x: number;
  y: number;
  cp1x?: number;
  cp1y?: number;
  cp2x?: number;
  cp2y?: number;
}

export interface VectorShape {
  id: string;
  points: VectorPoint[];
  closed: boolean;
  strokeColor: string;
  strokeWidth: number;
  fillColor: string;
  fillEnabled: boolean;
  opacity: number;
}

export interface StudioLayer {
  id: string;
  name: string;
  type: 'raster' | 'vector' | 'group';
  visible: boolean;
  locked: boolean;
  alphaLock: boolean;
  clippingMask: boolean;
  maskEnabled: boolean;
  opacity: number; // 0..1
  blendMode: BlendMode;
  colorTag?: string;
  expanded?: boolean;
  parentId?: string | null;
  effects: LayerEffects;
  cels: CelData[];
  vectors?: VectorShape[];
}

export interface TimelineMarker {
  id: string;
  frame: number;
  label: string;
  color: string;
}

export interface AudioMarker {
  id: string;
  timeSec: number;
  label: string;
}

export interface AudioTrack {
  id: string;
  name: string;
  /** Base64 data URL for local persistence in IndexedDB / .pms.json */
  dataUrl: string;
  mimeType: string;
  durationSec: number;
  startFrame: number;
  trimStartSec: number;
  trimEndSec: number;
  volume: number; // 0..1
  muted: boolean;
  peaks: number[]; // normalized 0..1 waveform summary
  markers: AudioMarker[];
}

export interface ColorPalette {
  id: string;
  name: string;
  colors: string[];
  isPreset?: boolean;
}

export interface StudioProject {
  id: string;
  name: string;
  folder: string;
  width: number;
  height: number;
  fps: 12 | 24 | 30 | 60;
  totalFrames: number;
  startFrame: number;
  endFrame: number;
  backgroundColor: string;
  backgroundTransparent: boolean;
  layers: StudioLayer[];
  markers: TimelineMarker[];
  audioTracks: AudioTrack[];
  createdAt: number;
  updatedAt: number;
  thumbnailDataUrl?: string;
}

export interface OnionSkinSettings {
  enabled: boolean;
  prevFrames: number; // 0..4
  nextFrames: number; // 0..4
  prevOpacity: number; // 0.05..0.8
  nextOpacity: number; // 0.05..0.8
  prevColor: string;
  nextColor: string;
  loopWrap: boolean;
  activeLayerOnly: boolean;
}

export interface CanvasViewState {
  zoom: number; // 0.1..10
  panX: number;
  panY: number;
  rotation: number; // degrees
  flipX: boolean;
  flipY: boolean;
  showGrid: boolean;
  gridSize: number;
}

export interface SelectionState {
  type: 'rect' | 'ellipse' | 'lasso';
  x: number;
  y: number;
  width: number;
  height: number;
  points?: Array<{ x: number; y: number }>;
  floatingImage?: string; // extracted dataURL when transforming/moving
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
}

export interface ThemeConfig {
  mode: 'light' | 'dark';
  preset: ThemePresetId;
  customAccent: string;
  customSoft: string;
}

export interface PanelVisibility {
  leftRail: boolean;
  rightPanel: boolean;
  timeline: boolean;
  toolOptions: boolean;
}

export type ShortcutAction =
  | 'tool-brush'
  | 'tool-eraser'
  | 'tool-fill'
  | 'tool-eyedropper'
  | 'tool-select-rect'
  | 'tool-transform'
  | 'tool-hand'
  | 'tool-zoom'
  | 'tool-vector'
  | 'undo'
  | 'redo'
  | 'save'
  | 'open'
  | 'new'
  | 'copy'
  | 'paste'
  | 'play-toggle'
  | 'prev-frame'
  | 'next-frame'
  | 'zoom-in'
  | 'zoom-out'
  | 'zoom-fit'
  | 'brush-smaller'
  | 'brush-larger'
  | 'swap-colors'
  | 'toggle-onion';

export interface HistoryEntry {
  label: string;
  layerId: string;
  celId: string;
  startFrame: number;
  beforeData: string;
  afterData: string;
}
