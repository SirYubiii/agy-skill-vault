import fs from 'node:fs';
import path from 'node:path';
import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  ipcMain,
  shell,
} from 'electron';
import type {
  BackupOperationResult,
  CurationStoreData,
  CustomCategoryDef,
  SkillCuration,
  SkillEntry,
  UserPreferences,
  VaultSnapshot,
  WatcherState,
} from '../shared/types';
import { CurationStore } from './curationStore';
import {
  assertPathWithinAllowedRoots,
  buildPacks,
  getAllowedRootPaths,
  getDefaultRoots,
  readBundleTextFile,
  readSkillDetail,
  scanAllRoots,
  type PluginMeta,
} from './scanner';
import { VaultWatcher } from './watcher';

let mainWindow: BrowserWindow | null = null;
let curationStore: CurationStore | null = null;
let watcher: VaultWatcher | null = null;

const roots = getDefaultRoots();
const allowedRoots = getAllowedRootPaths(roots);

let currentSkills: SkillEntry[] = [];
let currentPluginsMeta = new Map<string, PluginMeta>();
let currentSnapshot: VaultSnapshot | null = null;

function resolveAppIcon(): string | undefined {
  const candidates = [
    path.join(__dirname, '../build/icon.png'),
    path.join(__dirname, '../public/logo.png'),
    path.join(__dirname, '../dist/logo.png'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSameAppOrigin(targetUrl: string, currentUrl: string): boolean {
  if (!currentUrl) return false;
  try {
    const target = new URL(targetUrl);
    const current = new URL(currentUrl);
    if (target.protocol === 'file:' && current.protocol === 'file:') {
      return target.pathname === current.pathname;
    }
    return target.origin === current.origin;
  } catch {
    return false;
  }
}

function sendToRenderer(channel: string, payload: unknown): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function performScan(changeSummary?: string): VaultSnapshot {
  const store = ensureStore();
  const prevMap = new Map(
    currentSkills.map((s) => [s.id, { name: s.name, absPath: s.absPath }])
  );
  const prefs = store.getData().preferences;

  const result = scanAllRoots({
    rootsOverride: roots,
    groupCustomSuites: prefs.groupCustomSuites,
    includeContent: true,
  });

  currentSkills = result.skills;
  currentPluginsMeta = result.pluginsMeta;

  // Guard against temporarily missing all roots wiping curation into orphans
  const curation =
    result.watchedRoots.length > 0
      ? store.reconcileOrphans(
          result.skills.map((s) => ({ id: s.id, name: s.name, absPath: s.absPath })),
          prevMap
        )
      : store.getData();

  const watcherState: WatcherState = watcher
    ? {
        ...watcher.getState(),
        watchedRoots: result.watchedRoots,
        missingRoots: result.missingRoots,
        lastScanAt: result.scannedAt,
        ...(changeSummary ? { lastChangeSummary: changeSummary } : {}),
      }
    : {
        status: 'watching',
        watchedRoots: result.watchedRoots,
        missingRoots: result.missingRoots,
        lastScanAt: result.scannedAt,
        ...(changeSummary ? { lastChangeSummary: changeSummary } : {}),
      };

  currentSnapshot = {
    skills: result.skills,
    packs: result.packs,
    curation,
    watcher: watcherState,
    stats: result.stats,
  };

  if (watcher) {
    watcher.updateScanMetadata(result.scannedAt, changeSummary);
  }

  return currentSnapshot;
}

function ensureStore(): CurationStore {
  if (!curationStore) {
    const storePath = path.join(app.getPath('userData'), 'curation.json');
    curationStore = new CurationStore(storePath);
    curationStore.load();
  }
  return curationStore;
}

function getSkillByIdOrThrow(id: string): SkillEntry {
  const skill = currentSkills.find((s) => s.id === id);
  if (!skill) {
    throw new Error('Skill tidak ditemukan di indeks lokal.');
  }
  return skill;
}

function syncSnapshotCuration(curation: CurationStoreData, rebuildPacks = false): void {
  if (!currentSnapshot) return;
  currentSnapshot = {
    ...currentSnapshot,
    curation,
    packs: rebuildPacks
      ? buildPacks(currentSkills, currentPluginsMeta, curation.preferences.groupCustomSuites)
      : currentSnapshot.packs,
  };
}

function registerIpcHandlers(): void {
  ipcMain.handle('vault:getSnapshot', async (): Promise<VaultSnapshot> => {
    if (!currentSnapshot) {
      return performScan();
    }
    return currentSnapshot;
  });

  ipcMain.handle('vault:rescan', async (): Promise<VaultSnapshot> => {
    const snapshot = performScan('Pemindaian manual selesai');
    sendToRenderer('vault:updated', snapshot);
    return snapshot;
  });

  ipcMain.handle('vault:retryWatcher', async (): Promise<WatcherState> => {
    if (!watcher) {
      return {
        status: 'error',
        watchedRoots: [],
        missingRoots: allowedRoots,
        lastScanAt: currentSnapshot?.watcher.lastScanAt ?? null,
        errorMessage: 'Watcher belum diinisialisasi.',
      };
    }
    return watcher.retry();
  });

  ipcMain.handle('vault:readSkillDetail', async (_event, id: string) => {
    const skill = getSkillByIdOrThrow(id);
    return readSkillDetail(skill);
  });

  ipcMain.handle('vault:readBundleTextFile', async (_event, skillId: string, relPath: string) => {
    const skill = getSkillByIdOrThrow(skillId);
    return readBundleTextFile(skill, relPath);
  });

  ipcMain.handle('vault:openInExplorer', async (_event, skillId: string) => {
    try {
      const skill = getSkillByIdOrThrow(skillId);
      const safePath = assertPathWithinAllowedRoots(skill.absPath, allowedRoots);
      shell.showItemInFolder(safePath);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Gagal membuka Explorer.' };
    }
  });

  ipcMain.handle('vault:openInEditor', async (_event, skillId: string) => {
    try {
      const skill = getSkillByIdOrThrow(skillId);
      const safePath = assertPathWithinAllowedRoots(skill.absPath, allowedRoots);
      const errorMsg = await shell.openPath(safePath);
      if (errorMsg) return { ok: false, error: errorMsg };
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Gagal membuka file di editor.' };
    }
  });

  ipcMain.handle('vault:copyToClipboard', async (_event, text: string) => {
    clipboard.writeText(typeof text === 'string' ? text : '');
    return { ok: true };
  });

  ipcMain.handle(
    'vault:updateSkillCuration',
    async (_event, skillId: string, patch: Partial<Omit<SkillCuration, 'updatedAt'>>) => {
      const data = ensureStore().updateSkillCuration(skillId, patch);
      syncSnapshotCuration(data);
      return data;
    }
  );

  ipcMain.handle(
    'vault:recordUsage',
    async (_event, skillId: string, event: 'open' | 'copy' | 'explorer') => {
      const data = ensureStore().recordUsage(skillId, event);
      syncSnapshotCuration(data);
      return data;
    }
  );

  ipcMain.handle('vault:setDormantHidden', async (_event, skillId: string, hidden: boolean) => {
    const data = ensureStore().setDormantHidden(skillId, hidden);
    syncSnapshotCuration(data);
    return data;
  });

  ipcMain.handle(
    'vault:upsertCustomCategory',
    async (_event, cat: Pick<CustomCategoryDef, 'id' | 'label' | 'description'>) => {
      const data = ensureStore().upsertCustomCategory(cat);
      syncSnapshotCuration(data);
      return data;
    }
  );

  ipcMain.handle('vault:deleteCustomCategory', async (_event, id: string) => {
    const data = ensureStore().deleteCustomCategory(id);
    syncSnapshotCuration(data);
    return data;
  });

  ipcMain.handle('vault:updatePreferences', async (_event, patch: Partial<UserPreferences>) => {
    const prevGroup = ensureStore().getData().preferences.groupCustomSuites;
    const data = ensureStore().updatePreferences(patch);
    const rebuildPacks = prevGroup !== data.preferences.groupCustomSuites;
    syncSnapshotCuration(data, rebuildPacks);
    if (rebuildPacks && currentSnapshot) {
      sendToRenderer('vault:updated', currentSnapshot);
    }
    return data;
  });

  ipcMain.handle('vault:purgeOrphan', async (_event, skillId: string) => {
    const data = ensureStore().purgeOrphan(skillId);
    syncSnapshotCuration(data);
    return data;
  });

  ipcMain.handle('vault:exportBackup', async (): Promise<BackupOperationResult> => {
    const parent = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
    const defaultName = `agy-skill-vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const dialogOpts: Electron.SaveDialogOptions = {
      title: 'Ekspor Cadangan Metadata AGY Skill Vault',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    };

    const result = parent
      ? await dialog.showSaveDialog(parent, dialogOpts)
      : await dialog.showSaveDialog(dialogOpts);

    if (result.canceled || !result.filePath) {
      return { ok: false, canceled: true };
    }
    return ensureStore().exportBackupToPath(result.filePath);
  });

  ipcMain.handle('vault:importBackup', async (): Promise<BackupOperationResult> => {
    const parent = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
    const dialogOpts: Electron.OpenDialogOptions = {
      title: 'Impor Cadangan Metadata AGY Skill Vault',
      properties: ['openFile'],
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    };

    const result = parent
      ? await dialog.showOpenDialog(parent, dialogOpts)
      : await dialog.showOpenDialog(dialogOpts);

    if (result.canceled || result.filePaths.length === 0) {
      return { ok: false, canceled: true };
    }

    const importRes = ensureStore().importBackupFromPath(result.filePaths[0]);
    if (importRes.ok) {
      syncSnapshotCuration(ensureStore().getData(), true);
      if (currentSnapshot) {
        sendToRenderer('vault:updated', currentSnapshot);
      }
    }
    return importRes;
  });
}

function createWindow(): void {
  const icon = resolveAppIcon();

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 640,
    minHeight: 600,
    backgroundColor: '#0F172A',
    show: false,
    autoHideMenuBar: true,
    ...(icon ? { icon } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const currentUrl = mainWindow?.webContents.getURL() ?? '';
    if (!isSameAppOrigin(url, currentUrl)) {
      event.preventDefault();
      if (isSafeExternalUrl(url)) {
        void shell.openExternal(url);
      }
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function initWatcher(): Promise<void> {
  watcher = new VaultWatcher({
    roots: allowedRoots,
    debounceMs: 350,
    stabilityThresholdMs: 250,
    onChange: (summary) => {
      const snapshot = performScan(summary);
      sendToRenderer('vault:updated', snapshot);
    },
    onStateChange: (state) => {
      if (currentSnapshot) {
        currentSnapshot = { ...currentSnapshot, watcher: state };
      }
      sendToRenderer('vault:watcherStateChanged', state);
    },
  });

  if (currentSnapshot?.watcher.lastScanAt) {
    watcher.updateScanMetadata(
      currentSnapshot.watcher.lastScanAt,
      currentSnapshot.watcher.lastChangeSummary
    );
  }

  await watcher.start();
}

app.whenReady().then(async () => {
  ensureStore();
  registerIpcHandlers();
  performScan();
  createWindow();
  await initWatcher();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (watcher) {
    void watcher.close();
  }
});
