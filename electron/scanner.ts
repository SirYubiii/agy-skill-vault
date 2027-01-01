import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import {
  AUTO_CATEGORIES,
  type AutoCategoryId,
  type BundleFileNode,
  type BundleTextFileResult,
  type DuplicateStatus,
  type MirrorKind,
  type PluginPack,
  type SkillDetailResult,
  type SkillEntry,
  type SkillFrontmatterFields,
  type SkillRootId,
  type VaultStats,
} from '../shared/types';

export interface SkillRootsConfig {
  custom: string;
  plugin: string;
  builtin: string;
  configJsonPath?: string;
}

export interface PluginMeta {
  id: string;
  name: string;
  displayName: string;
  version?: string;
  description?: string;
  logoDataUrl: string | null;
  dirPath: string;
  enabled?: boolean;
  parseWarning?: string;
}

export interface ScanResult {
  skills: SkillEntry[];
  packs: PluginPack[];
  pluginsMeta: Map<string, PluginMeta>;
  stats: VaultStats;
  watchedRoots: string[];
  missingRoots: string[];
  scannedAt: number;
}

const IGNORED_DIRS = new Set(['node_modules', '.git', '__pycache__']);
const MAX_LOGO_BYTES = 256 * 1024;
const MAX_BUNDLE_PREVIEW_BYTES = 128 * 1024;
const SUMMARY_MAX_CHARS = 180;

const LOGO_MIME_BY_EXT: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.bmp',
  '.pdf',
  '.zip',
  '.gz',
  '.tar',
  '.7z',
  '.rar',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.eot',
  '.exe',
  '.dll',
  '.so',
  '.dylib',
  '.pyc',
  '.pyo',
  '.class',
  '.mp3',
  '.mp4',
  '.mov',
  '.avi',
  '.mkv',
  '.wav',
  '.flac',
  '.wasm',
  '.db',
  '.sqlite',
  '.sqlite3',
]);

const CUSTOM_SUITE_DEFINITIONS: Array<{
  id: string;
  name: string;
  displayName: string;
  description: string;
  match: (skill: SkillEntry) => boolean;
}> = [
  {
    id: 'custom-suite:academic-writing-suite',
    name: 'academic-writing-suite',
    displayName: 'Academic Writing Suite',
    description: 'Rangkaian skill riset, penulisan ilmiah, sitasi, LaTeX, dan audit naskah.',
    match: (s) =>
      s.root === 'custom' &&
      (s.folderName.startsWith('academic-') ||
        s.folderName.startsWith('paper-') ||
        s.folderName === 'bib-search-citation' ||
        s.folderName === 'deep-research' ||
        s.folderName === 'latex-paper-en'),
  },
  {
    id: 'custom-suite:slides-suite',
    name: 'slides-suite',
    displayName: 'Slides Suite',
    description: 'Kumpulan skill pembuatan, ekstraksi, kritik, audit, dan polesan dek presentasi.',
    match: (s) =>
      s.root === 'custom' &&
      (s.folderName.startsWith('slides-') || s.folderName === 'presentation-slide-standards'),
  },
  {
    id: 'custom-suite:ipb-reports',
    name: 'ipb-reports',
    displayName: 'IPB Reports',
    description: 'Templat dan standar penulisan LKP serta laporan akhir sesuai pedoman IPB.',
    match: (s) =>
      s.root === 'custom' &&
      (s.folderName === 'lkp-praktikum-ipb' || s.folderName === 'ppki-ipb'),
  },
  {
    id: 'custom-suite:remotion-suite',
    name: 'remotion-suite',
    displayName: 'Remotion Suite',
    description: 'Perencanaan dan praktik terbaik video motion berbasis Remotion.',
    match: (s) => s.root === 'custom' && s.folderName.startsWith('remotion-'),
  },
];

export function getDefaultRoots(): SkillRootsConfig {
  const home = os.homedir();
  return {
    custom: path.join(home, '.gemini', 'config', 'skills'),
    plugin: path.join(home, '.gemini', 'config', 'plugins'),
    builtin: path.join(home, '.gemini', 'antigravity', 'builtin', 'skills'),
    configJsonPath: path.join(home, '.gemini', 'config', 'config.json'),
  };
}

export function getAllowedRootPaths(roots: SkillRootsConfig): string[] {
  return [roots.custom, roots.plugin, roots.builtin];
}

export function stripBom(input: string): string {
  return input.replace(/^\uFEFF/, '');
}

function normalizePathForComparison(target: string): string {
  const resolved = path.resolve(target);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

function isWithinRoot(candidatePath: string, rootPath: string): boolean {
  const normCandidate = normalizePathForComparison(candidatePath);
  const normRoot = normalizePathForComparison(rootPath);
  if (normCandidate === normRoot) return true;
  const rootWithSep = normRoot.endsWith(path.sep) ? normRoot : normRoot + path.sep;
  return normCandidate.startsWith(rootWithSep);
}

/**
 * Resolves a target path and guarantees it resides strictly inside one of the allowed roots.
 * Guards against directory traversal (`..`), prefix collisions (`foo` vs `foo2`), and symlink escapes.
 */
export function assertPathWithinAllowedRoots(
  targetPath: string,
  allowedRoots: string[]
): string {
  if (!targetPath || typeof targetPath !== 'string') {
    throw new Error('Path tidak valid.');
  }
  if (targetPath.includes('\0')) {
    throw new Error('Path mengandung karakter tidak valid.');
  }

  const resolvedTarget = path.resolve(targetPath);
  const normalizedRoots = allowedRoots.map((root) => path.resolve(root));

  let matched = false;
  for (const root of normalizedRoots) {
    if (isWithinRoot(resolvedTarget, root)) {
      matched = true;
      break;
    }
  }
  if (!matched) {
    throw new Error('Akses ditolak: path berada di luar direktori yang diizinkan.');
  }

  if (fs.existsSync(resolvedTarget)) {
    const realTarget = fs.realpathSync(resolvedTarget);
    let realMatched = false;
    for (const root of normalizedRoots) {
      const realRoot = fs.existsSync(root) ? fs.realpathSync(root) : root;
      if (isWithinRoot(realTarget, realRoot)) {
        realMatched = true;
        break;
      }
    }
    if (!realMatched) {
      throw new Error('Akses ditolak: symlink mengarah ke luar direktori yang diizinkan.');
    }
    return realTarget;
  }

  return resolvedTarget;
}

export function computeSkillId(root: SkillRootId, relPath: string): string {
  const normalizedRel = relPath.replace(/\\/g, '/').toLowerCase();
  return crypto
    .createHash('sha256')
    .update(`${root}:${normalizedRel}`, 'utf8')
    .digest('hex')
    .slice(0, 16);
}

function sha256Buffer(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function detectLineEnding(text: string): 'lf' | 'crlf' | 'mixed' {
  const crlfCount = (text.match(/\r\n/g) || []).length;
  const lfOnlyCount = (text.replace(/\r\n/g, '').match(/\n/g) || []).length;
  if (crlfCount > 0 && lfOnlyCount > 0) return 'mixed';
  if (crlfCount > 0) return 'crlf';
  return 'lf';
}

function detectMirror(relPath: string): { isMirror: boolean; mirrorKind?: MirrorKind } {
  const norm = relPath.replace(/\\/g, '/').toLowerCase();
  if (norm.includes('/.openclaw/') || norm.startsWith('.openclaw/')) {
    return { isMirror: true, mirrorKind: 'openclaw' };
  }
  if (norm.includes('/upstream/') || norm.startsWith('upstream/')) {
    return { isMirror: true, mirrorKind: 'upstream' };
  }
  if (norm.includes('/skills-figquery/') || norm.startsWith('skills-figquery/')) {
    return { isMirror: true, mirrorKind: 'figquery' };
  }
  return { isMirror: false };
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function buildSummary(frontmatterRaw: Record<string, unknown>, description: string): string {
  const rawSummary = frontmatterRaw.summary;
  if (typeof rawSummary === 'string' && rawSummary.trim().length > 0) {
    return truncateCleanly(normalizeWhitespace(rawSummary), SUMMARY_MAX_CHARS);
  }
  const cleanDesc = normalizeWhitespace(description);
  if (!cleanDesc) return '';

  const sentences = cleanDesc.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) ?? [cleanDesc];
  let combined = '';
  for (const sentence of sentences.slice(0, 2)) {
    const piece = sentence.trim();
    if (!piece) continue;
    if (!combined) {
      combined = piece;
    } else if ((combined + ' ' + piece).length <= SUMMARY_MAX_CHARS) {
      combined = `${combined} ${piece}`;
    } else {
      break;
    }
  }
  return truncateCleanly(combined, SUMMARY_MAX_CHARS);
}

function truncateCleanly(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const slice = text.slice(0, maxChars - 3);
  const lastSpace = slice.lastIndexOf(' ');
  const trimmed = lastSpace > Math.floor(maxChars * 0.55) ? slice.slice(0, lastSpace) : slice;
  return `${trimmed.replace(/[,;:\s-]+$/, '')}...`;
}

function extractFallbackDescription(body: string): string {
  const lines = body.split(/\r?\n/);
  const collected: string[] = [];
  let inCodeFence = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence || !line) {
      if (collected.length > 0 && !line) break;
      continue;
    }
    if (line.startsWith('#') || line.startsWith('---') || line.startsWith('<')) continue;
    const cleaned = line
      .replace(/^[-*+]\s+/, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*_`]+/g, '')
      .trim();
    if (cleaned) {
      collected.push(cleaned);
      if (collected.join(' ').length >= 240) break;
    }
  }
  return collected.join(' ');
}

interface ParsedSkillMarkdown {
  frontmatterRaw: Record<string, unknown>;
  body: string;
  name?: string;
  description?: string;
  parseWarning?: string;
  lineEnding: 'lf' | 'crlf' | 'mixed';
}

function parseSkillMarkdown(rawText: string): ParsedSkillMarkdown {
  const lineEnding = detectLineEnding(rawText);
  const text = stripBom(rawText);

  const emptyFmMatch = text.match(/^---[ \t]*\r?\n---[ \t]*(?:\r?\n|$)/);
  if (emptyFmMatch) {
    return {
      frontmatterRaw: {},
      body: text.slice(emptyFmMatch[0].length),
      parseWarning: 'Frontmatter YAML kosong.',
      lineEnding,
    };
  }

  const fmMatch = text.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!fmMatch) {
    return {
      frontmatterRaw: {},
      body: text,
      parseWarning: 'Frontmatter YAML tidak ditemukan. Menggunakan fallback nama folder dan cuplikan isi.',
      lineEnding,
    };
  }

  const yamlBlock = fmMatch[1];
  const body = text.slice(fmMatch[0].length);

  try {
    const parsed = parseYaml(yamlBlock);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        frontmatterRaw: {},
        body,
        parseWarning: 'Frontmatter YAML bukan objek key-value yang valid.',
        lineEnding,
      };
    }

    const record = parsed as Record<string, unknown>;
    const rawName = typeof record.name === 'string' ? record.name.trim() : undefined;
    const rawDesc = typeof record.description === 'string' ? record.description.trim() : undefined;
    const warnings: string[] = [];
    if (!rawName) warnings.push('Field "name" kosong di frontmatter');
    if (!rawDesc) warnings.push('Field "description" kosong di frontmatter');

    return {
      frontmatterRaw: record,
      body,
      name: rawName || undefined,
      description: rawDesc || undefined,
      parseWarning: warnings.length > 0 ? warnings.join('; ') + '.' : undefined,
      lineEnding,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message.split('\n')[0] : 'kesalahan sintaks YAML';
    return {
      frontmatterRaw: {},
      body,
      parseWarning: `Frontmatter YAML gagal di-parse (${msg}). Menggunakan fallback.`,
      lineEnding,
    };
  }
}

function extractFrontmatterFields(raw: Record<string, unknown>): SkillFrontmatterFields {
  const fields: SkillFrontmatterFields = {};
  if (typeof raw['allowed-tools'] === 'string') fields.allowedTools = raw['allowed-tools'];
  if (typeof raw.license === 'string') fields.license = raw.license;
  if (typeof raw.compatibility === 'string') fields.compatibility = raw.compatibility;
  if (typeof raw.when_to_use === 'string') fields.whenToUse = raw.when_to_use.trim();
  if (typeof raw['argument-hint'] === 'string') fields.argumentHint = raw['argument-hint'];
  if (typeof raw['disable-model-invocation'] === 'boolean') {
    fields.disableModelInvocation = raw['disable-model-invocation'];
  }
  if (typeof raw['disable-slash-command'] === 'boolean') {
    fields.disableSlashCommand = raw['disable-slash-command'];
  }
  if (typeof raw.homepage === 'string') fields.homepage = raw.homepage;
  if (typeof raw.version === 'string' || typeof raw.version === 'number') {
    fields.version = String(raw.version);
  } else if (
    raw.metadata &&
    typeof raw.metadata === 'object' &&
    !Array.isArray(raw.metadata) &&
    (typeof (raw.metadata as Record<string, unknown>).version === 'string' ||
      typeof (raw.metadata as Record<string, unknown>).version === 'number')
  ) {
    fields.version = String((raw.metadata as Record<string, unknown>).version);
  }
  return fields;
}

const ACADEMIC_NAMES = new Set([
  'academic-paper',
  'academic-paper-reviewer',
  'academic-pdf-format',
  'academic-pipeline',
  'academic-report-writing-standards',
  'academic-writing',
  'bib-search-citation',
  'deep-research',
  'latex-paper-en',
  'lkp-praktikum-ipb',
  'paper-audit',
  'paper-writing-studio',
  'ppki-ipb',
  'antislop-copywriting',
  'antislop-human',
  'plain-writing',
]);

const SLIDES_NAMES = new Set(['presentation-slide-standards', 'figma-use-slides']);

const VIDEO_MOTION_NAMES = new Set([
  'bang-motion',
  'lemo-opuscar',
  'remotion-best-practices',
  'remotion-explainer-prep',
  'figma-use-motion',
  'figma-implement-motion',
  'video-interaction-mapper',
]);

const SCIENCE_PLUGINS = new Set([
  'chemistry',
  'genomics',
  'structural-biology',
  'scientific-literature',
  'science-overview',
]);

const CLOUD_PLUGINS = new Set(['vercel-plugin', 'firebase', 'supabase']);

const UI_DESIGN_PLUGINS = new Set(['figma', 'canva', 'figcraft', 'mobbin']);

const UI_DESIGN_NAMES = new Set([
  'ui-ux-pro-max',
  'figcraft-social-design',
  'antislop',
  'antislop-ui',
  'antislop-layoutmobile',
  'antislop-pixel',
  'theme',
  'generative_ui',
]);

const PRODUCTIVITY_PLUGINS = new Set(['gcalendar', 'gdocs', 'gdrive', 'gmail', 'gsheets']);

const PRODUCTIVITY_NAMES = new Set([
  'document_deliverables',
  'automation',
  'conversations',
  'memory',
]);

const AI_AGENTS_PLUGINS = new Set(['gemini-api', 'google-antigravity-sdk']);

const SUPERPOWERS_AI_NAMES = new Set([
  'dispatching-parallel-agents',
  'subagent-driven-development',
  'using-superpowers',
  'diagnosing-superpowers',
  'writing-skills',
]);

const CODING_PLUGINS = new Set([
  'ponytail',
  'chrome-devtools-plugin',
  'android-cli-plugin',
  'modern-web-guidance-plugin',
]);

const CODING_EXPLICIT_NAMES = new Set(['antislop-code', 'default-web-stack']);

export function categorizeSkill(input: {
  name: string;
  folderName: string;
  root: SkillRootId;
  pluginId: string | null;
  description: string;
}): AutoCategoryId {
  const normName = input.name.trim().toLowerCase();
  const normFolder = input.folderName.trim().toLowerCase();
  const plugin = input.pluginId ? input.pluginId.toLowerCase() : null;

  // 1. Explicit specialized overrides BEFORE plugin catch-alls
  if (
    ACADEMIC_NAMES.has(normName) ||
    ACADEMIC_NAMES.has(normFolder) ||
    normName.startsWith('academic-')
  ) {
    return 'academic-writing';
  }

  if (
    plugin === 'gslides' ||
    SLIDES_NAMES.has(normName) ||
    SLIDES_NAMES.has(normFolder) ||
    normName.startsWith('slides-')
  ) {
    return 'slides-presentations';
  }

  if (
    plugin === 'invideo' ||
    VIDEO_MOTION_NAMES.has(normName) ||
    VIDEO_MOTION_NAMES.has(normFolder) ||
    normName.startsWith('remotion-')
  ) {
    return 'video-motion';
  }

  // 2. Science & Research
  if (plugin && SCIENCE_PLUGINS.has(plugin)) {
    return 'science-research';
  }

  // 3. Cloud, Backend & DevOps
  if (
    (plugin && CLOUD_PLUGINS.has(plugin)) ||
    normName === 'permissioned-github' ||
    normFolder === 'permissioned-github'
  ) {
    return 'cloud-backend-devops';
  }

  // 4. UI & Design
  if (
    (plugin && UI_DESIGN_PLUGINS.has(plugin)) ||
    UI_DESIGN_NAMES.has(normName) ||
    UI_DESIGN_NAMES.has(normFolder)
  ) {
    return 'ui-design';
  }

  // 5. Productivity & Workspace
  if (
    (plugin && PRODUCTIVITY_PLUGINS.has(plugin)) ||
    PRODUCTIVITY_NAMES.has(normName) ||
    PRODUCTIVITY_NAMES.has(normFolder)
  ) {
    return 'productivity-workspace';
  }

  // 6. AI, Agents & System (explicit plugins + superpowers agent meta-skills)
  if (
    (plugin && AI_AGENTS_PLUGINS.has(plugin)) ||
    SUPERPOWERS_AI_NAMES.has(normName) ||
    SUPERPOWERS_AI_NAMES.has(normFolder)
  ) {
    return 'ai-agents-system';
  }

  // 7. Coding & Web (explicit plugins, superpowers engineering skills, custom dev skills)
  if (
    (plugin && CODING_PLUGINS.has(plugin)) ||
    plugin === 'superpowers' ||
    CODING_EXPLICIT_NAMES.has(normName) ||
    CODING_EXPLICIT_NAMES.has(normFolder)
  ) {
    return 'coding-web';
  }

  // 8. Remaining built-in skills map to AI, Agents & System
  if (input.root === 'builtin') {
    return 'ai-agents-system';
  }

  // 9. Keyword fallbacks for future uncategorized skills
  const haystack = `${normName} ${normFolder} ${input.description.toLowerCase()}`;
  if (/\b(alphafold|pubmed|chembl|genomics|uniprot|pdb|arxiv|biorxiv|rdkit|molecule)\b/.test(haystack)) {
    return 'science-research';
  }
  if (/\b(deploy|hosting|firestore|postgres|serverless|supabase|vercel|firebase|ci\/cd)\b/.test(haystack)) {
    return 'cloud-backend-devops';
  }
  if (/\b(slides?|presentation|pitch deck|keynote|powerpoint|pptx)\b/.test(haystack)) {
    return 'slides-presentations';
  }
  if (/\b(video|motion|animation|remotion|invideo|after effects)\b/.test(haystack)) {
    return 'video-motion';
  }
  if (/\b(latex|bibtex|citation|skripsi|tesis|disertasi|manuscript|peer review)\b/.test(haystack)) {
    return 'academic-writing';
  }
  if (/\b(figma|canva|ui\/ux|wireframe|design system|typography|palette)\b/.test(haystack)) {
    return 'ui-design';
  }
  if (/\b(calendar|gmail|sheets|gdrive|gdocs|automation|reminder)\b/.test(haystack)) {
    return 'productivity-workspace';
  }
  if (/\b(agent|gemini|mcp|workflow|llm|prompt engineering|subagent)\b/.test(haystack)) {
    return 'ai-agents-system';
  }

  return 'coding-web';
}

/**
 * Safely reads ONLY plugin enabled/disabled booleans from ~/.gemini/config/config.json.
 * Never returns, logs, or stores userSettings, credentials, or tokens.
 */
function readPluginEnabledMap(configJsonPath?: string): Map<string, boolean> {
  const result = new Map<string, boolean>();
  if (!configJsonPath || !fs.existsSync(configJsonPath)) return result;

  try {
    const raw = stripBom(fs.readFileSync(configJsonPath, 'utf8'));
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return result;

    const pluginsObj = (parsed as Record<string, unknown>).plugins;
    if (!pluginsObj || typeof pluginsObj !== 'object' || Array.isArray(pluginsObj)) {
      return result;
    }

    for (const [pluginKey, entry] of Object.entries(pluginsObj as Record<string, unknown>)) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const enabledVal = (entry as Record<string, unknown>).enabled;
        if (typeof enabledVal === 'boolean') {
          result.set(pluginKey, enabledVal);
        } else {
          // Default installed plugin state in config.json is enabled when omitted
          result.set(pluginKey, true);
        }
      }
    }
  } catch {
    // Allowlist read fails gracefully without leaking config contents
  }
  return result;
}

function readLocalLogoDataUrl(pluginDir: string, logoField: unknown): string | null {
  if (typeof logoField !== 'string') return null;
  const trimmed = logoField.trim();
  if (!trimmed) return null;

  // Offline-first (NFR-02): do not fetch remote http/https logos
  if (/^https?:\/\//i.test(trimmed)) return null;

  if (trimmed.startsWith('data:image/')) {
    return trimmed.length <= MAX_LOGO_BYTES * 2 ? trimmed : null;
  }

  const candidatePath = path.resolve(pluginDir, trimmed);
  try {
    const safePath = assertPathWithinAllowedRoots(candidatePath, [pluginDir]);
    if (!fs.existsSync(safePath)) return null;
    const stat = fs.statSync(safePath);
    if (!stat.isFile() || stat.size > MAX_LOGO_BYTES || stat.size === 0) return null;

    const ext = path.extname(safePath).toLowerCase();
    const mime = LOGO_MIME_BY_EXT[ext];
    if (!mime) return null;

    const buf = fs.readFileSync(safePath);
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

function readPluginsMetadata(
  pluginRoot: string,
  enabledMap: Map<string, boolean>
): Map<string, PluginMeta> {
  const metaMap = new Map<string, PluginMeta>();
  if (!fs.existsSync(pluginRoot)) return metaMap;

  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(pluginRoot, { withFileTypes: true });
  } catch {
    return metaMap;
  }

  for (const entry of entries) {
    if (!entry.isDirectory() || IGNORED_DIRS.has(entry.name)) continue;
    const dirPath = path.join(pluginRoot, entry.name);
    const pluginJsonPath = path.join(dirPath, 'plugin.json');
    const enabled = enabledMap.has(entry.name) ? enabledMap.get(entry.name) : true;

    const fallbackMeta: PluginMeta = {
      id: entry.name,
      name: entry.name,
      displayName: entry.name,
      logoDataUrl: null,
      dirPath,
      enabled,
    };

    if (!fs.existsSync(pluginJsonPath)) {
      metaMap.set(entry.name, fallbackMeta);
      continue;
    }

    try {
      const raw = stripBom(fs.readFileSync(pluginJsonPath, 'utf8'));
      const json = JSON.parse(raw) as Record<string, unknown>;
      const name = typeof json.name === 'string' && json.name.trim() ? json.name.trim() : entry.name;
      const displayName =
        typeof json.displayName === 'string' && json.displayName.trim()
          ? json.displayName.trim()
          : name;
      const version =
        typeof json.version === 'string' && json.version.trim() ? json.version.trim() : undefined;
      const description =
        typeof json.description === 'string' && json.description.trim()
          ? json.description.trim()
          : undefined;
      const logoDataUrl = readLocalLogoDataUrl(dirPath, json.logo);

      metaMap.set(entry.name, {
        id: entry.name,
        name,
        displayName,
        version,
        description,
        logoDataUrl,
        dirPath,
        enabled,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'plugin.json gagal dibaca';
      metaMap.set(entry.name, {
        ...fallbackMeta,
        parseWarning: `Gagal membaca plugin.json: ${msg}`,
      });
    }
  }

  return metaMap;
}

function collectSkillFiles(dirPath: string, results: string[] = []): string[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return results;
  }

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      collectSkillFiles(path.join(dirPath, entry.name), results);
    } else if (entry.isFile() && entry.name.toLowerCase() === 'skill.md') {
      results.push(path.join(dirPath, entry.name));
    }
  }

  return results;
}

function inspectDirectoryBundleStats(skillDir: string): { hasSubdirs: boolean; bundleCount: number } {
  let hasSubdirs = false;
  let bundleCount = 0;

  const walk = (dir: string, isRoot: boolean): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        if (isRoot) hasSubdirs = true;
        walk(path.join(dir, entry.name), false);
      } else if (entry.isFile()) {
        if (isRoot && entry.name.toLowerCase() === 'skill.md') continue;
        bundleCount += 1;
      }
    }
  };

  walk(skillDir, true);
  return { hasSubdirs, bundleCount };
}

function buildBundleTree(skillDir: string, currentDir: string = skillDir): BundleFileNode[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const isRoot = currentDir === skillDir;
  const dirs: BundleFileNode[] = [];
  const files: BundleFileNode[] = [];

  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(currentDir, entry.name);
    const relativePath = path.relative(skillDir, fullPath).replace(/\\/g, '/');

    if (entry.isDirectory()) {
      const children = buildBundleTree(skillDir, fullPath);
      dirs.push({
        relativePath,
        name: entry.name,
        kind: 'dir',
        sizeBytes: 0,
        ext: '',
        children,
      });
    } else if (entry.isFile()) {
      if (isRoot && entry.name.toLowerCase() === 'skill.md') continue;
      let sizeBytes = 0;
      try {
        sizeBytes = fs.statSync(fullPath).size;
      } catch {
        sizeBytes = 0;
      }
      files.push({
        relativePath,
        name: entry.name,
        kind: 'file',
        sizeBytes,
        ext: path.extname(entry.name).toLowerCase(),
      });
    }
  }

  dirs.sort((a, b) => a.name.localeCompare(b.name));
  files.sort((a, b) => a.name.localeCompare(b.name));
  return [...dirs, ...files];
}

function computeDuplicateStatus(
  skills: SkillEntry[],
  hashById: Map<string, string>
): void {
  const groups = new Map<string, SkillEntry[]>();
  for (const skill of skills) {
    const key = skill.name.trim().toLowerCase();
    const list = groups.get(key) ?? [];
    list.push(skill);
    groups.set(key, list);
  }

  for (const [key, members] of groups.entries()) {
    if (members.length <= 1) {
      members[0].duplicateGroupKey = null;
      members[0].duplicateStatus = 'unique';
      members[0].duplicatePeerIds = [];
      continue;
    }

    const distinctHashes = new Set<string>();
    for (const member of members) {
      distinctHashes.add(hashById.get(member.id) ?? '');
    }
    const status: DuplicateStatus = distinctHashes.size === 1 ? 'identical' : 'diverged';

    for (const member of members) {
      member.duplicateGroupKey = key;
      member.duplicateStatus = status;
      member.duplicatePeerIds = members.filter((m) => m.id !== member.id).map((m) => m.id);
    }
  }
}

function sortedCategoriesByFrequency(skills: SkillEntry[]): string[] {
  const counts = new Map<string, number>();
  for (const skill of skills) {
    counts.set(skill.autoCategory, (counts.get(skill.autoCategory) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([cat]) => cat);
}

export function buildPacks(
  skills: SkillEntry[],
  pluginsMeta: Map<string, PluginMeta>,
  groupCustomSuites: boolean
): PluginPack[] {
  const packs: PluginPack[] = [];

  // 1. Plugin packs (multi-skill & single-skill)
  const skillsByPlugin = new Map<string, SkillEntry[]>();
  for (const skill of skills) {
    if (skill.root === 'plugin' && skill.pluginId) {
      const list = skillsByPlugin.get(skill.pluginId) ?? [];
      list.push(skill);
      skillsByPlugin.set(skill.pluginId, list);
    }
  }

  const pluginIds = Array.from(new Set([...pluginsMeta.keys(), ...skillsByPlugin.keys()])).sort();
  for (const pluginId of pluginIds) {
    const members = skillsByPlugin.get(pluginId) ?? [];
    if (members.length === 0) continue;
    const meta = pluginsMeta.get(pluginId);
    const primaryCount = members.filter((s) => !s.isMirror).length;
    const mirrorCount = members.length - primaryCount;
    const latestMtimeMs = members.reduce((max, s) => Math.max(max, s.mtimeMs), 0);

    packs.push({
      id: `plugin:${pluginId}`,
      name: meta?.name ?? pluginId,
      displayName: meta?.displayName ?? pluginId,
      root: 'plugin',
      kind: members.length >= 2 ? 'plugin-multi' : 'plugin-single',
      version: meta?.version,
      description: meta?.description,
      logoDataUrl: meta?.logoDataUrl ?? null,
      dirPath: meta?.dirPath,
      skillIds: members.map((s) => s.id),
      primaryCount,
      mirrorCount,
      totalCount: members.length,
      categories: sortedCategoriesByFrequency(members),
      latestMtimeMs,
      enabled: meta?.enabled ?? true,
    });
  }

  // 2. Built-in pack
  const builtinSkills = skills.filter((s) => s.root === 'builtin');
  if (builtinSkills.length > 0) {
    const firstDir = builtinSkills[0].dirPath;
    const builtinRootDir = path.dirname(firstDir);
    const latestMtimeMs = builtinSkills.reduce((max, s) => Math.max(max, s.mtimeMs), 0);
    packs.push({
      id: 'builtin:antigravity',
      name: 'antigravity-builtin',
      displayName: 'Antigravity Built-in',
      root: 'builtin',
      kind: 'builtin-pack',
      description: 'Kumpulan skill bawaan sistem Antigravity termasuk orkestrasi swarm, migrasi, dan alat inti.',
      logoDataUrl: null,
      dirPath: builtinRootDir,
      skillIds: builtinSkills.map((s) => s.id),
      primaryCount: builtinSkills.filter((s) => !s.isMirror).length,
      mirrorCount: builtinSkills.filter((s) => s.isMirror).length,
      totalCount: builtinSkills.length,
      categories: sortedCategoriesByFrequency(builtinSkills),
      latestMtimeMs,
      enabled: true,
    });
  }

  // 3. Optional custom suites
  if (groupCustomSuites) {
    for (const suite of CUSTOM_SUITE_DEFINITIONS) {
      const members = skills.filter(suite.match);
      if (members.length < 2) continue;
      const latestMtimeMs = members.reduce((max, s) => Math.max(max, s.mtimeMs), 0);
      packs.push({
        id: suite.id,
        name: suite.name,
        displayName: suite.displayName,
        root: 'custom',
        kind: 'custom-suite',
        description: suite.description,
        logoDataUrl: null,
        skillIds: members.map((s) => s.id),
        primaryCount: members.filter((s) => !s.isMirror).length,
        mirrorCount: members.filter((s) => s.isMirror).length,
        totalCount: members.length,
        categories: sortedCategoriesByFrequency(members),
        latestMtimeMs,
        enabled: true,
      });
    }
  }

  return packs;
}

export function computeStats(
  skills: SkillEntry[],
  pluginsMeta: Map<string, PluginMeta>
): VaultStats {
  const categoryCountsPrimary: Record<string, number> = {};
  const categoryCountsRaw: Record<string, number> = {};
  for (const cat of AUTO_CATEGORIES) {
    categoryCountsPrimary[cat.id] = 0;
    categoryCountsRaw[cat.id] = 0;
  }

  const uniqueNames = new Set<string>();
  const pluginIdsSeen = new Set<string>(pluginsMeta.keys());
  let mirrorCount = 0;
  let customCount = 0;
  let pluginSkillCount = 0;
  let builtinCount = 0;

  for (const skill of skills) {
    uniqueNames.add(skill.name.trim().toLowerCase());
    categoryCountsRaw[skill.autoCategory] = (categoryCountsRaw[skill.autoCategory] ?? 0) + 1;
    if (skill.isMirror) {
      mirrorCount += 1;
    } else {
      categoryCountsPrimary[skill.autoCategory] =
        (categoryCountsPrimary[skill.autoCategory] ?? 0) + 1;
    }

    if (skill.root === 'custom') customCount += 1;
    else if (skill.root === 'plugin') {
      pluginSkillCount += 1;
      if (skill.pluginId) pluginIdsSeen.add(skill.pluginId);
    } else if (skill.root === 'builtin') builtinCount += 1;
  }

  return {
    totalRaw: skills.length,
    totalPrimary: skills.length - mirrorCount,
    mirrorCount,
    customCount,
    pluginCount: pluginIdsSeen.size,
    pluginSkillCount,
    builtinCount,
    uniqueNameCount: uniqueNames.size,
    categoryCountsPrimary,
    categoryCountsRaw,
  };
}

export interface ScanOptions {
  rootsOverride?: Partial<SkillRootsConfig>;
  groupCustomSuites?: boolean;
  includeContent?: boolean;
}

export function scanAllRoots(options: ScanOptions = {}): ScanResult {
  const defaults = getDefaultRoots();
  const roots: SkillRootsConfig = {
    custom: options.rootsOverride?.custom ?? defaults.custom,
    plugin: options.rootsOverride?.plugin ?? defaults.plugin,
    builtin: options.rootsOverride?.builtin ?? defaults.builtin,
    configJsonPath:
      options.rootsOverride?.configJsonPath !== undefined
        ? options.rootsOverride.configJsonPath
        : options.rootsOverride
          ? undefined
          : defaults.configJsonPath,
  };

  const includeContent = options.includeContent ?? true;
  const groupCustomSuites = options.groupCustomSuites ?? false;

  const watchedRoots: string[] = [];
  const missingRoots: string[] = [];
  const rootList: Array<{ id: SkillRootId; dir: string }> = [
    { id: 'custom', dir: roots.custom },
    { id: 'plugin', dir: roots.plugin },
    { id: 'builtin', dir: roots.builtin },
  ];

  for (const r of rootList) {
    if (fs.existsSync(r.dir)) watchedRoots.push(r.dir);
    else missingRoots.push(r.dir);
  }

  const enabledMap = readPluginEnabledMap(roots.configJsonPath);
  const pluginsMeta = readPluginsMetadata(roots.plugin, enabledMap);

  const skills: SkillEntry[] = [];
  const hashById = new Map<string, string>();

  for (const rootInfo of rootList) {
    if (!fs.existsSync(rootInfo.dir)) continue;
    const skillFiles = collectSkillFiles(rootInfo.dir);

    for (const absPath of skillFiles) {
      let buf: Buffer;
      let stat: fs.Stats;
      try {
        stat = fs.statSync(absPath);
        buf = fs.readFileSync(absPath);
      } catch {
        continue;
      }

      const rawText = buf.toString('utf8');
      const dirPath = path.dirname(absPath);
      const relPath = path.relative(rootInfo.dir, absPath).replace(/\\/g, '/');
      const folderName = path.basename(dirPath);
      const id = computeSkillId(rootInfo.id, relPath);

      let pluginId: string | null = null;
      let pluginName: string | null = null;
      let pluginVersion: string | null = null;
      let pluginLogoDataUrl: string | null = null;

      if (rootInfo.id === 'plugin') {
        const firstSegment = relPath.split('/')[0];
        if (firstSegment) {
          pluginId = firstSegment;
          const pMeta = pluginsMeta.get(firstSegment);
          pluginName = pMeta?.displayName ?? firstSegment;
          pluginVersion = pMeta?.version ?? null;
          pluginLogoDataUrl = pMeta?.logoDataUrl ?? null;
        }
      }

      const parsed = parseSkillMarkdown(rawText);
      const name = parsed.name ?? folderName;
      const description =
        parsed.description ?? extractFallbackDescription(parsed.body);
      const summary = buildSummary(parsed.frontmatterRaw, description);
      const { isMirror, mirrorKind } = detectMirror(relPath);
      const autoCategory = categorizeSkill({
        name,
        folderName,
        root: rootInfo.id,
        pluginId,
        description,
      });

      const lineCount =
        rawText.length === 0 ? 0 : rawText.split(/\r?\n/).length;
      const { hasSubdirs, bundleCount } = inspectDirectoryBundleStats(dirPath);

      const entry: SkillEntry = {
        id,
        name,
        folderName,
        nameMismatch: name !== folderName,
        root: rootInfo.id,
        pluginId,
        pluginName,
        pluginVersion,
        pluginLogoDataUrl,
        relPath,
        absPath,
        dirPath,
        description,
        summary,
        autoCategory,
        isMirror,
        ...(mirrorKind ? { mirrorKind } : {}),
        duplicateGroupKey: null,
        duplicateStatus: 'unique',
        duplicatePeerIds: [],
        frontmatterRaw: parsed.frontmatterRaw,
        frontmatterFields: extractFrontmatterFields(parsed.frontmatterRaw),
        ...(parsed.parseWarning ? { parseWarning: parsed.parseWarning } : {}),
        lineEnding: parsed.lineEnding,
        sizeBytes: stat.size,
        lineCount,
        mtimeMs: stat.mtimeMs,
        hasSubdirs,
        bundleCount,
        contentLoaded: includeContent,
        ...(includeContent ? { content: parsed.body } : {}),
      };

      skills.push(entry);
      hashById.set(id, sha256Buffer(buf));
    }
  }

  computeDuplicateStatus(skills, hashById);

  skills.sort((a, b) => a.name.localeCompare(b.name) || a.relPath.localeCompare(b.relPath));

  const packs = buildPacks(skills, pluginsMeta, groupCustomSuites);
  const stats = computeStats(skills, pluginsMeta);

  return {
    skills,
    packs,
    pluginsMeta,
    stats,
    watchedRoots,
    missingRoots,
    scannedAt: Date.now(),
  };
}

export function readSkillDetail(skill: SkillEntry): SkillDetailResult {
  const safePath = assertPathWithinAllowedRoots(skill.absPath, [skill.dirPath]);
  const rawMarkdown = stripBom(fs.readFileSync(safePath, 'utf8'));
  const parsed = parseSkillMarkdown(rawMarkdown);
  const bundleTree = buildBundleTree(skill.dirPath);
  return {
    content: parsed.body,
    rawMarkdown,
    bundleTree,
  };
}

export function readBundleTextFile(
  skill: SkillEntry,
  relPath: string
): BundleTextFileResult {
  if (!relPath || typeof relPath !== 'string' || relPath.includes('\0')) {
    throw new Error('Path file bundle tidak valid.');
  }
  if (path.isAbsolute(relPath)) {
    throw new Error('Akses ditolak: path file bundle harus relatif.');
  }

  const candidatePath = path.resolve(skill.dirPath, relPath);
  const safePath = assertPathWithinAllowedRoots(candidatePath, [skill.dirPath]);

  const stat = fs.statSync(safePath);
  if (!stat.isFile()) {
    throw new Error('Target bukan file.');
  }

  const ext = path.extname(safePath).toLowerCase();
  if (BINARY_EXTENSIONS.has(ext)) {
    return { content: '', truncated: false, binary: true };
  }

  const truncated = stat.size > MAX_BUNDLE_PREVIEW_BYTES;
  const readSize = Math.min(stat.size, MAX_BUNDLE_PREVIEW_BYTES);
  const fd = fs.openSync(safePath, 'r');
  try {
    const buffer = Buffer.alloc(readSize);
    if (readSize > 0) {
      fs.readSync(fd, buffer, 0, readSize, 0);
    }

    // Check first 8 KB for NUL byte indicating binary content
    const probeLen = Math.min(buffer.length, 8192);
    for (let i = 0; i < probeLen; i += 1) {
      if (buffer[i] === 0) {
        return { content: '', truncated: false, binary: true };
      }
    }

    return {
      content: buffer.toString('utf8'),
      truncated,
      binary: false,
    };
  } finally {
    fs.closeSync(fd);
  }
}
