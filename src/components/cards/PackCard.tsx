import { FolderOpen, GitBranch, Plug, Stack } from '@phosphor-icons/react';
import { AUTO_CATEGORIES, type CustomCategoryDef, type PluginPack } from '@shared/types';
import { Badge } from '@/components/ui/badge';
import { SpotlightCard } from '@/components/ui/spotlight-card';
import { cn, getMonogram } from '@/lib/utils';

export interface PackCardProps {
  pack: PluginPack;
  showMirrors?: boolean;
  isSelected?: boolean;
  customCategories?: readonly CustomCategoryDef[];
  onOpenPack: (packId: string) => void;
  className?: string;
}

function getCategoryLabel(
  categoryId: string,
  customCategories?: readonly CustomCategoryDef[]
): string {
  const auto = AUTO_CATEGORIES.find((c) => c.id === categoryId);
  if (auto) return auto.label;
  const custom = customCategories?.find((c) => c.id === categoryId);
  if (custom) return custom.label;
  return categoryId;
}

function getKindLabel(pack: PluginPack): string {
  if (pack.kind === 'builtin-pack') return 'built-in';
  if (pack.kind === 'custom-suite') return 'custom suite';
  return 'plugin';
}

export function PackCard({
  pack,
  showMirrors = false,
  isSelected = false,
  customCategories,
  onOpenPack,
  className,
}: PackCardProps) {
  const visibleCount = showMirrors ? pack.totalCount : pack.primaryCount;
  const primaryCategories = pack.categories
    .slice(0, 2)
    .map((id) => getCategoryLabel(id, customCategories));
  const extraCategoryCount = Math.max(0, pack.categories.length - primaryCategories.length);
  const versionLabel = pack.version ? `v${pack.version.replace(/^v/i, '')}` : getKindLabel(pack);

  return (
    <SpotlightCard
      borderColor={isSelected ? 'rgba(34, 197, 94, 0.72)' : 'rgba(124, 140, 164, 0.5)'}
      className={cn(
        'pack-card-stack flex min-w-0 flex-col transition-colors duration-[var(--duration-fast)]',
        isSelected &&
          'border-[var(--accent)] bg-[var(--bg-active)] hover:border-[var(--accent-hover)]',
        className
      )}
    >
      <button
        type="button"
        onClick={() => onOpenPack(pack.id)}
        aria-label={`Buka pack ${pack.displayName} (${visibleCount} skill)`}
        className="group flex h-full w-full min-w-0 flex-col rounded-[var(--radius-lg)] p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]"
      >
        <div className="mb-3 flex w-full min-w-0 items-start justify-between gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
            {pack.logoDataUrl ? (
              <img
                src={pack.logoDataUrl}
                alt=""
                width={28}
                height={28}
                className="h-7 w-7 object-contain"
                loading="lazy"
              />
            ) : (
              <span
                aria-hidden="true"
                className="font-mono text-[0.75rem] font-semibold tracking-tight text-[var(--text-primary)]"
              >
                {getMonogram(pack.displayName)}
              </span>
            )}
          </div>

          <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5">
            {pack.mirrorCount > 0 && (
              <Badge variant="info" className="font-mono tabular-nums">
                <GitBranch size={12} weight="regular" aria-hidden="true" />
                +{pack.mirrorCount}
              </Badge>
            )}
            <Badge variant="default" className="font-mono tabular-nums text-[var(--text-primary)]">
              <Stack size={12} weight="regular" aria-hidden="true" />
              {visibleCount} skill
            </Badge>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h3 className="truncate text-[0.9375rem] font-semibold leading-[1.35] tracking-[-0.005em] text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors duration-[var(--duration-fast)]">
            {pack.displayName}
          </h3>
          <p className="line-clamp-2 text-[0.8125rem] leading-[1.48] text-[var(--text-secondary)]">
            {pack.description?.trim() ||
              `Kumpulan ${visibleCount} skill lokal pada ${getKindLabel(pack)} ${pack.name}.`}
          </p>
        </div>

        <div className="mt-3.5 flex w-full min-w-0 items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[0.75rem] text-[var(--text-muted)]">
          <div className="flex min-w-0 items-center gap-1.5 truncate">
            {pack.kind === 'builtin-pack' ? (
              <FolderOpen size={13} weight="regular" className="shrink-0" aria-hidden="true" />
            ) : (
              <Plug size={13} weight="regular" className="shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">
              {primaryCategories.length > 0 ? primaryCategories.join(', ') : getKindLabel(pack)}
              {extraCategoryCount > 0 ? ` +${extraCategoryCount}` : ''}
            </span>
          </div>
          <span className="shrink-0 font-mono text-[0.6875rem] tabular-nums text-[var(--text-muted)]">
            {versionLabel}
          </span>
        </div>
      </button>
    </SpotlightCard>
  );
}
