import { useState } from 'react';
import { Download, X } from 'lucide-react';
import type { StudioProject, VectorShape } from '../../types/studio';
import {
  exportAnimatedGIF,
  exportPNGSequenceZip,
  exportSinglePNG,
  exportVideo,
  vectorShapesToSVG,
} from '../../engine/exportEngine';
import { triggerDownload } from '../../engine/storageEngine';

interface ExportModalProps {
  project: StudioProject;
  currentFrame: number;
  vectorShapes: VectorShape[];
  onClose: () => void;
}

type ExportFormat = 'png' | 'png-seq' | 'gif' | 'webm' | 'mp4' | 'svg';

export function ExportModal({
  project,
  currentFrame,
  vectorShapes,
  onClose,
}: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>('gif');
  const [scale, setScale] = useState(1);
  const [fps, setFps] = useState(project.fps);
  const [startFrame, setStartFrame] = useState(project.startFrame);
  const [endFrame, setEndFrame] = useState(project.endFrame);
  const [includeBg, setIncludeBg] = useState(!project.backgroundTransparent);
  const [qualityMbps, setQualityMbps] = useState(5);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const outW = Math.max(64, Math.round(project.width * scale));
  const outH = Math.max(64, Math.round(project.height * scale));
  const mp4Native =
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/mp4');

  const handleExport = async () => {
    setExporting(true);
    setProgress(0);
    setMessage(null);
    try {
      if (format === 'png') {
        await exportSinglePNG(project, currentFrame, outW, outH, includeBg, vectorShapes);
        setMessage(`Fotograma F${currentFrame} descargado en PNG.`);
      } else if (format === 'png-seq') {
        await exportPNGSequenceZip(
          project,
          startFrame,
          endFrame,
          outW,
          outH,
          includeBg,
          setProgress,
          vectorShapes
        );
        setMessage('Secuencia PNG comprimida en ZIP lista.');
      } else if (format === 'gif') {
        await exportAnimatedGIF(
          project,
          startFrame,
          endFrame,
          outW,
          outH,
          fps,
          setProgress,
          vectorShapes
        );
        setMessage('GIF animado exportado correctamente.');
      } else if (format === 'webm' || format === 'mp4') {
        const ext = await exportVideo(
          project,
          startFrame,
          endFrame,
          outW,
          outH,
          fps,
          format === 'mp4',
          qualityMbps,
          setProgress,
          vectorShapes
        );
        setMessage(
          ext === format
            ? `Video ${ext.toUpperCase()} exportado correctamente.`
            : `Este navegador no codifica MP4 directamente; se exportó como ${ext.toUpperCase()}.`
        );
      } else if (format === 'svg') {
        const svg = vectorShapesToSVG(
          vectorShapes,
          project.width,
          project.height,
          includeBg ? project.backgroundColor : undefined
        );
        triggerDownload(
          new Blob([svg], { type: 'image/svg+xml' }),
          `${project.name.toLowerCase().replace(/[^a-z0-9-_]+/gi, '-') || 'vector'}.svg`
        );
        setMessage('Archivo vectorial SVG descargado.');
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Ocurrió un error al exportar.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-lg rounded-xl border border-[var(--studio-border)] bg-[var(--studio-panel)] shadow-2xl text-[var(--studio-text)] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--studio-border)] px-5 py-3.5">
          <h2 className="text-sm font-semibold">Exportar proyecto</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--studio-text-muted)] hover:bg-[var(--studio-hover)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-xs">
          {/* Format Grid */}
          <div>
            <div className="mb-1.5 font-medium text-[var(--studio-text-muted)]">Formato</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['png', 'PNG actual'],
                  ['png-seq', 'Secuencia ZIP'],
                  ['gif', 'GIF animado'],
                  ['webm', 'Video WebM'],
                  ['mp4', mp4Native ? 'Video MP4' : 'MP4 (auto WebM)'],
                  ['svg', 'Vector SVG'],
                ] as Array<[ExportFormat, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFormat(id)}
                  className={`rounded-md border px-2 py-2 text-[11px] font-medium cursor-pointer transition-colors ${
                    format === id
                      ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent-text)]'
                      : 'border-[var(--studio-border)] bg-[var(--studio-panel-alt)] text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Options */}
          {format !== 'svg' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[var(--studio-text-muted)]">Escala de resolución</span>
                <select
                  value={scale}
                  onChange={(e) => setScale(Number(e.target.value))}
                  className="w-full rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2 py-1.5 font-mono-num text-xs"
                >
                  <option value={0.5}>0.5× ({Math.round(project.width * 0.5)}×{Math.round(project.height * 0.5)})</option>
                  <option value={1}>1× ({project.width}×{project.height})</option>
                  <option value={2}>2× ({project.width * 2}×{project.height * 2})</option>
                </select>
              </label>

              {format !== 'png' && format !== 'png-seq' && (
                <label className="space-y-1">
                  <span className="text-[var(--studio-text-muted)]">FPS de salida</span>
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
              )}
            </div>
          )}

          {format !== 'png' && format !== 'svg' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[var(--studio-text-muted)]">Desde fotograma</span>
                <input
                  type="number"
                  min={1}
                  max={endFrame}
                  value={startFrame}
                  onChange={(e) =>
                    setStartFrame(
                      Math.max(1, Math.min(endFrame, Number(e.target.value) || 1))
                    )
                  }
                  className="w-full rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2 py-1.5 font-mono-num text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--studio-text-muted)]">Hasta fotograma</span>
                <input
                  type="number"
                  min={startFrame}
                  max={project.totalFrames}
                  value={endFrame}
                  onChange={(e) =>
                    setEndFrame(
                      Math.max(
                        startFrame,
                        Math.min(project.totalFrames, Number(e.target.value) || startFrame)
                      )
                    )
                  }
                  className="w-full rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel-alt)] px-2 py-1.5 font-mono-num text-xs"
                />
              </label>
            </div>
          )}

          {(format === 'webm' || format === 'mp4') && (
            <label className="block space-y-1">
              <div className="flex justify-between text-[var(--studio-text-muted)]">
                <span>Calidad de video</span>
                <span className="font-mono-num text-[var(--studio-text)]">{qualityMbps} Mbps</span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                value={qualityMbps}
                onChange={(e) => setQualityMbps(Number(e.target.value))}
                className="studio-range w-full"
              />
            </label>
          )}

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeBg}
              onChange={(e) => setIncludeBg(e.target.checked)}
              className="accent-[var(--studio-accent)]"
            />
            <span>Incluir color de fondo del lienzo ({project.backgroundColor})</span>
          </label>

          {format === 'svg' && vectorShapes.length === 0 && (
            <p className="text-[11px] text-amber-700 dark:text-amber-300">
              Aún no hay curvas vectoriales guardadas en el espacio Vectores.
            </p>
          )}

          {exporting && (
            <div className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--studio-border)]">
                <div
                  className="h-full bg-[var(--studio-accent)] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="text-right font-mono-num text-[10px] text-[var(--studio-text-muted)]">
                Renderizando… {progress}%
              </div>
            </div>
          )}

          {message && (
            <div className="rounded-md border border-[var(--studio-border)] bg-[var(--studio-accent-soft)] px-3 py-2 text-[11px] text-[var(--studio-accent-text)]">
              {message}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--studio-border)] px-5 py-3 bg-[var(--studio-panel-alt)]">
          <span className="font-mono-num text-[11px] text-[var(--studio-text-muted)]">
            {outW} × {outH}px
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[var(--studio-border)] bg-[var(--studio-panel)] px-3 py-1.5 text-xs hover:bg-[var(--studio-hover)] cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport()}
              className="flex items-center gap-1.5 rounded-md bg-[var(--studio-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--studio-accent-hover)] disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? 'Exportando…' : 'Exportar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
