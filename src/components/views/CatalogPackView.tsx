import * as React from 'react';
import {
  ArrowCounterClockwise,
  ListBullets,
  NotePencil,
  PushPin,
  SquaresFour,
  Warning,
  X,
} from '@phosphor-icons/react';
import {
  AUTO_CATEGORIES,
  type CurationStoreData,
  type PluginPack,
  type SkillEntry,
  type SkillRootId,
} from '@shared/types';
import { PackCard } from '@/components/cards/PackCard';
import { SkillCard } from '@/components/cards/SkillCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

export type CatalogViewMode = 'catalog' | 'all-skills' | 'pinned' | 'category';
export type CatalogSortOption = 'count' | 'name-asc' | 'name-desc' | 'mtime' | 'size';
export type SourceFilter = 'all' | SkillRootId;

export interface CatalogPackViewProps {
  mode: CatalogViewMode;
  categoryId?: string;
  skills: SkillEntry[];
  packs: PluginPack[];
  curation: CurationStoreData;
  activeSkillId: string | null;
  mirrorTotalCount: number;
  showMirrors: boolean;
  groupCustomSuites: boolean;
  initialSourceFilter?: SourceFilter;
  onToggleShowMirrors: (value: boolean) => void;
  onToggleGroupCustomSuites: (value: boolean) => void;
  onOpenPack: (packId: string) => void;
  onOpenSkill: (skillId: string) => void;
  onTogglePin: (skillId: string) => void;
  onCopyPrompt: (skill: SkillEntry) => void;
  renderNoResults?: (info: {
    activeFilters: string[];
    onReset: () => void;
    canEnableMirrors: boolean;
    onEnableMirrors: () => void;
  }) => React.ReactNode;
}

const SOURCE_OPTIONS: readonly { value: SourceFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'plugin', label: 'Plugin' },
  { value: 'custom', label: 'Custom' },
  { value: 'builtin', label: 'Built-in' },
];

export function CatalogPackView({
  mode,
  categoryId,
  skills,
  packs,
  curation,
  activeSkillId,
  mirrorTotalCount,
  showMirrors,
  groupCustomSuites,
  initialSourceFilter = 'all',
  onToggleShowMirrors,
  onToggleGroupCustomSuites,
  onOpenPack,
  onOpenSkill,
  onTogglePin,
  onCopyPrompt,
  renderNoResults,
}: CatalogPackViewProps) {
  const [sourceFilter, setSourceFilter] = React.useState<SourceFilter>(initialSourceFilter);
  const [selectedCategory, setSelectedCategory] = React.useState<string>(
    mode === 'category' && categoryId ? categoryId : 'all'
  );
  const [onlyPinned, setOnlyPinned] = React.useState(false);
  const [onlyWithNotes, setOnlyWithNotes] = React.useState(false);
  const [onlyDuplicates, setOnlyDuplicates] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<CatalogSortOption>(
    mode === 'catalog' ? 'count' : 'name-asc'
  );
  const [density, setDensity] = React.useState<'grid' | 'list'>('grid');

  React.useEffect(() => {
    setSourceFilter(initialSourceFilter);
  }, [initialSourceFilter, mode]);

  React.useEffect(() => {
    if (mode === 'category' && categoryId) {
      setSelectedCategory(categoryId);
    } else if (mode !== 'category') {
      setSelectedCategory('all');
    }
  }, [mode, categoryId]);

  React.useEffect(() => {
    if (mode === 'catalog' && sortBy !== 'count' && sortBy !== 'name-asc' && sortBy !== 'name-desc' && sortBy !== 'mtime') {
      setSortBy('count');
    } else if (mode !== 'catalog' && sortBy === 'count') {
      setSortBy('name-asc');
    }
  }, [mode, sortBy]);

  const allCategoryOptions = React.useMemo(() => {
    const auto = AUTO_CATEGORIES.map((c) => ({ id: c.id, label: c.label }));
    const custom = curation.customCategories.map((c) => ({ id: c.id, label: c.label }));
    return [...auto, ...custom];
  }, [curation.customCategories]);

  const getCategoryLabel = React.useCallback(
    (id: string) => allCategoryOptions.find((c) => c.id === id)?.label || id,
    [allCategoryOptions]
  );

  const skillsById = React.useMemo(() => {
    const map = new Map<string, SkillEntry>();
    for (const s of skills) map.set(s.id, s);
    return map;
  }, [skills]);

  const effectiveCategoryId = mode === 'category' && categoryId ? categoryId : selectedCategory;

  const skillMatchesFilters = React.useCallback(
    (skill: SkillEntry) => {
      if (!showMirrors && skill.isMirror) return false;
      if (sourceFilter !== 'all' && skill.root !== sourceFilter) return false;
      const effCat = curation.skills[skill.id]?.customCategory || skill.autoCategory;
      if (effectiveCategoryId !== 'all' && effCat !== effectiveCategoryId) return false;
      const cur = curation.skills[skill.id];
      if ((mode === 'pinned' || onlyPinned) && !cur?.pinned) return false;
      if (onlyWithNotes && !cur?.note?.trim()) return false;
      if (onlyDuplicates && skill.duplicateStatus === 'unique') return false;
      return true;
    },
    [curation.skills, effectiveCategoryId, mode, onlyDuplicates, onlyPinned, onlyWithNotes, showMirrors, sourceFilter]
  );

  const filteredSkills = React.useMemo(() => {
    const list = skills.filter(skillMatchesFilters);
    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name, 'id');
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name, 'id');
      if (sortBy === 'mtime') return b.mtimeMs - a.mtimeMs;
      if (sortBy === 'size') return b.sizeBytes - a.sizeBytes;
      return a.name.localeCompare(b.name, 'id');
    });
    return sorted;
  }, [skillMatchesFilters, skills, sortBy]);

  // Catalog mode splits into Unified Packs (plugin-multi, plugin-single, builtin-pack, optional custom-suite)
  // and Standalone Custom Skills (flat top edge).
  const { visiblePacks, standaloneCustomSkills } = React.useMemo(() => {
    if (mode !== 'catalog') {
      return { visiblePacks: [] as PluginPack[], standaloneCustomSkills: [] as SkillEntry[] };
    }

    const packSkillIdSet = new Set<string>();
    const packsToUse = packs.filter((p) => (groupCustomSuites ? true : p.kind !== 'custom-suite'));

    const matchedPacks: PluginPack[] = [];
    for (const pack of packsToUse) {
      for (const sid of pack.skillIds) packSkillIdSet.add(sid);
      if (sourceFilter !== 'all' && pack.root !== sourceFilter) continue;

      const memberSkills = pack.skillIds
        .map((id) => skillsById.get(id))
        .filter((s): s is SkillEntry => Boolean(s));

      const hasMatchingSkill = memberSkills.some(skillMatchesFilters);
      if (hasMatchingSkill) {
        matchedPacks.push(pack);
      }
    }

    matchedPacks.sort((a, b) => {
      if (sortBy === 'count') {
        const countA = showMirrors ? a.totalCount : a.primaryCount;
        const countB = showMirrors ? b.totalCount : b.primaryCount;
        if (countB !== countA) return countB - countA;
        return a.displayName.localeCompare(b.displayName, 'id');
      }
      if (sortBy === 'name-desc') return b.displayName.localeCompare(a.displayName, 'id');
      if (sortBy === 'mtime') return b.latestMtimeMs - a.latestMtimeMs;
      return a.displayName.localeCompare(b.displayName, 'id');
    });

    const standalone = filteredSkills.filter(
      (s) => s.root === 'custom' && !packSkillIdSet.has(s.id)
    );

    return { visiblePacks: matchedPacks, standaloneCustomSkills: standalone };
  }, [filteredSkills, groupCustomSuites, mode, packs, showMirrors, skillMatchesFilters, skillsById, sortBy, sourceFilter]);

  const activeFilters: { key: string; label: string; clear: () => void }[] = [];
  if (sourceFilter !== 'all') {
    const label = SOURCE_OPTIONS.find((o) => o.value === sourceFilter)?.label ?? sourceFilter;
    activeFilters.push({
      key: 'source',
      label: `Sumber: ${label}`,
      clear: () => setSourceFilter('all'),
    });
  }
  if (mode !== 'category' && selectedCategory !== 'all') {
    activeFilters.push({
      key: 'category',
      label: `Kategori: ${getCategoryLabel(selectedCategory)}`,
      clear: () => setSelectedCategory('all'),
    });
  }
  if (onlyPinned) {
    activeFilters.push({ key: 'pinned', label: 'Dipin', clear: () => setOnlyPinned(false) });
  }
  if (onlyWithNotes) {
    activeFilters.push({
      key: 'notes',
      label: 'Punya Catatan',
      clear: () => setOnlyWithNotes(false),
    });
  }
  if (onlyDuplicates) {
    activeFilters.push({
      key: 'dups',
      label: 'Duplikat',
      clear: () => setOnlyDuplicates(false),
    });
  }

  const resetAllFilters = () => {
    setSourceFilter('all');
    if (mode !== 'category') setSelectedCategory('all');
    setOnlyPinned(false);
    setOnlyWithNotes(false);
    setOnlyDuplicates(false);
  };

  const title =
    mode === 'catalog'
      ? 'KATALOG PACK'
      : mode === 'all-skills'
        ? 'SEMUA SKILL'
        : mode === 'pinned'
          ? 'SKILL DIPIN'
          : getCategoryLabel(categoryId || selectedCategory).toUpperCase();

  const subtitle =
    mode === 'catalog'
      ? `${visiblePacks.length} pack terpadu · ${standaloneCustomSkills.length} skill custom standalone`
      : `${filteredSkills.length} skill cocok${showMirrors ? ' (termasuk mirror)' : ' (tanpa mirror)'}`;

  const totalResultCount =
    mode === 'catalog'
      ? visiblePacks.length + standaloneCustomSkills.length
      : filteredSkills.length;

  return (
    <div className="mx-auto flex w-full max-w-[1240px] min-w-0 flex-col gap-5">
      {/* Header */}
      <header className="flex min-w-0 flex-col gap-2 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-[family-name:var(--font-heading)] text-[clamp(1.5rem,1.35rem+0.5vw,1.75rem)] font-semibold uppercase leading-[1.15] tracking-[-0.02em] text-[var(--text-primary)]">
            {title}
          </h1>
          <p className="mt-1 font-mono text-[0.75rem] tabular-nums text-[var(--text-muted)]">
            {subtitle}
          </p>
        </div>

        {mode !== 'catalog' && (
          <div
            role="group"
            aria-label="Mode tata letak daftar"
            className="inline-flex shrink-0 items-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-inset)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setDensity('grid')}
              aria-pressed={density === 'grid'}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-[0.75rem] font-medium transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]',
                density === 'grid'
                  ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )}
            >
              <SquaresFour size={14} weight="regular" aria-hidden="true" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setDensity('list')}
              aria-pressed={density === 'list'}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-[0.75rem] font-medium transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]',
                density === 'list'
                  ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )}
            >
              <ListBullets size={14} weight="regular" aria-hidden="true" />
              Daftar
            </button>
          </div>
        )}
      </header>

      {/* Multi-Facet Filter Bar */}
      <div className="flex min-w-0 flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          {/* Source Pills */}
          <div
            role="group"
            aria-label="Filter sumber skill"
            className="flex flex-wrap items-center gap-1 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-inset)] p-0.5"
          >
            {SOURCE_OPTIONS.map((opt) => {
              const active = sourceFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSourceFilter(opt.value)}
                  aria-pressed={active}
                  className={cn(
                    'h-8 rounded-[var(--radius-sm)] px-2.5 text-[0.75rem] font-medium transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px] max-md:px-3',
                    active
                      ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Category + Sort */}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {mode !== 'category' && (
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="catalog-category-select"
                  className="sr-only"
                >
                  Filter kategori
                </label>
                <select
                  id="catalog-category-select"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-8 max-w-[200px] rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--bg-inset)] px-2.5 text-[0.75rem] text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]"
                >
                  <option value="all">Semua kategori</option>
                  {allCategoryOptions.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <label htmlFor="catalog-sort-select" className="text-[0.75rem] text-[var(--text-muted)]">
                Urut
              </label>
              <select
                id="catalog-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as CatalogSortOption)}
                className="h-8 rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--bg-inset)] px-2.5 text-[0.75rem] text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]"
              >
                {mode === 'catalog' && <option value="count">Jumlah skill</option>}
                <option value="name-asc">Nama A-Z</option>
                <option value="name-desc">Nama Z-A</option>
                <option value="mtime">Terbaru diubah</option>
                {mode !== 'catalog' && <option value="size">Ukuran file</option>}
              </select>
            </div>
          </div>
        </div>

        {/* Status Quick Filters + Switches */}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {mode !== 'pinned' && (
              <button
                type="button"
                onClick={() => setOnlyPinned((v) => !v)}
                aria-pressed={onlyPinned}
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 text-[0.75rem] font-medium transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]',
                  onlyPinned
                    ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-text)]'
                    : 'border-[var(--border-default)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
                )}
              >
                <PushPin size={12} weight={onlyPinned ? 'fill' : 'regular'} aria-hidden="true" />
                Dipin
              </button>
            )}

            <button
              type="button"
              onClick={() => setOnlyWithNotes((v) => !v)}
              aria-pressed={onlyWithNotes}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 text-[0.75rem] font-medium transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]',
                onlyWithNotes
                  ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-text)]'
                  : 'border-[var(--border-default)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
              )}
            >
              <NotePencil size={12} weight="regular" aria-hidden="true" />
              Punya Catatan
            </button>

            <button
              type="button"
              onClick={() => setOnlyDuplicates((v) => !v)}
              aria-pressed={onlyDuplicates}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 text-[0.75rem] font-medium transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]',
                onlyDuplicates
                  ? 'border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]'
                  : 'border-[var(--border-default)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
              )}
            >
              <Warning size={12} weight="regular" aria-hidden="true" />
              Duplikat
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-[0.75rem] text-[var(--text-secondary)]">
              <Switch
                checked={showMirrors}
                onCheckedChange={onToggleShowMirrors}
                aria-label={`Tampilkan mirror (${mirrorTotalCount})`}
              />
              <span>
                Tampilkan mirror (
                <span className="font-mono tabular-nums">{mirrorTotalCount}</span>)
              </span>
            </label>

            {mode === 'catalog' && (
              <label className="inline-flex items-center gap-2 text-[0.75rem] text-[var(--text-secondary)]">
                <Switch
                  checked={groupCustomSuites}
                  onCheckedChange={onToggleGroupCustomSuites}
                  aria-label="Grupkan suite custom"
                />
                <span>Grupkan suite custom</span>
              </label>
            )}
          </div>
        </div>

        {/* Active Filter Chips */}
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2">
            {activeFilters.map((f) => (
              <Badge key={f.key} variant="accent" className="gap-1.5 pr-1">
                <span>{f.label}</span>
                <button
                  type="button"
                  onClick={f.clear}
                  aria-label={`Hapus filter ${f.label}`}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-[2px] hover:bg-[var(--bg-active)] focus-visible:outline-2 focus-visible:outline-[var(--accent-hover)]"
                >
                  <X size={10} weight="regular" aria-hidden="true" />
                </button>
              </Badge>
            ))}

            <Button
              variant="ghost"
              size="sm"
              onClick={resetAllFilters}
              className="h-7 px-2 text-[0.75rem] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <ArrowCounterClockwise size={12} weight="regular" aria-hidden="true" />
              Reset Filter
            </Button>
          </div>
        )}
      </div>

      {/* Results Area */}
      {totalResultCount === 0 ? (
        renderNoResults ? (
          renderNoResults({
            activeFilters: activeFilters.map((f) => f.label),
            onReset: resetAllFilters,
            canEnableMirrors: !showMirrors && mirrorTotalCount > 0,
            onEnableMirrors: () => onToggleShowMirrors(true),
          })
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-12 text-center">
            <p className="text-[0.9375rem] font-semibold text-[var(--text-primary)]">
              Tidak ada skill yang cocok dengan filter aktif
            </p>
            <p className="max-w-[48ch] text-[0.8125rem] text-[var(--text-secondary)]">
              {!showMirrors && mirrorTotalCount > 0
                ? 'Salinan mirror saat ini disembunyikan. Coba reset filter atau tampilkan mirror.'
                : 'Coba ubah atau reset kombinasi filter di atas untuk melihat seluruh entri.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {activeFilters.length > 0 && (
                <Button variant="default" size="sm" onClick={resetAllFilters}>
                  Reset Filter
                </Button>
              )}
              {!showMirrors && mirrorTotalCount > 0 && (
                <Button variant="outline" size="sm" onClick={() => onToggleShowMirrors(true)}>
                  Tampilkan mirror ({mirrorTotalCount})
                </Button>
              )}
            </div>
          </div>
        )
      ) : mode === 'catalog' ? (
        <div className="flex min-w-0 flex-col gap-7">
          {visiblePacks.length > 0 && (
            <section aria-labelledby="section-pack-terpadu" className="flex min-w-0 flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  id="section-pack-terpadu"
                  className="font-[family-name:var(--font-heading)] text-[1.125rem] font-medium uppercase leading-[1.25] tracking-[-0.015em] text-[var(--text-primary)]"
                >
                  PACK PLUGIN &amp; BUILT-IN
                </h2>
                <span className="font-mono text-[0.75rem] tabular-nums text-[var(--text-muted)]">
                  {visiblePacks.length} pack
                </span>
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-x-3 gap-y-4 pt-1.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visiblePacks.map((pack) => (
                  <PackCard
                    key={pack.id}
                    pack={pack}
                    showMirrors={showMirrors}
                    customCategories={curation.customCategories}
                    onOpenPack={onOpenPack}
                  />
                ))}
              </div>
            </section>
          )}

          {standaloneCustomSkills.length > 0 && (
            <section
              aria-labelledby="section-custom-standalone"
              className="flex min-w-0 flex-col gap-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  id="section-custom-standalone"
                  className="font-[family-name:var(--font-heading)] text-[1.125rem] font-medium uppercase leading-[1.25] tracking-[-0.015em] text-[var(--text-primary)]"
                >
                  SKILL CUSTOM STANDALONE
                  <span className="ml-2 font-sans text-[0.75rem] font-normal normal-case tracking-normal text-[var(--text-muted)]">
                    (tepi atas datar)
                  </span>
                </h2>
                <span className="font-mono text-[0.75rem] tabular-nums text-[var(--text-muted)]">
                  {standaloneCustomSkills.length} skill
                </span>
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {standaloneCustomSkills.map((skill) => (
                  <SkillCard
                    key={skill.id}
                    skill={skill}
                    curation={curation.skills[skill.id]}
                    customCategories={curation.customCategories}
                    variant="card"
                    isActive={activeSkillId === skill.id}
                    onOpen={onOpenSkill}
                    onTogglePin={onTogglePin}
                    onCopyPrompt={onCopyPrompt}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : density === 'list' ? (
        <div className="flex min-w-0 flex-col gap-1.5">
          {filteredSkills.map((skill) => (
            <SkillCard
              key={skill.id}
              skill={skill}
              curation={curation.skills[skill.id]}
              customCategories={curation.customCategories}
              variant="row"
              isActive={activeSkillId === skill.id}
              onOpen={onOpenSkill}
              onTogglePin={onTogglePin}
              onCopyPrompt={onCopyPrompt}
            />
          ))}
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredSkills.map((skill) => (
            <SkillCard
              key={skill.id}
              skill={skill}
              curation={curation.skills[skill.id]}
              customCategories={curation.customCategories}
              variant="card"
              isActive={activeSkillId === skill.id}
              onOpen={onOpenSkill}
              onTogglePin={onTogglePin}
              onCopyPrompt={onCopyPrompt}
            />
          ))}
        </div>
      )}
    </div>
  );
}
