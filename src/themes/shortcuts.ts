import type { ShortcutAction, ToolId, WorkspaceId } from '../types/studio';

export const DEFAULT_SHORTCUTS: Record<ShortcutAction, string> = {
  'tool-brush': 'B',
  'tool-eraser': 'E',
  'tool-fill': 'G',
  'tool-eyedropper': 'I',
  'tool-select-rect': 'M',
  'tool-transform': 'V',
  'tool-hand': 'H',
  'tool-zoom': 'Z',
  'tool-vector': 'P',
  undo: 'Ctrl+Z',
  redo: 'Ctrl+Shift+Z',
  save: 'Ctrl+S',
  open: 'Ctrl+O',
  new: 'Ctrl+N',
  copy: 'Ctrl+C',
  paste: 'Ctrl+V',
  'play-toggle': 'Enter',
  'prev-frame': 'ArrowLeft',
  'next-frame': 'ArrowRight',
  'zoom-in': '+',
  'zoom-out': '-',
  'zoom-fit': '0',
  'brush-smaller': '[',
  'brush-larger': ']',
  'swap-colors': 'X',
  'toggle-onion': 'O',
};

export const SHORTCUT_LABELS: Record<ShortcutAction, string> = {
  'tool-brush': 'Pincel',
  'tool-eraser': 'Borrador',
  'tool-fill': 'Relleno (Cubo)',
  'tool-eyedropper': 'Cuentagotas',
  'tool-select-rect': 'Selección rectangular',
  'tool-transform': 'Mover / Transformar',
  'tool-hand': 'Mano (Mover lienzo)',
  'tool-zoom': 'Zoom',
  'tool-vector': 'Pluma Bézier',
  undo: 'Deshacer',
  redo: 'Rehacer',
  save: 'Guardar proyecto',
  open: 'Abrir proyecto',
  new: 'Nuevo proyecto',
  copy: 'Copiar selección / cel',
  paste: 'Pegar',
  'play-toggle': 'Reproducir / Pausar',
  'prev-frame': 'Fotograma anterior',
  'next-frame': 'Fotograma siguiente',
  'zoom-in': 'Acercar lienzo',
  'zoom-out': 'Alejar lienzo',
  'zoom-fit': 'Ajustar a pantalla',
  'brush-smaller': 'Reducir pincel',
  'brush-larger': 'Ampliar pincel',
  'swap-colors': 'Intercambiar colores',
  'toggle-onion': 'Activar papel cebolla',
};

export const WORKSPACE_META: Array<{
  id: WorkspaceId;
  label: string;
  shortLabel: string;
  description: string;
  phase: 'Fase 1' | 'Fase 2' | 'Fase 3' | 'Fase 4';
}> = [
  {
    id: 'draw',
    label: 'Dibujo',
    shortLabel: 'Dibujo',
    description: 'Amplio lienzo de ilustración con pinceles, capas, simetría y color.',
    phase: 'Fase 1',
  },
  {
    id: 'animation',
    label: 'Animación',
    shortLabel: 'Animación',
    description: 'Línea de tiempo cuadro por cuadro, papel cebolla, exposición y reproducción.',
    phase: 'Fase 1',
  },
  {
    id: 'vector',
    label: 'Vectores',
    shortLabel: 'Vectores',
    description: 'Editor de trazos Bézier con exportación SVG limpia y rasterizado al fotograma.',
    phase: 'Fase 2',
  },
  {
    id: 'rigging',
    label: 'Rigging y PSD',
    shortLabel: 'Rigging',
    description: 'Guía jerárquica y lista de preparación PSD para personajes articulados.',
    phase: 'Fase 3',
  },
  {
    id: 'audio',
    label: 'Audio',
    shortLabel: 'Audio',
    description: 'Importa WAV, MP3 u OGG, visualiza ondas y sincroniza pistas con fotogramas.',
    phase: 'Fase 4',
  },
  {
    id: 'stage3d',
    label: 'Escenarios 3D',
    shortLabel: '3D',
    description: 'Guía de exportación para Blender y Prisma3D antes del importador WebGL.',
    phase: 'Fase 4',
  },
];

export const TOOL_HINTS: Record<ToolId, string> = {
  brush: 'Arrastra para dibujar. Detecta presión/inclinación de lápiz y aplica estabilizador.',
  eraser: 'Borra píxeles de la capa activa respetando la opacidad y tamaño configurados.',
  fill: 'Haz clic en un área cerrada para rellenar con tolerancia ajustable.',
  eyedropper: 'Haz clic sobre el lienzo para capturar el color visible exacto.',
  'select-rect': 'Arrastra para crear una selección rectangular. Luego usa Mover o Ctrl+C/V.',
  'select-ellipse': 'Arrastra para crear una selección elíptica.',
  'select-lasso': 'Dibuja a mano alzada un lazo cerrado para seleccionar una zona libre.',
  transform: 'Arrastra el contenido seleccionado o toda la capa para mover, escalar o rotar.',
  hand: 'Arrastra para desplazar el lienzo (también manteniendo Espacio).',
  zoom: 'Haz clic para acercar o Alt+Clic para alejar. También usa la rueda del ratón.',
  'shape-line': 'Arrastra para trazar una línea recta perfecta. Shift bloquea ángulo cada 45°.',
  'shape-rect': 'Arrastra para dibujar un rectángulo. Shift fuerza un cuadrado.',
  'shape-ellipse': 'Arrastra para dibujar una elipse. Shift fuerza un círculo.',
  'vector-pen': 'Haz clic para añadir nodos Bézier. Arrastra un nodo para curvarlo y exporta a SVG.',
};
