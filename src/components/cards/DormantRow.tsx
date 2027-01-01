import { ArrowCounterClockwise, EyeSlash } from '@phosphor-icons/react';
import {
  AUTO_CATEGORIES,
  type CustomCategoryDef,
  type SkillCuration,
  type SkillEntry,
} from '@shared/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface DormantRowProps {
  skill: SkillEntry;
  curation?: SkillCuration;
  customCategories?: readonly CustomCategoryDef[];
  statusLabel: string;
  isHidden?: boolean;
  onOpen: (skillId: string) => void;
  onHide: (skillId: string, hidden: boolean) => void;
  className?: string;
}

function getEffectiveCategoryLabel(
  skill: SkillEntry,
  curation: SkillCuration | undefined,
  customCategories?: readonly CustomCategoryDef[]
): string {
  const catId = curation?.customCategory || skill.autoCategory;
  const auto = AUTO_CATEGORIES.find((c) => c.id === catId);
  if (auto) return auto.label;
  const custom = customCategories?.find((c) => c.id === catId);
  if (custom) return custom.label;
  return catId;
}

function getSourceChipLabel(skill: SkillEntry): string {
  if (skill.root === 'custom') return 'Custom';
  if (skill.root === 'builtin') return 'Built-in';
  return skill.pluginName || skill.pluginId || 'Plugin';
}

export function DormantRow({
  skill,
  curation,
  customCategories,
  statusLabel,
  isHidden = false,
  onOpen,
  onHide,
  className,
}: DormantRowProps) {
  const categoryLabel = getEffectiveCategoryLabel(skill, curation, customCategories);
  const sourceLabel = getSourceChipLabel(skill);

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-2.5 border-b border-[var(--border-subtle)] px-3 py-2.5 last:border-b-0 transition-colors duration-[var(--duration-fast)] hover:bg-[var(--bg-surface-hover)] md:flex-row md:items-center md:justify-between md:gap-4',
        isHidden && 'opacity-75',
        className
      )}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="truncate text-[0.875rem] font-semibold text-[var(--text-primary)]">
          {skill.name}
        </span>

        <Badge variant="default" className="shrink-0 font-mono text-[0.6875rem]">
          {sourceLabel}
        </Badge>

        <span className="truncate text-[0.75rem] text-[var(--text-muted)]">
          {categoryLabel}
        </span>

        <span className="text-[0.75rem] text-[var(--text-secondary)]">
          {statusLabel}
        </span>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onOpen(skill.id)}
          className="h-8 px-3 text-[0.75rem] max-md:min-h-[44px] max-md:px-3.5"
        >
          Buka
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onHide(skill.id, !isHidden)}
          aria-label={
            isHidden
              ? `Tampilkan kembali ${skill.name} di pengingat`
              : `Sembunyikan ${skill.name} dari pengingat`
          }
          className="h-8 px-2.5 text-[0.75rem] text-[var(--text-muted)] hover:text-[var(--text-primary)] max-md:min-h-[44px] max-md:px-3"
        >
          {isHidden ? (
            <>
              <ArrowCounterClockwise size={13} weight="regular" aria-hidden="true" />
              Tampilkan
            </>
          ) : (
            <>
              <EyeSlash size={13} weight="regular" aria-hidden="true" />
              Sembunyikan
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
