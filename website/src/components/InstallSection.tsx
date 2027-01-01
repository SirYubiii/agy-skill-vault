import { useState } from 'react';
import {
  ArrowSquareOut,
  Check,
  CopySimple,
  DownloadSimple,
  TerminalWindow,
  Warning,
} from '@phosphor-icons/react';
import { REPO_URL, type ReleaseMetadata } from '@site/lib/release';

interface InstallSectionProps {
  release: ReleaseMetadata;
}

const STEPS = [
  {
    num: '01',
    title: 'Unduh installer .exe',
    body: 'Ambil file installer Windows x64 terbaru langsung dari GitHub Releases lewat tombol di halaman ini.',
  },
  {
    num: '02',
    title: 'Jalankan installer di Windows',
    body: 'Buka file .exe yang sudah diunduh lalu ikuti proses instalasi standar hingga pintasan aplikasi muncul.',
  },
  {
    num: '03',
    title: 'Buka & pindai skill lokal',
    body: 'AGY Skill Vault otomatis membaca folder skill Antigravity yang sudah terpasang di laptop kamu tanpa konfigurasi manual.',
  },
];

const DEV_COMMANDS = [
  `git clone ${REPO_URL}.git`,
  'cd agy-skill-vault',
  'npm install',
  'npm run dev',
];

export function InstallSection({ release }: InstallSectionProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCommands = async () => {
    try {
      await navigator.clipboard.writeText(DEV_COMMANDS.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="instalasi" className="border-b border-border-subtle bg-canvas py-16 lg:py-24">
      <div data-reveal className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-[60ch]">
          <p className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.06em] text-accent-text">
            Instalasi Windows
          </p>
          <h2 className="mt-2 font-heading text-[clamp(1.75rem,3vw,2.375rem)] font-semibold uppercase leading-[1.12] tracking-[-0.015em] text-ink-primary">
            Cara Pasang &amp; Jalankan
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:gap-12">
          <div className="min-w-0">
            <ol className="divide-y divide-border-subtle border-y border-border-subtle">
              {STEPS.map((step) => (
                <li key={step.num} className="flex gap-4 py-5 sm:gap-5">
                  <span className="mt-0.5 shrink-0 font-mono text-[0.875rem] font-semibold text-accent-text tabular-nums">
                    {step.num}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[1rem] font-semibold text-ink-primary">{step.title}</h3>
                    <p className="mt-1 text-[0.875rem] leading-[1.6] text-ink-secondary">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-6 flex gap-3 rounded-md border border-warn-border bg-warn-bg p-4">
              <Warning size={18} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
              <div className="min-w-0 text-[0.84375rem] leading-[1.55] text-ink-secondary">
                <p className="font-semibold text-warn">Panduan Windows SmartScreen</p>
                <p className="mt-1">
                  Installer belum menggunakan sertifikat code-signing berbayar. Jika peringatan
                  SmartScreen muncul, klik <strong className="text-ink-primary">More info</strong>{' '}
                  lalu pilih <strong className="text-ink-primary">Run anyway</strong>. Kamu juga
                  bisa memverifikasi SHA-256 pada kartu Detail Rilis di atas.
                </p>
              </div>
            </div>

            <div className="mt-6">
              <a
                href={release.downloadUrl}
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-accent px-5 text-[0.9rem] font-semibold text-ink-on-accent transition-colors hover:bg-accent-hover"
              >
                <DownloadSimple size={18} aria-hidden="true" />
                <span>Unduh Installer Windows (.exe)</span>
              </a>
            </div>
          </div>

          <div className="min-w-0 rounded-lg border border-border-default bg-code p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-border-subtle pb-3.5">
              <div className="flex items-center gap-2">
                <TerminalWindow size={16} className="shrink-0 text-accent-text" aria-hidden="true" />
                <span className="font-heading text-[0.875rem] font-medium uppercase tracking-[0.04em] text-ink-primary">
                  Bangun dari Kode Sumber
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyCommands}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-[4px] border border-border-control bg-surface px-2.5 text-[0.75rem] font-medium text-ink-primary transition-colors hover:bg-surface-hover"
              >
                {copied ? (
                  <>
                    <Check size={13} className="text-accent-text" aria-hidden="true" />
                    <span>Disalin</span>
                  </>
                ) : (
                  <>
                    <CopySimple size={13} aria-hidden="true" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            </div>

            <pre className="mt-4 overflow-x-auto pb-3 font-mono text-[0.75rem] leading-[1.7] text-ink-primary sm:text-[0.78125rem]">
              <code>
                {DEV_COMMANDS.map((line) => (
                  <span key={line} className="block">
                    <span className="select-none text-accent-text">$ </span>
                    {line}
                  </span>
                ))}
              </code>
            </pre>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-border-subtle pt-4 text-[0.8125rem]">
              <span className="text-ink-muted">Perlu Node.js 22+, Rust &amp; Git</span>
              <a
                href={`${REPO_URL}#readme`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-accent-text transition-colors hover:text-ink-primary"
              >
                <span>Baca README</span>
                <ArrowSquareOut size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
