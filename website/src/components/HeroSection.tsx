import { useState } from 'react';
import {
  ArrowSquareOut,
  Check,
  ClockCounterClockwise,
  CopySimple,
  DownloadSimple,
  Eye,
  FolderSimple,
} from '@phosphor-icons/react';
import {
  formatBuildDate,
  formatBytes,
  type ReleaseMetadata,
} from '@site/lib/release';
import { SpotlightSurface } from '@site/components/SpotlightSurface';

interface HeroSectionProps {
  release: ReleaseMetadata;
  loading: boolean;
}

const POSITIONING_POINTS = [
  {
    num: '01',
    title: 'Bukan Kumpulan Skill',
    description:
      'Hanya membaca dan menata skill Antigravity yang sudah ada di laptopmu, tanpa membawa paket skill bawaan.',
    Icon: FolderSimple,
  },
  {
    num: '02',
    title: 'Lihat Penjelasan Lengkap',
    description:
      'Baca ringkasan cepat, isi penuh SKILL.md, dan file bundle tanpa membuka folder satu per satu.',
    Icon: Eye,
  },
  {
    num: '03',
    title: 'Pantau Skill Jarang Dipakai',
    description:
      'Lihat skill yang sering dipakai sekaligus sorot skill lama yang jarang atau belum pernah digunakan.',
    Icon: ClockCounterClockwise,
  },
];

export function HeroSection({ release, loading }: HeroSectionProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const handleCopySha = async () => {
    if (!release.sha256) return;
    try {
      await navigator.clipboard.writeText(release.sha256);
      setCopyError(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopyError(true);
      window.setTimeout(() => setCopyError(false), 2000);
    }
  };

  const statusText = loading
    ? 'Memuat metadata rilis terbaru dari GitHub Releases...'
    : release.source === 'fallback'
      ? 'Belum tersedia (cek halaman rilis GitHub).'
      : `Metadata rilis ${release.tag} termuat (${release.source === 'local-json' ? 'release.json build' : 'GitHub API'}).`;

  return (
    <section
      id="top"
      className="border-b border-border-subtle bg-canvas pb-14 pt-10 sm:pb-16 sm:pt-12 lg:pb-20 lg:pt-14"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:gap-12">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-[4px] border border-accent-border bg-accent-subtle px-2 py-0.5 font-mono text-[0.75rem] font-medium text-accent-text tabular-nums">
                {release.tag}
              </span>
              <span className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.06em] text-ink-secondary">
                Manajer Skill Lokal Antigravity · Windows x64
              </span>
            </div>

            <h1 className="mt-5 font-heading text-[clamp(2.25rem,4.6vw,3.5rem)] font-semibold uppercase leading-[1.06] tracking-[-0.015em] text-ink-primary">
              Kelola &amp; Pantau Skill Antigravity di Laptop Kamu.
            </h1>

            <p className="mt-4 max-w-[60ch] text-[1rem] leading-[1.6] text-ink-secondary sm:text-[1.0625rem]">
              Bukan kumpulan atau toko skill. AGY Skill Vault adalah aplikasi manajer lokal untuk
              melihat penjelasan tiap skill yang sudah terpasang di Antigravity kamu,
              mengelompokkannya, dan memantau skill yang jarang terpakai.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href={release.downloadUrl}
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-accent px-5 text-[0.9rem] font-semibold text-ink-on-accent transition-colors hover:bg-accent-hover"
              >
                <DownloadSimple size={18} aria-hidden="true" />
                <span>Unduh Installer Windows (.exe)</span>
              </a>
              <a
                href={release.releaseUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-border-control bg-transparent px-4 text-[0.9rem] font-medium text-ink-primary transition-colors hover:bg-surface"
              >
                <span>GitHub Releases</span>
                <ArrowSquareOut size={16} aria-hidden="true" />
              </a>
            </div>

            <p className="mt-4 text-[0.8125rem] font-medium text-ink-secondary">
              Gratis · Ringan (~5-10 MB, Tauri v2 + WebView2) · 100% Offline
            </p>
            <p className="mt-1.5 font-mono text-[0.75rem] text-ink-muted" aria-live="polite">
              {statusText}
            </p>
          </div>

          <SpotlightSurface className="stacked-card mt-2 min-w-0 rounded-lg border border-border-default bg-surface p-5 sm:p-6 lg:mt-1">
            <div className="flex items-center justify-between gap-3 border-b border-border-subtle pb-3.5">
              <span className="font-heading text-[0.8125rem] font-medium uppercase tracking-[0.06em] text-ink-secondary">
                Detail Rilis
              </span>
              <span className="rounded-[4px] border border-border-default bg-inset px-2.5 py-0.5 font-mono text-[0.75rem] font-medium text-ink-primary tabular-nums">
                {release.tag}
              </span>
            </div>

            <dl className="mt-4 divide-y divide-border-subtle text-[0.8125rem]">
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">Platform</dt>
                <dd className="font-medium text-ink-primary">Windows 10 / 11 (x64)</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="shrink-0 text-ink-muted">File Installer</dt>
                <dd className="min-w-0 truncate font-mono text-[0.78125rem] text-ink-primary">
                  {release.filename}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">Ukuran</dt>
                <dd className="font-mono text-[0.78125rem] text-ink-primary tabular-nums">
                  {formatBytes(release.sizeBytes)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">Tanggal Build</dt>
                <dd className="font-mono text-[0.78125rem] text-ink-primary tabular-nums">
                  {formatBuildDate(release.builtAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 rounded-md border border-border-subtle bg-code p-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[0.6875rem] font-medium uppercase tracking-[0.06em] text-ink-muted">
                  SHA-256 Checksum
                </span>
                <button
                  type="button"
                  onClick={handleCopySha}
                  disabled={!release.sha256}
                  className="inline-flex min-h-[30px] items-center gap-1.5 rounded-[4px] border border-border-control bg-surface px-2.5 text-[0.75rem] font-medium text-ink-primary transition-colors hover:bg-surface-hover"
                >
                  {copied ? (
                    <>
                      <Check size={13} className="text-accent-text" aria-hidden="true" />
                      <span>Disalin</span>
                    </>
                  ) : (
                    <>
                      <CopySimple size={13} aria-hidden="true" />
                      <span>{copyError ? 'Gagal salin' : 'Salin'}</span>
                    </>
                  )}
                </button>
              </div>
              <code className="mt-2 block break-all font-mono text-[0.75rem] leading-[1.55] text-ink-secondary">
                {release.sha256 ?? 'Belum tersedia (cek halaman rilis GitHub)'}
              </code>
            </div>
          </SpotlightSurface>
        </div>

        <div className="mt-10 grid grid-cols-1 divide-y divide-border-subtle border-y border-border-subtle md:grid-cols-3 md:divide-x md:divide-y-0">
          {POSITIONING_POINTS.map(({ num, title, description, Icon }) => (
            <div key={num} className="flex min-w-0 flex-col gap-2 py-5 md:px-6 md:first:pl-0 md:last:pr-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[0.75rem] font-medium text-accent-text tabular-nums">
                  {num}
                </span>
                <span className="text-ink-muted" aria-hidden="true">
                  ·
                </span>
                <Icon size={15} className="shrink-0 text-ink-secondary" aria-hidden="true" />
                <h2 className="font-heading text-[0.9375rem] font-medium uppercase tracking-[0.02em] text-ink-primary">
                  {title}
                </h2>
              </div>
              <p className="text-[0.875rem] leading-[1.55] text-ink-secondary">{description}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 overflow-hidden rounded-lg border border-border-default bg-sidebar shadow-[var(--shadow-window)]">
          <div className="flex h-10 items-center justify-between gap-3 border-b border-border-subtle bg-inset px-4">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2.5 w-2.5 rounded-full bg-border-default" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-border-default" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
              <span className="ml-2 truncate font-mono text-[0.75rem] text-ink-secondary">
                AGY Skill Vault · Desktop Windows (Beranda)
              </span>
            </div>
            <span className="hidden shrink-0 rounded-[4px] border border-border-subtle bg-sidebar px-2 py-0.5 font-mono text-[0.6875rem] text-ink-muted sm:inline-flex">
              Read-only local viewer
            </span>
          </div>
          <img
            src="./screenshots/beranda.png"
            alt="Tampilan Beranda AGY Skill Vault di desktop Windows yang menampilkan rak Sering Dipakai, Direkomendasikan, dan daftar skill Jarang atau Lama Tidak Dipakai"
            width={1440}
            height={900}
            fetchPriority="high"
            loading="eager"
            className="block h-auto w-full bg-canvas"
          />
        </div>
      </div>
    </section>
  );
}
