const REPO = 'SirYubiii/agy-skill-vault';

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '-';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(unitIndex >= 2 ? 1 : 0)} ${units[unitIndex]}`;
}

function formatDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function applyRelease(meta) {
  const downloadBtn = document.getElementById('download-btn');
  const downloadLabel = document.getElementById('download-label');
  const releasesLink = document.getElementById('releases-link');
  const statusEl = document.getElementById('release-status');
  const tagEl = document.getElementById('meta-tag');
  const filenameEl = document.getElementById('meta-filename');
  const sizeEl = document.getElementById('meta-size');
  const dateEl = document.getElementById('meta-date');
  const shaEl = document.getElementById('meta-sha');
  const copyBtn = document.getElementById('copy-sha-btn');

  if (meta.downloadUrl && downloadBtn) {
    downloadBtn.href = meta.downloadUrl;
  }
  if (meta.tag && downloadLabel) {
    downloadLabel.textContent = `Unduh ${meta.tag} untuk Windows (.exe)`;
  }
  if (meta.releaseUrl && releasesLink) {
    releasesLink.href = meta.releaseUrl;
  }
  if (tagEl) tagEl.textContent = meta.tag || 'Terbaru';
  if (filenameEl) filenameEl.textContent = meta.filename || 'AGY Skill Vault installer';
  if (sizeEl) sizeEl.textContent = formatBytes(meta.sizeBytes);
  if (dateEl) dateEl.textContent = formatDate(meta.builtAt);

  if (shaEl && meta.sha256) {
    shaEl.textContent = meta.sha256;
    if (copyBtn) {
      copyBtn.disabled = false;
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(meta.sha256);
          const original = copyBtn.textContent;
          copyBtn.textContent = 'Disalin';
          setTimeout(() => {
            copyBtn.textContent = original;
          }, 1500);
        } catch {
          copyBtn.textContent = 'Gagal salin';
        }
      };
    }
  }

  if (statusEl) {
    statusEl.textContent = `Rilis ${meta.tag || 'terbaru'} siap diunduh dari GitHub Releases.`;
  }
}

async function loadFromLocalJson() {
  const res = await fetch('./release.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('release.json not available');
  return res.json();
}

async function loadFromGitHubApi() {
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`);
  if (!res.ok) throw new Error('GitHub API unavailable');
  const release = await res.json();
  const exeAsset = Array.isArray(release.assets)
    ? release.assets.find((a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.exe'))
    : null;

  return {
    tag: release.tag_name,
    version: (release.tag_name || '').replace(/^v/, ''),
    filename: exeAsset ? exeAsset.name : 'Lihat halaman Releases',
    downloadUrl: exeAsset ? exeAsset.browser_download_url : release.html_url,
    releaseUrl: release.html_url,
    sizeBytes: exeAsset ? exeAsset.size : 0,
    builtAt: exeAsset ? exeAsset.updated_at : release.published_at,
    sha256: null,
  };
}

async function init() {
  try {
    const localMeta = await loadFromLocalJson();
    applyRelease(localMeta);
    return;
  } catch {
    // Fallback to live GitHub Releases API
  }

  try {
    const apiMeta = await loadFromGitHubApi();
    applyRelease(apiMeta);
  } catch {
    const statusEl = document.getElementById('release-status');
    const tagEl = document.getElementById('meta-tag');
    if (tagEl) tagEl.textContent = 'GitHub Releases';
    if (statusEl) {
      statusEl.textContent = 'Belum ada rilis otomatis terdeteksi. Klik tombol di atas untuk membuka halaman Releases.';
    }
  }
}

init();
