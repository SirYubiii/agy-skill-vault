import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_PREFERENCES,
  type BackupOperationResult,
  type CurationStoreData,
  type CustomCategoryDef,
  type OrphanEntry,
  type SkillCuration,
  type SkillUsage,
  type UserPreferences,
} from '../shared/types';
import { stripBom } from './scanner';

const BACKUP_VERSION = 1;

function cloneDefaultStore(): CurationStoreData {
  return {
    version: 1,
    skills: {},
    usage: {},
    customCategories: [],
    orphans: {},
    preferences: { ...DEFAULT_PREFERENCES },
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sanitizeCuration(raw: unknown): SkillCuration | null {
  if (!isPlainObject(raw)) return null;
  const tags = Array.isArray(raw.tags)
    ? Array.from(
        new Set(
          raw.tags
            .filter((t): t is string => typeof t === 'string')
            .map((t) => t.trim())
            .filter(Boolean)
        )
      )
    : [];
  const customCategory =
    typeof raw.customCategory === 'string' && raw.customCategory.trim()
      ? raw.customCategory.trim()
      : null;

  return {
    pinned: typeof raw.pinned === 'boolean' ? raw.pinned : false,
    customCategory,
    tags,
    note: typeof raw.note === 'string' ? raw.note : '',
    updatedAt: typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now(),
  };
}

function sanitizeUsage(raw: unknown): SkillUsage | null {
  if (!isPlainObject(raw)) return null;
  const toNonNegInt = (v: unknown): number =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
  const lastUsedAt =
    typeof raw.lastUsedAt === 'number' && Number.isFinite(raw.lastUsedAt) ? raw.lastUsedAt : null;

  return {
    openCount: toNonNegInt(raw.openCount),
    copyCount: toNonNegInt(raw.copyCount),
    explorerOpenCount: toNonNegInt(raw.explorerOpenCount),
    lastUsedAt,
    ...(typeof raw.dormantHidden === 'boolean' ? { dormantHidden: raw.dormantHidden } : {}),
  };
}

function sanitizeCustomCategory(raw: unknown): CustomCategoryDef | null {
  if (!isPlainObject(raw)) return null;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const label = typeof raw.label === 'string' ? raw.label.trim() : '';
  if (!id || !label) return null;

  const now = Date.now();
  return {
    id,
    label,
    ...(typeof raw.description === 'string' && raw.description.trim()
      ? { description: raw.description.trim() }
      : {}),
    createdAt: typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : now,
  };
}

function sanitizePreferences(raw: unknown, fallback: UserPreferences): UserPreferences {
  if (!isPlainObject(raw)) return { ...fallback };
  const dormantDays =
    typeof raw.dormantDays === 'number' && Number.isFinite(raw.dormantDays) && raw.dormantDays >= 1
      ? Math.floor(raw.dormantDays)
      : fallback.dormantDays;
  const defaultViewMode =
    raw.defaultViewMode === 'pack' || raw.defaultViewMode === 'flat'
      ? raw.defaultViewMode
      : fallback.defaultViewMode;

  return {
    showMirrors: typeof raw.showMirrors === 'boolean' ? raw.showMirrors : fallback.showMirrors,
    dormantDays,
    groupCustomSuites:
      typeof raw.groupCustomSuites === 'boolean'
        ? raw.groupCustomSuites
        : fallback.groupCustomSuites,
    defaultViewMode,
  };
}

function sanitizeOrphan(raw: unknown): OrphanEntry | null {
  if (!isPlainObject(raw)) return null;
  const lastKnownName =
    typeof raw.lastKnownName === 'string' && raw.lastKnownName.trim()
      ? raw.lastKnownName.trim()
      : 'unknown';
  const lastKnownPath = typeof raw.lastKnownPath === 'string' ? raw.lastKnownPath : '';
  const deletedAt =
    typeof raw.deletedAt === 'number' && Number.isFinite(raw.deletedAt) ? raw.deletedAt : Date.now();
  const curation = raw.curation ? sanitizeCuration(raw.curation) : null;
  const usage = raw.usage ? sanitizeUsage(raw.usage) : null;

  return {
    lastKnownName,
    lastKnownPath,
    deletedAt,
    ...(curation ? { curation } : {}),
    ...(usage ? { usage } : {}),
  };
}

function validateAndParseStoreData(raw: unknown): CurationStoreData {
  if (!isPlainObject(raw)) {
    throw new Error('Format JSON cadangan harus berupa objek.');
  }
  if (raw.version !== BACKUP_VERSION) {
    throw new Error(`Versi schema tidak didukung (diterima: ${String(raw.version)}, diharapkan: ${BACKUP_VERSION}).`);
  }

  const next = cloneDefaultStore();

  if (raw.skills !== undefined) {
    if (!isPlainObject(raw.skills)) throw new Error('Field "skills" harus berupa objek.');
    for (const [id, entry] of Object.entries(raw.skills)) {
      const sanitized = sanitizeCuration(entry);
      if (sanitized) next.skills[id] = sanitized;
    }
  }

  if (raw.usage !== undefined) {
    if (!isPlainObject(raw.usage)) throw new Error('Field "usage" harus berupa objek.');
    for (const [id, entry] of Object.entries(raw.usage)) {
      const sanitized = sanitizeUsage(entry);
      if (sanitized) next.usage[id] = sanitized;
    }
  }

  if (raw.customCategories !== undefined) {
    if (!Array.isArray(raw.customCategories)) {
      throw new Error('Field "customCategories" harus berupa array.');
    }
    const seen = new Set<string>();
    for (const cat of raw.customCategories) {
      const sanitized = sanitizeCustomCategory(cat);
      if (sanitized && !seen.has(sanitized.id)) {
        seen.add(sanitized.id);
        next.customCategories.push(sanitized);
      }
    }
  }

  if (raw.orphans !== undefined) {
    if (!isPlainObject(raw.orphans)) throw new Error('Field "orphans" harus berupa objek.');
    for (const [id, entry] of Object.entries(raw.orphans)) {
      const sanitized = sanitizeOrphan(entry);
      if (sanitized) next.orphans[id] = sanitized;
    }
  }

  if (raw.preferences !== undefined) {
    next.preferences = sanitizePreferences(raw.preferences, DEFAULT_PREFERENCES);
  }

  return next;
}

function hasMeaningfulCuration(curation?: SkillCuration): boolean {
  if (!curation) return false;
  return (
    curation.pinned ||
    Boolean(curation.customCategory) ||
    curation.tags.length > 0 ||
    curation.note.trim().length > 0
  );
}

function hasMeaningfulUsage(usage?: SkillUsage): boolean {
  if (!usage) return false;
  return (
    usage.openCount > 0 ||
    usage.copyCount > 0 ||
    usage.explorerOpenCount > 0 ||
    usage.lastUsedAt !== null ||
    Boolean(usage.dormantHidden)
  );
}

function atomicWriteJson(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`;
  const payload = JSON.stringify(data, null, 2);

  try {
    const fd = fs.openSync(tmpPath, 'w');
    try {
      fs.writeFileSync(fd, payload, 'utf8');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }

    // Windows atomic replace
    try {
      fs.renameSync(tmpPath, filePath);
    } catch (err) {
      // Retry once after unlink only if rename hits EPERM/EACCES on Windows
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'EPERM' || code === 'EACCES' || code === 'EBUSY') {
        if (fs.existsSync(filePath)) fs.rmSync(filePath, { force: true });
        fs.renameSync(tmpPath, filePath);
      } else {
        throw err;
      }
    }
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.rmSync(tmpPath, { force: true });
    } catch {
      // Ignore cleanup failure
    }
    throw err;
  }
}

export interface ActiveSkillRef {
  id: string;
  name: string;
  absPath: string;
}

export class CurationStore {
  private readonly filePath: string;
  private data: CurationStoreData = cloneDefaultStore();
  private lastError?: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  getFilePath(): string {
    return this.filePath;
  }

  getLastError(): string | undefined {
    return this.lastError;
  }

  getData(): CurationStoreData {
    return structuredClone(this.data);
  }

  load(): CurationStoreData {
    this.lastError = undefined;
    if (!fs.existsSync(this.filePath)) {
      this.data = cloneDefaultStore();
      return this.getData();
    }

    try {
      const rawText = stripBom(fs.readFileSync(this.filePath, 'utf8'));
      const parsed = JSON.parse(rawText) as unknown;
      this.data = validateAndParseStoreData(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'file metadata tidak dapat dibaca';
      this.lastError = `Gagal memuat metadata lokal: ${msg}. File asli dipertahankan tanpa diubah.`;
      this.data = cloneDefaultStore();
    }
    return this.getData();
  }

  private save(): void {
    atomicWriteJson(this.filePath, this.data);
    this.lastError = undefined;
  }

  updateSkillCuration(
    skillId: string,
    patch: Partial<Omit<SkillCuration, 'updatedAt'>>
  ): CurationStoreData {
    const existing: SkillCuration = this.data.skills[skillId] ?? {
      pinned: false,
      customCategory: null,
      tags: [],
      note: '',
      updatedAt: 0,
    };

    const nextTags =
      patch.tags !== undefined
        ? Array.from(new Set(patch.tags.map((t) => t.trim()).filter(Boolean)))
        : existing.tags;

    const nextCategory =
      patch.customCategory !== undefined
        ? patch.customCategory && patch.customCategory.trim()
          ? patch.customCategory.trim()
          : null
        : existing.customCategory ?? null;

    const updated: SkillCuration = {
      pinned: patch.pinned !== undefined ? Boolean(patch.pinned) : existing.pinned,
      customCategory: nextCategory,
      tags: nextTags,
      note: patch.note !== undefined ? String(patch.note) : existing.note,
      updatedAt: Date.now(),
    };

    if (hasMeaningfulCuration(updated)) {
      this.data.skills[skillId] = updated;
    } else {
      delete this.data.skills[skillId];
    }

    this.save();
    return this.getData();
  }

  recordUsage(skillId: string, event: 'open' | 'copy' | 'explorer'): CurationStoreData {
    const existing: SkillUsage = this.data.usage[skillId] ?? {
      openCount: 0,
      copyCount: 0,
      explorerOpenCount: 0,
      lastUsedAt: null,
    };

    const now = Date.now();
    const updated: SkillUsage = {
      ...existing,
      lastUsedAt: now,
    };
    if (event === 'open') updated.openCount += 1;
    else if (event === 'copy') updated.copyCount += 1;
    else if (event === 'explorer') updated.explorerOpenCount += 1;

    this.data.usage[skillId] = updated;
    this.save();
    return this.getData();
  }

  setDormantHidden(skillId: string, hidden: boolean): CurationStoreData {
    const existing: SkillUsage = this.data.usage[skillId] ?? {
      openCount: 0,
      copyCount: 0,
      explorerOpenCount: 0,
      lastUsedAt: null,
    };

    this.data.usage[skillId] = {
      ...existing,
      dormantHidden: Boolean(hidden),
    };
    this.save();
    return this.getData();
  }

  upsertCustomCategory(
    cat: Pick<CustomCategoryDef, 'id' | 'label' | 'description'>
  ): CurationStoreData {
    const id = cat.id.trim();
    const label = cat.label.trim();
    if (!id || !label) {
      throw new Error('ID dan nama kategori kustom wajib diisi.');
    }

    const now = Date.now();
    const idx = this.data.customCategories.findIndex((c) => c.id === id);
    if (idx >= 0) {
      const prev = this.data.customCategories[idx];
      this.data.customCategories[idx] = {
        id,
        label,
        ...(cat.description?.trim() ? { description: cat.description.trim() } : {}),
        createdAt: prev.createdAt,
        updatedAt: now,
      };
    } else {
      this.data.customCategories.push({
        id,
        label,
        ...(cat.description?.trim() ? { description: cat.description.trim() } : {}),
        createdAt: now,
        updatedAt: now,
      });
    }

    this.save();
    return this.getData();
  }

  deleteCustomCategory(id: string): CurationStoreData {
    const targetId = id.trim();
    this.data.customCategories = this.data.customCategories.filter((c) => c.id !== targetId);

    for (const [skillId, curation] of Object.entries(this.data.skills)) {
      if (curation.customCategory === targetId) {
        const next: SkillCuration = { ...curation, customCategory: null, updatedAt: Date.now() };
        if (hasMeaningfulCuration(next)) this.data.skills[skillId] = next;
        else delete this.data.skills[skillId];
      }
    }

    for (const orphan of Object.values(this.data.orphans)) {
      if (orphan.curation?.customCategory === targetId) {
        orphan.curation = { ...orphan.curation, customCategory: null, updatedAt: Date.now() };
      }
    }

    this.save();
    return this.getData();
  }

  updatePreferences(patch: Partial<UserPreferences>): CurationStoreData {
    this.data.preferences = sanitizePreferences(
      { ...this.data.preferences, ...patch },
      this.data.preferences
    );
    this.save();
    return this.getData();
  }

  reconcileOrphans(
    activeSkills: ActiveSkillRef[],
    previousSkills?: Map<string, { name: string; absPath: string }>
  ): CurationStoreData {
    const activeIds = new Set(activeSkills.map((s) => s.id));
    let dirty = false;

    // 1. Restore any orphan whose skill reappeared on disk
    for (const skill of activeSkills) {
      const orphan = this.data.orphans[skill.id];
      if (!orphan) continue;

      if (orphan.curation && hasMeaningfulCuration(orphan.curation) && !this.data.skills[skill.id]) {
        this.data.skills[skill.id] = orphan.curation;
      }
      if (orphan.usage && hasMeaningfulUsage(orphan.usage) && !this.data.usage[skill.id]) {
        this.data.usage[skill.id] = orphan.usage;
      }
      delete this.data.orphans[skill.id];
      dirty = true;
    }

    // 2. Move deleted skills with saved curation or usage into orphans
    const knownIds = new Set([
      ...Object.keys(this.data.skills),
      ...Object.keys(this.data.usage),
    ]);
    const now = Date.now();

    for (const id of knownIds) {
      if (activeIds.has(id)) continue;
      const curation = this.data.skills[id];
      const usage = this.data.usage[id];
      const keepCuration = hasMeaningfulCuration(curation);
      const keepUsage = hasMeaningfulUsage(usage);

      if (!keepCuration && !keepUsage) continue;

      const prevRef = previousSkills?.get(id);
      const existingOrphan = this.data.orphans[id];
      this.data.orphans[id] = {
        lastKnownName: prevRef?.name ?? existingOrphan?.lastKnownName ?? id,
        lastKnownPath: prevRef?.absPath ?? existingOrphan?.lastKnownPath ?? '',
        deletedAt: now,
        ...(keepCuration ? { curation } : {}),
        ...(keepUsage ? { usage } : {}),
      };
      delete this.data.skills[id];
      delete this.data.usage[id];
      dirty = true;
    }

    if (dirty) this.save();
    return this.getData();
  }

  purgeOrphan(skillId: string): CurationStoreData {
    if (skillId in this.data.orphans) {
      delete this.data.orphans[skillId];
      this.save();
    }
    return this.getData();
  }

  exportBackupToPath(filePath: string): BackupOperationResult {
    try {
      const payload = {
        version: BACKUP_VERSION as 1,
        exportedAt: Date.now(),
        skills: this.data.skills,
        usage: this.data.usage,
        customCategories: this.data.customCategories,
        orphans: this.data.orphans,
        preferences: this.data.preferences,
      };
      atomicWriteJson(filePath, payload);
      return { ok: true, filePath };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menulis file cadangan.';
      return { ok: false, error: msg };
    }
  }

  importBackupFromPath(filePath: string): BackupOperationResult {
    try {
      const rawText = stripBom(fs.readFileSync(filePath, 'utf8'));
      const parsed = JSON.parse(rawText) as unknown;
      const incoming = validateAndParseStoreData(parsed);

      let importedCount = 0;

      for (const [id, inc] of Object.entries(incoming.skills)) {
        const cur = this.data.skills[id];
        if (!cur || inc.updatedAt >= cur.updatedAt) {
          this.data.skills[id] = inc;
        }
        importedCount += 1;
      }

      for (const [id, inc] of Object.entries(incoming.usage)) {
        const cur = this.data.usage[id];
        if (!cur) {
          this.data.usage[id] = inc;
        } else {
          this.data.usage[id] = {
            openCount: Math.max(cur.openCount, inc.openCount),
            copyCount: Math.max(cur.copyCount, inc.copyCount),
            explorerOpenCount: Math.max(cur.explorerOpenCount, inc.explorerOpenCount),
            lastUsedAt:
              cur.lastUsedAt === null
                ? inc.lastUsedAt
                : inc.lastUsedAt === null
                  ? cur.lastUsedAt
                  : Math.max(cur.lastUsedAt, inc.lastUsedAt),
            dormantHidden: inc.dormantHidden ?? cur.dormantHidden,
          };
        }
        importedCount += 1;
      }

      const catById = new Map<string, CustomCategoryDef>();
      for (const c of this.data.customCategories) catById.set(c.id, c);
      for (const c of incoming.customCategories) {
        const prev = catById.get(c.id);
        if (!prev || c.updatedAt >= prev.updatedAt) {
          catById.set(c.id, c);
        }
        importedCount += 1;
      }
      this.data.customCategories = Array.from(catById.values());

      for (const [id, orphan] of Object.entries(incoming.orphans)) {
        if (!this.data.skills[id]) {
          this.data.orphans[id] = orphan;
          importedCount += 1;
        }
      }

      this.data.preferences = sanitizePreferences(incoming.preferences, this.data.preferences);
      this.save();

      return { ok: true, filePath, importedCount };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'File cadangan tidak valid.';
      return { ok: false, error: msg };
    }
  }
}
