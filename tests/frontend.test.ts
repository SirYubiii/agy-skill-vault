import { describe, expect, it } from 'vitest';
import {
  EMPTY_CURATION_STORE,
  type CurationStoreData,
  type SkillEntry,
} from '../shared/types';
import {
  createSkillSearchIndex,
  searchSkills,
} from '../src/lib/search';
import {
  getCategoryLabel,
  getDormantSkills,
  getEffectiveCategoryId,
  getFrequentlyUsedSkills,
  getRecommendedSkills,
  getUsageScore,
} from '../src/lib/recommendations';
import {
  buildTriggerPrompt,
  cn,
  formatBytes,
  formatRelativeDays,
  formatShortDateTime,
  getMonogram,
} from '../src/lib/utils';

function makeSkill(overrides: Partial<SkillEntry> = {}): SkillEntry {
  return {
    id: 'custom:demo-skill',
    name: 'demo-skill',
    folderName: 'demo-skill',
    nameMismatch: false,
    root: 'custom',
    pluginId: null,
    pluginName: null,
    pluginVersion: null,
    relPath: 'demo-skill/SKILL.md',
    absPath: 'C:\\Users\\test\\.gemini\\config\\skills\\demo-skill\\SKILL.md',
    dirPath: 'C:\\Users\\test\\.gemini\\config\\skills\\demo-skill',
    description: 'Membantu pengujian komponen frontend dengan cepat.',
    summary: 'Pengujian komponen frontend',
    autoCategory: 'coding-web',
    isMirror: false,
    duplicateStatus: 'unique',
    duplicatePeerIds: [],
    frontmatterRaw: {},
    frontmatterFields: {},
    sizeBytes: 1024,
    lineCount: 40,
    mtimeMs: Date.now() - 2 * 86_400_000,
    hasSubdirs: false,
    bundleCount: 1,
    content: '# Demo Skill\nPanduan pengujian unit Vitest dan TypeScript.',
    ...overrides,
  };
}

function makeCuration(overrides: Partial<CurationStoreData> = {}): CurationStoreData {
  return {
    ...EMPTY_CURATION_STORE,
    skills: {},
    usage: {},
    customCategories: [],
    orphans: {},
    preferences: { ...EMPTY_CURATION_STORE.preferences },
    ...overrides,
  };
}

describe('src/lib/utils', () => {
  it('merges tailwind classes cleanly with cn', () => {
    expect(cn('px-2 py-1', 'px-4', false && 'hidden')).toBe('py-1 px-4');
  });

  it('formats byte sizes accurately', () => {
    expect(formatBytes(-5)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(2 * 1024 * 1024)).toBe('2.00 MB');
  });

  it('formats relative usage timestamps in Indonesian', () => {
    const now = 1_800_000_000_000;
    expect(formatRelativeDays(null, now)).toBe('Belum pernah dibuka di aplikasi');
    expect(formatRelativeDays(now - 20_000, now)).toBe('Baru saja dipakai');
    expect(formatRelativeDays(now - 5 * 60_000, now)).toBe('Terakhir dipakai 5 menit lalu');
    expect(formatRelativeDays(now - 3 * 3_600_000, now)).toBe('Terakhir dipakai 3 jam lalu');
    expect(formatRelativeDays(now - 86_400_000, now)).toBe('Terakhir dipakai 1 hari lalu');
    expect(formatRelativeDays(now - 12 * 86_400_000, now)).toBe('Terakhir dipakai 12 hari lalu');
  });

  it('handles missing timestamp in formatShortDateTime', () => {
    expect(formatShortDateTime(null)).toBe('Belum dipindai');
    expect(formatShortDateTime(0)).toBe('Belum dipindai');
    expect(formatShortDateTime(1_700_000_000_000).length).toBeGreaterThan(0);
  });

  it('builds trigger prompts prioritizing argumentHint then whenToUse', () => {
    expect(
      buildTriggerPrompt({
        name: 'ui-audit',
        summary: '',
        description: '',
        frontmatterFields: { argumentHint: '<path>' },
      })
    ).toBe('Gunakan skill ui-audit (<path>) untuk membantu tugas ini.');

    expect(
      buildTriggerPrompt({
        name: 'ui-audit',
        summary: '',
        description: '',
        frontmatterFields: { whenToUse: 'Saat meninjau kontras warna' },
      })
    ).toBe('Gunakan skill ui-audit: Saat meninjau kontras warna');

    expect(
      buildTriggerPrompt({
        name: 'ui-audit',
        summary: '',
        description: '',
        frontmatterFields: {},
      })
    ).toBe('Gunakan skill ui-audit untuk membantu tugas ini.');
  });

  it('generates two-letter monograms', () => {
    expect(getMonogram('ui-ux-pro-max')).toBe('UU');
    expect(getMonogram('superpowers')).toBe('SU');
    expect(getMonogram('___')).toBe('SK');
  });
});

describe('src/lib/search', () => {
  const skills: SkillEntry[] = [
    makeSkill({
      id: 'custom:ui-ux-pro-max',
      name: 'ui-ux-pro-max',
      folderName: 'ui-ux-pro-max',
      summary: 'Kecerdasan desain UI dan UX',
      description: 'Palet warna, tipografi, dan audit aksesibilitas',
      autoCategory: 'ui-design',
      content: 'Panduan lengkap palet warna kontras AA.',
    }),
    makeSkill({
      id: 'plugin:superpowers:debug',
      name: 'systematic-debugging',
      folderName: 'systematic-debugging',
      root: 'plugin',
      pluginId: 'plugin:superpowers',
      pluginName: 'superpowers',
      summary: 'Proses pelacakan akar masalah bug',
      description: 'Gunakan sebelum mengajukan perbaikan kode.',
      autoCategory: 'coding-web',
      content: 'Reproduksi bug terlebih dahulu lalu tulis tes.',
    }),
    makeSkill({
      id: 'custom:ui-mirror',
      name: 'ui-ux-pro-max',
      folderName: 'ui-ux-pro-max',
      isMirror: true,
      summary: 'Salinan mirror desain UI',
      autoCategory: 'ui-design',
    }),
  ];

  const curation = makeCuration({
    skills: {
      'plugin:superpowers:debug': {
        pinned: true,
        customCategory: 'riset-khusus',
        tags: ['bugfix', 'root-cause'],
        note: 'Dipakai saat tes integrasi gagal di Windows.',
        updatedAt: Date.now(),
      },
    },
    customCategories: [
      {
        id: 'riset-khusus',
        label: 'Riset Khusus',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ],
  });

  it('finds primary skills by name and excludes mirrors by default', () => {
    const index = createSkillSearchIndex(skills, curation);
    const hits = searchSkills(index, 'ui-ux', skills, curation);
    expect(hits).toHaveLength(1);
    expect(hits[0].skill.id).toBe('custom:ui-ux-pro-max');
    expect(hits[0].matchedIn).toContain('Nama');
  });

  it('includes mirrors when includeMirrors is true', () => {
    const index = createSkillSearchIndex(skills, curation);
    const hits = searchSkills(index, 'ui-ux', skills, curation, { includeMirrors: true });
    expect(hits.map((h) => h.skill.id)).toContain('custom:ui-mirror');
  });

  it('matches tags, custom category labels, and personal notes with snippet', () => {
    const index = createSkillSearchIndex(skills, curation);
    const byTag = searchSkills(index, 'root-cause', skills, curation);
    expect(byTag[0]?.skill.id).toBe('plugin:superpowers:debug');
    expect(byTag[0]?.matchedIn).toContain('Tag');

    const byNote = searchSkills(index, 'integrasi Windows', skills, curation);
    expect(byNote[0]?.skill.id).toBe('plugin:superpowers:debug');
    expect(byNote[0]?.matchedIn).toContain('Catatan pribadi');
    expect(byNote[0]?.snippet).toContain('integrasi');
  });

  it('returns empty list for blank query', () => {
    const index = createSkillSearchIndex(skills, curation);
    expect(searchSkills(index, '   ', skills, curation)).toEqual([]);
  });
});

describe('src/lib/recommendations', () => {
  const now = Date.now();
  const s1 = makeSkill({
    id: 'custom:alpha',
    name: 'alpha',
    autoCategory: 'coding-web',
    mtimeMs: now - 1 * 86_400_000,
    bundleCount: 3,
  });
  const s2 = makeSkill({
    id: 'custom:beta',
    name: 'beta',
    autoCategory: 'ui-design',
    mtimeMs: now - 40 * 86_400_000,
    bundleCount: 2,
  });
  const s3 = makeSkill({
    id: 'plugin:pack:gamma',
    name: 'gamma',
    root: 'plugin',
    pluginId: 'plugin:pack',
    pluginName: 'pack',
    autoCategory: 'coding-web',
    mtimeMs: now - 50 * 86_400_000,
  });

  it('resolves effective category and custom label', () => {
    const curation = makeCuration({
      skills: {
        'custom:alpha': {
          pinned: false,
          customCategory: 'my-cat',
          tags: [],
          note: '',
          updatedAt: now,
        },
      },
      customCategories: [
        { id: 'my-cat', label: 'Kategori Saya', createdAt: now, updatedAt: now },
      ],
    });

    expect(getEffectiveCategoryId(s1, curation)).toBe('my-cat');
    expect(getCategoryLabel('my-cat', curation)).toBe('Kategori Saya');
    expect(getCategoryLabel('coding-web', curation)).toBe('Coding & Web');
  });

  it('reports cold-start honestly when no usage or pins exist', () => {
    const res = getFrequentlyUsedSkills([s1, s2, s3], makeCuration());
    expect(res.isColdStart).toBe(true);
    expect(res.items).toEqual([]);
  });

  it('scores frequently used skills and ranks higher weighted usage first', () => {
    const curation = makeCuration({
      skills: {
        'custom:beta': { pinned: true, tags: [], note: '', updatedAt: now },
      },
      usage: {
        'custom:alpha': {
          openCount: 1,
          copyCount: 3,
          explorerOpenCount: 0,
          lastUsedAt: now - 1000,
        },
        'custom:beta': {
          openCount: 2,
          copyCount: 0,
          explorerOpenCount: 0,
          lastUsedAt: now - 2000,
        },
      },
    });

    expect(getUsageScore(curation.usage['custom:alpha'])).toBe(11);
    const res = getFrequentlyUsedSkills([s1, s2, s3], curation, 4);
    expect(res.isColdStart).toBe(false);
    expect(res.pinnedCount).toBe(1);
    expect(res.items[0].id).toBe('custom:alpha');
    expect(res.items[1].id).toBe('custom:beta');
  });

  it('produces deterministic recommendations and dormant items honoring hidden/pinned flags', () => {
    const curation = makeCuration({
      skills: {
        'custom:alpha': { pinned: true, tags: [], note: '', updatedAt: now },
      },
      usage: {
        'custom:beta': {
          openCount: 1,
          copyCount: 0,
          explorerOpenCount: 0,
          lastUsedAt: now - 45 * 86_400_000,
        },
      },
    });

    const recs = getRecommendedSkills([s1, s2, s3], curation, 3);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].reason.length).toBeGreaterThan(0);

    const dormantVisible = getDormantSkills([s1, s2, s3], curation, 30, 8, false);
    expect(dormantVisible.map((d) => d.skill.id)).toEqual(['custom:beta', 'plugin:pack:gamma']);
    expect(dormantVisible[0].label).toContain('45 hari lalu');
    expect(dormantVisible[1].label).toBe('Belum pernah dibuka di aplikasi');

    const hiddenCuration = makeCuration({
      ...curation,
      usage: {
        ...curation.usage,
        'custom:beta': { ...curation.usage['custom:beta'], dormantHidden: true },
      },
    });
    const dormantFiltered = getDormantSkills([s1, s2, s3], hiddenCuration, 30, 8, false);
    expect(dormantFiltered.map((d) => d.skill.id)).toEqual(['plugin:pack:gamma']);
  });
});
