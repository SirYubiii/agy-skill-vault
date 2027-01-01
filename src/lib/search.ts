import MiniSearch from 'minisearch';
import {
  AUTO_CATEGORIES,
  type CurationStoreData,
  type SkillEntry,
} from '@shared/types';

export interface SearchHit {
  skill: SkillEntry;
  score: number;
  matchedIn: string[];
  snippet?: string;
}

export interface SearchSkillsOptions {
  includeMirrors?: boolean;
  limit?: number;
}

interface IndexedSkillDoc {
  id: string;
  name: string;
  folderName: string;
  summary: string;
  description: string;
  pluginName: string;
  category: string;
  tags: string;
  note: string;
  bodyExcerpt: string;
}

const FIELD_LABELS: Record<string, string> = {
  name: 'Nama',
  folderName: 'Nama folder',
  summary: 'Ringkasan',
  description: 'Deskripsi',
  pluginName: 'Pack',
  category: 'Kategori',
  tags: 'Tag',
  note: 'Catatan pribadi',
  bodyExcerpt: 'Isi SKILL.md',
};

const FIELD_PRIORITY = [
  'name',
  'folderName',
  'pluginName',
  'tags',
  'category',
  'note',
  'summary',
  'description',
  'bodyExcerpt',
];

function resolveCategoryLabel(skill: SkillEntry, curation: CurationStoreData): string {
  const customCatId = curation.skills[skill.id]?.customCategory;
  if (customCatId) {
    const customCat = curation.customCategories.find((cat) => cat.id === customCatId);
    if (customCat) return `${customCat.label} ${customCat.id}`;
    const autoOverride = AUTO_CATEGORIES.find((cat) => cat.id === customCatId);
    if (autoOverride) return `${autoOverride.label} ${autoOverride.id}`;
    return customCatId;
  }
  const autoDef = AUTO_CATEGORIES.find((cat) => cat.id === skill.autoCategory);
  return autoDef ? `${autoDef.label} ${autoDef.id}` : skill.autoCategory;
}

function resolvePackLabel(skill: SkillEntry): string {
  if (skill.pluginName) return skill.pluginName;
  if (skill.root === 'custom') return 'Custom';
  if (skill.root === 'builtin') return 'Antigravity Built-in builtin';
  return 'Plugin';
}

function buildSnippet(source: string | undefined, terms: string[]): string | undefined {
  if (!source) return undefined;
  const normalized = source.replace(/\s+/g, ' ').trim();
  if (!normalized) return undefined;

  const lower = normalized.toLowerCase();
  let matchIndex = -1;
  for (const term of terms) {
    const clean = term.trim().toLowerCase();
    if (!clean) continue;
    const idx = lower.indexOf(clean);
    if (idx !== -1 && (matchIndex === -1 || idx < matchIndex)) {
      matchIndex = idx;
    }
  }

  if (matchIndex === -1) {
    return normalized.length > 120 ? `${normalized.slice(0, 117)}...` : normalized;
  }

  const start = Math.max(0, matchIndex - 38);
  const end = Math.min(normalized.length, matchIndex + 92);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < normalized.length ? '...' : '';
  return `${prefix}${normalized.slice(start, end).trim()}${suffix}`;
}

export function createSkillSearchIndex(
  skills: SkillEntry[],
  curation: CurationStoreData
): MiniSearch<IndexedSkillDoc> {
  const index = new MiniSearch<IndexedSkillDoc>({
    idField: 'id',
    fields: [
      'name',
      'folderName',
      'summary',
      'description',
      'pluginName',
      'category',
      'tags',
      'note',
      'bodyExcerpt',
    ],
    storeFields: ['id'],
    searchOptions: {
      boost: {
        name: 4,
        folderName: 3,
        tags: 3,
        pluginName: 2.5,
        category: 2,
        note: 2,
        summary: 1.8,
        description: 1.4,
        bodyExcerpt: 1,
      },
      fuzzy: 0.18,
      prefix: true,
    },
  });

  const docs: IndexedSkillDoc[] = skills.map((skill) => {
    const skillCuration = curation.skills[skill.id];
    const tags = skillCuration?.tags?.join(' ') ?? '';
    const note = skillCuration?.note ?? '';
    const bodyExcerpt = skill.content ? skill.content.slice(0, 20_000) : '';

    return {
      id: skill.id,
      name: skill.name,
      folderName: skill.folderName,
      summary: skill.summary ?? '',
      description: skill.description ?? '',
      pluginName: resolvePackLabel(skill),
      category: resolveCategoryLabel(skill, curation),
      tags,
      note,
      bodyExcerpt,
    };
  });

  index.addAll(docs);
  return index;
}

export function searchSkills(
  index: MiniSearch<IndexedSkillDoc>,
  query: string,
  skills: SkillEntry[],
  curation: CurationStoreData,
  options?: SearchSkillsOptions
): SearchHit[] {
  const trimmed = query.trim();
  const includeMirrors = options?.includeMirrors ?? false;
  const limit = options?.limit ?? 40;

  if (!trimmed) {
    return [];
  }

  const skillById = new Map<string, SkillEntry>();
  for (const skill of skills) {
    skillById.set(skill.id, skill);
  }

  const rawResults = index.search(trimmed, {
    prefix: true,
    fuzzy: trimmed.length >= 4 ? 0.18 : 0.08,
    combineWith: 'AND',
  });

  // Fall back to OR if strict AND yields nothing for multi-word queries
  const effectiveResults =
    rawResults.length > 0 || !trimmed.includes(' ')
      ? rawResults
      : index.search(trimmed, {
          prefix: true,
          fuzzy: 0.18,
          combineWith: 'OR',
        });

  const queryTerms = trimmed.split(/\s+/).filter(Boolean);
  const hits: SearchHit[] = [];

  for (const result of effectiveResults) {
    const skill = skillById.get(String(result.id));
    if (!skill) continue;
    if (!includeMirrors && skill.isMirror) continue;

    const matchedFieldsSet = new Set<string>();
    const matchObj = result.match ?? {};
    for (const term of Object.keys(matchObj)) {
      const fields = matchObj[term];
      if (!Array.isArray(fields)) continue;
      for (const field of fields) {
        matchedFieldsSet.add(field);
      }
    }

    const orderedFields = FIELD_PRIORITY.filter((field) => matchedFieldsSet.has(field));
    const matchedIn = orderedFields
      .map((field) => FIELD_LABELS[field])
      .filter((label): label is string => Boolean(label));

    const skillCuration = curation.skills[skill.id];
    let snippet: string | undefined;
    if (matchedFieldsSet.has('note') && skillCuration?.note) {
      snippet = buildSnippet(skillCuration.note, queryTerms);
    } else if (matchedFieldsSet.has('bodyExcerpt') && skill.content) {
      snippet = buildSnippet(skill.content, queryTerms);
    } else if (matchedFieldsSet.has('summary') && skill.summary) {
      snippet = buildSnippet(skill.summary, queryTerms);
    } else if (matchedFieldsSet.has('description') && skill.description) {
      snippet = buildSnippet(skill.description, queryTerms);
    } else if (skill.summary) {
      snippet = buildSnippet(skill.summary, queryTerms);
    }

    hits.push({
      skill,
      score: result.score,
      matchedIn: matchedIn.length > 0 ? matchedIn : ['Nama'],
      snippet,
    });

    if (hits.length >= limit) break;
  }

  return hits;
}
