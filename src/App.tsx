import { useCallback, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { EMPTY_CURATION_STORE, type SkillEntry, type VaultStats } from '@shared/types';
import { AppShell, type ActiveRoute } from '@/components/shell/AppShell';
import { CommandSearchModal } from '@/components/shell/CommandSearchModal';
import { SkillReaderDrawer } from '@/components/drawer/SkillReaderDrawer';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorBanner } from '@/components/states/ErrorBanner';
import { LoadingSkeleton } from '@/components/states/LoadingSkeleton';
import { NoResultsState } from '@/components/states/NoResultsState';
import { OrphanMetadataDialog } from '@/components/states/OrphanMetadataDialog';
import { ToastStack } from '@/components/states/ToastStack';
import {
  CatalogPackView,
  type SourceFilter,
} from '@/components/views/CatalogPackView';
import { HomeView } from '@/components/views/HomeView';
import { PackDrillDownView } from '@/components/views/PackDrillDownView';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useKeyboardNav } from '@/hooks/useKeyboardNav';
import { useVault } from '@/hooks/useVault';
import {
  getDormantSkills,
  getFrequentlyUsedSkills,
  getRecommendedSkills,
} from '@/lib/recommendations';
import { buildTriggerPrompt } from '@/lib/utils';

const EMPTY_STATS: VaultStats = {
  totalRaw: 0,
  totalPrimary: 0,
  mirrorCount: 0,
  customCount: 0,
  pluginCount: 0,
  pluginSkillCount: 0,
  builtinCount: 0,
  uniqueNameCount: 0,
  categoryCountsPrimary: {},
  categoryCountsRaw: {},
};

const EMPTY_WATCHER = {
  status: 'scanning' as const,
  watchedRoots: [] as string[],
  missingRoots: [] as string[],
  lastScanAt: null,
};

export function App() {
  const {
    snapshot,
    loading,
    error,
    toasts,
    dismissToast,
    rescan,
    retryWatcher,
    togglePin,
    updateCuration,
    recordUsage,
    setDormantHidden,
    upsertCustomCategory,
    updatePreferences,
    purgeOrphan,
    exportBackup,
    importBackup,
    copyText,
    openInExplorer,
    openInEditor,
  } = useVault();

  const [activeRoute, setActiveRoute] = useState<ActiveRoute>({ kind: 'home' });
  const [packBackRoute, setPackBackRoute] = useState<ActiveRoute>({ kind: 'catalog' });
  const [catalogSourcePreset, setCatalogSourcePreset] = useState<SourceFilter>('all');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [orphanDialogOpen, setOrphanDialogOpen] = useState(false);
  const [showHiddenDormant, setShowHiddenDormant] = useState(false);

  const skills = snapshot?.skills ?? [];
  const packs = snapshot?.packs ?? [];
  const curation = snapshot?.curation ?? EMPTY_CURATION_STORE;
  const stats = snapshot?.stats ?? EMPTY_STATS;
  const watcher = snapshot?.watcher ?? EMPTY_WATCHER;
  const prefs = curation.preferences;

  const showMirrors = prefs.showMirrors;
  const groupCustomSuites = prefs.groupCustomSuites;
  const dormantDays = prefs.dormantDays || 30;

  const handleNavigate = useCallback(
    (route: ActiveRoute) => {
      if (route.kind === 'pack' && activeRoute.kind !== 'pack') {
        setPackBackRoute(activeRoute);
      }
      if (route.kind !== 'all-skills' && route.kind !== 'catalog') {
        setCatalogSourcePreset('all');
      } else if (route.kind === 'catalog') {
        setCatalogSourcePreset('all');
      }
      setActiveRoute(route);
    },
    [activeRoute]
  );

  const handleOpenPack = useCallback(
    (packId: string) => {
      if (activeRoute.kind !== 'pack') {
        setPackBackRoute(activeRoute);
      }
      setActiveRoute({ kind: 'pack', packId });
    },
    [activeRoute]
  );

  const handleOpenSkill = useCallback(
    (skillId: string) => {
      setSelectedSkillId(skillId);
      void recordUsage(skillId, 'open');
    },
    [recordUsage]
  );

  const handleCopyPrompt = useCallback(
    (skill: SkillEntry) => {
      const prompt = buildTriggerPrompt(skill);
      void copyText(prompt, 'Prompt pemicu', skill.id);
    },
    [copyText]
  );

  const handleEscape = useCallback(() => {
    if (orphanDialogOpen) {
      setOrphanDialogOpen(false);
      return;
    }
    if (searchOpen) {
      setSearchOpen(false);
      return;
    }
    if (selectedSkillId) {
      setSelectedSkillId(null);
    }
  }, [orphanDialogOpen, searchOpen, selectedSkillId]);

  useKeyboardNav({
    onOpenSearch: useCallback(() => setSearchOpen(true), []),
    onEscape: handleEscape,
  });

  const selectedSkill = useMemo(
    () => (selectedSkillId ? skills.find((s) => s.id === selectedSkillId) ?? null : null),
    [selectedSkillId, skills]
  );

  const activePack = useMemo(() => {
    if (activeRoute.kind !== 'pack') return null;
    return packs.find((p) => p.id === activeRoute.packId) ?? null;
  }, [activeRoute, packs]);

  const visiblePackCount = useMemo(
    () => packs.filter((p) => (groupCustomSuites ? true : p.kind !== 'custom-suite')).length,
    [groupCustomSuites, packs]
  );

  const frequentData = useMemo(
    () => getFrequentlyUsedSkills(skills, curation, 4),
    [curation, skills]
  );

  const recommendedItems = useMemo(
    () => getRecommendedSkills(skills, curation, 4),
    [curation, skills]
  );

  const allDormantItems = useMemo(
    () => getDormantSkills(skills, curation, dormantDays, 8, true),
    [curation, dormantDays, skills]
  );

  const hiddenDormantCount = useMemo(
    () =>
      skills.filter(
        (s) =>
          !s.isMirror &&
          !curation.skills[s.id]?.pinned &&
          Boolean(curation.usage[s.id]?.dormantHidden)
      ).length,
    [curation, skills]
  );

  const handleNavigateCustomSkills = useCallback(() => {
    setCatalogSourcePreset('custom');
    setActiveRoute({ kind: 'all-skills' });
  }, []);

  const renderMainContent = () => {
    if (loading && !snapshot) {
      return (
        <LoadingSkeleton message="Memindai 3 direktori skill lokal (custom, plugin, builtin)..." />
      );
    }

    if (error && !snapshot) {
      return (
        <div className="mx-auto max-w-[720px] pt-6">
          <ErrorBanner
            title="Tidak dapat memuat inventaris skill"
            message={error}
            onRetry={() => void rescan()}
            retryLabel="Coba Pindai Ulang"
          />
        </div>
      );
    }

    if (snapshot && snapshot.skills.length === 0) {
      return (
        <div className="pt-4">
          <EmptyState
            watchedRoots={watcher.watchedRoots}
            missingRoots={watcher.missingRoots}
            scanning={watcher.status === 'scanning'}
            onRescan={() => void rescan()}
            onCopyPaths={(pathsText) => void copyText(pathsText, 'Path direktori')}
          />
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-4">
        {error && (
          <ErrorBanner
            message={error}
            onRetry={() => void rescan()}
            retryLabel="Pindai Ulang"
          />
        )}

        {activeRoute.kind === 'home' && (
          <HomeView
            stats={stats}
            packCount={visiblePackCount}
            curation={curation}
            activeSkillId={selectedSkillId}
            frequentItems={frequentData.items}
            isColdStart={frequentData.isColdStart}
            pinnedCount={frequentData.pinnedCount}
            recommendedItems={recommendedItems}
            dormantItems={allDormantItems}
            hiddenDormantCount={hiddenDormantCount}
            showHiddenDormant={showHiddenDormant}
            dormantDays={dormantDays}
            onToggleShowHiddenDormant={() => setShowHiddenDormant((v) => !v)}
            onChangeDormantDays={(days) => void updatePreferences({ dormantDays: days })}
            onOpenSkill={handleOpenSkill}
            onTogglePin={(id) => void togglePin(id)}
            onCopyPrompt={handleCopyPrompt}
            onSetDormantHidden={(id, hidden) => void setDormantHidden(id, hidden)}
            onNavigateCatalog={() => handleNavigate({ kind: 'catalog' })}
            onNavigatePinned={() => handleNavigate({ kind: 'pinned' })}
            onNavigateCustomSkills={handleNavigateCustomSkills}
          />
        )}

        {(activeRoute.kind === 'catalog' ||
          activeRoute.kind === 'all-skills' ||
          activeRoute.kind === 'pinned' ||
          activeRoute.kind === 'category') && (
          <CatalogPackView
            mode={activeRoute.kind}
            categoryId={activeRoute.kind === 'category' ? activeRoute.categoryId : undefined}
            skills={skills}
            packs={packs}
            curation={curation}
            activeSkillId={selectedSkillId}
            mirrorTotalCount={stats.mirrorCount}
            showMirrors={showMirrors}
            groupCustomSuites={groupCustomSuites}
            initialSourceFilter={activeRoute.kind === 'all-skills' ? catalogSourcePreset : 'all'}
            onToggleShowMirrors={(value) => void updatePreferences({ showMirrors: value })}
            onToggleGroupCustomSuites={(value) =>
              void updatePreferences({ groupCustomSuites: value })
            }
            onOpenPack={handleOpenPack}
            onOpenSkill={handleOpenSkill}
            onTogglePin={(id) => void togglePin(id)}
            onCopyPrompt={handleCopyPrompt}
            renderNoResults={({ activeFilters, onReset, canEnableMirrors, onEnableMirrors }) => (
              <NoResultsState
                activeFilters={activeFilters}
                mirrorHidden={canEnableMirrors}
                onResetFilters={onReset}
                onShowMirrors={canEnableMirrors ? onEnableMirrors : undefined}
              />
            )}
          />
        )}

        {activeRoute.kind === 'pack' &&
          (activePack ? (
            <PackDrillDownView
              pack={activePack}
              skills={skills}
              curation={curation}
              activeSkillId={selectedSkillId}
              showMirrors={showMirrors}
              onToggleShowMirrors={(value) => void updatePreferences({ showMirrors: value })}
              onBack={() => setActiveRoute(packBackRoute.kind === 'pack' ? { kind: 'catalog' } : packBackRoute)}
              onOpenSkill={handleOpenSkill}
              onTogglePin={(id) => void togglePin(id)}
              onCopyPrompt={handleCopyPrompt}
            />
          ) : (
            <NoResultsState
              activeFilters={[`Pack tidak ditemukan: ${activeRoute.packId}`]}
              onResetFilters={() => setActiveRoute({ kind: 'catalog' })}
            />
          ))}
      </div>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={250}>
        <AppShell
          activeRoute={activeRoute}
          onNavigate={handleNavigate}
          stats={stats}
          packs={packs}
          curation={curation}
          watcher={watcher}
          showMirrors={showMirrors}
          onRescan={() => void rescan()}
          onRetryWatcher={() => void retryWatcher()}
          onOpenSearch={() => setSearchOpen(true)}
          onExportBackup={() => void exportBackup()}
          onImportBackup={() => void importBackup()}
          onOpenOrphans={() => setOrphanDialogOpen(true)}
          drawer={
            <SkillReaderDrawer
              skill={selectedSkill}
              allSkills={skills}
              curation={curation}
              onClose={() => setSelectedSkillId(null)}
              onSelectSkill={handleOpenSkill}
              onOpenPack={(packId) => {
                setSelectedSkillId(null);
                handleOpenPack(packId);
              }}
              onTogglePin={(id) => void togglePin(id)}
              onUpdateCuration={updateCuration}
              onUpsertCustomCategory={upsertCustomCategory}
              onCopyText={(text, label, skillId) => void copyText(text, label, skillId)}
              onOpenInExplorer={(id) => void openInExplorer(id)}
              onOpenInEditor={(id) => void openInEditor(id)}
            />
          }
          commandModal={
            <CommandSearchModal
              open={searchOpen}
              onOpenChange={setSearchOpen}
              skills={skills}
              curation={curation}
              includeMirrors={showMirrors}
              onSelectSkill={(id) => {
                setSearchOpen(false);
                handleOpenSkill(id);
              }}
              onOpenPack={(packId) => {
                setSearchOpen(false);
                handleOpenPack(packId);
              }}
            />
          }
          orphanDialog={
            <OrphanMetadataDialog
              open={orphanDialogOpen}
              onOpenChange={setOrphanDialogOpen}
              orphans={curation.orphans}
              onPurgeOrphan={(id) => void purgeOrphan(id)}
            />
          }
          toasts={<ToastStack toasts={toasts} onDismiss={dismissToast} />}
        >
          {renderMainContent()}
        </AppShell>
      </TooltipProvider>
    </MotionConfig>
  );
}

export default App;
