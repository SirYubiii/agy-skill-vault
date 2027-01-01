export type SkillRootId = 'custom' | 'plugin' | 'builtin';

export type AutoCategoryId =
  | 'science-research'
  | 'cloud-backend-devops'
  | 'ui-design'
  | 'coding-web'
  | 'ai-agents-system'
  | 'video-motion'
  | 'academic-writing'
  | 'slides-presentations'
  | 'productivity-workspace';

export type CategoryId = AutoCategoryId | (string & {});

export interface AutoCategoryDef {
  id: AutoCategoryId;
  label: string;
  order: number;
  description: string;
}

export interface CustomCategoryDef {
  id: string;
  label: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
}

export const AUTO_CATEGORIES: readonly AutoCategoryDef[] = [
  {
    id: 'science-research',
    label: 'Science & Research',
    order: 1,
    description: 'Kimia, genomik, biologi struktural, literatur ilmiah, dan basis data riset.',
  },
  {
    id: 'cloud-backend-devops',
    label: 'Cloud, Backend & DevOps',
    order: 2,
    description: 'Deploy cloud, database, serverless, hosting, dan alur kerja GitHub.',
  },
  {
    id: 'ui-design',
    label: 'UI & Design',
    order: 3,
    description: 'Desain antarmuka, UX, sistem desain, Figma, Canva, dan audit visual.',
  },
  {
    id: 'coding-web',
    label: 'Coding & Web',
    order: 4,
    description: 'Pengembangan web, debugging, pengujian, arsitektur kode, dan alat dev.',
  },
  {
    id: 'ai-agents-system',
    label: 'AI, Agents & System',
    order: 5,
    description: 'API Gemini, SDK, orkestrasi agen, workflow, dan kustomisasi sistem.',
  },
  {
    id: 'video-motion',
    label: 'Video & Motion',
    order: 6,
    description: 'Animasi web, motion graphic, Remotion, InVideo, dan produksi video.',
  },
  {
    id: 'academic-writing',
    label: 'Academic & Writing',
    order: 7,
    description: 'Penulisan ilmiah, laporan IPB, sitasi, LaTeX, tinjauan pustaka, dan penyuntingan.',
  },
  {
    id: 'slides-presentations',
    label: 'Slides & Presentations',
    order: 8,
    description: 'Pembuatan, audit, kritik, dan polesan dek presentasi.',
  },
  {
    id: 'productivity-workspace',
    label: 'Productivity & Workspace',
    order: 9,
    description: 'Google Workspace, otomasi tugas, manajemen dokumen, dan memori kerja.',
  },
] as const;

export type DuplicateStatus = 'unique' | 'identical' | 'diverged';

export type MirrorKind = 'openclaw' | 'upstream' | 'figquery';

export interface BundleFileNode {
  relativePath: string;
  name: string;
  kind: 'file' | 'dir';
  sizeBytes: number;
  ext: string;
  children?: BundleFileNode[];
}

export interface SkillFrontmatterFields {
  allowedTools?: string;
  license?: string;
  compatibility?: string;
  whenToUse?: string;
  argumentHint?: string;
  disableModelInvocation?: boolean;
  disableSlashCommand?: boolean;
  homepage?: string;
  version?: string;
}

export interface SkillEntry {
  id: string;
  name: string;
  folderName: string;
  nameMismatch: boolean;
  root: SkillRootId;
  pluginId: string | null;
  pluginName: string | null;
  pluginVersion: string | null;
  pluginLogoDataUrl?: string | null;
  relPath: string;
  absPath: string;
  dirPath: string;
  description: string;
  summary: string;
  autoCategory: AutoCategoryId;
  isMirror: boolean;
  mirrorKind?: MirrorKind;
  duplicateGroupKey?: string | null;
  duplicateStatus: DuplicateStatus;
  duplicatePeerIds: string[];
  frontmatterRaw: Record<string, unknown>;
  frontmatterFields: SkillFrontmatterFields;
  parseWarning?: string;
  lineEnding?: 'lf' | 'crlf' | 'mixed';
  sizeBytes: number;
  lineCount: number;
  mtimeMs: number;
  hasSubdirs: boolean;
  bundleCount: number;
  contentLoaded?: boolean;
  content?: string;
}

export type PackKind = 'plugin-multi' | 'plugin-single' | 'builtin-pack' | 'custom-suite';

export interface PluginPack {
  id: string;
  name: string;
  displayName: string;
  root: SkillRootId;
  kind: PackKind;
  version?: string;
  description?: string;
  logoDataUrl?: string | null;
  dirPath?: string;
  skillIds: string[];
  primaryCount: number;
  mirrorCount: number;
  totalCount: number;
  categories: string[];
  latestMtimeMs: number;
  enabled?: boolean;
}

export interface SkillCuration {
  pinned: boolean;
  customCategory?: string | null;
  tags: string[];
  note: string;
  updatedAt: number;
}

export interface SkillUsage {
  openCount: number;
  copyCount: number;
  explorerOpenCount: number;
  lastUsedAt: number | null;
  dormantHidden?: boolean;
}

export interface OrphanEntry {
  lastKnownName: string;
  lastKnownPath: string;
  deletedAt: number;
  curation?: SkillCuration;
  usage?: SkillUsage;
}

export interface UserPreferences {
  showMirrors: boolean;
  dormantDays: number;
  groupCustomSuites: boolean;
  defaultViewMode: 'pack' | 'flat';
}

export interface CurationStoreData {
  version: 1;
  skills: Record<string, SkillCuration>;
  usage: Record<string, SkillUsage>;
  customCategories: CustomCategoryDef[];
  orphans: Record<string, OrphanEntry>;
  preferences: UserPreferences;
}

export type WatcherStatus = 'scanning' | 'watching' | 'reconnecting' | 'error';

export interface WatcherState {
  status: WatcherStatus;
  watchedRoots: string[];
  missingRoots: string[];
  lastScanAt: number | null;
  errorMessage?: string;
  lastChangeSummary?: string;
}

export interface VaultStats {
  totalRaw: number;
  totalPrimary: number;
  mirrorCount: number;
  customCount: number;
  pluginCount: number;
  pluginSkillCount: number;
  builtinCount: number;
  uniqueNameCount: number;
  categoryCountsPrimary: Record<string, number>;
  categoryCountsRaw: Record<string, number>;
}

export interface VaultSnapshot {
  skills: SkillEntry[];
  packs: PluginPack[];
  curation: CurationStoreData;
  watcher: WatcherState;
  stats: VaultStats;
}

export interface SkillDetailResult {
  content: string;
  rawMarkdown: string;
  bundleTree: BundleFileNode[];
}

export interface BundleTextFileResult {
  content: string;
  truncated: boolean;
  binary: boolean;
}

export interface BackupOperationResult {
  ok: boolean;
  canceled?: boolean;
  filePath?: string;
  error?: string;
  importedCount?: number;
}

export interface VaultApi {
  getSnapshot(): Promise<VaultSnapshot>;
  rescan(): Promise<VaultSnapshot>;
  retryWatcher(): Promise<WatcherState>;
  readSkillDetail(id: string): Promise<SkillDetailResult>;
  readBundleTextFile(skillId: string, relPath: string): Promise<BundleTextFileResult>;
  openInExplorer(skillId: string): Promise<{ ok: boolean; error?: string }>;
  openInEditor(skillId: string): Promise<{ ok: boolean; error?: string }>;
  copyToClipboard(text: string): Promise<{ ok: boolean }>;
  updateSkillCuration(
    skillId: string,
    patch: Partial<Omit<SkillCuration, 'updatedAt'>>
  ): Promise<CurationStoreData>;
  recordUsage(skillId: string, event: 'open' | 'copy' | 'explorer'): Promise<CurationStoreData>;
  setDormantHidden(skillId: string, hidden: boolean): Promise<CurationStoreData>;
  upsertCustomCategory(
    cat: Pick<CustomCategoryDef, 'id' | 'label' | 'description'>
  ): Promise<CurationStoreData>;
  deleteCustomCategory(id: string): Promise<CurationStoreData>;
  updatePreferences(patch: Partial<UserPreferences>): Promise<CurationStoreData>;
  purgeOrphan(skillId: string): Promise<CurationStoreData>;
  exportBackup(): Promise<BackupOperationResult>;
  importBackup(): Promise<BackupOperationResult>;
  onVaultUpdated(cb: (snapshot: VaultSnapshot) => void): () => void;
  onWatcherStateChanged(cb: (state: WatcherState) => void): () => void;
}

declare global {
  interface Window {
    agyVault?: VaultApi;
  }
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  showMirrors: false,
  dormantDays: 30,
  groupCustomSuites: false,
  defaultViewMode: 'pack',
};

export const EMPTY_CURATION_STORE: CurationStoreData = {
  version: 1,
  skills: {},
  usage: {},
  customCategories: [],
  orphans: {},
  preferences: { ...DEFAULT_PREFERENCES },
};
