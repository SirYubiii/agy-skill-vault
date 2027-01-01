import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import type {
  BackupOperationResult,
  BundleTextFileResult,
  CustomCategoryDef,
  SkillCuration,
  SkillDetailResult,
  UserPreferences,
  VaultApi,
  VaultSnapshot,
  WatcherState,
} from '@shared/types';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

function createSafeListener<T>(eventName: string, cb: (payload: T) => void): () => void {
  if (!isTauriRuntime()) {
    return () => {};
  }

  let disposed = false;
  let unlistenFn: (() => void) | null = null;

  const unlistenPromise = listen<T>(eventName, (event) => {
    if (!disposed) {
      cb(event.payload);
    }
  });

  void unlistenPromise.then((fn) => {
    if (disposed) {
      fn();
    } else {
      unlistenFn = fn;
    }
  });

  return () => {
    disposed = true;
    if (unlistenFn) {
      unlistenFn();
      unlistenFn = null;
    } else {
      void unlistenPromise.then((fn) => fn()).catch(() => {});
    }
  };
}

export const vaultApi: VaultApi = {
  getSnapshot: () => invoke<VaultSnapshot>('get_snapshot'),

  rescan: () => invoke<VaultSnapshot>('rescan'),

  retryWatcher: () => invoke<WatcherState>('retry_watcher'),

  readSkillDetail: (skillId: string) =>
    invoke<SkillDetailResult>('read_skill_detail', { skillId }),

  readBundleTextFile: (skillId: string, relPath: string) =>
    invoke<BundleTextFileResult>('read_bundle_text_file', { skillId, relPath }),

  openInExplorer: (skillId: string) =>
    invoke<{ ok: boolean; error?: string }>('open_in_explorer', { skillId }),

  openInEditor: (skillId: string) =>
    invoke<{ ok: boolean; error?: string }>('open_in_editor', { skillId }),

  copyToClipboard: async (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return { ok: true };
      } catch {
        // Fall back to Tauri native clipboard command
      }
    }
    return invoke<{ ok: boolean }>('copy_to_clipboard', { text });
  },

  updateSkillCuration: (
    skillId: string,
    patch: Partial<Omit<SkillCuration, 'updatedAt'>>
  ) => invoke<VaultSnapshot>('update_skill_curation', { skillId, patch }),

  recordUsage: (skillId: string, event: 'open' | 'copy' | 'explorer') =>
    invoke<VaultSnapshot>('record_usage', { skillId, event }),

  setDormantHidden: (skillId: string, hidden: boolean) =>
    invoke<VaultSnapshot>('set_dormant_hidden', { skillId, hidden }),

  upsertCustomCategory: (cat: Pick<CustomCategoryDef, 'id' | 'label' | 'description'>) => {
    const now = Date.now();
    const category: CustomCategoryDef = {
      id: cat.id,
      label: cat.label,
      description: cat.description,
      createdAt: now,
      updatedAt: now,
    };
    return invoke<VaultSnapshot>('upsert_custom_category', { category });
  },

  deleteCustomCategory: (categoryId: string) =>
    invoke<VaultSnapshot>('delete_custom_category', { categoryId }),

  updatePreferences: (patch: Partial<UserPreferences>) =>
    invoke<VaultSnapshot>('update_preferences', { patch }),

  purgeOrphan: (skillId: string) =>
    invoke<VaultSnapshot>('purge_orphan', { skillId }),

  exportBackup: () => invoke<BackupOperationResult>('export_backup'),

  importBackup: () => invoke<BackupOperationResult>('import_backup'),

  onVaultUpdated: (cb: (snapshot: VaultSnapshot) => void) =>
    createSafeListener<VaultSnapshot>('vault:updated', cb),

  onWatcherStateChanged: (cb: (state: WatcherState) => void) =>
    createSafeListener<WatcherState>('vault:watcher-state', cb),
};
