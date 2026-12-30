import type {
  CelData,
  LayerEffects,
  OnionSkinSettings,
  StudioLayer,
  StudioProject,
} from '../types/studio';
import { uid } from './drawingEngine';

export function createDefaultEffects(): LayerEffects {
  return {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    hueRotate: 0,
    blur: 0,
    shadowEnabled: false,
    shadowColor: '#8B799B',
    shadowBlur: 10,
    shadowX: 0,
    shadowY: 6,
    glowEnabled: false,
    glowColor: '#F6B8CC',
    glowBlur: 14,
  };
}

export function createDefaultOnionSkin(): OnionSkinSettings {
  return {
    enabled: true,
    prevFrames: 2,
    nextFrames: 1,
    prevOpacity: 0.34,
    nextOpacity: 0.24,
    prevColor: '#E87A90',
    nextColor: '#5FA8D3',
    loopWrap: true,
    activeLayerOnly: false,
  };
}

export function getCelAtFrame(layer: StudioLayer, frame: number): CelData | null {
  for (const cel of layer.cels) {
    if (frame >= cel.startFrame && frame < cel.startFrame + cel.duration) {
      return cel;
    }
  }
  return null;
}

export function getOnionFrames(
  currentFrame: number,
  startFrame: number,
  endFrame: number,
  settings: OnionSkinSettings
): Array<{ frame: number; type: 'prev' | 'next'; distance: number; opacity: number }> {
  if (!settings.enabled) return [];
  const result: Array<{
    frame: number;
    type: 'prev' | 'next';
    distance: number;
    opacity: number;
  }> = [];
  const range = Math.max(1, endFrame - startFrame + 1);

  for (let d = 1; d <= settings.prevFrames; d++) {
    let f = currentFrame - d;
    if (f < startFrame) {
      if (settings.loopWrap) {
        f = startFrame + (((f - startFrame) % range) + range) % range;
      } else {
        continue;
      }
    }
    if (f !== currentFrame && !result.some((r) => r.frame === f)) {
      const falloff = 1 - (d - 1) / Math.max(1, settings.prevFrames + 0.5);
      result.push({
        frame: f,
        type: 'prev',
        distance: d,
        opacity: settings.prevOpacity * falloff,
      });
    }
  }

  for (let d = 1; d <= settings.nextFrames; d++) {
    let f = currentFrame + d;
    if (f > endFrame) {
      if (settings.loopWrap) {
        f = startFrame + ((f - startFrame) % range);
      } else {
        continue;
      }
    }
    if (f !== currentFrame && !result.some((r) => r.frame === f)) {
      const falloff = 1 - (d - 1) / Math.max(1, settings.nextFrames + 0.5);
      result.push({
        frame: f,
        type: 'next',
        distance: d,
        opacity: settings.nextOpacity * falloff,
      });
    }
  }

  return result;
}

export function buildLayerFilterCSS(effects: LayerEffects): string {
  const parts: string[] = [];
  if (effects.brightness !== 100) parts.push(`brightness(${effects.brightness}%)`);
  if (effects.contrast !== 100) parts.push(`contrast(${effects.contrast}%)`);
  if (effects.saturation !== 100) parts.push(`saturate(${effects.saturation}%)`);
  if (effects.hueRotate !== 0) parts.push(`hue-rotate(${effects.hueRotate}deg)`);
  if (effects.blur > 0) parts.push(`blur(${effects.blur}px)`);
  if (effects.shadowEnabled) {
    parts.push(
      `drop-shadow(${effects.shadowX}px ${effects.shadowY}px ${effects.shadowBlur}px ${effects.shadowColor})`
    );
  }
  if (effects.glowEnabled) {
    parts.push(`drop-shadow(0 0 ${effects.glowBlur}px ${effects.glowColor})`);
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function createBlankLayer(
  name: string,
  totalFrames: number,
  type: StudioLayer['type'] = 'raster'
): StudioLayer {
  return {
    id: uid('layer'),
    name,
    type,
    visible: true,
    locked: false,
    alphaLock: false,
    clippingMask: false,
    maskEnabled: false,
    opacity: 1,
    blendMode: 'source-over',
    effects: createDefaultEffects(),
    cels:
      type === 'raster'
        ? [
            {
              id: uid('cel'),
              startFrame: 1,
              duration: Math.max(1, totalFrames),
              isKeyframe: true,
              imageData: '',
            },
          ]
        : [],
    vectors: type === 'vector' ? [] : undefined,
  };
}

export function createBlankProject(opts: {
  name: string;
  folder?: string;
  width: number;
  height: number;
  fps: 12 | 24 | 30 | 60;
  totalFrames?: number;
  backgroundColor?: string;
  backgroundTransparent?: boolean;
}): StudioProject {
  const totalFrames = opts.totalFrames ?? 24;
  const now = Date.now();
  return {
    id: uid('proj'),
    name: opts.name.trim() || 'Sin título',
    folder: opts.folder?.trim() || 'Mis animaciones',
    width: opts.width,
    height: opts.height,
    fps: opts.fps,
    totalFrames,
    startFrame: 1,
    endFrame: totalFrames,
    backgroundColor: opts.backgroundColor ?? '#FFFDF9',
    backgroundTransparent: opts.backgroundTransparent ?? false,
    layers: [
      createBlankLayer('Tinta / Animación', totalFrames),
      createBlankLayer('Boceto', totalFrames),
    ],
    markers: [{ id: uid('mk'), frame: 1, label: 'Inicio', color: '#E58FA8' }],
    audioTracks: [],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Generates an immediately inspiring 8-frame pastel bouncing ball animation
 * (with squash & stretch, motion arc guide, soft shadow, and cute glossy shine)
 * so the user can hit Play, toggle Onion Skin, and start drawing right away.
 */
export function createStarterProject(): StudioProject {
  const width = 960;
  const height = 540;
  const fps = 12 as const;
  const totalFrames = 16;
  const now = Date.now();

  const renderToUrl = (drawFn: (ctx: CanvasRenderingContext2D) => void): string => {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d')!;
    drawFn(ctx);
    return c.toDataURL('image/png');
  };

  // Layer 1: Soft pastel horizon & motion arc guide (held for all 16 frames)
  const guideImg = renderToUrl((ctx) => {
    // Subtle horizon floor
    const floorGrad = ctx.createLinearGradient(0, 420, 0, height);
    floorGrad.addColorStop(0, '#F5EBF1');
    floorGrad.addColorStop(1, '#EADDEE');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 428, width, height - 428);

    ctx.strokeStyle = '#D9C8DF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 428);
    ctx.lineTo(width, 428);
    ctx.stroke();

    // Soft pastel clouds in background
    const drawCloud = (cx: number, cy: number, s: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(cx, cy, 32 * s, 0, Math.PI * 2);
      ctx.arc(cx + 30 * s, cy - 12 * s, 38 * s, 0, Math.PI * 2);
      ctx.arc(cx + 68 * s, cy - 4 * s, 30 * s, 0, Math.PI * 2);
      ctx.arc(cx + 92 * s, cy + 6 * s, 22 * s, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud(130, 140, 1.0, 'rgba(234, 244, 252, 0.85)');
    drawCloud(690, 118, 1.15, 'rgba(243, 236, 250, 0.82)');

    // Dashed motion guide arc
    ctx.save();
    ctx.setLineDash([7, 9]);
    ctx.strokeStyle = 'rgba(181, 144, 214, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(480, 128);
    ctx.lineTo(480, 398);
    ctx.stroke();
    ctx.restore();
  });

  // 8-pose bouncing ball sequence (each held 2 frames = 16 frames total!)
  const poses = [
    { y: 126, rx: 46, ry: 46, shadowW: 30, shadowA: 0.14 }, // apex
    { y: 162, rx: 43, ry: 50, shadowW: 36, shadowA: 0.18 },
    { y: 242, rx: 38, ry: 56, shadowW: 48, shadowA: 0.24 },
    { y: 342, rx: 36, ry: 58, shadowW: 58, shadowA: 0.31 },
    { y: 400, rx: 64, ry: 30, shadowW: 78, shadowA: 0.42 }, // impact squash!
    { y: 326, rx: 37, ry: 57, shadowW: 54, shadowA: 0.28 },
    { y: 222, rx: 40, ry: 52, shadowW: 44, shadowA: 0.21 },
    { y: 152, rx: 44, ry: 48, shadowW: 34, shadowA: 0.16 },
  ];

  const shadowCels: CelData[] = [];
  const ballCels: CelData[] = [];
  const faceCels: CelData[] = [];

  poses.forEach((pose, idx) => {
    const startFrame = idx * 2 + 1;
    const shadowUrl = renderToUrl((ctx) => {
      ctx.fillStyle = `rgba(118, 92, 134, ${pose.shadowA})`;
      ctx.beginPath();
      ctx.ellipse(480, 434, pose.shadowW, 10 + (pose.shadowW / 78) * 5, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    shadowCels.push({
      id: uid('cel'),
      startFrame,
      duration: 2,
      isKeyframe: idx === 0 || idx === 4,
      imageData: shadowUrl,
    });

    const ballUrl = renderToUrl((ctx) => {
      const cx = 480;
      const cy = pose.y;
      ctx.save();
      // Main pastel sphere fill
      const grad = ctx.createRadialGradient(cx - pose.rx * 0.28, cy - pose.ry * 0.3, 6, cx, cy, Math.max(pose.rx, pose.ry) * 1.1);
      grad.addColorStop(0, '#FFE3EE');
      grad.addColorStop(0.55, '#F2A3BE');
      grad.addColorStop(1, '#DC799A');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, pose.rx, pose.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Warm ink outline
      ctx.strokeStyle = '#6E3B50';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Soft highlight crescent
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(cx - pose.rx * 0.32, cy - pose.ry * 0.34, pose.rx * 0.22, pose.ry * 0.13, -0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ballCels.push({
      id: uid('cel'),
      startFrame,
      duration: 2,
      isKeyframe: idx === 0 || idx === 4,
      imageData: ballUrl,
      label: idx === 0 ? 'Arriba' : idx === 4 ? 'Impacto' : undefined,
    });

    const faceUrl = renderToUrl((ctx) => {
      const cx = 480;
      const cy = pose.y + 4;
      ctx.save();
      ctx.fillStyle = '#5B2D40';
      ctx.strokeStyle = '#5B2D40';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      if (idx === 4) {
        // Happy squint on impact
        ctx.beginPath();
        ctx.moveTo(cx - 20, cy - 2);
        ctx.lineTo(cx - 10, cy + 3);
        ctx.lineTo(cx - 20, cy + 7);
        ctx.moveTo(cx + 20, cy - 2);
        ctx.lineTo(cx + 10, cy + 3);
        ctx.lineTo(cx + 20, cy + 7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy + 6, 7, 0.1, Math.PI - 0.1);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx - 13, cy - 2, 4.2, 0, Math.PI * 2);
        ctx.arc(cx + 13, cy - 2, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 6.5, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
      // Rosy cheeks
      ctx.fillStyle = 'rgba(229, 92, 124, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx - 22, cy + 6, 6, 3.6, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 22, cy + 6, 6, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    faceCels.push({
      id: uid('cel'),
      startFrame,
      duration: 2,
      isKeyframe: idx === 0 || idx === 4,
      imageData: faceUrl,
    });
  });

  return {
    id: 'starter-rebote-pastel',
    name: 'Rebote Pastel (Demo)',
    folder: 'Tutoriales',
    width,
    height,
    fps,
    totalFrames,
    startFrame: 1,
    endFrame: totalFrames,
    backgroundColor: '#FFFDFB',
    backgroundTransparent: false,
    layers: [
      {
        id: 'layer-face',
        name: 'Expresión',
        type: 'raster',
        visible: true,
        locked: false,
        alphaLock: false,
        clippingMask: false,
        maskEnabled: false,
        opacity: 1,
        blendMode: 'source-over',
        effects: createDefaultEffects(),
        cels: faceCels,
      },
      {
        id: 'layer-ball',
        name: 'Personaje (Pelota)',
        type: 'raster',
        visible: true,
        locked: false,
        alphaLock: false,
        clippingMask: false,
        maskEnabled: false,
        opacity: 1,
        blendMode: 'source-over',
        effects: createDefaultEffects(),
        cels: ballCels,
      },
      {
        id: 'layer-shadow',
        name: 'Sombra suelo',
        type: 'raster',
        visible: true,
        locked: false,
        alphaLock: false,
        clippingMask: false,
        maskEnabled: false,
        opacity: 0.9,
        blendMode: 'multiply',
        effects: createDefaultEffects(),
        cels: shadowCels,
      },
      {
        id: 'layer-bg-guide',
        name: 'Fondo y guía de arco',
        type: 'raster',
        visible: true,
        locked: true,
        alphaLock: false,
        clippingMask: false,
        maskEnabled: false,
        opacity: 1,
        blendMode: 'source-over',
        effects: createDefaultEffects(),
        cels: [
          {
            id: uid('cel'),
            startFrame: 1,
            duration: totalFrames,
            isKeyframe: true,
            imageData: guideImg,
            label: 'Fondo',
          },
        ],
      },
    ],
    markers: [
      { id: uid('mk'), frame: 1, label: 'Ápex', color: '#9294DC' },
      { id: uid('mk'), frame: 9, label: 'Impacto', color: '#E58FA8' },
    ],
    audioTracks: [],
    createdAt: now,
    updatedAt: now,
  };
}
