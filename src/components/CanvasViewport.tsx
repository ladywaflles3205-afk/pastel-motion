import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BrushPreset,
  CanvasViewState,
  OnionSkinSettings,
  SelectionState,
  ShapeFillMode,
  StudioLayer,
  StudioProject,
  SymmetryMode,
  ToolId,
  VectorShape,
} from '../types/studio';
import {
  buildLayerFilterCSS,
  getCelAtFrame,
  getOnionFrames,
} from '../engine/animationEngine';
import { rgbToHex } from '../engine/colorUtils';
import {
  drawBrushDab,
  drawGeometricShape,
  drawStrokeSegment,
  floodFillCanvas,
  getSymmetryPoints,
  smoothPoint,
  type StrokePoint,
} from '../engine/drawingEngine';
import { drawVectorShape, loadImageCached } from '../engine/exportEngine';
import { CanvasRulers } from './CanvasRulers';

interface CanvasViewportProps {
  project: StudioProject;
  activeLayerId: string;
  currentFrame: number;
  isPlaying: boolean;
  tool: ToolId;
  activeBrush: BrushPreset;
  primaryColor: string;
  secondaryColor: string;
  fillTolerance: number;
  shapeFillMode: ShapeFillMode;
  symmetry: SymmetryMode;
  onionSkin: OnionSkinSettings;
  view: CanvasViewState;
  spaceHeld: boolean;
  selection: SelectionState | null;
  onChangeSelection: (sel: SelectionState | null) => void;
  onChangeView: (patch: Partial<CanvasViewState>) => void;
  onPickColor: (hex: string) => void;
  onCommitCel: (layerId: string, frame: number, beforeData: string, afterData: string, label: string) => void;
  vectorDraft: VectorShape | null;
  vectorShapes: VectorShape[];
  onUpdateVectorDraft: (shape: VectorShape | null) => void;
  showRulers?: boolean;
  onPointerMetrics?: (metrics: { x: number; y: number; pressure: number }) => void;
  onRegisterCanvasAPI?: (api: {
    getActiveCelData: () => string;
    commitSelection: () => void;
    clearSelection: () => void;
    rasterizeVectors: (shapes: VectorShape[]) => void;
  }) => void;
}

export function CanvasViewport({
  project,
  activeLayerId,
  currentFrame,
  isPlaying,
  tool,
  activeBrush,
  primaryColor,
  secondaryColor,
  fillTolerance,
  shapeFillMode,
  symmetry,
  onionSkin,
  view,
  spaceHeld,
  selection,
  onChangeSelection,
  onChangeView,
  onPickColor,
  onCommitCel,
  vectorDraft,
  vectorShapes,
  onUpdateVectorDraft,
  showRulers = false,
  onPointerMetrics,
  onRegisterCanvasAPI,
}: CanvasViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const compositeCanvasRef = useRef<HTMLCanvasElement>(null);
  const liveOverlayRef = useRef<HTMLCanvasElement>(null);
  const activeLayerBufRef = useRef<HTMLCanvasElement | null>(null);
  const onionBufRef = useRef<HTMLCanvasElement | null>(null);
  const tintBufRef = useRef<HTMLCanvasElement | null>(null);
  const layerScratchRef = useRef<HTMLCanvasElement | null>(null);
  const clipBufRef = useRef<HTMLCanvasElement | null>(null);

  const renderSeqRef = useRef(0);
  const strokeSeqRef = useRef(0);
  const isDrawingRef = useRef(false);
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const lastRawPointRef = useRef<StrokePoint | null>(null);
  const lastSmoothRef = useRef<StrokePoint | null>(null);
  const beforeStrokeDataRef = useRef<string>('');
  const shapeStartRef = useRef<{ x: number; y: number } | null>(null);
  const lassoPointsRef = useRef<Array<{ x: number; y: number }>>([]);
  const transformDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Two-finger pinch zoom tracking for Android / tablets
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number; panX: number; panY: number; cx: number; cy: number } | null>(null);

  const [cursorPos, setCursorPos] = useState<{
    x: number;
    y: number;
    screenX: number;
    screenY: number;
    visible: boolean;
  }>({
    x: 0,
    y: 0,
    screenX: 0,
    screenY: 0,
    visible: false,
  });
  const [draggingVectorNode, setDraggingVectorNode] = useState<number | null>(null);
  const dragNodeOrigRef = useRef<{ x: number; y: number } | null>(null);
  const [revision, setRevision] = useState(0);
  const [vpSize, setVpSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) setVpSize({ w: Math.round(r.width), h: Math.round(r.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const activeLayer: StudioLayer | undefined =
    project.layers.find((l) => l.id === activeLayerId) ?? project.layers[0];

  const ensureBuffers = useCallback(() => {
    for (const ref of [
      activeLayerBufRef,
      onionBufRef,
      tintBufRef,
      layerScratchRef,
      clipBufRef,
    ]) {
      if (!ref.current) {
        ref.current = document.createElement('canvas');
      }
      if (ref.current.width !== project.width || ref.current.height !== project.height) {
        ref.current.width = project.width;
        ref.current.height = project.height;
      }
    }
  }, [project.width, project.height]);

  // Convert client coordinates into canvas pixel coordinates (accounting for zoom, pan, flip, rotation)
  const clientToCanvas = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const container = containerRef.current;
      if (!container) return { x: 0, y: 0 };
      const rect = container.getBoundingClientRect();
      let dx = clientX - (rect.left + rect.width / 2 + view.panX);
      let dy = clientY - (rect.top + rect.height / 2 + view.panY);

      // Inverse rotation
      if (view.rotation !== 0) {
        const rad = (-view.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const rx = dx * cos - dy * sin;
        const ry = dx * sin + dy * cos;
        dx = rx;
        dy = ry;
      }
      if (view.flipX) dx = -dx;
      if (view.flipY) dy = -dy;
      dx /= view.zoom;
      dy /= view.zoom;

      return {
        x: dx + project.width / 2,
        y: dy + project.height / 2,
      };
    },
    [view, project.width, project.height]
  );

  // Main composite renderer
  const renderComposite = useCallback(
    async (useLiveActiveBuffer = false) => {
      const seq = ++renderSeqRef.current;
      const canvas = compositeCanvasRef.current;
      if (!canvas) return;
      ensureBuffers();
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = project.width;
      const h = project.height;

      // Preload all needed images BEFORE mutating the visible canvas to prevent flicker/tearing
      const onionData: Array<{
        opacity: number;
        color: string;
        images: Array<{ img: HTMLImageElement; opacity: number }>;
      }> = [];

      if (!isPlaying && onionSkin.enabled) {
        const onionTargets = getOnionFrames(
          currentFrame,
          project.startFrame,
          project.endFrame,
          onionSkin
        );
        const layersToDraw = onionSkin.activeLayerOnly
          ? activeLayer
            ? [activeLayer]
            : []
          : [...project.layers].reverse();

        for (const target of onionTargets) {
          const images: Array<{ img: HTMLImageElement; opacity: number }> = [];
          for (const layer of layersToDraw) {
            if (!layer.visible || layer.type !== 'raster') continue;
            const cel = getCelAtFrame(layer, target.frame);
            if (!cel?.imageData) continue;
            const img = await loadImageCached(cel.imageData);
            if (seq !== renderSeqRef.current) return;
            if (img) images.push({ img, opacity: layer.opacity });
          }
          if (images.length > 0) {
            onionData.push({
              opacity: target.opacity,
              color: target.type === 'prev' ? onionSkin.prevColor : onionSkin.nextColor,
              images,
            });
          }
        }
      }

      const ordered = [...project.layers].reverse();
      const layerImages = new Map<string, HTMLImageElement>();
      for (const layer of ordered) {
        if (!layer.visible || layer.type !== 'raster') continue;
        if (useLiveActiveBuffer && layer.id === activeLayerId && activeLayerBufRef.current) {
          continue;
        }
        const cel = getCelAtFrame(layer, currentFrame);
        if (cel?.imageData) {
          const img = await loadImageCached(cel.imageData);
          if (seq !== renderSeqRef.current) return;
          if (img) layerImages.set(layer.id, img);
        }
      }

      let floatImg: HTMLImageElement | null = null;
      if (selection?.floatingImage) {
        floatImg = await loadImageCached(selection.floatingImage);
        if (seq !== renderSeqRef.current) return;
      }

      // Synchronous paint phase (no awaits from here -> atomic frame output!)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);

      // 1. Background (independent from UI pastel theme!)
      if (!project.backgroundTransparent) {
        ctx.fillStyle = project.backgroundColor;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Onion skin (only when not playing)
      if (onionData.length > 0) {
        const obuf = onionBufRef.current!;
        const octx = obuf.getContext('2d')!;
        const tbuf = tintBufRef.current!;
        const tctx = tbuf.getContext('2d')!;

        for (const item of onionData) {
          octx.clearRect(0, 0, w, h);
          for (const entry of item.images) {
            octx.save();
            octx.globalAlpha = entry.opacity;
            octx.drawImage(entry.img, 0, 0, w, h);
            octx.restore();
          }
          tctx.clearRect(0, 0, w, h);
          tctx.globalCompositeOperation = 'source-over';
          tctx.drawImage(obuf, 0, 0);
          tctx.globalCompositeOperation = 'source-in';
          tctx.fillStyle = item.color;
          tctx.fillRect(0, 0, w, h);
          tctx.globalCompositeOperation = 'source-over';

          ctx.save();
          ctx.globalAlpha = item.opacity;
          ctx.drawImage(tbuf, 0, 0);
          ctx.restore();
        }
      }

      // 3. Layers bottom-to-top
      const scratch = layerScratchRef.current!;
      const sctx = scratch.getContext('2d')!;
      const clipBuf = clipBufRef.current!;
      const clipCtx = clipBuf.getContext('2d')!;
      let prevLayerCanvas: HTMLCanvasElement | null = null;

      for (const layer of ordered) {
        if (!layer.visible || layer.type === 'group') continue;

        let sourceCanvas: HTMLCanvasElement | null = null;
        if (useLiveActiveBuffer && layer.id === activeLayerId && activeLayerBufRef.current) {
          sourceCanvas = activeLayerBufRef.current;
        } else if (layer.type === 'raster') {
          const img = layerImages.get(layer.id);
          if (img) {
            sctx.clearRect(0, 0, w, h);
            sctx.drawImage(img, 0, 0, w, h);
            sourceCanvas = scratch;
          }
        }

        if (!sourceCanvas && layer.type !== 'vector') {
          prevLayerCanvas = null;
          continue;
        }

        ctx.save();
        ctx.globalAlpha = layer.opacity;
        ctx.globalCompositeOperation = layer.blendMode;
        ctx.filter = buildLayerFilterCSS(layer.effects);

        if (layer.clippingMask && prevLayerCanvas && sourceCanvas) {
          clipCtx.clearRect(0, 0, w, h);
          clipCtx.globalCompositeOperation = 'source-over';
          clipCtx.drawImage(sourceCanvas, 0, 0);
          clipCtx.globalCompositeOperation = 'destination-in';
          clipCtx.drawImage(prevLayerCanvas, 0, 0);
          clipCtx.globalCompositeOperation = 'source-over';
          ctx.drawImage(clipBuf, 0, 0);
        } else if (sourceCanvas) {
          ctx.drawImage(sourceCanvas, 0, 0);
          // Snapshot for next potential clipping mask using dedicated buffer (no reuse conflict)
          const tbuf = tintBufRef.current!;
          tbuf.getContext('2d')!.clearRect(0, 0, w, h);
          tbuf.getContext('2d')!.drawImage(sourceCanvas, 0, 0);
          prevLayerCanvas = tbuf;
        }
        ctx.restore();
      }

      // 4. Floating selection preview (if user is moving/transforming pixels)
      if (selection?.floatingImage && floatImg) {
        ctx.save();
        const cx = selection.x + selection.width / 2;
        const cy = selection.y + selection.height / 2;
        ctx.translate(cx, cy);
        if (selection.rotation) ctx.rotate((selection.rotation * Math.PI) / 180);
        ctx.drawImage(
          floatImg,
          -selection.width / 2,
          -selection.height / 2,
          selection.width,
          selection.height
        );
        ctx.restore();
      }

      // 5. Vector shapes overlay
      if (vectorShapes.length > 0 || vectorDraft) {
        for (const vs of vectorShapes) drawVectorShape(ctx, vs);
        if (vectorDraft) drawVectorShape(ctx, vectorDraft);
      }
    },
    [
      project,
      currentFrame,
      isPlaying,
      onionSkin,
      activeLayer,
      activeLayerId,
      selection,
      vectorShapes,
      vectorDraft,
      ensureBuffers,
    ]
  );

  useEffect(() => {
    void renderComposite(false);
  }, [renderComposite, revision]);

  // Helper to load the current cel into activeLayerBufRef
  const loadActiveCelIntoBuffer = useCallback(async (): Promise<string> => {
    ensureBuffers();
    const buf = activeLayerBufRef.current!;
    const bctx = buf.getContext('2d')!;
    bctx.clearRect(0, 0, project.width, project.height);
    if (!activeLayer) return '';
    const cel = getCelAtFrame(activeLayer, currentFrame);
    const data = cel?.imageData || '';
    if (data) {
      const img = await loadImageCached(data);
      if (img) bctx.drawImage(img, 0, 0, project.width, project.height);
    }
    return data;
  }, [activeLayer, currentFrame, ensureBuffers, project.width, project.height]);

  const commitFloatingSelection = useCallback(async () => {
    if (!selection?.floatingImage || !activeLayer || activeLayer.locked) {
      onChangeSelection(null);
      return;
    }
    const before = await loadActiveCelIntoBuffer();
    const buf = activeLayerBufRef.current!;
    const bctx = buf.getContext('2d')!;
    const img = await loadImageCached(selection.floatingImage);
    if (img) {
      bctx.save();
      const cx = selection.x + selection.width / 2;
      const cy = selection.y + selection.height / 2;
      bctx.translate(cx, cy);
      if (selection.rotation) bctx.rotate((selection.rotation * Math.PI) / 180);
      bctx.drawImage(
        img,
        -selection.width / 2,
        -selection.height / 2,
        selection.width,
        selection.height
      );
      bctx.restore();
    }
    const after = buf.toDataURL('image/png');
    onCommitCel(activeLayer.id, currentFrame, before, after, 'Mover selección');
    onChangeSelection(null);
    setRevision((r) => r + 1);
  }, [selection, activeLayer, currentFrame, loadActiveCelIntoBuffer, onCommitCel, onChangeSelection]);

  const rasterizeVectors = useCallback(
    async (shapes: VectorShape[]) => {
      if (!activeLayer || activeLayer.locked || shapes.length === 0) return;
      const before = await loadActiveCelIntoBuffer();
      const buf = activeLayerBufRef.current!;
      const bctx = buf.getContext('2d')!;
      for (const s of shapes) drawVectorShape(bctx, s);
      const after = buf.toDataURL('image/png');
      onCommitCel(activeLayer.id, currentFrame, before, after, 'Rasterizar vector');
      setRevision((r) => r + 1);
    },
    [activeLayer, currentFrame, loadActiveCelIntoBuffer, onCommitCel]
  );

  // Register imperative helper API for Copy/Paste/Export
  useEffect(() => {
    onRegisterCanvasAPI?.({
      getActiveCelData: () => {
        if (!activeLayer) return '';
        return getCelAtFrame(activeLayer, currentFrame)?.imageData || '';
      },
      commitSelection: () => {
        void commitFloatingSelection();
      },
      clearSelection: () => {
        onChangeSelection(null);
      },
      rasterizeVectors: (shapes) => {
        void rasterizeVectors(shapes);
      },
    });
  }, [
    onRegisterCanvasAPI,
    activeLayer,
    currentFrame,
    commitFloatingSelection,
    onChangeSelection,
    rasterizeVectors,
  ]);

  const clearOverlay = () => {
    const ov = liveOverlayRef.current;
    if (!ov) return;
    ov.getContext('2d')?.clearRect(0, 0, ov.width, ov.height);
  };

  // Extract pixels under selection into floatingImage so transform moves them
  const extractSelectionIfNeeded = async (): Promise<SelectionState | null> => {
    if (!selection || selection.floatingImage || !activeLayer || activeLayer.locked) return selection;
    const before = await loadActiveCelIntoBuffer();
    beforeStrokeDataRef.current = before;
    const buf = activeLayerBufRef.current!;
    const bctx = buf.getContext('2d')!;
    const sx = Math.max(0, Math.floor(selection.x));
    const sy = Math.max(0, Math.floor(selection.y));
    const sw = Math.max(1, Math.min(project.width - sx, Math.ceil(selection.width)));
    const sh = Math.max(1, Math.min(project.height - sy, Math.ceil(selection.height)));

    const cutCanvas = document.createElement('canvas');
    cutCanvas.width = sw;
    cutCanvas.height = sh;
    const cctx = cutCanvas.getContext('2d')!;

    if (selection.type === 'ellipse') {
      cctx.beginPath();
      cctx.ellipse(sw / 2, sh / 2, sw / 2, sh / 2, 0, 0, Math.PI * 2);
      cctx.clip();
    } else if (selection.type === 'lasso' && selection.points && selection.points.length > 2) {
      cctx.beginPath();
      cctx.moveTo(selection.points[0].x - sx, selection.points[0].y - sy);
      for (let i = 1; i < selection.points.length; i++) {
        cctx.lineTo(selection.points[i].x - sx, selection.points[i].y - sy);
      }
      cctx.closePath();
      cctx.clip();
    }
    cctx.drawImage(buf, sx, sy, sw, sh, 0, 0, sw, sh);

    // Clear extracted area on original layer
    bctx.save();
    bctx.globalCompositeOperation = 'destination-out';
    if (selection.type === 'rect') {
      bctx.fillRect(sx, sy, sw, sh);
    } else if (selection.type === 'ellipse') {
      bctx.beginPath();
      bctx.ellipse(sx + sw / 2, sy + sh / 2, sw / 2, sh / 2, 0, 0, Math.PI * 2);
      bctx.fill();
    } else if (selection.type === 'lasso' && selection.points && selection.points.length > 2) {
      bctx.beginPath();
      bctx.moveTo(selection.points[0].x, selection.points[0].y);
      for (let i = 1; i < selection.points.length; i++) {
        bctx.lineTo(selection.points[i].x, selection.points[i].y);
      }
      bctx.closePath();
      bctx.fill();
    }
    bctx.restore();

    const updatedLayer = buf.toDataURL('image/png');
    onCommitCel(activeLayer.id, currentFrame, before, updatedLayer, 'Cortar para mover');
    const extracted: SelectionState = {
      ...selection,
      x: sx,
      y: sy,
      width: sw,
      height: sh,
      floatingImage: cutCanvas.toDataURL('image/png'),
      rotation: 0,
    };
    onChangeSelection(extracted);
    return extracted;
  };

  const handlePointerDown = async (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPlaying) return;
    // Ignore right-click (context button)
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const myStrokeSeq = ++strokeSeqRef.current;

    // Multi-touch pinch zoom / two-finger pan for Android tablets & phones
    if (activePointersRef.current.size === 2) {
      isDrawingRef.current = false;
      const pts = Array.from(activePointersRef.current.values()) as Array<{ x: number; y: number }>;
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = {
        dist: Math.max(10, dist),
        zoom: view.zoom,
        panX: view.panX,
        panY: view.panY,
        cx: (pts[0].x + pts[1].x) / 2,
        cy: (pts[0].y + pts[1].y) / 2,
      };
      return;
    }

    // Middle mouse, Spacebar, or Hand tool => Pan
    if (tool === 'hand' || spaceHeld || e.button === 1) {
      isPanningRef.current = true;
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: view.panX,
        panY: view.panY,
      };
      return;
    }

    if (tool === 'zoom') {
      const factor = e.altKey ? 0.8 : 1.25;
      onChangeView({ zoom: Math.max(0.15, Math.min(8, view.zoom * factor)) });
      return;
    }

    const pt = clientToCanvas(e.clientX, e.clientY);

    if (tool === 'eyedropper') {
      const c = compositeCanvasRef.current;
      if (!c) return;
      const ix = Math.max(0, Math.min(c.width - 1, Math.floor(pt.x)));
      const iy = Math.max(0, Math.min(c.height - 1, Math.floor(pt.y)));
      const px = c.getContext('2d')!.getImageData(ix, iy, 1, 1).data;
      if (px[3] > 0) {
        onPickColor(rgbToHex(px[0], px[1], px[2]));
      }
      return;
    }

    // Vector Bezier Pen interaction
    if (tool === 'vector-pen') {
      if (vectorDraft) {
        const hitIdx = vectorDraft.points.findIndex(
          (p) => Math.hypot(p.x - pt.x, p.y - pt.y) < 12 / view.zoom
        );
        if (hitIdx === 0 && !vectorDraft.closed && vectorDraft.points.length >= 3) {
          onUpdateVectorDraft({ ...vectorDraft, closed: true });
          return;
        }
        if (hitIdx >= 0) {
          dragNodeOrigRef.current = {
            x: vectorDraft.points[hitIdx].x,
            y: vectorDraft.points[hitIdx].y,
          };
          setDraggingVectorNode(hitIdx);
          return;
        }
        if (vectorDraft.closed) return;
        onUpdateVectorDraft({
          ...vectorDraft,
          points: [...vectorDraft.points, { x: pt.x, y: pt.y }],
        });
      } else {
        onUpdateVectorDraft({
          id: `vec-${Date.now().toString(36)}`,
          points: [{ x: pt.x, y: pt.y }],
          closed: false,
          strokeColor: primaryColor,
          strokeWidth: Math.max(2, Math.round(activeBrush.size)),
          fillColor: secondaryColor,
          fillEnabled: false,
          opacity: activeBrush.opacity,
        });
      }
      return;
    }

    if (!activeLayer || activeLayer.locked || !activeLayer.visible || activeLayer.type !== 'raster') {
      return;
    }

    if (tool === 'fill') {
      const before = await loadActiveCelIntoBuffer();
      if (myStrokeSeq !== strokeSeqRef.current) return;
      const buf = activeLayerBufRef.current!;
      const changed = floodFillCanvas(
        buf.getContext('2d')!,
        pt.x,
        pt.y,
        primaryColor,
        activeBrush.opacity,
        fillTolerance,
        activeLayer.alphaLock
      );
      if (changed) {
        const after = buf.toDataURL('image/png');
        onCommitCel(activeLayer.id, currentFrame, before, after, 'Relleno');
        setRevision((r) => r + 1);
      }
      return;
    }

    if (tool === 'select-rect' || tool === 'select-ellipse' || tool === 'select-lasso') {
      if (selection?.floatingImage) {
        await commitFloatingSelection();
        if (myStrokeSeq !== strokeSeqRef.current || !activePointersRef.current.has(e.pointerId)) {
          return;
        }
      }
      isDrawingRef.current = true;
      shapeStartRef.current = { x: pt.x, y: pt.y };
      lassoPointsRef.current = [{ x: pt.x, y: pt.y }];
      return;
    }

    if (tool === 'transform') {
      let currentSel = selection;
      if (!currentSel) {
        // Move entire active layer content
        const before = await loadActiveCelIntoBuffer();
        if (!before || myStrokeSeq !== strokeSeqRef.current) return;
        currentSel = {
          type: 'rect',
          x: 0,
          y: 0,
          width: project.width,
          height: project.height,
          floatingImage: before,
          rotation: 0,
        };
        onCommitCel(activeLayer.id, currentFrame, before, '', 'Mover capa');
        onChangeSelection(currentSel);
      } else if (!currentSel.floatingImage) {
        currentSel = await extractSelectionIfNeeded();
        if (myStrokeSeq !== strokeSeqRef.current) return;
      }
      if (currentSel && activePointersRef.current.has(e.pointerId)) {
        transformDragRef.current = {
          startX: pt.x,
          startY: pt.y,
          origX: currentSel.x,
          origY: currentSel.y,
        };
        isDrawingRef.current = true;
      }
      return;
    }

    if (tool === 'shape-line' || tool === 'shape-rect' || tool === 'shape-ellipse') {
      beforeStrokeDataRef.current = await loadActiveCelIntoBuffer();
      if (myStrokeSeq !== strokeSeqRef.current || !activePointersRef.current.has(e.pointerId)) {
        return;
      }
      shapeStartRef.current = { x: pt.x, y: pt.y };
      isDrawingRef.current = true;
      return;
    }

    // Brush or Eraser stroke
    const pointerId = e.pointerId;
    const rawPressure =
      e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.72;
    const sp: StrokePoint = {
      x: pt.x,
      y: pt.y,
      pressure: rawPressure,
      tiltX: e.tiltX || 0,
      tiltY: e.tiltY || 0,
      time: e.timeStamp,
    };
    const isEraser = tool === 'eraser' || activeBrush.engine === 'eraser';

    const before = await loadActiveCelIntoBuffer();
    if (myStrokeSeq !== strokeSeqRef.current) return;
    beforeStrokeDataRef.current = before;
    lastRawPointRef.current = sp;
    lastSmoothRef.current = sp;

    const bctx = activeLayerBufRef.current!.getContext('2d')!;
    const symPts = getSymmetryPoints(sp.x, sp.y, project.width, project.height, symmetry);
    for (const p of symPts) {
      drawBrushDab(
        bctx,
        p.x,
        p.y,
        primaryColor,
        activeBrush,
        sp.pressure,
        sp.tiltX,
        sp.tiltY,
        isEraser,
        activeLayer.alphaLock
      );
    }

    // If user already released pointer during async buffer load, commit dot cleanly instead of sticking
    if (!activePointersRef.current.has(pointerId)) {
      const after = activeLayerBufRef.current!.toDataURL('image/png');
      const label = tool === 'eraser' ? 'Borrador' : activeBrush.name;
      onCommitCel(activeLayer.id, currentFrame, before, after, label);
      lastRawPointRef.current = null;
      lastSmoothRef.current = null;
      setRevision((r) => r + 1);
      return;
    }

    isDrawingRef.current = true;
    void renderComposite(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Handle pinch zoom
    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values()) as Array<{ x: number; y: number }>;
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const cx = (pts[0].x + pts[1].x) / 2;
      const cy = (pts[0].y + pts[1].y) / 2;
      const ratio = dist / pinchStartRef.current.dist;
      onChangeView({
        zoom: Math.max(0.15, Math.min(8, pinchStartRef.current.zoom * ratio)),
        panX: pinchStartRef.current.panX + (cx - pinchStartRef.current.cx),
        panY: pinchStartRef.current.panY + (cy - pinchStartRef.current.cy),
      });
      return;
    }

    const pt = clientToCanvas(e.clientX, e.clientY);
    const rect = containerRef.current?.getBoundingClientRect();
    setCursorPos({
      x: pt.x,
      y: pt.y,
      screenX: rect ? e.clientX - rect.left : 0,
      screenY: rect ? e.clientY - rect.top : 0,
      visible: true,
    });
    onPointerMetrics?.({
      x: pt.x,
      y: pt.y,
      pressure: e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : isDrawingRef.current ? 0.72 : 0,
    });

    if (isPanningRef.current) {
      onChangeView({
        panX: panStartRef.current.panX + (e.clientX - panStartRef.current.x),
        panY: panStartRef.current.panY + (e.clientY - panStartRef.current.y),
      });
      return;
    }

    if (draggingVectorNode !== null && vectorDraft) {
      const pts = [...vectorDraft.points];
      const orig = pts[draggingVectorNode];
      const anchor = dragNodeOrigRef.current ?? { x: orig.x, y: orig.y };
      // Holding Shift bends symmetric Bézier handles around anchor node
      if (e.shiftKey) {
        const dx = pt.x - anchor.x;
        const dy = pt.y - anchor.y;
        pts[draggingVectorNode] = {
          ...orig,
          x: anchor.x,
          y: anchor.y,
          cp2x: pt.x,
          cp2y: pt.y,
          cp1x: anchor.x - dx,
          cp1y: anchor.y - dy,
        };
      } else {
        pts[draggingVectorNode] = { ...orig, x: pt.x, y: pt.y };
      }
      onUpdateVectorDraft({ ...vectorDraft, points: pts });
      return;
    }

    if (!isDrawingRef.current) return;

    if (tool === 'transform' && transformDragRef.current && selection) {
      const dx = pt.x - transformDragRef.current.startX;
      const dy = pt.y - transformDragRef.current.startY;
      onChangeSelection({
        ...selection,
        x: transformDragRef.current.origX + dx,
        y: transformDragRef.current.origY + dy,
      });
      return;
    }

    if (tool === 'select-rect' || tool === 'select-ellipse') {
      const start = shapeStartRef.current;
      if (!start) return;
      onChangeSelection({
        type: tool === 'select-rect' ? 'rect' : 'ellipse',
        x: Math.min(start.x, pt.x),
        y: Math.min(start.y, pt.y),
        width: Math.abs(pt.x - start.x),
        height: Math.abs(pt.y - start.y),
      });
      return;
    }

    if (tool === 'select-lasso') {
      lassoPointsRef.current.push({ x: pt.x, y: pt.y });
      const xs = lassoPointsRef.current.map((p) => p.x);
      const ys = lassoPointsRef.current.map((p) => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      onChangeSelection({
        type: 'lasso',
        x: minX,
        y: minY,
        width: Math.max(...xs) - minX,
        height: Math.max(...ys) - minY,
        points: [...lassoPointsRef.current],
      });
      return;
    }

    if (tool === 'shape-line' || tool === 'shape-rect' || tool === 'shape-ellipse') {
      const ov = liveOverlayRef.current;
      const start = shapeStartRef.current;
      if (!ov || !start) return;
      const octx = ov.getContext('2d')!;
      octx.clearRect(0, 0, ov.width, ov.height);
      drawGeometricShape(
        octx,
        tool,
        start.x,
        start.y,
        pt.x,
        pt.y,
        primaryColor,
        secondaryColor,
        activeBrush.size,
        activeBrush.opacity,
        shapeFillMode,
        e.shiftKey,
        false
      );
      return;
    }

    // Brush / Eraser live stroke using coalesced events for maximum stylus smoothness
    if (!activeLayerBufRef.current || !lastSmoothRef.current || !activeLayer) return;
    const nativeEvt = e.nativeEvent as PointerEvent & { getCoalescedEvents?: () => PointerEvent[] };
    const events =
      typeof nativeEvt.getCoalescedEvents === 'function'
        ? nativeEvt.getCoalescedEvents()
        : [nativeEvt];
    const bctx = activeLayerBufRef.current.getContext('2d')!;
    const isEraser = tool === 'eraser' || activeBrush.engine === 'eraser';

    for (const ev of events) {
      const cPt = clientToCanvas(ev.clientX, ev.clientY);
      const pressure =
        ev.pointerType === 'pen' && ev.pressure > 0 ? ev.pressure : 0.72;
      const raw: StrokePoint = {
        x: cPt.x,
        y: cPt.y,
        pressure,
        tiltX: ev.tiltX || 0,
        tiltY: ev.tiltY || 0,
        time: ev.timeStamp,
      };
      const smoothed = smoothPoint(lastSmoothRef.current, raw, activeBrush.stabilizer);
      drawStrokeSegment(
        bctx,
        lastSmoothRef.current,
        smoothed,
        primaryColor,
        activeBrush,
        symmetry,
        project.width,
        project.height,
        isEraser,
        activeLayer.alphaLock
      );
      lastRawPointRef.current = raw;
      lastSmoothRef.current = smoothed;
    }
    void renderComposite(true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) pinchStartRef.current = null;

    if (isPanningRef.current) {
      isPanningRef.current = false;
      return;
    }
    if (draggingVectorNode !== null) {
      setDraggingVectorNode(null);
      dragNodeOrigRef.current = null;
      return;
    }
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (tool === 'transform') {
      transformDragRef.current = null;
      return;
    }
    if (tool === 'select-rect' || tool === 'select-ellipse' || tool === 'select-lasso') {
      shapeStartRef.current = null;
      if (selection && (selection.width < 3 || selection.height < 3)) {
        onChangeSelection(null);
      }
      return;
    }

    if (tool === 'shape-line' || tool === 'shape-rect' || tool === 'shape-ellipse') {
      clearOverlay();
      const start = shapeStartRef.current;
      shapeStartRef.current = null;
      if (!start || !activeLayer || !activeLayerBufRef.current) return;
      const pt = clientToCanvas(e.clientX, e.clientY);
      drawGeometricShape(
        activeLayerBufRef.current.getContext('2d')!,
        tool,
        start.x,
        start.y,
        pt.x,
        pt.y,
        primaryColor,
        secondaryColor,
        activeBrush.size,
        activeBrush.opacity,
        shapeFillMode,
        e.shiftKey,
        activeLayer.alphaLock
      );
      const after = activeLayerBufRef.current.toDataURL('image/png');
      onCommitCel(
        activeLayer.id,
        currentFrame,
        beforeStrokeDataRef.current,
        after,
        'Forma geométrica'
      );
      setRevision((r) => r + 1);
      return;
    }

    if (activeLayer && activeLayerBufRef.current) {
      // Flush trailing smoothed gap so stroke ends accurately at final pointer position
      if (
        lastRawPointRef.current &&
        lastSmoothRef.current &&
        Math.hypot(
          lastRawPointRef.current.x - lastSmoothRef.current.x,
          lastRawPointRef.current.y - lastSmoothRef.current.y
        ) > 0.5
      ) {
        const isEraser = tool === 'eraser' || activeBrush.engine === 'eraser';
        drawStrokeSegment(
          activeLayerBufRef.current.getContext('2d')!,
          lastSmoothRef.current,
          lastRawPointRef.current,
          primaryColor,
          activeBrush,
          symmetry,
          project.width,
          project.height,
          isEraser,
          activeLayer.alphaLock
        );
      }
      const after = activeLayerBufRef.current.toDataURL('image/png');
      const label = tool === 'eraser' ? 'Borrador' : activeBrush.name;
      onCommitCel(activeLayer.id, currentFrame, beforeStrokeDataRef.current, after, label);
      setRevision((r) => r + 1);
    }
    lastRawPointRef.current = null;
    lastSmoothRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      if (e.shiftKey && e.altKey) {
        onChangeView({ rotation: view.rotation + (e.deltaY > 0 ? 5 : -5) });
      } else {
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        onChangeView({ zoom: Math.max(0.15, Math.min(8, view.zoom * factor)) });
      }
    }
  };

  const canvasCursor =
    spaceHeld || tool === 'hand'
      ? 'grab'
      : tool === 'zoom'
        ? 'zoom-in'
        : tool === 'eyedropper'
          ? 'crosshair'
          : tool === 'transform'
            ? 'move'
            : tool === 'brush' || tool === 'eraser'
              ? 'none'
              : 'crosshair';

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => setCursorPos((c) => ({ ...c, visible: false }))}
      onWheel={handleWheel}
      className="relative flex-1 overflow-hidden bg-[var(--studio-canvas-desk)] touch-canvas"
      style={{ cursor: canvasCursor }}
    >
      {/* Transformed Artboard Wrapper */}
      <div
        className="absolute left-1/2 top-1/2 origin-center will-change-transform"
        style={{
          width: project.width,
          height: project.height,
          transform: `translate(-50%, -50%) translate(${view.panX}px, ${view.panY}px) rotate(${view.rotation}deg) scale(${view.flipX ? -view.zoom : view.zoom}, ${view.flipY ? -view.zoom : view.zoom})`,
        }}
      >
        {/* Paper / Checkerboard Surface */}
        <div
          className={`relative h-full w-full shadow-[0_14px_40px_rgba(32,20,44,0.18)] ring-1 ring-black/10 dark:ring-white/10 ${
            project.backgroundTransparent ? 'checkerboard-bg' : ''
          }`}
          style={!project.backgroundTransparent ? { backgroundColor: project.backgroundColor } : undefined}
        >
          {/* Main composite canvas */}
          <canvas
            ref={compositeCanvasRef}
            width={project.width}
            height={project.height}
            className="block h-full w-full"
          />

          {/* Live geometric shapes preview */}
          <canvas
            ref={liveOverlayRef}
            width={project.width}
            height={project.height}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* Optional pixel/composition grid */}
          {view.showGrid && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(130,110,150,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(130,110,150,0.2) 1px, transparent 1px)',
                backgroundSize: `${view.gridSize}px ${view.gridSize}px`,
              }}
            />
          )}

          {/* Symmetry guide hairlines */}
          {symmetry !== 'none' && (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox={`0 0 ${project.width} ${project.height}`}
            >
              {(symmetry === 'vertical' || symmetry === 'quad') && (
                <line
                  x1={project.width / 2}
                  y1={0}
                  x2={project.width / 2}
                  y2={project.height}
                  stroke="#E58FA8"
                  strokeWidth={Math.max(1.2, 1.5 / view.zoom)}
                  strokeDasharray="6 6"
                />
              )}
              {(symmetry === 'horizontal' || symmetry === 'quad') && (
                <line
                  x1={0}
                  y1={project.height / 2}
                  x2={project.width}
                  y2={project.height / 2}
                  stroke="#7BB5DF"
                  strokeWidth={Math.max(1.2, 1.5 / view.zoom)}
                  strokeDasharray="6 6"
                />
              )}
              {symmetry === 'radial' &&
                [0, 30, 60, 90, 120, 150].map((deg) => (
                  <line
                    key={deg}
                    x1={project.width / 2}
                    y1={project.height / 2}
                    x2={project.width / 2 + Math.cos((deg * Math.PI) / 180) * project.width}
                    y2={project.height / 2 + Math.sin((deg * Math.PI) / 180) * project.width}
                    stroke="#B590D6"
                    strokeWidth={Math.max(1, 1.2 / view.zoom)}
                    strokeDasharray="5 5"
                  />
                ))}
            </svg>
          )}

          {/* Selection marching ants overlay */}
          {selection && (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              viewBox={`0 0 ${project.width} ${project.height}`}
            >
              {selection.type === 'rect' && (
                <rect
                  x={selection.x}
                  y={selection.y}
                  width={selection.width}
                  height={selection.height}
                  fill="rgba(181,144,214,0.06)"
                  stroke="#26212C"
                  strokeWidth={Math.max(1, 1.4 / view.zoom)}
                  strokeDasharray="6 6"
                  className="selection-ants"
                />
              )}
              {selection.type === 'ellipse' && (
                <ellipse
                  cx={selection.x + selection.width / 2}
                  cy={selection.y + selection.height / 2}
                  rx={selection.width / 2}
                  ry={selection.height / 2}
                  fill="rgba(181,144,214,0.06)"
                  stroke="#26212C"
                  strokeWidth={Math.max(1, 1.4 / view.zoom)}
                  strokeDasharray="6 6"
                  className="selection-ants"
                />
              )}
              {selection.type === 'lasso' && selection.points && selection.points.length > 1 && (
                <polygon
                  points={selection.points.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="rgba(181,144,214,0.06)"
                  stroke="#26212C"
                  strokeWidth={Math.max(1, 1.4 / view.zoom)}
                  strokeDasharray="6 6"
                  className="selection-ants"
                />
              )}
            </svg>
          )}

          {/* Vector Bézier node editing overlay */}
          {tool === 'vector-pen' && vectorDraft && (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              viewBox={`0 0 ${project.width} ${project.height}`}
            >
              {vectorDraft.points.map((p, i) => (
                <g key={i}>
                  {p.cp2x !== undefined && p.cp2y !== undefined && (
                    <>
                      <line
                        x1={p.x}
                        y1={p.y}
                        x2={p.cp2x}
                        y2={p.cp2y}
                        stroke="#9294DC"
                        strokeWidth={1.2 / view.zoom}
                      />
                      <circle cx={p.cp2x} cy={p.cp2y} r={3.5 / view.zoom} fill="#9294DC" />
                    </>
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={(i === 0 ? 5.5 : 4.5) / view.zoom}
                    fill="#FFFFFF"
                    stroke={i === 0 ? '#E58FA8' : '#7376CC'}
                    strokeWidth={2 / view.zoom}
                  />
                </g>
              ))}
            </svg>
          )}

        </div>
      </div>

      {/* Crisp screen-space brush cursor ring (stays 1px legible at every zoom level) */}
      {cursorPos.visible && (tool === 'brush' || tool === 'eraser') && !spaceHeld && (
        <div
          className="pointer-events-none absolute z-30 rounded-full border border-black/65 shadow-[0_0_0_1px_rgba(255,255,255,0.85)]"
          style={{
            width: Math.max(4, activeBrush.size * view.zoom),
            height: Math.max(4, activeBrush.size * view.zoom),
            left: cursorPos.screenX,
            top: cursorPos.screenY,
            transform: 'translate(-50%, -50%)',
          }}
        />
      )}

      {/* Optional dynamic pixel rulers */}
      {showRulers && (
        <CanvasRulers
          width={project.width}
          height={project.height}
          view={view}
          viewportW={Math.max(0, vpSize.w - 20)}
          viewportH={Math.max(0, vpSize.h - 18)}
        />
      )}

      {/* Subtle mobile corner coordinate badge */}
      <div className="pointer-events-none absolute bottom-2 right-2.5 flex sm:hidden items-center gap-2 rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel)]/90 px-2 py-0.5 font-mono-num text-[10px] text-[var(--studio-text-muted)] backdrop-blur-xs">
        <span>F{currentFrame}</span>
        <span aria-hidden="true">·</span>
        <span>{Math.round(view.zoom * 100)}%</span>
      </div>
    </div>
  );
}
