import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowElbowDownLeft,
  MagnifyingGlass,
  PushPin,
} from '@phosphor-icons/react';
import type { CurationStoreData, SkillEntry } from '@shared/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { createSkillSearchIndex, searchSkills } from '@/lib/search';
import { getCategoryLabel, getEffectiveCategoryId } from '@/lib/recommendations';
import { cn } from '@/lib/utils';

export interface CommandSearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  skills: SkillEntry[];
  curation: CurationStoreData;
  includeMirrors?: boolean;
  onSelectSkill: (skillId: string) => void;
  onOpenPack?: (packId: string) => void;
}

export function CommandSearchModal({
  open,
  onOpenChange,
  skills,
  curation,
  includeMirrors = false,
  onSelectSkill,
  onOpenPack,
}: CommandSearchModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const searchIndex = useMemo(
    () => createSkillSearchIndex(skills, curation),
    [skills, curation]
  );

  const hits = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      // Show quick pinned/recent suggestions when query is empty
      const primary = skills.filter((s) => includeMirrors || !s.isMirror);
      const sorted = [...primary].sort((a, b) => {
        const aPin = curation.skills[a.id]?.pinned ? 1 : 0;
        const bPin = curation.skills[b.id]?.pinned ? 1 : 0;
        if (aPin !== bPin) return bPin - aPin;
        const aLast = curation.usage[a.id]?.lastUsedAt ?? 0;
        const bLast = curation.usage[b.id]?.lastUsedAt ?? 0;
        if (aLast !== bLast) return bLast - aLast;
        return b.mtimeMs - a.mtimeMs;
      });
      return sorted.slice(0, 8).map((skill) => ({
        skill,
        score: 0,
        matchedIn: [] as string[],
        snippet: skill.summary || skill.description,
      }));
    }
    return searchSkills(searchIndex, trimmed, skills, curation, {
      includeMirrors,
      limit: 30,
    });
  }, [query, searchIndex, skills, curation, includeMirrors]);

  useEffect(() => {
    if (open) {
      setSelectedIndex(0);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 15);
      return () => window.clearTimeout(timer);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-result-index="${selectedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  const handleSelect = (skillId: string) => {
    onOpenChange(false);
    onSelectSkill(skillId);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (hits.length > 0) {
        setSelectedIndex((prev) => (prev + 1) % hits.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (hits.length > 0) {
        setSelectedIndex((prev) => (prev - 1 + hits.length) % hits.length);
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const target = hits[selectedIndex];
      if (target) {
        handleSelect(target.skill.id);
      }
    }
  };

  const packLabelFor = (skill: SkillEntry) => {
    if (skill.pluginName) return skill.pluginName;
    if (skill.root === 'custom') return 'Custom';
    return 'Antigravity Built-in';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideCloseButton
        className="top-[12vh] w-[min(620px,92vw)] translate-y-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">Pencarian Cepat AGY Skill Vault</DialogTitle>
        <DialogDescription className="sr-only">
          Cari nama skill, pack plugin, tag, catatan pribadi, atau isi SKILL.md.
        </DialogDescription>

        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="flex max-h-[72vh] flex-col"
        >
          {/* Search input row */}
          <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
            <MagnifyingGlass
              size={18}
              weight="regular"
              aria-hidden="true"
              className="shrink-0 text-[var(--text-muted)]"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Cari nama skill, pack, tag, catatan, atau isi SKILL.md..."
              aria-label="Kata kunci pencarian skill"
              className="h-7 w-full bg-transparent text-[0.9375rem] text-[var(--text-primary)] caret-[var(--accent)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <kbd className="shrink-0 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-inset)] px-1.5 py-0.5 font-[var(--font-mono)] text-[0.6875rem] text-[var(--text-muted)]">
              Esc
            </kbd>
          </div>

          {/* Results list */}
          <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--bg-elevated)] p-2">
            {!query.trim() && hits.length > 0 && (
              <div className="px-2.5 pb-1.5 pt-1 text-[0.6875rem] font-medium tracking-[0.04em] text-[var(--text-muted)]">
                AKSES CEPAT LOKAL
              </div>
            )}

            {hits.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <MagnifyingGlass
                  size={22}
                  weight="regular"
                  aria-hidden="true"
                  className="text-[var(--text-muted)]"
                />
                <p className="text-[0.875rem] font-medium text-[var(--text-primary)]">
                  Tidak ditemukan skill untuk &ldquo;{query.trim()}&rdquo;
                </p>
                <p className="max-w-[360px] text-[0.75rem] text-[var(--text-muted)]">
                  Coba kata kunci lain seperti nama plugin, kategori, tag kustom, atau aktifkan
                  salinan mirror bila diperlukan.
                </p>
              </div>
            ) : (
              <ul ref={listRef} role="listbox" aria-label="Hasil pencarian" className="space-y-0.5">
                {hits.map((hit, idx) => {
                  const isActive = idx === selectedIndex;
                  const isPinned = Boolean(curation.skills[hit.skill.id]?.pinned);
                  const catLabel = getCategoryLabel(
                    getEffectiveCategoryId(hit.skill, curation),
                    curation
                  );

                  return (
                    <li
                      key={hit.skill.id}
                      data-result-index={idx}
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={cn(
                        'relative flex items-start justify-between gap-3 rounded-[var(--radius-md)] px-3 py-2.5 transition-colors',
                        isActive ? 'bg-[var(--bg-active)]' : 'hover:bg-[var(--bg-surface-hover)]'
                      )}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-1.5 left-0 top-1.5 w-[2px] rounded-r-[var(--radius-xs)] bg-[var(--accent)]"
                        />
                      )}

                      <button
                        type="button"
                        onClick={() => handleSelect(hit.skill.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[0.875rem] text-[var(--text-primary)]">
                            {hit.skill.name}
                          </span>
                          {isPinned && (
                            <PushPin
                              size={12}
                              weight="fill"
                              aria-label="Dipin"
                              className="text-[var(--accent)]"
                            />
                          )}
                          <Badge variant="default" className="font-[var(--font-mono)] text-[0.6875rem]">
                            {packLabelFor(hit.skill)}
                          </Badge>
                          {hit.skill.isMirror && (
                            <Badge variant="info" className="text-[0.6875rem]">
                              Mirror
                            </Badge>
                          )}
                        </div>

                        {hit.snippet && (
                          <p className="mt-1 line-clamp-1 text-[0.75rem] text-[var(--text-secondary)]">
                            {hit.snippet}
                          </p>
                        )}

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.6875rem] text-[var(--text-muted)]">
                          <span>{catLabel}</span>
                          {hit.matchedIn.length > 0 && (
                            <span className="text-[var(--accent-text)]">
                              Cocok di: {hit.matchedIn.slice(0, 3).join(', ')}
                            </span>
                          )}
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                        {onOpenPack && hit.skill.pluginId && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenChange(false);
                              onOpenPack(hit.skill.pluginId as string);
                            }}
                            className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[0.6875rem] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-control)] hover:text-[var(--text-primary)]"
                          >
                            Buka Pack
                          </button>
                        )}
                        {isActive && (
                          <ArrowElbowDownLeft
                            size={14}
                            weight="regular"
                            aria-hidden="true"
                            className="text-[var(--accent-text)]"
                          />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Keyboard hints footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-2 text-[0.6875rem] text-[var(--text-muted)]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-inset)] px-1 py-0.5 font-[var(--font-mono)] text-[var(--text-secondary)]">
                  &uarr;&darr;
                </kbd>
                Pilih
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-inset)] px-1 py-0.5 font-[var(--font-mono)] text-[var(--text-secondary)]">
                  Enter
                </kbd>
                Buka SKILL.md
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-inset)] px-1 py-0.5 font-[var(--font-mono)] text-[var(--text-secondary)]">
                  Esc
                </kbd>
                Tutup
              </span>
            </div>
            <span className="tabular-nums">
              {hits.length} hasil{includeMirrors ? ' (termasuk mirror)' : ''}
            </span>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
