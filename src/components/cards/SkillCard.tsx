import * as React from 'react';
import {
  CopySimple,
  GitBranch,
  NotePencil,
  PushPin,
  Warning,
} from '@phosphor-icons/react';
import {
  AUTO_CATEGORIES,
  type CustomCategoryDef,
  type SkillCuration,
  type SkillEntry,
} from '@shared/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SpotlightCard } from '@/components/ui/spotlight-card';
import { cn, formatBytes, getMonogram } from '@/lib/utils';

export interface SkillCardProps {
  skill: SkillEntry;
  curation?: SkillCuration;
  customCategories?: readonly CustomCategoryDef[];
  variant?: 'card' | 'row';
  isActive?: boolean;
  onOpen: (skillId: string) => void;
  onTogglePin: (skillId: string) => void;
  onCopyPrompt: (skill: SkillEntry) => void;
  reasonLine?: string;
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

function getSourceLabel(skill: SkillEntry): string {
  if (skill.root === 'custom') return 'Custom';
  if (skill.root === 'builtin') return 'Built-in';
  return skill.pluginName || skill.pluginId || 'Plugin';
}

export function SkillCard({
  skill,
  curation,
  customCategories,
  variant = 'card',
  isActive = false,
  onOpen,
  onTogglePin,
  onCopyPrompt,
  reasonLine,
  className,
}: SkillCardProps) {
  const isPinned = Boolean(curation?.pinned);
  const hasNote = Boolean(curation?.note?.trim());
  const categoryLabel = getEffectiveCategoryLabel(skill, curation, customCategories);
  const sourceLabel = getSourceLabel(skill);
  const tags = curation?.tags ?? [];

  // Keep functional status badges capped (max 2) for rapid visual scanning.
  const statusBadges: React.ReactNode[] = [];
  if (skill.isMirror) {
    statusBadges.push(
      <Badge key="mirror" variant="info">
        <GitBranch size={11} weight="regular" aria-hidden="true" />
        Mirror
      </Badge>
    );
  }
  if (skill.parseWarning && statusBadges.length < 2) {
    statusBadges.push(
      <Badge key="parse" variant="warn">
        <Warning size={11} weight="regular" aria-hidden="true" />
        Frontmatter perlu dicek
      </Badge>
    );
  }
  if (skill.duplicateStatus === 'diverged' && statusBadges.length < 2) {
    statusBadges.push(
      <Badge key="diverged" variant="warn">
        <Warning size={11} weight="regular" aria-hidden="true" />
        Berbeda isi
      </Badge>
    );
  } else if (skill.duplicateStatus === 'identical' && statusBadges.length < 2) {
    statusBadges.push(
      <Badge key="identical" variant="accent">
        <CopySimple size={11} weight="regular" aria-hidden="true" />
        Identik
      </Badge>
    );
  }

  if (variant === 'row') {
    return (
      <div
        className={cn(
          'group relative flex min-w-0 flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 transition-colors duration-[var(--duration-fast)] hover:border-[var(--border-default)] hover:bg-[var(--bg-surface-hover)] sm:flex-row sm:items-center sm:justify-between sm:gap-3',
          isActive && 'border-[var(--accent-border)] bg-[var(--bg-active)]',
          className
        )}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute bottom-1.5 left-0 top-1.5 w-[2px] rounded-r-[2px] bg-[var(--accent)]"
          />
        )}

        <button
          type="button"
          onClick={() => onOpen(skill.id)}
          className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-[var(--radius-sm)] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px] max-md:justify-center"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-[0.875rem] font-semibold leading-[1.3] text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors duration-[var(--duration-fast)]">
              {skill.name}
            </span>
            {skill.nameMismatch && (
              <span className="truncate font-mono text-[0.6875rem] text-[var(--text-muted)]">
                folder: {skill.folderName}
              </span>
            )}
            <Badge variant="default" className="font-mono text-[0.6875rem]">
              {sourceLabel}
            </Badge>
            {statusBadges}
            {hasNote && (
              <span
                className="inline-flex items-center gap-1 text-[0.6875rem] text-[var(--text-muted)]"
                title="Punya catatan pribadi"
              >
                <NotePencil size={12} weight="regular" aria-hidden="true" />
                Catatan
              </span>
            )}
          </div>
          <p className="line-clamp-1 text-[0.75rem] leading-[1.4] text-[var(--text-secondary)]">
            {skill.summary || skill.description || 'Tidak ada ringkasan di frontmatter.'}
          </p>
        </button>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
          <span className="hidden max-w-[140px] truncate text-[0.75rem] text-[var(--text-muted)] lg:inline">
            {categoryLabel}
          </span>
          <span className="font-mono text-[0.6875rem] tabular-nums text-[var(--text-muted)]">
            {formatBytes(skill.sizeBytes)} / {skill.lineCount} brs
          </span>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => onTogglePin(skill.id)}
            aria-label={isPinned ? `Lepas pin ${skill.name}` : `Pin ${skill.name}`}
            aria-pressed={isPinned}
            className={cn(
              'h-8 w-8 max-md:h-11 max-md:w-11',
              isPinned ? 'text-[var(--accent)] hover:text-[var(--accent-hover)]' : 'text-[var(--text-muted)]'
            )}
          >
            <PushPin size={15} weight={isPinned ? 'fill' : 'regular'} aria-hidden="true" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onCopyPrompt(skill)}
            aria-label={`Salin prompt pemicu ${skill.name}`}
            className="h-8 px-2.5 text-[0.75rem] max-md:min-h-[44px] max-md:px-3"
          >
            <CopySimple size={13} weight="regular" aria-hidden="true" />
            Salin
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SpotlightCard
      borderColor={isActive ? 'rgba(34, 197, 94, 0.72)' : 'rgba(124, 140, 164, 0.5)'}
      className={cn(
        'group relative flex min-w-0 flex-col',
        isActive && 'border-[var(--accent-border)] bg-[var(--bg-active)]',
        className
      )}
    >
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 left-0 top-2.5 w-[2px] rounded-r-[2px] bg-[var(--accent)]"
        />
      )}

      <div className="flex h-full min-w-0 flex-col p-3.5">
        <div className="mb-2 flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpen(skill.id)}
            className="flex min-w-0 flex-1 items-start gap-2.5 rounded-[var(--radius-sm)] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)]"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
              {skill.pluginLogoDataUrl ? (
                <img
                  src={skill.pluginLogoDataUrl}
                  alt=""
                  width={18}
                  height={18}
                  className="h-[18px] w-[18px] object-contain"
                  loading="lazy"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="font-mono text-[0.6875rem] font-semibold text-[var(--text-secondary)]"
                >
                  {getMonogram(skill.name)}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="truncate text-[0.9375rem] font-semibold leading-[1.3] tracking-[-0.005em] text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors duration-[var(--duration-fast)]">
                {skill.name}
              </h3>
              {skill.nameMismatch && (
                <p className="truncate font-mono text-[0.6875rem] leading-[1.35] text-[var(--text-muted)]">
                  folder: {skill.folderName}
                </p>
              )}
            </div>
          </button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => onTogglePin(skill.id)}
            aria-label={isPinned ? `Lepas pin ${skill.name}` : `Pin ${skill.name}`}
            aria-pressed={isPinned}
            className={cn(
              'h-7 w-7 shrink-0 max-md:h-11 max-md:w-11',
              isPinned ? 'text-[var(--accent)] hover:text-[var(--accent-hover)]' : 'text-[var(--text-muted)]'
            )}
          >
            <PushPin size={15} weight={isPinned ? 'fill' : 'regular'} aria-hidden="true" />
          </Button>
        </div>

        <button
          type="button"
          onClick={() => onOpen(skill.id)}
          className="flex min-w-0 flex-1 flex-col gap-2 rounded-[var(--radius-sm)] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)]"
        >
          <p className="line-clamp-2 text-[0.8125rem] leading-[1.48] text-[var(--text-secondary)]">
            {skill.summary || skill.description || 'Tidak ada ringkasan di frontmatter.'}
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="default" className="font-mono text-[0.6875rem]">
              {sourceLabel}
            </Badge>
            {statusBadges}
            {hasNote && (
              <Badge variant="muted" title="Punya catatan pribadi">
                <NotePencil size={11} weight="regular" aria-hidden="true" />
                Catatan
              </Badge>
            )}
            {tags.slice(0, 2).map((tag) => (
              <Badge key={tag} variant="muted" className="max-w-[120px] truncate">
                #{tag}
              </Badge>
            ))}
            {tags.length > 2 && (
              <span className="text-[0.6875rem] text-[var(--text-muted)]">+{tags.length - 2}</span>
            )}
          </div>
        </button>

        <div className="mt-3 flex min-w-0 items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[0.75rem] text-[var(--text-muted)]">
              {categoryLabel}
            </span>
            <span className="font-mono text-[0.6875rem] tabular-nums text-[var(--text-muted)]">
              {formatBytes(skill.sizeBytes)} · {skill.lineCount} brs
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onCopyPrompt(skill)}
            aria-label={`Salin prompt pemicu ${skill.name}`}
            className="h-8 shrink-0 px-2.5 text-[0.75rem] max-md:min-h-[44px] max-md:px-3"
          >
            <CopySimple size={13} weight="regular" aria-hidden="true" />
            Salin
          </Button>
        </div>

        {reasonLine && (
          <div className="mt-2.5 flex min-w-0 items-center gap-2 border-t border-[var(--border-subtle)] pt-2 text-[0.75rem] text-[var(--text-secondary)]">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
            />
            <span className="truncate">{reasonLine}</span>
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}
