import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CustomCategoryDef,
  SkillCuration,
  UserPreferences,
  VaultSnapshot,
} from '@shared/types';
import type { ToastItem, ToastTone } from '@/components/shell/types';
import { isTauriRuntime, vaultApi } from '@/lib/vaultBridge';

const MISSING_BRIDGE_ERROR =
  'Bridge desktop Tauri tidak aktif. Jalankan aplikasi melalui Tauri (npm run dev).';

export function useVault() {
  const [snapshot, setSnapshot] = useState<VaultSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);

      // Errors remain visible until dismissed manually (persistent-errors)
      if (tone !== 'error') {
        const timer = window.setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== id));
          timersRef.current.delete(id);
        }, 3200);
        timersRef.current.set(id, timer);
      }
    },
    []
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) {
      setError(MISSING_BRIDGE_ERROR);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadInitial = async () => {
      try {
        setLoading(true);
        setError(null);
        const initial = await vaultApi.getSnapshot();
        if (!cancelled) {
          setSnapshot(initial);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Gagal memuat inventaris skill lokal.';
          setError(message);
          setLoading(false);
        }
      }
    };

    void loadInitial();

    const unsubVault = vaultApi.onVaultUpdated((nextSnapshot) => {
      if (cancelled) return;
      setSnapshot(nextSnapshot);
      if (nextSnapshot.watcher.lastChangeSummary) {
        pushToast(nextSnapshot.watcher.lastChangeSummary, 'info');
      }
    });

    const unsubWatcher = vaultApi.onWatcherStateChanged((nextWatcher) => {
      if (cancelled) return;
      setSnapshot((prev) => (prev ? { ...prev, watcher: nextWatcher } : prev));
    });

    return () => {
      cancelled = true;
      unsubVault();
      unsubWatcher();
    };
  }, [pushToast]);

  const rescan = useCallback(async () => {
    if (!isTauriRuntime()) {
      setError(MISSING_BRIDGE_ERROR);
      return;
    }
    try {
      setSnapshot((prev) =>
        prev ? { ...prev, watcher: { ...prev.watcher, status: 'scanning' } } : prev
      );
      const next = await vaultApi.rescan();
      setSnapshot(next);
      setError(null);
      pushToast(`Pemindaian selesai: ${next.stats.totalPrimary} entri utama ditemukan`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pemindaian ulang gagal dijalankan.';
      setError(msg);
      pushToast(msg, 'error');
    }
  }, [pushToast]);

  const retryWatcher = useCallback(async () => {
    if (!isTauriRuntime()) {
      setError(MISSING_BRIDGE_ERROR);
      return;
    }
    try {
      const nextWatcher = await vaultApi.retryWatcher();
      setSnapshot((prev) => (prev ? { ...prev, watcher: nextWatcher } : prev));
      if (nextWatcher.status === 'watching') {
        pushToast('Pemantauan direktori aktif kembali', 'success');
      } else if (nextWatcher.status === 'error') {
        pushToast(nextWatcher.errorMessage ?? 'Gagal menghubungkan ulang watcher', 'error');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungkan ulang watcher.';
      pushToast(msg, 'error');
    }
  }, [pushToast]);

  const updateCuration = useCallback(
    async (skillId: string, patch: Partial<Omit<SkillCuration, 'updatedAt'>>) => {
      if (!isTauriRuntime()) return;
      try {
        const nextSnapshot = await vaultApi.updateSkillCuration(skillId, patch);
        setSnapshot(nextSnapshot);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan kurasi lokal.';
        pushToast(msg, 'error');
      }
    },
    [pushToast]
  );

  const togglePin = useCallback(
    async (skillId: string) => {
      const currentlyPinned = Boolean(snapshot?.curation.skills[skillId]?.pinned);
      await updateCuration(skillId, { pinned: !currentlyPinned });
      pushToast(currentlyPinned ? 'Pin skill dilepas' : 'Skill disematkan ke Dipin', 'info');
    },
    [snapshot, updateCuration, pushToast]
  );

  const recordUsage = useCallback(
    async (skillId: string, event: 'open' | 'copy' | 'explorer') => {
      if (!isTauriRuntime()) return;
      try {
        const nextSnapshot = await vaultApi.recordUsage(skillId, event);
        setSnapshot(nextSnapshot);
      } catch {
        // Usage telemetry is best-effort local state; do not interrupt user flow
      }
    },
    []
  );

  const setDormantHidden = useCallback(
    async (skillId: string, hidden: boolean) => {
      if (!isTauriRuntime()) return;
      try {
        const nextSnapshot = await vaultApi.setDormantHidden(skillId, hidden);
        setSnapshot(nextSnapshot);
        pushToast(
          hidden
            ? 'Skill disembunyikan dari pengingat tidak aktif'
            : 'Skill ditampilkan kembali di pengingat',
          'info'
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memperbarui status pengingat.';
        pushToast(msg, 'error');
      }
    },
    [pushToast]
  );

  const upsertCustomCategory = useCallback(
    async (cat: Pick<CustomCategoryDef, 'id' | 'label' | 'description'>) => {
      if (!isTauriRuntime()) return;
      try {
        const nextSnapshot = await vaultApi.upsertCustomCategory(cat);
        setSnapshot(nextSnapshot);
        pushToast(`Kategori "${cat.label}" disimpan`, 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan kategori kustom.';
        pushToast(msg, 'error');
      }
    },
    [pushToast]
  );

  const deleteCustomCategory = useCallback(
    async (id: string) => {
      if (!isTauriRuntime()) return;
      try {
        const nextSnapshot = await vaultApi.deleteCustomCategory(id);
        setSnapshot(nextSnapshot);
        pushToast('Kategori kustom dihapus', 'info');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menghapus kategori kustom.';
        pushToast(msg, 'error');
      }
    },
    [pushToast]
  );

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      if (!isTauriRuntime()) return;
      try {
        const nextSnapshot = await vaultApi.updatePreferences(patch);
        setSnapshot(nextSnapshot);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan preferensi lokal.';
        pushToast(msg, 'error');
      }
    },
    [pushToast]
  );

  const purgeOrphan = useCallback(
    async (skillId: string) => {
      if (!isTauriRuntime()) return;
      try {
        const nextSnapshot = await vaultApi.purgeOrphan(skillId);
        setSnapshot(nextSnapshot);
        pushToast('Metadata yatim dihapus permanen dari DB lokal', 'info');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menghapus metadata yatim.';
        pushToast(msg, 'error');
      }
    },
    [pushToast]
  );

  const exportBackup = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      const result = await vaultApi.exportBackup();
      if (result.canceled) return;
      if (result.ok) {
        pushToast('Cadangan metadata JSON berhasil diekspor', 'success');
      } else {
        pushToast(result.error ?? 'Gagal mengekspor cadangan metadata', 'error');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengekspor cadangan metadata.';
      pushToast(msg, 'error');
    }
  }, [pushToast]);

  const importBackup = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      const result = await vaultApi.importBackup();
      if (result.canceled) return;
      if (result.ok) {
        const next = await vaultApi.getSnapshot();
        setSnapshot(next);
        pushToast(
          `Cadangan diimpor (${result.importedCount ?? 0} entri metadata)`,
          'success'
        );
      } else {
        pushToast(result.error ?? 'Gagal mengimpor cadangan metadata', 'error');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengimpor cadangan metadata.';
      pushToast(msg, 'error');
    }
  }, [pushToast]);

  const copyText = useCallback(
    async (text: string, label: string, skillId?: string) => {
      try {
        if (isTauriRuntime()) {
          await vaultApi.copyToClipboard(text);
        } else if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          throw new Error('Clipboard tidak tersedia');
        }
        if (skillId) {
          void recordUsage(skillId, 'copy');
        }
        pushToast(`${label} disalin`, 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : `Gagal menyalin ${label.toLowerCase()}.`;
        pushToast(msg, 'error');
      }
    },
    [pushToast, recordUsage]
  );

  const openInExplorer = useCallback(
    async (skillId: string) => {
      if (!isTauriRuntime()) return;
      try {
        const res = await vaultApi.openInExplorer(skillId);
        if (res.ok) {
          void recordUsage(skillId, 'explorer');
        } else {
          pushToast(res.error ?? 'Gagal membuka folder di Explorer', 'error');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal membuka folder di Explorer.';
        pushToast(msg, 'error');
      }
    },
    [pushToast, recordUsage]
  );

  const openInEditor = useCallback(
    async (skillId: string) => {
      if (!isTauriRuntime()) return;
      try {
        const res = await vaultApi.openInEditor(skillId);
        if (res.ok) {
          void recordUsage(skillId, 'explorer');
        } else {
          pushToast(res.error ?? 'Gagal membuka file di editor default', 'error');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal membuka file di editor default.';
        pushToast(msg, 'error');
      }
    },
    [pushToast, recordUsage]
  );

  return {
    snapshot,
    loading,
    error,
    toasts,
    dismissToast,
    pushToast,
    rescan,
    retryWatcher,
    togglePin,
    updateCuration,
    recordUsage,
    setDormantHidden,
    upsertCustomCategory,
    deleteCustomCategory,
    updatePreferences,
    purgeOrphan,
    exportBackup,
    importBackup,
    copyText,
    openInExplorer,
    openInEditor,
  };
}
