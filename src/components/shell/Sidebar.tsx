import {
  Archive,
  DownloadSimple,
  FileText,
  House,
  Plug,
  PushPin,
  Stack,
  Tag,
  X,
} from '@phosphor-icons/react';
import {
  AUTO_CATEGORIES,
  type CurationStoreData,
  type PluginPack,
  type VaultStats,
} from '@shared/types';
import { cn, getMonogram } from '@/lib/utils';
import type { ActiveRoute } from './types';

export interface SidebarProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  stats: VaultStats;
  packs: PluginPack[];
  curation: CurationStoreData;
  showMirrors: boolean;
  onExportBackup: () => void;
  onImportBackup: () => void;
  onOpenOrphans: () => void;
}

export function Sidebar({
  activeRoute,
  onNavigate,
  collapsed,
  mobileOpen,
  onCloseMobile,
  stats,
  packs,
  curation,
  showMirrors,
  onExportBackup,
  onImportBackup,
  onOpenOrphans,
}: SidebarProps) {
  const pinnedCount = Object.values(curation.skills).filter((s) => s.pinned).length;
  const orphanCount = Object.keys(curation.orphans).length;

  const packTopCount = packs.filter((p) => p.kind === 'plugin-multi' || p.kind === 'plugin-single' || p.kind === 'builtin-pack').length;

  // Top multi-skill plugins sorted by count desc
  const popularPlugins = [...packs]
    .filter((p) => p.kind === 'plugin-multi')
    .sort((a, b) => {
      const aCount = showMirrors ? a.totalCount : a.primaryCount;
      const bCount = showMirrors ? b.totalCount : b.primaryCount;
      return bCount - aCount || a.displayName.localeCompare(b.displayName);
    })
    .slice(0, 8);

  const categoryCounts = showMirrors ? stats.categoryCountsRaw : stats.categoryCountsPrimary;

  // Count custom category overrides cleanly from curation state
  const customCategoryCounts = new Map<string, number>();
  for (const cat of curation.customCategories) {
    customCategoryCounts.set(cat.id, 0);
  }
  for (const entry of Object.values(curation.skills)) {
    if (entry.customCategory && customCategoryCounts.has(entry.customCategory)) {
      customCategoryCounts.set(
        entry.customCategory,
        (customCategoryCounts.get(entry.customCategory) ?? 0) + 1
      );
    }
  }

  const handleSelect = (route: ActiveRoute) => {
    onNavigate(route);
    onCloseMobile();
  };

  const renderContent = (isCompact: boolean, isMobileSheet: boolean) => (
    <div className="flex h-full flex-col bg-[var(--bg-sidebar)] text-[var(--text-secondary)]">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-[var(--topbar-height)] shrink-0 items-center border-b border-[var(--border-subtle)] px-3',
          isCompact ? 'justify-center' : 'justify-between gap-2'
        )}
      >
        <button
          type="button"
          onClick={() => handleSelect({ kind: 'home' })}
          className={cn(
            'flex min-w-0 items-center gap-2.5 rounded-[var(--radius-md)] text-left transition-colors hover:text-[var(--text-primary)]',
            isCompact && 'h-11 w-11 justify-center'
          )}
          aria-label="AGY Skill Vault - Kembali ke Beranda"
        >
          <img
            src="./logo.png"
            width={26}
            height={26}
            alt=""
            className="h-[26px] w-[26px] shrink-0 rounded-[var(--radius-md)] border border-[#2B3B55] object-cover"
          />
          {!isCompact && (
            <span className="truncate font-[var(--font-heading)] text-[1rem] font-semibold tracking-[0.02em] text-[var(--text-primary)]">
              AGY SKILL VAULT
            </span>
          )}
        </button>

        {isMobileSheet && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu navigasi"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={18} weight="regular" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Scrollable navigation groups */}
      <nav
        aria-label="Navigasi utama"
        className="flex-1 space-y-5 overflow-y-auto px-2 py-3"
      >
        {/* Group: NAVIGASI */}
        <div className="space-y-0.5">
          {!isCompact && (
            <div className="px-2.5 pb-1 font-[var(--font-heading)] text-[0.6875rem] font-medium tracking-[0.06em] text-[var(--text-muted)]">
              NAVIGASI
            </div>
          )}

          <NavItem
            active={activeRoute.kind === 'home'}
            compact={isCompact}
            label="Beranda"
            icon={<House size={17} weight="regular" aria-hidden="true" />}
            onClick={() => handleSelect({ kind: 'home' })}
          />
          <NavItem
            active={activeRoute.kind === 'catalog'}
            compact={isCompact}
            label="Katalog Pack"
            count={packTopCount}
            icon={<Stack size={17} weight="regular" aria-hidden="true" />}
            onClick={() => handleSelect({ kind: 'catalog' })}
          />
          <NavItem
            active={activeRoute.kind === 'all-skills'}
            compact={isCompact}
            label="Semua Skill"
            count={showMirrors ? stats.totalRaw : stats.totalPrimary}
            icon={<FileText size={17} weight="regular" aria-hidden="true" />}
            onClick={() => handleSelect({ kind: 'all-skills' })}
          />
          <NavItem
            active={activeRoute.kind === 'pinned'}
            compact={isCompact}
            label="Dipin"
            count={pinnedCount}
            icon={
              <PushPin
                size={17}
                weight={pinnedCount > 0 ? 'fill' : 'regular'}
                aria-hidden="true"
                className={pinnedCount > 0 ? 'text-[var(--accent)]' : undefined}
              />
            }
            onClick={() => handleSelect({ kind: 'pinned' })}
          />
        </div>

        {/* Group: KATEGORI */}
        {!isCompact && (
          <div className="space-y-0.5">
            <div className="px-2.5 pb-1 font-[var(--font-heading)] text-[0.6875rem] font-medium tracking-[0.06em] text-[var(--text-muted)]">
              KATEGORI
            </div>
            {AUTO_CATEGORIES.map((cat) => (
              <NavItem
                key={cat.id}
                active={activeRoute.kind === 'category' && activeRoute.categoryId === cat.id}
                compact={false}
                label={cat.label}
                count={categoryCounts[cat.id] ?? 0}
                icon={<Tag size={15} weight="regular" aria-hidden="true" />}
                onClick={() => handleSelect({ kind: 'category', categoryId: cat.id })}
              />
            ))}
            {curation.customCategories.map((cat) => (
              <NavItem
                key={cat.id}
                active={activeRoute.kind === 'category' && activeRoute.categoryId === cat.id}
                compact={false}
                label={cat.label}
                count={customCategoryCounts.get(cat.id) ?? 0}
                icon={
                  <Tag
                    size={15}
                    weight="regular"
                    aria-hidden="true"
                    className="text-[var(--accent-text)]"
                  />
                }
                onClick={() => handleSelect({ kind: 'category', categoryId: cat.id })}
              />
            ))}
          </div>
        )}

        {/* Group: PLUGIN POPULER */}
        {!isCompact && popularPlugins.length > 0 && (
          <div className="space-y-0.5">
            <div className="px-2.5 pb-1 font-[var(--font-heading)] text-[0.6875rem] font-medium tracking-[0.06em] text-[var(--text-muted)]">
              PLUGIN POPULER
            </div>
            {popularPlugins.map((pack) => {
              const count = showMirrors ? pack.totalCount : pack.primaryCount;
              return (
                <NavItem
                  key={pack.id}
                  active={activeRoute.kind === 'pack' && activeRoute.packId === pack.id}
                  compact={false}
                  label={pack.displayName}
                  count={count}
                  icon={
                    pack.logoDataUrl ? (
                      <img
                        src={pack.logoDataUrl}
                        width={16}
                        height={16}
                        alt=""
                        className="h-4 w-4 shrink-0 rounded-[3px] bg-[var(--bg-inset)] object-contain"
                      />
                    ) : (
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border border-[var(--border-default)] bg-[var(--bg-inset)] font-[var(--font-mono)] text-[0.5625rem] font-semibold text-[var(--text-secondary)]">
                        {getMonogram(pack.displayName)}
                      </span>
                    )
                  }
                  onClick={() => handleSelect({ kind: 'pack', packId: pack.id })}
                />
              );
            })}
          </div>
        )}

        {/* Compact rail quick jump icons */}
        {isCompact && (
          <div className="space-y-1 border-t border-[var(--border-subtle)] pt-3">
            <NavItem
              active={activeRoute.kind === 'category'}
              compact
              label="Kategori"
              icon={<Tag size={17} weight="regular" aria-hidden="true" />}
              onClick={() =>
                handleSelect({ kind: 'category', categoryId: AUTO_CATEGORIES[0].id })
              }
            />
            {popularPlugins[0] && (
              <NavItem
                active={activeRoute.kind === 'pack'}
                compact
                label="Plugin Populer"
                icon={<Plug size={17} weight="regular" aria-hidden="true" />}
                onClick={() =>
                  handleSelect({ kind: 'pack', packId: popularPlugins[0].id })
                }
              />
            )}
          </div>
        )}
      </nav>

      {/* Bottom utilities */}
      <div className="shrink-0 space-y-1 border-t border-[var(--border-subtle)] p-2">
        {isCompact ? (
          <>
            <button
              type="button"
              onClick={onExportBackup}
              title="Backup JSON"
              aria-label="Ekspor backup JSON metadata"
              className="flex h-11 w-full items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            >
              <DownloadSimple size={17} weight="regular" aria-hidden="true" />
            </button>
            {orphanCount > 0 && (
              <button
                type="button"
                onClick={onOpenOrphans}
                title={`Metadata Yatim (${orphanCount})`}
                aria-label={`Metadata Yatim (${orphanCount})`}
                className="relative flex h-11 w-full items-center justify-center rounded-[var(--radius-md)] text-[var(--status-warn-text)] transition-colors hover:bg-[var(--bg-surface-hover)]"
              >
                <Archive size={17} weight="regular" aria-hidden="true" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--status-warn-text)]" />
              </button>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onExportBackup}
                className="flex h-9 flex-1 items-center gap-2 rounded-[var(--radius-md)] px-2.5 text-[0.75rem] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              >
                <DownloadSimple size={15} weight="regular" aria-hidden="true" />
                <span>Backup JSON</span>
              </button>
              <button
                type="button"
                onClick={onImportBackup}
                className="flex h-9 items-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] px-2 text-[0.75rem] font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              >
                Impor
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenOrphans}
              className="flex h-9 w-full items-center justify-between gap-2 rounded-[var(--radius-md)] px-2.5 text-[0.75rem] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            >
              <span className="flex items-center gap-2">
                <Archive size={15} weight="regular" aria-hidden="true" />
                <span>Metadata Yatim</span>
              </span>
              {orphanCount > 0 ? (
                <span className="rounded-[var(--radius-sm)] border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-1.5 py-0.5 font-[var(--font-mono)] text-[0.6875rem] tabular-nums text-[var(--status-warn-text)]">
                  {orphanCount}
                </span>
              ) : (
                <span className="font-[var(--font-mono)] text-[0.6875rem] tabular-nums text-[var(--text-muted)]">
                  0
                </span>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] transition-[width] duration-[var(--duration-panel)] ease-[var(--ease-calm)] lg:block',
          collapsed ? 'w-[var(--sidebar-collapsed)]' : 'w-[var(--sidebar-width)]'
        )}
      >
        {renderContent(collapsed, false)}
      </aside>

      {/* Mobile / Split-screen off-canvas sheet */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[var(--z-sheet)] flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi AGY Skill Vault"
        >
          <div
            className="fixed inset-0 bg-[var(--bg-scrim)]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[min(280px,82vw)] border-r border-[var(--border-default)] bg-[var(--bg-sidebar)] shadow-[var(--shadow-drawer)]">
            {renderContent(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}

interface NavItemProps {
  active: boolean;
  compact: boolean;
  label: string;
  count?: number;
  icon: React.ReactNode;
  onClick: () => void;
}

function NavItem({ active, compact, label, count, icon, onClick }: NavItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      title={compact ? label : undefined}
      aria-label={compact ? label : undefined}
      className={cn(
        'relative flex w-full items-center rounded-[var(--radius-md)] text-[0.8125rem] transition-colors',
        compact ? 'h-11 justify-center px-0' : 'h-8.5 justify-between gap-2 px-2.5',
        active
          ? 'bg-[var(--bg-active)] font-semibold text-[var(--text-primary)]'
          : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]'
      )}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute bottom-1 left-0 top-1 w-[2px] rounded-r-[var(--radius-xs)] bg-[var(--accent)]"
        />
      )}
      <span className={cn('flex min-w-0 items-center gap-2', compact && 'justify-center')}>
        <span className="shrink-0">{icon}</span>
        {!compact && <span className="truncate">{label}</span>}
      </span>
      {!compact && count !== undefined && (
        <span className="shrink-0 font-[var(--font-mono)] text-[0.75rem] tabular-nums text-[var(--text-muted)]">
          {count}
        </span>
      )}
    </button>
  );
}
