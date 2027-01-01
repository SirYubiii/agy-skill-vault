import { ArrowsClockwise, CopySimple, FolderOpen } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';

export interface EmptyStateProps {
  watchedRoots: string[];
  missingRoots?: string[];
  onRescan: () => void;
  onCopyPaths: (pathsText: string) => void;
  scanning?: boolean;
}

export function EmptyState({
  watchedRoots,
  missingRoots = [],
  onRescan,
  onCopyPaths,
  scanning = false,
}: EmptyStateProps) {
  const rootsToShow = watchedRoots.length > 0 ? watchedRoots : missingRoots;
  const joinedPaths = rootsToShow.join('\n');

  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-inset)] text-[var(--text-secondary)]">
          <FolderOpen size={20} weight="regular" aria-hidden="true" />
        </div>
        <div className="min-w-0 space-y-1">
          <h2 className="font-[var(--font-heading)] text-[1.125rem] font-medium tracking-[-0.015em] text-[var(--text-primary)]">
            Tidak ada file SKILL.md ditemukan
          </h2>
          <p className="text-[0.8125rem] leading-[1.55] text-[var(--text-secondary)]">
            Aplikasi berjalan dalam mode baca-saja dan tidak membuat folder otomatis. Pastikan
            direktori sumber Antigravity tersedia di disk lalu jalankan pemindaian ulang.
          </p>
        </div>
      </div>

      {rootsToShow.length > 0 && (
        <div className="space-y-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
          <div className="text-[0.75rem] font-medium text-[var(--text-muted)]">
            Direktori yang diperiksa:
          </div>
          <ul className="space-y-1 font-[var(--font-mono)] text-[0.75rem] text-[var(--text-secondary)]">
            {rootsToShow.map((rootPath) => {
              const isMissing = missingRoots.includes(rootPath);
              return (
                <li key={rootPath} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="break-all">{rootPath}</span>
                  {isMissing && (
                    <span className="text-[var(--status-warn-text)]">Tidak ditemukan</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="default" size="md" onClick={onRescan} disabled={scanning}>
          <ArrowsClockwise
            size={16}
            weight="regular"
            aria-hidden="true"
            className={scanning ? 'animate-spin' : undefined}
          />
          {scanning ? 'Memindai...' : 'Pindai Ulang'}
        </Button>
        {rootsToShow.length > 0 && (
          <Button
            variant="outline"
            size="md"
            onClick={() => onCopyPaths(joinedPaths)}
          >
            <CopySimple size={16} weight="regular" aria-hidden="true" />
            Salin Path Direktori
          </Button>
        )}
      </div>
    </div>
  );
}
