import {
  ArrowsClockwise,
  CheckCircle,
  LockSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import type { VaultStats, WatcherState } from '@shared/types';
import { formatShortDateTime } from '@/lib/utils';

export interface WatcherStatusBarProps {
  watcher: WatcherState;
  stats: VaultStats;
  onRetryWatcher: () => void;
}

export function WatcherStatusBar({
  watcher,
  stats,
  onRetryWatcher,
}: WatcherStatusBarProps) {
  const dirCount = watcher.watchedRoots.length || 3;

  const statusMeta = (() => {
    switch (watcher.status) {
      case 'scanning':
        return {
          dotClass: 'bg-[var(--accent)]',
          textClass: 'text-[var(--accent-text)]',
          label: 'Memindai...',
          Icon: ArrowsClockwise,
          spin: true,
        };
      case 'reconnecting':
        return {
          dotClass: 'bg-[var(--status-warn-text)]',
          textClass: 'text-[var(--status-warn-text)]',
          label: 'Menghubungkan ulang...',
          Icon: ArrowsClockwise,
          spin: true,
        };
      case 'error':
        return {
          dotClass: 'bg-[var(--status-err-text)]',
          textClass: 'text-[var(--status-err-text)]',
          label: 'Pemantauan terhenti',
          Icon: WarningCircle,
          spin: false,
        };
      case 'watching':
      default:
        return {
          dotClass: 'bg-[var(--accent)]',
          textClass: 'text-[var(--accent-text)]',
          label: 'Aktif memantau',
          Icon: CheckCircle,
          spin: false,
        };
    }
  })();

  const StatusIcon = statusMeta.Icon;

  return (
    <footer
      aria-label="Status pemantauan direktori"
      className="flex h-[var(--statusbar-height)] w-full shrink-0 items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3 text-[0.75rem] text-[var(--text-muted)]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          className="flex shrink-0 items-center gap-1.5"
          title={watcher.errorMessage ?? undefined}
        >
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`}
          />
          <StatusIcon
            size={13}
            weight="regular"
            aria-hidden="true"
            className={`${statusMeta.textClass} ${statusMeta.spin ? 'animate-spin' : ''}`}
          />
          <span className={`font-medium ${statusMeta.textClass}`}>
            {statusMeta.label}
          </span>
        </div>

        <span className="hidden h-3 w-px bg-[var(--border-default)] sm:block" aria-hidden="true" />

        <span className="hidden truncate font-[var(--font-mono)] text-[0.6875rem] tabular-nums text-[var(--text-secondary)] sm:inline">
          {dirCount} direktori · {stats.totalPrimary} entri utama ({stats.totalRaw} total)
        </span>

        {watcher.status === 'error' && (
          <button
            type="button"
            onClick={onRetryWatcher}
            className="shrink-0 rounded-[var(--radius-sm)] border border-[var(--status-err-border)] bg-[var(--status-err-bg)] px-2 py-0.5 text-[0.6875rem] font-medium text-[var(--status-err-text)] transition-colors hover:bg-[#3A171C]"
          >
            Hubungkan Ulang
          </button>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <span className="hidden font-[var(--font-mono)] text-[0.6875rem] tabular-nums md:inline">
          Scan: {formatShortDateTime(watcher.lastScanAt)}
        </span>
        <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[0.6875rem] font-medium text-[var(--text-secondary)]">
          <LockSimple size={11} weight="regular" aria-hidden="true" />
          <span className="hidden sm:inline">Read-only guard aktif</span>
          <span className="sm:hidden">Read-only</span>
        </span>
      </div>
    </footer>
  );
}
