import {
  ArrowRight,
  ClockCounterClockwise,
  CopySimple,
  Eye,
  PushPin,
} from '@phosphor-icons/react';
import type {
  CurationStoreData,
  SkillEntry,
  VaultStats,
} from '@shared/types';
import { DormantRow } from '@/components/cards/DormantRow';
import { SkillCard } from '@/components/cards/SkillCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SpotlightCard } from '@/components/ui/spotlight-card';
import { cn, formatRelativeDays, getMonogram } from '@/lib/utils';

export interface HomeRecommendedItem {
  skill: SkillEntry;
  reason: string;
  badgeKind?: 'new' | 'updated' | 'custom' | 'related';
}

export interface HomeDormantItem {
  skill: SkillEntry;
  label: string;
  isHidden: boolean;
}

export interface HomeViewProps {
  stats: VaultStats;
  packCount: number;
  curation: CurationStoreData;
  activeSkillId: string | null;
  frequentItems: SkillEntry[];
  isColdStart: boolean;
  pinnedCount: number;
  recommendedItems: HomeRecommendedItem[];
  dormantItems: HomeDormantItem[];
  hiddenDormantCount: number;
  showHiddenDormant: boolean;
  dormantDays: number;
  onToggleShowHiddenDormant: () => void;
  onChangeDormantDays: (days: number) => void;
  onOpenSkill: (skillId: string) => void;
  onTogglePin: (skillId: string) => void;
  onCopyPrompt: (skill: SkillEntry) => void;
  onSetDormantHidden: (skillId: string, hidden: boolean) => void;
  onNavigateCatalog: () => void;
  onNavigatePinned: () => void;
  onNavigateCustomSkills: () => void;
}

const DORMANT_DAY_OPTIONS = [14, 30, 60, 90] as const;

export function HomeView({
  stats,
  packCount,
  curation,
  activeSkillId,
  frequentItems,
  isColdStart,
  pinnedCount,
  recommendedItems,
  dormantItems,
  hiddenDormantCount,
  showHiddenDormant,
  dormantDays,
  onToggleShowHiddenDormant,
  onChangeDormantDays,
  onOpenSkill,
  onTogglePin,
  onCopyPrompt,
  onSetDormantHidden,
  onNavigateCatalog,
  onNavigatePinned,
  onNavigateCustomSkills,
}: HomeViewProps) {
  const customCategories = curation.customCategories;
  const visibleDormant = showHiddenDormant
    ? dormantItems
    : dormantItems.filter((item) => !item.isHidden);

  return (
    <div className="mx-auto flex w-full max-w-[1240px] min-w-0 flex-col gap-7">
      {/* Page Header & KPI Strip */}
      <header className="flex min-w-0 flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="font-[family-name:var(--font-heading)] text-[clamp(1.5rem,1.35rem+0.5vw,1.75rem)] font-semibold uppercase leading-[1.15] tracking-[-0.02em] text-[var(--text-primary)]">
            BERANDA
          </h1>
          <p className="mt-1.5 text-[0.875rem] leading-[1.5] text-[var(--text-secondary)]">
            Akses cepat lokal dari{' '}
            <span className="font-mono tabular-nums text-[var(--text-primary)]">
              {stats.totalPrimary}
            </span>{' '}
            entri utama (
            <span className="font-mono tabular-nums">{stats.totalRaw}</span> file SKILL.md di 3
            direktori Antigravity).
          </p>
        </div>

        <dl className="grid shrink-0 grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
          <div className="flex flex-col">
            <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Custom
            </dt>
            <dd className="font-[family-name:var(--font-heading)] text-[1.5rem] font-medium leading-[1.1] tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
              {stats.customCount}
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Plugin
            </dt>
            <dd className="font-[family-name:var(--font-heading)] text-[1.5rem] font-medium leading-[1.1] tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
              {stats.pluginCount}
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Built-in
            </dt>
            <dd className="font-[family-name:var(--font-heading)] text-[1.5rem] font-medium leading-[1.1] tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
              {stats.builtinCount}
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Pack
            </dt>
            <dd className="font-[family-name:var(--font-heading)] text-[1.5rem] font-medium leading-[1.1] tracking-[-0.03em] tabular-nums text-[var(--accent-text)]">
              {packCount}
            </dd>
          </div>
        </dl>
      </header>

      {/* Rak 1: Sering Dipakai (honest cold-start or quick-access strip) */}
      <section aria-labelledby="rak-sering-dipakai" className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h2
              id="rak-sering-dipakai"
              className="font-[family-name:var(--font-heading)] text-[1.125rem] font-medium uppercase leading-[1.25] tracking-[-0.015em] text-[var(--text-primary)]"
            >
              SERING DIPAKAI
            </h2>
            <p className="mt-0.5 text-[0.75rem] text-[var(--text-muted)]">
              Berdasarkan pin &amp; aksi cepat lokal di aplikasi
            </p>
          </div>

          <button
            type="button"
            onClick={onNavigatePinned}
            className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-sm)] text-[0.75rem] font-medium text-[var(--accent-text)] hover:text-[var(--text-primary)] transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]"
          >
            Lihat Dipin ({pinnedCount})
            <ArrowRight size={13} weight="regular" aria-hidden="true" />
          </button>
        </div>

        {isColdStart ? (
          <div className="flex min-w-0 flex-col gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] p-5 md:flex-row md:items-center md:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]">
                <ClockCounterClockwise size={18} weight="regular" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                  Belum ada riwayat pemakaian lokal
                </h3>
                <p className="mt-1 max-w-[64ch] text-[0.8125rem] leading-[1.5] text-[var(--text-secondary)]">
                  AGY Skill Vault tidak membaca log chat Antigravity maupun clipboard sistem. Rak
                  ini terisi otomatis saat kamu menyematkan skill, membuka dokumen, atau menyalin
                  prompt pemicu di aplikasi.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                variant="default"
                size="md"
                onClick={onNavigateCatalog}
                className="max-md:min-h-[44px]"
              >
                Buka Katalog Pack
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={onNavigateCustomSkills}
                className="max-md:min-h-[44px]"
              >
                Lihat Skill Custom ({stats.customCount})
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {frequentItems.slice(0, 4).map((skill) => {
              const skillCur = curation.skills[skill.id];
              const usage = curation.usage[skill.id];
              const isPinned = Boolean(skillCur?.pinned);
              const isActive = activeSkillId === skill.id;
              const openCount = usage?.openCount ?? 0;
              const copyCount = usage?.copyCount ?? 0;
              const usageSummary =
                openCount > 0 || copyCount > 0
                  ? `${openCount} dibuka · ${copyCount} disalin`
                  : isPinned
                    ? 'Disematkan untuk akses cepat'
                    : formatRelativeDays(usage?.lastUsedAt ?? null);

              return (
                <SpotlightCard
                  key={skill.id}
                  borderColor={isActive ? 'rgba(34, 197, 94, 0.72)' : 'rgba(124, 140, 164, 0.5)'}
                  className={cn(
                    'group relative flex min-w-0 flex-col p-3.5',
                    isActive && 'border-[var(--accent-border)] bg-[var(--bg-active)]'
                  )}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-2 left-0 top-2 w-[2px] rounded-r-[2px] bg-[var(--accent)]"
                    />
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenSkill(skill.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[var(--radius-sm)] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)]"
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
                        <h3 className="truncate text-[0.875rem] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors duration-[var(--duration-fast)]">
                          {skill.name}
                        </h3>
                        <p className="truncate font-mono text-[0.6875rem] text-[var(--text-muted)]">
                          {skill.root === 'custom'
                            ? 'Custom'
                            : skill.root === 'builtin'
                              ? 'Built-in'
                              : skill.pluginName || skill.pluginId || 'Plugin'}
                        </p>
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
                        isPinned
                          ? 'text-[var(--accent)] hover:text-[var(--accent-hover)]'
                          : 'text-[var(--text-muted)]'
                      )}
                    >
                      <PushPin size={14} weight={isPinned ? 'fill' : 'regular'} aria-hidden="true" />
                    </Button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
                    <span className="truncate font-mono text-[0.6875rem] tabular-nums text-[var(--text-muted)]">
                      {usageSummary}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onCopyPrompt(skill)}
                      aria-label={`Salin prompt pemicu ${skill.name}`}
                      className="h-7 shrink-0 px-2 text-[0.75rem] max-md:min-h-[44px] max-md:px-3"
                    >
                      <CopySimple size={12} weight="regular" aria-hidden="true" />
                      Salin
                    </Button>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        )}
      </section>

      {/* Rak 2: Direkomendasikan (deterministic transparent reasons) */}
      <section
        data-section-reveal
        aria-labelledby="rak-direkomendasikan"
        className="flex min-w-0 flex-col gap-3"
      >
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h2
              id="rak-direkomendasikan"
              className="font-[family-name:var(--font-heading)] text-[1.125rem] font-medium uppercase leading-[1.25] tracking-[-0.015em] text-[var(--text-primary)]"
            >
              DIREKOMENDASIKAN
            </h2>
            <p className="mt-0.5 text-[0.75rem] text-[var(--text-muted)]">
              Alasan deterministik lokal dari perubahan disk &amp; relasi pack
            </p>
          </div>

          <Badge variant="muted" className="font-mono text-[0.6875rem] tabular-nums">
            {recommendedItems.length} item
          </Badge>
        </div>

        {recommendedItems.length === 0 ? (
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-5 text-[0.8125rem] text-[var(--text-muted)]">
            Belum ada kandidat rekomendasi tambahan dari koleksi lokal saat ini.
          </div>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {recommendedItems.map((item) => (
              <SkillCard
                key={item.skill.id}
                skill={item.skill}
                curation={curation.skills[item.skill.id]}
                customCategories={customCategories}
                variant="card"
                isActive={activeSkillId === item.skill.id}
                onOpen={onOpenSkill}
                onTogglePin={onTogglePin}
                onCopyPrompt={onCopyPrompt}
                reasonLine={item.reason}
              />
            ))}
          </div>
        )}
      </section>

      {/* Rak 3: Jarang / Lama Tidak Dipakai */}
      <section
        data-section-reveal
        aria-labelledby="rak-jarang-dipakai"
        className="flex min-w-0 flex-col gap-3"
      >
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2
              id="rak-jarang-dipakai"
              className="font-[family-name:var(--font-heading)] text-[1.125rem] font-medium uppercase leading-[1.25] tracking-[-0.015em] text-[var(--text-primary)]"
            >
              JARANG / LAMA TIDAK DIPAKAI
            </h2>
            <p className="mt-0.5 text-[0.75rem] text-[var(--text-muted)]">
              Belum dibuka atau melewati ambang lokal
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {hiddenDormantCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggleShowHiddenDormant}
                className="h-8 px-2.5 text-[0.75rem] text-[var(--text-secondary)] max-md:min-h-[44px]"
              >
                <Eye size={13} weight="regular" aria-hidden="true" />
                {showHiddenDormant
                  ? 'Sembunyikan arsip'
                  : `Lihat ${hiddenDormantCount} disembunyikan`}
              </Button>
            )}

            <div className="flex items-center gap-2">
              <label
                htmlFor="dormant-threshold-select"
                className="text-[0.75rem] font-medium text-[var(--text-muted)]"
              >
                Ambang
              </label>
              <select
                id="dormant-threshold-select"
                value={dormantDays}
                onChange={(e) => onChangeDormantDays(Number(e.target.value))}
                className="h-8 rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--bg-inset)] px-2.5 font-mono text-[0.75rem] tabular-nums text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] max-md:min-h-[44px]"
              >
                {DORMANT_DAY_OPTIONS.map((days) => (
                  <option key={days} value={days}>
                    {days} hari
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="min-w-0 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {visibleDormant.length === 0 ? (
            <div className="px-4 py-5 text-[0.8125rem] text-[var(--text-muted)]">
              Semua skill yang terlihat telah dipakai dalam {dormantDays} hari terakhir atau sudah
              disembunyikan dari pengingat.
            </div>
          ) : (
            visibleDormant.map((item) => (
              <DormantRow
                key={item.skill.id}
                skill={item.skill}
                curation={curation.skills[item.skill.id]}
                customCategories={customCategories}
                statusLabel={item.label}
                isHidden={item.isHidden}
                onOpen={onOpenSkill}
                onHide={onSetDormantHidden}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}
