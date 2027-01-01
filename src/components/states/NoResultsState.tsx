import { ArrowCounterClockwise, MagnifyingGlass } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export interface NoResultsStateProps {
  query?: string;
  activeFilters?: string[];
  mirrorHidden?: boolean;
  onResetFilters: () => void;
  onShowMirrors?: () => void;
}

export function NoResultsState({
  query,
  activeFilters = [],
  mirrorHidden = false,
  onResetFilters,
  onShowMirrors,
}: NoResultsStateProps) {
  const hasFilters = Boolean(query?.trim()) || activeFilters.length > 0;

  return (
    <div className="flex w-full flex-col items-start gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-inset)] text-[var(--text-muted)]">
          <MagnifyingGlass size={18} weight="regular" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-[0.9375rem] font-semibold text-[var(--text-primary)]">
            Tidak ada hasil yang cocok
          </h3>
          <p className="text-[0.8125rem] text-[var(--text-secondary)]">
            {query?.trim()
              ? `Tidak ditemukan skill untuk kata kunci "${query.trim()}" dengan filter saat ini.`
              : 'Kombinasi filter aktif tidak menghasilkan entri skill.'}
          </p>
        </div>
      </div>

      {hasFilters && activeFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[0.75rem] text-[var(--text-muted)]">Filter aktif:</span>
          {activeFilters.map((label) => (
            <Badge key={label} variant="default">
              {label}
            </Badge>
          ))}
        </div>
      )}

      {mirrorHidden && (
        <p className="text-[0.75rem] text-[var(--status-info-text)]">
          Salinan mirror (.openclaw, upstream, skills-figquery) sedang disembunyikan.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button variant="outline" size="sm" onClick={onResetFilters}>
          <ArrowCounterClockwise size={14} weight="regular" aria-hidden="true" />
          Hapus Semua Filter
        </Button>
        {mirrorHidden && onShowMirrors && (
          <Button variant="secondary" size="sm" onClick={onShowMirrors}>
            Tampilkan Salinan Mirror
          </Button>
        )}
      </div>
    </div>
  );
}
