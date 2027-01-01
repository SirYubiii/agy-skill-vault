export const REPO_SLUG = 'SirYubiii/agy-skill-vault';
export const REPO_URL = `https://github.com/${REPO_SLUG}`;
export const RELEASES_PAGE_URL = `${REPO_URL}/releases`;
export const LATEST_RELEASE_URL = `${REPO_URL}/releases/latest`;
export const ISSUES_URL = `${REPO_URL}/issues`;

export interface ReleaseMetadata {
  version: string;
  tag: string;
  filename: string;
  downloadUrl: string;
  releaseUrl: string;
  sha256: string | null;
  sizeBytes: number;
  builtAt: string | null;
  repo: string;
  source: 'local-json' | 'github-api' | 'fallback';
}

export const FALLBACK_RELEASE: ReleaseMetadata = {
  version: '1.0.0',
  tag: 'v1.0.0',
  filename: 'AGY-Skill-Vault-win-x64.exe',
  downloadUrl: LATEST_RELEASE_URL,
  releaseUrl: RELEASES_PAGE_URL,
  sha256: null,
  sizeBytes: 0,
  builtAt: null,
  repo: REPO_SLUG,
  source: 'fallback',
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Belum tersedia';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(unitIndex >= 2 ? 1 : 0)} ${units[unitIndex]}`;
}

export function formatBuildDate(iso: string | null): string {
  if (!iso) return 'Cek halaman rilis';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Cek halaman rilis';
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function normalizeRelease(raw: Record<string, unknown>, source: ReleaseMetadata['source']): ReleaseMetadata | null {
  const tag = typeof raw.tag === 'string' && raw.tag.trim() ? raw.tag.trim() : null;
  const version =
    typeof raw.version === 'string' && raw.version.trim()
      ? raw.version.trim()
      : tag
        ? tag.replace(/^v/i, '')
        : '1.0.0';

  const filename =
    typeof raw.filename === 'string' && raw.filename.trim()
      ? raw.filename.trim()
      : FALLBACK_RELEASE.filename;

  const downloadUrl =
    typeof raw.downloadUrl === 'string' && raw.downloadUrl.trim()
      ? raw.downloadUrl.trim()
      : LATEST_RELEASE_URL;

  const releaseUrl =
    typeof raw.releaseUrl === 'string' && raw.releaseUrl.trim()
      ? raw.releaseUrl.trim()
      : RELEASES_PAGE_URL;

  const sha256 =
    typeof raw.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(raw.sha256.trim())
      ? raw.sha256.trim().toLowerCase()
      : null;

  const sizeBytes = typeof raw.sizeBytes === 'number' && Number.isFinite(raw.sizeBytes) ? raw.sizeBytes : 0;
  const builtAt = typeof raw.builtAt === 'string' && raw.builtAt.trim() ? raw.builtAt.trim() : null;

  if (!tag && downloadUrl === LATEST_RELEASE_URL && !sha256) {
    return null;
  }

  return {
    version,
    tag: tag ?? `v${version}`,
    filename,
    downloadUrl,
    releaseUrl,
    sha256,
    sizeBytes,
    builtAt,
    repo: typeof raw.repo === 'string' && raw.repo.trim() ? raw.repo.trim() : REPO_SLUG,
    source,
  };
}

async function fetchLocalReleaseJson(): Promise<ReleaseMetadata> {
  const res = await fetch('./release.json', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('release.json unavailable');
  }
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('json')) {
    throw new Error('release.json not JSON');
  }
  const data = (await res.json()) as Record<string, unknown>;
  const normalized = normalizeRelease(data, 'local-json');
  if (!normalized) {
    throw new Error('release.json empty');
  }
  return normalized;
}

interface GitHubAsset {
  name?: string;
  browser_download_url?: string;
  size?: number;
  updated_at?: string;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  html_url?: string;
  published_at?: string;
  body?: string;
  assets?: GitHubAsset[];
}

function extractShaFromBody(body: string | undefined): string | null {
  if (!body) return null;
  const match = body.match(/SHA-256[:\s`*]+([a-f0-9]{64})/i);
  return match ? match[1].toLowerCase() : null;
}

async function fetchGitHubLatestRelease(): Promise<ReleaseMetadata> {
  const res = await fetch(`https://api.github.com/repos/${REPO_SLUG}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) {
    throw new Error('GitHub API unavailable');
  }
  const release = (await res.json()) as GitHubReleaseResponse;
  const assets = Array.isArray(release.assets) ? release.assets : [];
  const exeAsset = assets.find(
    (asset) => typeof asset.name === 'string' && asset.name.toLowerCase().endsWith('.exe')
  );
  const tag = typeof release.tag_name === 'string' && release.tag_name.trim() ? release.tag_name.trim() : 'v1.0.0';

  return {
    version: tag.replace(/^v/i, ''),
    tag,
    filename: exeAsset?.name ?? FALLBACK_RELEASE.filename,
    downloadUrl: exeAsset?.browser_download_url ?? release.html_url ?? LATEST_RELEASE_URL,
    releaseUrl: release.html_url ?? RELEASES_PAGE_URL,
    sha256: extractShaFromBody(release.body),
    sizeBytes: exeAsset?.size ?? 0,
    builtAt: exeAsset?.updated_at ?? release.published_at ?? null,
    repo: REPO_SLUG,
    source: 'github-api',
  };
}

export async function loadReleaseMetadata(): Promise<ReleaseMetadata> {
  try {
    return await fetchLocalReleaseJson();
  } catch {
    // Fallback to live GitHub Releases API when release.json is not present
  }

  try {
    return await fetchGitHubLatestRelease();
  } catch {
    return FALLBACK_RELEASE;
  }
}
