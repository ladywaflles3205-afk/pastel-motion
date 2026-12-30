import { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex items-center gap-1.5 rounded-md border border-[var(--studio-border-strong)] bg-[var(--studio-panel-alt)] px-2.5 py-1.5 text-xs font-medium text-[var(--studio-text)] hover:bg-[var(--studio-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title="Instalar Pastel Motion Studio como aplicación"
      >
        <Download className="h-3.5 w-3.5" />
        {!compact && <span>Instalar app</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 rounded-md border border-[var(--studio-border-strong)] bg-[var(--studio-panel-alt)] px-2.5 py-1.5 text-xs font-medium text-[var(--studio-text)] hover:bg-[var(--studio-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Instalar en iPhone o iPad"
        >
          <Download className="h-3.5 w-3.5" />
          {!compact && <span>Instalar</span>}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4">
            <div className="w-full max-w-sm rounded-xl border border-[var(--studio-border)] bg-[var(--studio-panel)] p-5 shadow-xl text-[var(--studio-text)]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold">Instalar en iOS / iPadOS</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-md hover:bg-[var(--studio-hover)] text-[var(--studio-text-muted)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="space-y-2 text-xs text-[var(--studio-text-muted)] list-decimal pl-4 font-prose leading-relaxed">
                <li>Pulsa el botón Compartir en la barra de Safari.</li>
                <li>Desplázate y elige Añadir a pantalla de inicio.</li>
                <li>Abre Pastel Motion Studio en modo pantalla completa.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-md bg-[var(--studio-accent)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--studio-accent-hover)] transition-colors cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/90 px-3 py-1.5 text-xs font-medium text-amber-900 dark:text-amber-200 shadow-sm">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Sin conexión · tus cambios se guardan localmente</span>
    </div>
  );
}
