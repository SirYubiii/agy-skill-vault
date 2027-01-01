import { contextBridge, ipcRenderer } from 'electron';
import type {
  BackupOperationResult,
  BundleTextFileResult,
  CurationStoreData,
  CustomCategoryDef,
  SkillCuration,
  SkillDetailResult,
  UserPreferences,
  VaultApi,
  VaultSnapshot,
  WatcherState,
} from '../shared/types';

const api: VaultApi = {
  getSnapshot: (): Promise<VaultSnapshot> => ipcRenderer.invoke('vault:getSnapshot'),
  rescan: (): Promise<VaultSnapshot> => ipcRenderer.invoke('vault:rescan'),
  retryWatcher: (): Promise<WatcherState> => ipcRenderer.invoke('vault:retryWatcher'),
  readSkillDetail: (id: string): Promise<SkillDetailResult> =>
    ipcRenderer.invoke('vault:readSkillDetail', id),
  readBundleTextFile: (skillId: string, relPath: string): Promise<BundleTextFileResult> =>
    ipcRenderer.invoke('vault:readBundleTextFile', skillId, relPath),
  openInExplorer: (skillId: string): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('vault:openInExplorer', skillId),
  openInEditor: (skillId: string): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('vault:openInEditor', skillId),
  copyToClipboard: (text: string): Promise<{ ok: boolean }> =>
    ipcRenderer.invoke('vault:copyToClipboard', text),
  updateSkillCuration: (
    skillId: string,
    patch: Partial<Omit<SkillCuration, 'updatedAt'>>
  ): Promise<CurationStoreData> =>
    ipcRenderer.invoke('vault:updateSkillCuration', skillId, patch),
  recordUsage: (
    skillId: string,
    event: 'open' | 'copy' | 'explorer'
  ): Promise<CurationStoreData> =>
    ipcRenderer.invoke('vault:recordUsage', skillId, event),
  setDormantHidden: (skillId: string, hidden: boolean): Promise<CurationStoreData> =>
    ipcRenderer.invoke('vault:setDormantHidden', skillId, hidden),
  upsertCustomCategory: (
    cat: Pick<CustomCategoryDef, 'id' | 'label' | 'description'>
  ): Promise<CurationStoreData> =>
    ipcRenderer.invoke('vault:upsertCustomCategory', cat),
  deleteCustomCategory: (id: string): Promise<CurationStoreData> =>
    ipcRenderer.invoke('vault:deleteCustomCategory', id),
  updatePreferences: (patch: Partial<UserPreferences>): Promise<CurationStoreData> =>
    ipcRenderer.invoke('vault:updatePreferences', patch),
  purgeOrphan: (skillId: string): Promise<CurationStoreData> =>
    ipcRenderer.invoke('vault:purgeOrphan', skillId),
  exportBackup: (): Promise<BackupOperationResult> => ipcRenderer.invoke('vault:exportBackup'),
  importBackup: (): Promise<BackupOperationResult> => ipcRenderer.invoke('vault:importBackup'),
  onVaultUpdated: (cb: (snapshot: VaultSnapshot) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, snapshot: VaultSnapshot): void => {
      cb(snapshot);
    };
    ipcRenderer.on('vault:updated', listener);
    return () => {
      ipcRenderer.removeListener('vault:updated', listener);
    };
  },
  onWatcherStateChanged: (cb: (state: WatcherState) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: WatcherState): void => {
      cb(state);
    };
    ipcRenderer.on('vault:watcherStateChanged', listener);
    return () => {
      ipcRenderer.removeListener('vault:watcherStateChanged', listener);
    };
  },
};

contextBridge.exposeInMainWorld('agyVault', api);
