import type { ColorPalette, StudioProject } from '../types/studio';

const DB_NAME = 'pastel-motion-studio-db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_AUTOSAVE = 'autosave';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_AUTOSAVE)) {
        db.createObjectStore(STORE_AUTOSAVE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveProjectToDB(project: StudioProject): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).put({ ...project, updatedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listProjectsFromDB(): Promise<StudioProject[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).getAll();
      req.onsuccess = () => {
        const rows = (req.result as StudioProject[]) ?? [];
        rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getProjectFromDB(id: string): Promise<StudioProject | null> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).get(id);
      req.onsuccess = () => resolve((req.result as StudioProject) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteProjectFromDB(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveAutosave(project: StudioProject): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_AUTOSAVE, 'readwrite');
      tx.objectStore(STORE_AUTOSAVE).put({
        id: 'latest',
        savedAt: Date.now(),
        project,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage quota issues silently
  }
}

export async function loadAutosave(): Promise<{
  savedAt: number;
  project: StudioProject;
} | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_AUTOSAVE, 'readonly');
      const req = tx.objectStore(STORE_AUTOSAVE).get('latest');
      req.onsuccess = () =>
        resolve(
          (req.result as { savedAt: number; project: StudioProject }) ?? null
        );
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function clearAutosave(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_AUTOSAVE, 'readwrite');
      tx.objectStore(STORE_AUTOSAVE).delete('latest');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // noop
  }
}

/** Portable .pms.json project file download */
export function downloadProjectFile(project: StudioProject): void {
  const payload = {
    format: 'pastel-motion-studio',
    version: 1,
    exportedAt: new Date().toISOString(),
    project,
  };
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const safeName = project.name.toLowerCase().replace(/[^a-z0-9-_]+/gi, '-').replace(/^-|-$/g, '') || 'proyecto';
  triggerDownload(blob, `${safeName}.pms.json`);
}

export async function parseProjectFile(file: File): Promise<StudioProject> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const project: StudioProject = parsed.project ?? parsed;
  if (!project || !Array.isArray(project.layers) || !project.width || !project.height) {
    throw new Error('El archivo no es un proyecto válido de Pastel Motion Studio (.pms.json).');
  }
  return project;
}

export function downloadPaletteFile(palette: ColorPalette): void {
  const blob = new Blob([JSON.stringify(palette, null, 2)], {
    type: 'application/json',
  });
  const safe = palette.name.toLowerCase().replace(/[^a-z0-9-_]+/gi, '-') || 'paleta';
  triggerDownload(blob, `${safe}.palette.json`);
}

export async function parsePaletteFile(file: File): Promise<ColorPalette> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (parsed && Array.isArray(parsed.colors)) {
    return {
      id: `pal-${Date.now().toString(36)}`,
      name: String(parsed.name || file.name.replace(/\.json$/i, '')),
      colors: parsed.colors.filter((c: unknown) => typeof c === 'string'),
    };
  }
  throw new Error('Archivo de paleta inválido. Se esperaba JSON con un arreglo "colors".');
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
