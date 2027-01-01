import * as React from 'react';
import {
  ArrowLeft,
  CaretRight,
  GitBranch,
  ListBullets,
  MagnifyingGlass,
  SquaresFour,
  Stack,
  X,
} from '@phosphor-icons/react';
import {
  AUTO_CATEGORIES,
  type CurationStoreData,
  type PluginPack,
  type SkillEntry,
} from '@shared/types';
import { SkillCard } from '@/components/cards/SkillCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { cn, getMonogram } from '@/lib/utils';

export interface PackDrillDownViewProps {
  pack: PluginPack;
  skills: SkillEntry[];
  curation: CurationStoreData;
  activeSkillId: string | null;
  showMirrors: boolean;
  onToggleShowMirrors: (value: boolean) => void;
  onBack: () => void;
  onOpenSkill: (skillId: string) => void;
  onTogglePin: (skillId: string) => void;
  onCopyPrompt: (skill: SkillEntry) => void;
}

export function PackDrillDownView({
  pack,
  skills,
  curation,
  activeSkillId,
  showMirrors,
  onToggleShowMirrors,
  onBack,
  onOpenSkill,
  onTogglePin,
  onCopyPrompt,
}: PackDrillDownViewProps) {
  const [query, setQuery] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState<string>('all');
  const [density, setDensity] = React.useState<'grid' | 'list'>('grid');

  React.useEffect(() => {
    setQuery('');
    setCategoryFilter('all');
  }, [pack.id]);

  const packSkills = React.useMemo(() => {
    const idSet = new Set(pack.skillIds);
    return skills.filter((s) => idSet.has(s.id));
  }, [pack.skillIds, skills]);

  const getCategoryLabel = React.useCallback(
    (id: string) => {
      const auto = AUTO_CATEGORIES.find((c) => c.id === id);
      if (auto) return auto.label;
      const custom = curation.customCategories.find((c) => c.id === id);
      if (custom) return custom.label;
      return id;
    },
    [curation.customCategories]
  );

  const availableCategories = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of packSkills) {
      if (!showMirrors && s.isMirror) continue;
      const catId = curation.skills[s.id]?.customCategory || s.autoCategory;
      counts.set(catId, (counts.get(catId) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [curation.skills, packSkills, showMirrors]);

  const filteredSkills = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return packSkills
      .filter((s) => {
        if (!showMirrors && s.isMirror) return false;
        const catId = curation.skills[s.id]?.customCategory || s.autoCategory;
        if (categoryFilter !== 'all' && catId !== categoryFilter) return false;
        if (!needle) return true;
        const tags = (curation.skills[s.id]?.tags ?? []).join(' ').toLowerCase();
        const note = (curation.skills[s.id]?.note ?? '').toLowerCase();
        return (
          s.name.toLowerCase().includes(needle) ||
          s.folderName.toLowerCase().includes(needle) ||
          s.summary.toLowerCase().includes(needle) ||
          s.description.toLowerCase().includes(needle) ||
          tags.includes(needle) ||
          note.includes(needle)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [categoryFilter, curation.skills, packSkills, query, showMirrors]);

  const visibleTotal = showMirrors ? pack.totalCount : pack.primaryCount;
  const sourceLabel =
    pack.kind === 'builtin-pack'
      ? 'Built-in'
      : pack.kind === 'custom-suite'
        ? 'Custom Suite'
        : 'Plugin';

  return (
    <div className="mx-auto flex w-full max-w-[1240px] min-w-0 flex-col gap-5">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[0.8125rem]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]"
        >
          <ArrowLeft size={14} weight="regular" aria-hidden="true" />
          Katalog Pack
        </button>
        <CaretRight size={12} weight="regular" className="text-[var(--text-muted)]" aria-hidden="true" />
        <span className="truncate font-medium text-[var(--text-primary)]">{pack.displayName}</span>
      </nav>

      {/* Pack Header */}
      <header className="flex min-w-0 flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-inset)]">
            {pack.logoDataUrl ? (
              <img
                src={pack.logoDataUrl}
                alt=""
                width={36}
                height={36}
                className="h-9 w-9 object-contain"
              />
            ) : (
              <span
                aria-hidden="true"
                className="font-mono text-[0.9375rem] font-semibold text-[var(--text-primary)]"
              >
                {getMonogram(pack.displayName)}
              </span>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-[family-name:var(--font-heading)] text-[clamp(1.375rem,1.25rem+0.5vw,1.75rem)] font-semibold uppercase leading-[1.15] tracking-[-0.02em] text-[var(--text-primary)]">
                {pack.displayName}
              </h1>

              {pack.version && (
                <Badge variant="default" className="font-mono text-[0.6875rem] tabular-nums">
                  v{pack.version.replace(/^v/i, '')}
                </Badge>
              )}

              <Badge variant="default" className="font-mono text-[0.6875rem] tabular-nums text-[var(--text-primary)]">
                <Stack size={12} weight="regular" aria-hidden="true" />
                {visibleTotal} skill
              </Badge>

              {pack.mirrorCount > 0 && (
                <Badge variant="info" className="font-mono text-[0.6875rem] tabular-nums">
                  <GitBranch size={12} weight="regular" aria-hidden="true" />
                  +{pack.mirrorCount} mirror
                </Badge>
              )}

              <Badge variant="muted">{sourceLabel}</Badge>

              {pack.enabled !== undefined && (
                <Badge variant={pack.enabled ? 'accent' : 'warn'}>
                  {pack.enabled ? 'Aktif' : 'Nonaktif'}
                </Badge>
              )}
            </div>

            {pack.description && (
              <p className="max-w-[72ch] text-[0.875rem] leading-[1.55] text-[var(--text-secondary)]">
                {pack.description}
              </p>
            )}

            {pack.dirPath && (
              <p className="truncate font-mono text-[0.75rem] text-[var(--text-muted)]" title={pack.dirPath}>
                {pack.dirPath}
              </p>
            )}
          </div>
        </div>
      </header>

      {/* Scoped Toolbar */}
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1 sm:max-w-[380px]">
            <label htmlFor="pack-scoped-search" className="sr-only">
              Cari di dalam {pack.displayName}
            </label>
            <MagnifyingGlass
              size={15}
              weight="regular"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <Input
              id="pack-scoped-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Cari di dalam ${pack.displayName}...`}
              className="pl-9 pr-8 max-md:min-h-[44px]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus pencarian dalam pack"
                className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              >
                <X size={13} weight="regular" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {pack.mirrorCount > 0 && (
              <label className="inline-flex items-center gap-2 text-[0.75rem] text-[var(--text-secondary)]">
                <Switch
                  checked={showMirrors}
                  onCheckedChange={onToggleShowMirrors}
                  aria-label="Tampilkan salinan mirror"
                />
                <span>
                  Tampilkan mirror (
                  <span className="font-mono tabular-nums">{pack.mirrorCount}</span>)
                </span>
              </label>
            )}

            <div
              role="group"
              aria-label="Mode tata letak isi pack"
              className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-inset)] p-0.5"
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
          </div>
        </div>

        {/* Internal Category Chips */}
        {availableCategories.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter kategori internal pack">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              aria-pressed={categoryFilter === 'all'}
              className={cn(
                'h-7 rounded-[var(--radius-sm)] border px-2.5 text-[0.75rem] font-medium transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]',
                categoryFilter === 'all'
                  ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-text)]'
                  : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
              )}
            >
              Semua ({packSkills.filter((s) => showMirrors || !s.isMirror).length})
            </button>
            {availableCategories.map(([catId, count]) => (
              <button
                key={catId}
                type="button"
                onClick={() => setCategoryFilter(catId)}
                aria-pressed={categoryFilter === catId}
                className={cn(
                  'h-7 rounded-[var(--radius-sm)] border px-2.5 text-[0.75rem] font-medium transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]',
                  categoryFilter === catId
                    ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-text)]'
                    : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
                )}
              >
                {getCategoryLabel(catId)} ({count})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Skills Inside Pack */}
      {filteredSkills.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-10 text-center">
          <p className="text-[0.875rem] font-semibold text-[var(--text-primary)]">
            Tidak ada skill yang cocok di dalam {pack.displayName}
          </p>
          <p className="text-[0.8125rem] text-[var(--text-muted)]">
            Coba kata kunci lain atau bersihkan filter kategori di atas.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery('');
              setCategoryFilter('all');
            }}
          >
            Reset Pencarian Pack
          </Button>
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
        <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-2">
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
