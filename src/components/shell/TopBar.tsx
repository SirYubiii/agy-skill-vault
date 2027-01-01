import {
  ArrowsClockwise,
  List,
  MagnifyingGlass,
  SidebarSimple,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ActiveRoute } from './types';

export interface TopBarProps {
  activeRoute: ActiveRoute;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onOpenSearch: () => void;
  onChangeViewMode: (mode: 'pack' | 'flat') => void;
  onRescan: () => void;
  isScanning?: boolean;
}

export function TopBar({
  activeRoute,
  sidebarCollapsed,
  onToggleSidebar,
  onOpenMobileSidebar,
  onOpenSearch,
  onChangeViewMode,
  onRescan,
  isScanning = false,
}: TopBarProps) {
  const isFlatActive = activeRoute.kind === 'all-skills';
  const isPackActive = activeRoute.kind === 'catalog' || activeRoute.kind === 'pack';

  return (
    <header className="sticky top-0 z-[var(--z-sticky)] flex h-[var(--topbar-height)] w-full shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3 lg:px-4">
      {/* Left: Sidebar toggles */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Buka menu navigasi"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-transparent text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] lg:hidden"
        >
          <List size={20} weight="regular" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          aria-expanded={!sidebarCollapsed}
          className="hidden h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-transparent text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
        >
          <SidebarSimple size={18} weight="regular" aria-hidden="true" />
        </button>
      </div>

      {/* Center: Global Ctrl+K Search trigger */}
      <div className="flex min-w-0 flex-1 justify-center">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Cari skill, pack, atau isi SKILL.md (Ctrl+K)"
          className="flex h-9 w-full max-w-[440px] items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--bg-inset)] px-3 text-left text-[0.8125rem] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-secondary)]"
        >
          <span className="flex min-w-0 items-center gap-2">
            <MagnifyingGlass
              size={15}
              weight="regular"
              aria-hidden="true"
              className="shrink-0 text-[var(--text-muted)]"
            />
            <span className="truncate">Cari skill, pack, isi SKILL.md...</span>
          </span>
          <kbd className="hidden shrink-0 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-[var(--font-mono)] text-[0.6875rem] font-medium text-[var(--text-secondary)] sm:inline-block">
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Right: Segmented View Switch + Rescan */}
      <div className="flex shrink-0 items-center gap-2">
        <div
          role="group"
          aria-label="Mode tampilan katalog"
          className="hidden items-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5 md:inline-flex"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('pack')}
            aria-pressed={isPackActive}
            className={cn(
              'h-7 rounded-[4px] px-2.5 text-[0.75rem] font-medium transition-colors',
              isPackActive
                ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            )}
          >
            Grup / Pack
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('flat')}
            aria-pressed={isFlatActive}
            className={cn(
              'h-7 rounded-[4px] px-2.5 text-[0.75rem] font-medium transition-colors',
              isFlatActive
                ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            )}
          >
            Semua Skill
          </button>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onRescan}
          disabled={isScanning}
          aria-label="Pindai ulang direktori skill"
          className="h-9 sm:px-3"
        >
          <ArrowsClockwise
            size={15}
            weight="regular"
            aria-hidden="true"
            className={isScanning ? 'animate-spin' : undefined}
          />
          <span className="hidden sm:inline">
            {isScanning ? 'Memindai...' : 'Pindai Ulang'}
          </span>
        </Button>
      </div>
    </header>
  );
}
