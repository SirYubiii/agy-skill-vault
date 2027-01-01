import { useEffect, useRef, useState } from 'react';
import type {
  CurationStoreData,
  PluginPack,
  VaultStats,
  WatcherState,
} from '@shared/types';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { WatcherStatusBar } from './WatcherStatusBar';
import type { ActiveRoute } from './types';

export type { ActiveRoute, ToastItem, ToastTone } from './types';

export interface AppShellProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  stats: VaultStats;
  packs: PluginPack[];
  curation: CurationStoreData;
  watcher: WatcherState;
  showMirrors: boolean;
  onRescan: () => void;
  onRetryWatcher: () => void;
  onOpenSearch: () => void;
  onExportBackup: () => void;
  onImportBackup: () => void;
  onOpenOrphans: () => void;
  children: React.ReactNode;
  drawer?: React.ReactNode;
  commandModal?: React.ReactNode;
  orphanDialog?: React.ReactNode;
  toasts?: React.ReactNode;
}

export function AppShell({
  activeRoute,
  onNavigate,
  stats,
  packs,
  curation,
  watcher,
  showMirrors,
  onRescan,
  onRetryWatcher,
  onOpenSearch,
  onExportBackup,
  onImportBackup,
  onOpenOrphans,
  children,
  drawer,
  commandModal,
  orphanDialog,
  toasts,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 1280;
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);

  const routeKey =
    activeRoute.kind === 'category'
      ? `category:${activeRoute.categoryId}`
      : activeRoute.kind === 'pack'
        ? `pack:${activeRoute.packId}`
        : activeRoute.kind;

  useSmoothScroll(mainRef, routeKey);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setSidebarCollapsed(true);
      } else {
        setMobileSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleChangeViewMode = (mode: 'pack' | 'flat') => {
    onNavigate(mode === 'pack' ? { kind: 'catalog' } : { kind: 'all-skills' });
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        stats={stats}
        packs={packs}
        curation={curation}
        showMirrors={showMirrors}
        onExportBackup={onExportBackup}
        onImportBackup={onImportBackup}
        onOpenOrphans={onOpenOrphans}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar
          activeRoute={activeRoute}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenSearch={onOpenSearch}
          onChangeViewMode={handleChangeViewMode}
          onRescan={onRescan}
          isScanning={watcher.status === 'scanning'}
        />

        <main
          ref={mainRef}
          data-scroll="canvas"
          className="relative min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-[var(--bg-canvas)] px-4 pb-12 pt-5 sm:px-6"
        >
          <div className="mx-auto w-full max-w-[1240px]">{children}</div>
        </main>

        <WatcherStatusBar
          watcher={watcher}
          stats={stats}
          onRetryWatcher={onRetryWatcher}
        />
      </div>

      {drawer}
      {commandModal}
      {orphanDialog}
      {toasts}
    </div>
  );
}
