import {
  AUTO_CATEGORIES,
  type CurationStoreData,
  type SkillEntry,
  type SkillUsage,
} from '@shared/types';

export interface FrequentlyUsedResult {
  items: SkillEntry[];
  isColdStart: boolean;
  pinnedCount: number;
  hasUsageHistory: boolean;
}

export interface RecommendedSkillItem {
  skill: SkillEntry;
  reason: string;
  badgeKind: 'new' | 'updated' | 'custom' | 'related';
}

export interface DormantSkillItem {
  skill: SkillEntry;
  label: string;
  isHidden: boolean;
}

const DAY_MS = 86_400_000;

export function getEffectiveCategoryId(
  skill: SkillEntry,
  curation: CurationStoreData
): string {
  return curation.skills[skill.id]?.customCategory || skill.autoCategory;
}

export function getCategoryLabel(
  categoryId: string,
  curation: CurationStoreData
): string {
  const custom = curation.customCategories.find((c) => c.id === categoryId);
  if (custom) return custom.label;
  const auto = AUTO_CATEGORIES.find((c) => c.id === categoryId);
  if (auto) return auto.label;
  return categoryId;
}

export function getUsageScore(usage: SkillUsage | undefined): number {
  if (!usage) return 0;
  return (
    (usage.copyCount ?? 0) * 3 +
    (usage.openCount ?? 0) * 2 +
    (usage.explorerOpenCount ?? 0) * 2
  );
}

export function getFrequentlyUsedSkills(
  skills: SkillEntry[],
  curation: CurationStoreData,
  limit = 4
): FrequentlyUsedResult {
  let hasUsageHistory = false;
  let pinnedCount = 0;

  const scored: {
    skill: SkillEntry;
    score: number;
    lastUsedAt: number;
    isPinned: boolean;
  }[] = [];

  for (const skill of skills) {
    const usage = curation.usage[skill.id];
    const score = getUsageScore(usage);
    const isPinned = Boolean(curation.skills[skill.id]?.pinned);
    if (score > 0) hasUsageHistory = true;
    if (isPinned) pinnedCount += 1;
    if (score > 0 || isPinned) {
      scored.push({
        skill,
        score,
        lastUsedAt: usage?.lastUsedAt ?? 0,
        isPinned,
      });
    }
  }

  if (!hasUsageHistory && pinnedCount === 0) {
    return {
      items: [],
      isColdStart: true,
      pinnedCount: 0,
      hasUsageHistory: false,
    };
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.lastUsedAt !== a.lastUsedAt) return b.lastUsedAt - a.lastUsedAt;
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return a.skill.name.localeCompare(b.skill.name);
  });

  return {
    items: scored.slice(0, limit).map((entry) => entry.skill),
    isColdStart: false,
    pinnedCount,
    hasUsageHistory,
  };
}

export function getRecommendedSkills(
  skills: SkillEntry[],
  curation: CurationStoreData,
  limit = 4
): RecommendedSkillItem[] {
  const primarySkills = skills.filter((s) => !s.isMirror);
  if (primarySkills.length === 0) return [];

  const result: RecommendedSkillItem[] = [];
  const chosenIds = new Set<string>();

  const maxMtimeMs = primarySkills.reduce(
    (max, skill) => (skill.mtimeMs > max ? skill.mtimeMs : max),
    0
  );
  const recentWindowMs = 14 * DAY_MS;

  const pushCandidate = (
    skill: SkillEntry,
    reason: string,
    badgeKind: RecommendedSkillItem['badgeKind']
  ) => {
    if (result.length >= limit || chosenIds.has(skill.id)) return;
    chosenIds.add(skill.id);
    result.push({ skill, reason, badgeKind });
  };

  // Rule 1: Newly added or recently modified custom skills on disk (real mtimeMs)
  const customByMtime = primarySkills
    .filter((s) => s.root === 'custom' && Number.isFinite(s.mtimeMs) && s.mtimeMs > 0)
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  for (const skill of customByMtime) {
    if (result.length >= Math.min(2, limit)) break;
    if (maxMtimeMs > 0 && maxMtimeMs - skill.mtimeMs <= recentWindowMs) {
      const usage = curation.usage[skill.id];
      if (!usage?.lastUsedAt) {
        pushCandidate(skill, 'Baru ditambahkan di disk', 'new');
      } else {
        pushCandidate(skill, 'Baru diperbarui di disk', 'updated');
      }
    }
  }

  // Rule 2: Unopened standalone custom skills
  const unopenedCustom = primarySkills
    .filter((s) => s.root === 'custom' && !curation.usage[s.id]?.lastUsedAt && !chosenIds.has(s.id))
    .sort((a, b) => {
      if (b.mtimeMs !== a.mtimeMs) return b.mtimeMs - a.mtimeMs;
      return a.name.localeCompare(b.name);
    });

  if (unopenedCustom.length > 0 && result.length < limit) {
    pushCandidate(unopenedCustom[0], 'Skill custom lokal belum dibuka', 'custom');
  }

  // Rule 3: Sibling skills in the same pack or category as pinned/frequently-used skills
  const anchorSkills = primarySkills.filter((s) => {
    const isPinned = Boolean(curation.skills[s.id]?.pinned);
    const score = getUsageScore(curation.usage[s.id]);
    return isPinned || score > 0;
  });

  if (anchorSkills.length > 0 && result.length < limit) {
    const anchorIds = new Set(anchorSkills.map((s) => s.id));
    const anchorPacks = new Set(
      anchorSkills.map((s) => s.pluginName).filter((name): name is string => Boolean(name))
    );
    const anchorCategories = new Set(
      anchorSkills.map((s) => getEffectiveCategoryId(s, curation))
    );

    const samePack = primarySkills
      .filter(
        (s) =>
          !anchorIds.has(s.id) &&
          !chosenIds.has(s.id) &&
          s.pluginName !== null &&
          anchorPacks.has(s.pluginName)
      )
      .sort((a, b) => b.bundleCount - a.bundleCount || a.name.localeCompare(b.name));

    for (const skill of samePack) {
      if (result.length >= limit) break;
      pushCandidate(skill, `Serumpun di pack ${skill.pluginName}`, 'related');
    }

    if (result.length < limit) {
      const sameCategory = primarySkills
        .filter(
          (s) =>
            !anchorIds.has(s.id) &&
            !chosenIds.has(s.id) &&
            anchorCategories.has(getEffectiveCategoryId(s, curation))
        )
        .sort((a, b) => b.bundleCount - a.bundleCount || a.name.localeCompare(b.name));

      for (const skill of sameCategory) {
        if (result.length >= limit) break;
        const hasPinnedInCat = anchorSkills.some(
          (anchor) =>
            Boolean(curation.skills[anchor.id]?.pinned) &&
            getEffectiveCategoryId(anchor, curation) === getEffectiveCategoryId(skill, curation)
        );
        const catLabel = getCategoryLabel(getEffectiveCategoryId(skill, curation), curation);
        pushCandidate(
          skill,
          hasPinnedInCat
            ? 'Satu kategori dengan skill dipin'
            : `Satu kategori di ${catLabel}`,
          'related'
        );
      }
    }
  }

  // Rule 4: Diverse fallback from distinct categories
  if (result.length < limit) {
    const usedCategories = new Set(result.map((item) => getEffectiveCategoryId(item.skill, curation)));
    const sortedFallback = [...primarySkills]
      .filter((s) => !chosenIds.has(s.id) && !curation.skills[s.id]?.pinned)
      .sort((a, b) => {
        const aUnopened = curation.usage[a.id]?.lastUsedAt ? 1 : 0;
        const bUnopened = curation.usage[b.id]?.lastUsedAt ? 1 : 0;
        if (aUnopened !== bUnopened) return aUnopened - bUnopened;
        if (b.bundleCount !== a.bundleCount) return b.bundleCount - a.bundleCount;
        if (b.mtimeMs !== a.mtimeMs) return b.mtimeMs - a.mtimeMs;
        return a.name.localeCompare(b.name);
      });

    for (const skill of sortedFallback) {
      if (result.length >= limit) break;
      const catId = getEffectiveCategoryId(skill, curation);
      if (usedCategories.has(catId)) continue;
      usedCategories.add(catId);
      const catLabel = getCategoryLabel(catId, curation);
      pushCandidate(skill, `Tersedia di kategori ${catLabel}`, 'related');
    }

    // Final fill if total distinct categories < limit
    for (const skill of sortedFallback) {
      if (result.length >= limit) break;
      const catLabel = getCategoryLabel(getEffectiveCategoryId(skill, curation), curation);
      pushCandidate(skill, `Tersedia di kategori ${catLabel}`, 'related');
    }
  }

  return result;
}

export function getDormantSkills(
  skills: SkillEntry[],
  curation: CurationStoreData,
  dormantDays = 30,
  limit = 8,
  includeHidden = false
): DormantSkillItem[] {
  const nowMs = Date.now();
  const candidates: {
    skill: SkillEntry;
    label: string;
    isHidden: boolean;
    lastUsedAt: number | null;
    daysAgo: number | null;
  }[] = [];

  for (const skill of skills) {
    if (skill.isMirror) continue;
    if (curation.skills[skill.id]?.pinned) continue;

    const usage = curation.usage[skill.id];
    const isHidden = Boolean(usage?.dormantHidden);
    if (isHidden && !includeHidden) continue;

    const lastUsedAt = usage?.lastUsedAt ?? null;
    if (!lastUsedAt || !Number.isFinite(lastUsedAt) || lastUsedAt <= 0) {
      candidates.push({
        skill,
        label: 'Belum pernah dibuka di aplikasi',
        isHidden,
        lastUsedAt: null,
        daysAgo: null,
      });
      continue;
    }

    const daysAgo = Math.floor(Math.max(0, nowMs - lastUsedAt) / DAY_MS);
    if (daysAgo >= dormantDays) {
      candidates.push({
        skill,
        label: daysAgo === 1 ? 'Terakhir dipakai 1 hari lalu' : `Terakhir dipakai ${daysAgo} hari lalu`,
        isHidden,
        lastUsedAt,
        daysAgo,
      });
    }
  }

  candidates.sort((a, b) => {
    const aHasUsage = a.lastUsedAt !== null;
    const bHasUsage = b.lastUsedAt !== null;
    if (aHasUsage && bHasUsage) {
      return (a.lastUsedAt as number) - (b.lastUsedAt as number);
    }
    if (aHasUsage && !bHasUsage) return -1;
    if (!aHasUsage && bHasUsage) return 1;
    if (a.skill.mtimeMs !== b.skill.mtimeMs) return a.skill.mtimeMs - b.skill.mtimeMs;
    return a.skill.name.localeCompare(b.skill.name);
  });

  return candidates.slice(0, limit).map(({ skill, label, isHidden }) => ({
    skill,
    label,
    isHidden,
  }));
}
