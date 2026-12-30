import type { ToolId, WorkspaceId } from '../types/studio';

export interface TutorialItem {
  id: string;
  number: number;
  title: string;
  category: 'Inicio' | 'Dibujo' | 'Animación' | 'Rigging y PSD' | 'Multimedia' | 'Exportación';
  duration: string;
  summary: string;
  steps: string[];
  tip: string;
  diagram:
    | 'project'
    | 'brush'
    | 'layers'
    | 'illustration'
    | 'framebyframe'
    | 'onion'
    | 'psd'
    | 'skeleton'
    | 'rig'
    | 'blender'
    | 'prisma3d'
    | 'audio'
    | 'vector'
    | 'export';
  actionLabel: string;
  targetWorkspace?: WorkspaceId;
  targetTool?: ToolId;
  openModal?: 'projects' | 'export';
  enableOnion?: boolean;
}

export const TUTORIALS: TutorialItem[] = [
  {
    id: 'create-project',
    number: 1,
    title: 'Cómo crear un proyecto',
    category: 'Inicio',
    duration: '2 min',
    summary: 'Elige resolución, FPS y color de papel independiente del tema pastel de la interfaz.',
    steps: [
      'Abre Archivo > Nuevo proyecto (o pulsa Ctrl + N).',
      'Selecciona una plantilla: Full HD (1920×1080), HD (1280×720), Cuadrado o Vertical.',
      'Elige la velocidad de animación: 12 FPS para animación tradicional o 24/30/60 FPS para mayor fluidez.',
      'Asigna una carpeta para mantener tus proyectos organizados en el navegador.',
    ],
    tip: 'Para empezar en tabletas o equipos modestos, 1280×720 a 12 FPS ofrece gran fluidez.',
    diagram: 'project',
    actionLabel: 'Abrir gestor de proyectos',
    openModal: 'projects',
  },
  {
    id: 'use-brushes',
    number: 2,
    title: 'Cómo utilizar los pinceles',
    category: 'Dibujo',
    duration: '3 min',
    summary: 'Configura lápiz, pluma G, marcador, aerógrafo, pintura, acuarela y textura pastel.',
    steps: [
      'Activa el Pincel con la tecla B o desde la barra izquierda.',
      'Abre la pestaña Pinceles en el panel derecho para elegir un motor.',
      'Ajusta Tamaño, Opacidad, Flujo y Estabilizador (valores 4–8 suavizan trazos temblorosos).',
      'Pulsa Guardar preajuste para conservar tu configuración favorita.',
    ],
    tip: 'Usa las teclas [ y ] para ajustar el tamaño del pincel sin apartar la vista del dibujo.',
    diagram: 'brush',
    actionLabel: 'Probar pincel',
    targetWorkspace: 'draw',
    targetTool: 'brush',
  },
  {
    id: 'work-with-layers',
    number: 3,
    title: 'Cómo trabajar con capas',
    category: 'Dibujo',
    duration: '3 min',
    summary: 'Separa boceto, tinta, color base y sombras usando opacidad, bloqueo alfa y recorte.',
    steps: [
      'Crea capas separadas desde el panel Capas (botón +).',
      'Activa Bloqueo alfa para pintar solo sobre los píxeles ya dibujados en esa capa.',
      'Usa Máscara de recorte para adherir sombras o luces a la capa inmediatamente inferior.',
      'Prueba modos de fusión como Multiplicar para sombras o Trama para brillos.',
    ],
    tip: 'Doble clic en el nombre de una capa te permite renombrarla en cualquier momento.',
    diagram: 'layers',
    actionLabel: 'Ir al modo Dibujo',
    targetWorkspace: 'draw',
  },
  {
    id: 'draw-illustration',
    number: 4,
    title: 'Cómo dibujar una ilustración',
    category: 'Dibujo',
    duration: '4 min',
    summary: 'Flujo recomendado: boceto ligero, simetría opcional, entintado limpio y color.',
    steps: [
      'Dibuja un boceto suelto en una capa inferior con Lápiz suave a baja opacidad.',
      'Si diseñas un rostro frontal, activa la regla de Simetría vertical en la barra superior.',
      'Crea una capa nueva arriba y entinta con Pluma G y estabilizador en 5 o 6.',
      'Usa Relleno (G) con tolerancia 25–40 en una capa debajo de la tinta para colorear.',
    ],
    tip: 'Voltea el lienzo horizontalmente con frecuencia para detectar problemas de proporción.',
    diagram: 'illustration',
    actionLabel: 'Usar Pluma',
    targetWorkspace: 'draw',
    targetTool: 'brush',
  },
  {
    id: 'frame-by-frame',
    number: 5,
    title: 'Cómo crear una animación cuadro por cuadro',
    category: 'Animación',
    duration: '4 min',
    summary: 'Domina fotogramas clave, duplicados, duración de exposición y reproducción.',
    steps: [
      'Cambia al espacio de trabajo Animación para ampliar la línea de tiempo inferior.',
      'Selecciona el fotograma donde quieras empezar y dibuja tu pose clave.',
      'Usa + Cel para crear un dibujo nuevo o Duplicar para modificar el trazo anterior.',
      'Arrastra el borde derecho de un bloque (cel) para alargar su exposición (ej. en doses o treses).',
      'Pulsa Enter o el botón Play para previsualizar en bucle.',
    ],
    tip: 'En 12 FPS, cada dibujo ocupa 1 fotograma; en 24 FPS, sostener 2 fotogramas da el look clásico.',
    diagram: 'framebyframe',
    actionLabel: 'Abrir espacio Animación',
    targetWorkspace: 'animation',
  },
  {
    id: 'onion-skin',
    number: 6,
    title: 'Cómo utilizar el papel cebolla',
    category: 'Animación',
    duration: '2 min',
    summary: 'Visualiza los fotogramas anteriores y posteriores en tonos pastel translúcidos.',
    steps: [
      'Activa Papel cebolla en la barra de la línea de tiempo o pulsa la tecla O.',
      'Los dibujos anteriores aparecen teñidos en rosa coral y los siguientes en azul cielo.',
      'Ajusta cuántos fotogramas atrás/adelante ver y su opacidad desde el menú de papel cebolla.',
      'Activa Ciclo/Bucle si animas un loop continuo como un salto o caminata.',
    ],
    tip: 'Usa 1–2 fotogramas previos y 1 posterior para mantener el lienzo despejado.',
    diagram: 'onion',
    actionLabel: 'Activar papel cebolla',
    targetWorkspace: 'animation',
    enableOnion: true,
  },
  {
    id: 'import-psd',
    number: 7,
    title: 'Cómo importar un personaje PSD',
    category: 'Rigging y PSD',
    duration: '4 min',
    summary: 'Prepara las capas de tu personaje con nombres claros para la Fase 3.',
    steps: [
      'Organiza el archivo PSD en grupos: Cabeza, Cabello, Ojos, Cejas, Boca, Cuello, Torso, Brazos y Piernas.',
      'Separa izquierda y derecha (Brazo izq, Mano izq, Pierna der) y dibuja un pequeño solape en las juntas.',
      'Evita efectos destructivos complejos o capas de ajuste; mantén transparencia real en cada pieza.',
      'Consulta la lista interactiva en el espacio Rigging y PSD para verificar tu estructura.',
    ],
    tip: 'El solape circular en codos y rodillas evita huecos al rotar articulaciones.',
    diagram: 'psd',
    actionLabel: 'Abrir guía PSD',
    targetWorkspace: 'rigging',
  },
  {
    id: 'create-skeleton',
    number: 8,
    title: 'Cómo crear un esqueleto',
    category: 'Rigging y PSD',
    duration: '3 min',
    summary: 'Aprende la jerarquía padre-hijo recomendada antes de construir un rig completo.',
    steps: [
      'Inicia siempre en el hueso raíz (Cadera / Pelvis) en el centro de gravedad.',
      'Conecta Columna → Pecho → Cuello → Cabeza en cadena ascendente.',
      'Emparenta Hombros y Brazos al Pecho, y Piernas a la Cadera.',
      'Mantén nombres únicos y consistentes para facilitar poses reutilizables.',
    ],
    tip: 'En Fase 3 podrás vincular visualmente cada capa PSD a su hueso sin destruir el dibujo original.',
    diagram: 'skeleton',
    actionLabel: 'Ver jerarquía',
    targetWorkspace: 'rigging',
  },
  {
    id: 'rig-character',
    number: 9,
    title: 'Cómo riggear un personaje',
    category: 'Rigging y PSD',
    duration: '4 min',
    summary: 'Diferencia entre cinemática directa (FK) e inversa (IK) para animar con naturalidad.',
    steps: [
      'Usa IK en las piernas para fijar los pies al suelo cuando la cadera sube o baja.',
      'Usa FK en brazos libres, coletas y accesorios para obtener arcos suaves.',
      'Reserva pines de deformación en zonas flexibles como bufandas o cabello largo.',
      'Crea una biblioteca de poses base: reposo, parpadeo, saludo y caminata.',
    ],
    tip: 'Combinar poses de rig con fotogramas dibujados a mano logra el look híbrido de estudio.',
    diagram: 'rig',
    actionLabel: 'Explorar Rigging',
    targetWorkspace: 'rigging',
  },
  {
    id: 'import-blender',
    number: 10,
    title: 'Cómo importar escenarios de Blender',
    category: 'Multimedia',
    duration: '3 min',
    summary: 'Exporta fondos 3D optimizados en GLB/GLTF sin depender de archivos .blend.',
    steps: [
      'En Blender, aplica escala y rotación (Ctrl + A) y verifica que las normales miren hacia afuera.',
      'Usa Archivo > Exportar > glTF 2.0 (.glb), activa Materiales y comprime texturas a 1024–2048 px.',
      'Incluye la cámara principal si deseas mantener el encuadre exacto en tu escena.',
      'Abre el espacio Escenarios 3D para revisar el checklist de preparación (soporte WebGL en Fase 4).',
    ],
    tip: 'Evita shaders procedurales complejos: hornea iluminación o colores base en texturas PNG.',
    diagram: 'blender',
    actionLabel: 'Abrir guía Blender',
    targetWorkspace: 'stage3d',
  },
  {
    id: 'use-prisma3d',
    number: 11,
    title: 'Cómo utilizar escenarios de Prisma3D',
    category: 'Multimedia',
    duration: '3 min',
    summary: 'Prepara fondos móviles ligeros desde Android para usarlos como referencia o fondo.',
    steps: [
      'En Prisma3D, simplifica la geometría para mantener buen rendimiento en Android y web.',
      'Exporta el proyecto como .OBJ o .GLTF (incluyendo texturas en una misma carpeta).',
      'Mantén el conteo bajo 30k–50k triángulos para fondos rápidos.',
      'Mientras tanto, puedes renderizar una captura PNG desde Prisma3D e importarla en una capa fondo.',
    ],
    tip: 'Guardar una referencia 2D del escenario en una capa inferior bloqueada acelera el storyboard.',
    diagram: 'prisma3d',
    actionLabel: 'Ver guía Prisma3D',
    targetWorkspace: 'stage3d',
  },
  {
    id: 'import-audio',
    number: 12,
    title: 'Cómo importar audio',
    category: 'Multimedia',
    duration: '3 min',
    summary: 'Sincroniza diálogos, música y efectos WAV, MP3 u OGG directamente en la línea de tiempo.',
    steps: [
      'Cambia al espacio de trabajo Audio o pulsa + Audio en la línea de tiempo.',
      'Selecciona un archivo WAV, MP3 u OGG compatible desde tu equipo.',
      'Visualiza la forma de onda y ajusta el fotograma de inicio, recorte y volumen.',
      'Añade marcadores de sonido en los acentos musicales o sílabas clave.',
      'Reproduce la animación con Enter para escuchar la pista sincronizada en tiempo real.',
    ],
    tip: 'Mantén una pista separada para diálogo y otra para música de fondo.',
    diagram: 'audio',
    actionLabel: 'Abrir espacio Audio',
    targetWorkspace: 'audio',
  },
  {
    id: 'use-vectors',
    number: 13,
    title: 'Cómo utilizar vectores',
    category: 'Dibujo',
    duration: '3 min',
    summary: 'Traza curvas Bézier limpias, edita nodos, rasteriza al fotograma o exporta a SVG.',
    steps: [
      'Activa el espacio Vectores o selecciona la Pluma Bézier (P).',
      'Haz clic en el lienzo para añadir nodos y arrastra los tiradores de control para suavizar curvas.',
      'Ajusta el color de trazo, grosor y relleno desde el panel Vectores.',
      'Usa Rasterizar a capa para fusionarlo con tu dibujo o Exportar SVG para conservar calidad infinita.',
    ],
    tip: 'Las curvas Bézier son ideales para fondos arquitectónicos, logotipos y props limpios.',
    diagram: 'vector',
    actionLabel: 'Usar Pluma Bézier',
    targetWorkspace: 'vector',
    targetTool: 'vector-pen',
  },
  {
    id: 'export-animation',
    number: 14,
    title: 'Cómo exportar una animación',
    category: 'Exportación',
    duration: '2 min',
    summary: 'Exporta PNG individual, secuencia PNG en ZIP, GIF animado o video WebM/MP4.',
    steps: [
      'Define el rango de inicio y final en la línea de tiempo si solo quieres exportar un fragmento.',
      'Abre Archivo > Exportar.',
      'Elige formato: PNG, Secuencia PNG (ZIP), GIF animado o Video WebM (MP4 si tu navegador lo admite).',
      'Ajusta resolución, calidad y transparencia del fondo, y pulsa Exportar.',
    ],
    tip: 'Las secuencias PNG conservan transparencia alfa para editar después en cualquier editor de video.',
    diagram: 'export',
    actionLabel: 'Abrir Exportar',
    openModal: 'export',
  },
];
