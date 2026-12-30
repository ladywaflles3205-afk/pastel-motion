import { useEffect, useRef, useState } from 'react';
import { Download, Heart, Plus, Trash2, Upload } from 'lucide-react';
import type { ColorPalette } from '../types/studio';
import {
  hexToRgb,
  hslToRgb,
  hsvToRgb,
  isValidHex,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
} from '../engine/colorUtils';
import { downloadPaletteFile, parsePaletteFile } from '../engine/storageEngine';

interface ColorPanelProps {
  primaryColor: string;
  secondaryColor: string;
  onSelectColor: (hex: string) => void;
  onSwapColors: () => void;
  recentColors: string[];
  favoriteColors: string[];
  onToggleFavorite: (hex: string) => void;
  palettes: ColorPalette[];
  onAddPalette: (pal: ColorPalette) => void;
  onDeletePalette: (id: string) => void;
  onAddColorToPalette: (paletteId: string, hex: string) => void;
}

export function ColorPanel({
  primaryColor,
  secondaryColor,
  onSelectColor,
  onSwapColors,
  recentColors,
  favoriteColors,
  onToggleFavorite,
  palettes,
  onAddPalette,
  onDeletePalette,
  onAddColorToPalette,
}: ColorPanelProps) {
  const wheelRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [sliderMode, setSliderMode] = useState<'HSV' | 'RGB' | 'HSL'>('HSV');
  const [hexDraft, setHexDraft] = useState(primaryColor);
  const [selectedPaletteId, setSelectedPaletteId] = useState(palettes[0]?.id ?? 'pastel');
  const [newPaletteName, setNewPaletteName] = useState('');
  const [creatingPalette, setCreatingPalette] = useState(false);
  const draggingRef = useRef<'hue' | 'sv' | null>(null);

  const rgb = hexToRgb(primaryColor);
  const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

  useEffect(() => {
    setHexDraft(primaryColor.toUpperCase());
  }, [primaryColor]);

  // Draw HSV color ring + inner SV square
  useEffect(() => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const size = canvas.width;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2 - 4;
    const innerR = outerR - 18;

    ctx.clearRect(0, 0, size, size);

    // Hue ring
    for (let deg = 0; deg < 360; deg++) {
      const start = ((deg - 0.8) * Math.PI) / 180;
      const end = ((deg + 0.8) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, (outerR + innerR) / 2, start, end);
      ctx.strokeStyle = `hsl(${deg}, 100%, 50%)`;
      ctx.lineWidth = outerR - innerR;
      ctx.stroke();
    }

    // SV square inscribed in inner ring
    const sqSize = Math.floor(innerR * Math.SQRT2) - 10;
    const sx = cx - sqSize / 2;
    const sy = cy - sqSize / 2;

    const pure = hsvToRgb(hsv.h, 100, 100);
    ctx.fillStyle = `rgb(${pure.r}, ${pure.g}, ${pure.b})`;
    ctx.fillRect(sx, sy, sqSize, sqSize);

    const whiteGrad = ctx.createLinearGradient(sx, sy, sx + sqSize, sy);
    whiteGrad.addColorStop(0, 'rgba(255,255,255,1)');
    whiteGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = whiteGrad;
    ctx.fillRect(sx, sy, sqSize, sqSize);

    const blackGrad = ctx.createLinearGradient(sx, sy, sx, sy + sqSize);
    blackGrad.addColorStop(0, 'rgba(0,0,0,0)');
    blackGrad.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = blackGrad;
    ctx.fillRect(sx, sy, sqSize, sqSize);

    // Hue indicator dot
    const hRad = (hsv.h * Math.PI) / 180;
    const hr = (outerR + innerR) / 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(hRad) * hr, cy + Math.sin(hRad) * hr, 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // SV indicator dot
    const px = sx + (hsv.s / 100) * sqSize;
    const py = sy + (1 - hsv.v / 100) * sqSize;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }, [hsv.h, hsv.s, hsv.v]);

  const updateFromWheelEvent = (clientX: number, clientY: number, forceMode?: 'hue' | 'sv') => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    const x = (clientX - rect.left) * scale;
    const y = (clientY - rect.top) * scale;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const outerR = canvas.width / 2 - 4;
    const innerR = outerR - 18;
    const sqSize = Math.floor(innerR * Math.SQRT2) - 10;
    const sx = cx - sqSize / 2;
    const sy = cy - sqSize / 2;

    const mode = forceMode ?? draggingRef.current;
    if (mode === 'hue') {
      let deg = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      const next = hsvToRgb(deg, hsv.s, hsv.v);
      onSelectColor(rgbToHex(next.r, next.g, next.b));
    } else if (mode === 'sv') {
      const s = Math.max(0, Math.min(100, ((x - sx) / sqSize) * 100));
      const v = Math.max(0, Math.min(100, (1 - (y - sy) / sqSize) * 100));
      const next = hsvToRgb(hsv.h, s, v);
      onSelectColor(rgbToHex(next.r, next.g, next.b));
    }
  };

  const handleWheelDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    const x = (e.clientX - rect.left) * scale;
    const y = (e.clientY - rect.top) * scale;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const dist = Math.hypot(x - cx, y - cy);
    const outerR = canvas.width / 2 - 4;
    const innerR = outerR - 18;
    const mode = dist >= innerR - 4 ? 'hue' : 'sv';
    draggingRef.current = mode;
    updateFromWheelEvent(e.clientX, e.clientY, mode);
  };

  const activePalette =
    palettes.find((p) => p.id === selectedPaletteId) ?? palettes[0];
  const isFav = favoriteColors.some(
    (c) => c.toLowerCase() === primaryColor.toLowerCase()
  );

  const handleImportPalette = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const pal = await parsePaletteFile(file);
      onAddPalette(pal);
      setSelectedPaletteId(pal.id);
    } catch {
      // Invalid palette file ignored safely
    }
    e.target.value = '';
  };

  const createPalette = () => {
    const name = newPaletteName.trim();
    if (!name) return;
    const pal: ColorPalette = {
      id: `pal-${Date.now().toString(36)}`,
      name,
      colors: [primaryColor],
    };
    onAddPalette(pal);
    setSelectedPaletteId(pal.id);
    setNewPaletteName('');
    setCreatingPalette(false);
  };

  return (
    <div className="flex flex-col gap-3 p-3 text-xs">
      {/* Color Wheel */}
      <div className="flex justify-center">
        <canvas
          ref={wheelRef}
          width={186}
          height={186}
          onPointerDown={handleWheelDown}
          onPointerMove={(e) => {
            if (draggingRef.current) updateFromWheelEvent(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            draggingRef.current = null;
          }}
          onPointerCancel={() => {
            draggingRef.current = null;
          }}
          className="h-[172px] w-[172px] cursor-crosshair touch-canvas"
        />
      </div>

      {/* Swatches + HEX + Favorite */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 shrink-0">
          <div
            className="h-7 w-7 rounded-md border border-[var(--studio-border-strong)] shadow-xs"
            style={{ backgroundColor: primaryColor }}
            title="Color primario"
          />
          <button
            type="button"
            onClick={onSwapColors}
            className="h-6 w-5 rounded border border-[var(--studio-border-strong)] cursor-pointer"
            style={{ backgroundColor: secondaryColor }}
            title="Color secundario (clic para intercambiar)"
          />
        </div>
        <input
          type="text"
          value={hexDraft}
          onChange={(e) => {
            const v = e.target.value;
            setHexDraft(v);
            if (isValidHex(v)) {
              onSelectColor(v.startsWith('#') ? v.toUpperCase() : `#${v.toUpperCase()}`);
            }
          }}
          className="min-w-0 flex-1 rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2 py-1 font-mono-num text-[11px] text-[var(--studio-text)] outline-none focus:border-[var(--studio-accent)]"
          aria-label="Código HEX"
        />
        <button
          type="button"
          onClick={() => onToggleFavorite(primaryColor)}
          className={`flex h-7 w-7 items-center justify-center rounded-md border border-[var(--studio-border)] cursor-pointer ${
            isFav
              ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent)]'
              : 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)]'
          }`}
          title={isFav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
        >
          <Heart className="h-3.5 w-3.5" fill={isFav ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Mode Switcher: HSV / RGB / HSL */}
      <div className="flex flex-col gap-2 border-t border-[var(--studio-border)] pt-2.5">
        <div className="flex items-center gap-1 rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] p-0.5">
          {(['HSV', 'RGB', 'HSL'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSliderMode(m)}
              className={`flex-1 rounded py-0.5 text-[10px] font-semibold cursor-pointer ${
                sliderMode === m
                  ? 'bg-[var(--studio-panel)] text-[var(--studio-accent-text)] shadow-xs'
                  : 'text-[var(--studio-text-muted)]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {sliderMode === 'HSV' && (
          <div className="space-y-1.5">
            {(
              [
                ['H', hsv.h, 360, '°', (v: number) => hsvToRgb(v, hsv.s, hsv.v)],
                ['S', hsv.s, 100, '%', (v: number) => hsvToRgb(hsv.h, v, hsv.v)],
                ['V', hsv.v, 100, '%', (v: number) => hsvToRgb(hsv.h, hsv.s, v)],
              ] as const
            ).map(([lbl, val, max, unit, calc]) => (
              <label key={lbl} className="flex items-center gap-2 text-[11px]">
                <span className="w-3 font-mono-num text-[var(--studio-text-muted)]">{lbl}</span>
                <input
                  type="range"
                  min={0}
                  max={max}
                  value={val}
                  onChange={(e) => {
                    const next = calc(Number(e.target.value));
                    onSelectColor(rgbToHex(next.r, next.g, next.b));
                  }}
                  className="studio-range flex-1"
                />
                <span className="w-9 text-right font-mono-num text-[10px] text-[var(--studio-text)]">
                  {val}{unit}
                </span>
              </label>
            ))}
          </div>
        )}

        {sliderMode === 'RGB' && (
          <div className="space-y-1.5">
            {(
              [
                ['R', rgb.r, (v: number) => rgbToHex(v, rgb.g, rgb.b)],
                ['G', rgb.g, (v: number) => rgbToHex(rgb.r, v, rgb.b)],
                ['B', rgb.b, (v: number) => rgbToHex(rgb.r, rgb.g, v)],
              ] as const
            ).map(([lbl, val, calc]) => (
              <label key={lbl} className="flex items-center gap-2 text-[11px]">
                <span className="w-3 font-mono-num text-[var(--studio-text-muted)]">{lbl}</span>
                <input
                  type="range"
                  min={0}
                  max={255}
                  value={val}
                  onChange={(e) => onSelectColor(calc(Number(e.target.value)))}
                  className="studio-range flex-1"
                />
                <span className="w-9 text-right font-mono-num text-[10px] text-[var(--studio-text)]">
                  {val}
                </span>
              </label>
            ))}
          </div>
        )}

        {sliderMode === 'HSL' && (
          <div className="space-y-1.5">
            {(
              [
                ['H', hsl.h, 360, '°', (v: number) => hslToRgb(v, hsl.s, hsl.l)],
                ['S', hsl.s, 100, '%', (v: number) => hslToRgb(hsl.h, v, hsl.l)],
                ['L', hsl.l, 100, '%', (v: number) => hslToRgb(hsl.h, hsl.s, v)],
              ] as const
            ).map(([lbl, val, max, unit, calc]) => (
              <label key={lbl} className="flex items-center gap-2 text-[11px]">
                <span className="w-3 font-mono-num text-[var(--studio-text-muted)]">{lbl}</span>
                <input
                  type="range"
                  min={0}
                  max={max}
                  value={val}
                  onChange={(e) => {
                    const next = calc(Number(e.target.value));
                    onSelectColor(rgbToHex(next.r, next.g, next.b));
                  }}
                  className="studio-range flex-1"
                />
                <span className="w-9 text-right font-mono-num text-[10px] text-[var(--studio-text)]">
                  {val}{unit}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Recent & Favorites */}
      {(recentColors.length > 0 || favoriteColors.length > 0) && (
        <div className="space-y-2 border-t border-[var(--studio-border)] pt-2.5">
          {recentColors.length > 0 && (
            <div>
              <div className="mb-1 text-[10px] font-medium text-[var(--studio-text-muted)]">
                Recientes
              </div>
              <div className="flex flex-wrap gap-1">
                {recentColors.slice(0, 10).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onSelectColor(c)}
                    className="h-5 w-5 rounded border border-black/15 dark:border-white/15 cursor-pointer hover:scale-110 transition-transform"
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
            </div>
          )}
          {favoriteColors.length > 0 && (
            <div>
              <div className="mb-1 text-[10px] font-medium text-[var(--studio-text-muted)]">
                Favoritos
              </div>
              <div className="flex flex-wrap gap-1">
                {favoriteColors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onSelectColor(c)}
                    className="h-5 w-5 rounded border border-black/15 dark:border-white/15 cursor-pointer hover:scale-110 transition-transform"
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Palettes Manager */}
      <div className="space-y-2 border-t border-[var(--studio-border)] pt-2.5">
        <div className="flex items-center gap-1">
          <select
            value={activePalette?.id ?? ''}
            onChange={(e) => setSelectedPaletteId(e.target.value)}
            className="min-w-0 flex-1 rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-1.5 py-1 text-[11px] text-[var(--studio-text)] outline-none cursor-pointer"
          >
            {palettes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setCreatingPalette(!creatingPalette)}
            className="flex h-6 w-6 items-center justify-center rounded border border-[var(--studio-border)] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] cursor-pointer"
            title="Crear paleta personalizada"
          >
            <Plus className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => activePalette && downloadPaletteFile(activePalette)}
            className="flex h-6 w-6 items-center justify-center rounded border border-[var(--studio-border)] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] cursor-pointer"
            title="Exportar paleta JSON"
          >
            <Download className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-6 w-6 items-center justify-center rounded border border-[var(--studio-border)] text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] cursor-pointer"
            title="Importar paleta JSON"
          >
            <Upload className="h-3 w-3" />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            onChange={handleImportPalette}
            className="hidden"
          />
        </div>

        {creatingPalette && (
          <div className="flex items-center gap-1">
            <input
              type="text"
              placeholder="Nombre de paleta…"
              value={newPaletteName}
              onChange={(e) => setNewPaletteName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && createPalette()}
              className="min-w-0 flex-1 rounded border border-[var(--studio-accent)] bg-[var(--studio-panel-alt)] px-2 py-1 text-[11px] outline-none"
            />
            <button
              type="button"
              onClick={createPalette}
              className="rounded bg-[var(--studio-accent)] px-2 py-1 text-[10px] font-semibold text-white cursor-pointer"
            >
              Crear
            </button>
          </div>
        )}

        {activePalette && (
          <div className="space-y-1.5">
            <div className="grid grid-cols-8 gap-1">
              {activePalette.colors.map((c, idx) => (
                <button
                  key={`${c}-${idx}`}
                  type="button"
                  onClick={() => onSelectColor(c)}
                  className={`aspect-square rounded border transition-transform hover:scale-110 cursor-pointer ${
                    c.toLowerCase() === primaryColor.toLowerCase()
                      ? 'border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]'
                      : 'border-black/15 dark:border-white/15'
                  }`}
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
            </div>
            {!activePalette.isPreset && (
              <div className="flex items-center justify-between pt-0.5">
                <button
                  type="button"
                  onClick={() => onAddColorToPalette(activePalette.id, primaryColor)}
                  className="text-[10px] font-medium text-[var(--studio-accent-text)] hover:underline cursor-pointer"
                >
                  + Añadir {primaryColor}
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePalette(activePalette.id)}
                  className="flex items-center gap-1 text-[10px] text-[var(--studio-text-muted)] hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Eliminar
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
