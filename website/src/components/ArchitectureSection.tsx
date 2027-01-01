import {
  ArrowDown,
  ArrowsClockwise,
  Database,
  HardDrives,
  ShieldCheck,
} from '@phosphor-icons/react';

const SOURCE_DIRS = [
  '~/.gemini/config/skills',
  '~/.gemini/config/plugins',
  '~/.gemini/antigravity/builtin/skills',
];

const EDITORIAL_ROWS = [
  {
    num: '01',
    title: 'Bukan Paket atau Toko Skill',
    description:
      'Installer aplikasi tidak menyertakan koleksi skill bawaan maupun katalog daring untuk diunduh. Semua isi yang tampil murni berasal dari folder Antigravity lokal di laptop kamu.',
  },
  {
    num: '02',
    title: 'Lihat Penjelasan & Pantau Pemakaian',
    description:
      'Setiap skill tampil dengan deskripsi ringkas, isi SKILL.md lengkap, dan catatan interaksi lokal di dalam aplikasi sehingga skill lama yang jarang terpakai mudah terlihat.',
  },
  {
    num: '03',
    title: 'Deteksi Otomatis Real-Time',
    description:
      'Rust file watcher (notify) di atas Tauri v2 memantau tiga direktori skill lokal. Saat kamu menambah, mengubah, atau menghapus skill di Antigravity, daftar langsung diperbarui tanpa restart.',
  },
  {
    num: '04',
    title: 'Read-Only & 100% Offline',
    description:
      'File sumber SKILL.md tidak pernah dimodifikasi. Pin, kategori kustom, tag, dan catatan pribadi disimpan terpisah dalam JSON lokal tanpa server eksternal, akun, atau telemetri.',
  },
];

export function ArchitectureSection() {
  return (
    <section id="arsitektur" className="border-b border-border-subtle bg-sidebar py-16 lg:py-24">
      <div data-reveal className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-[64ch]">
          <p className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.06em] text-accent-text">
            Cara Kerja Lokal
          </p>
          <h2 className="mt-2 font-heading text-[clamp(1.75rem,3vw,2.375rem)] font-semibold uppercase leading-[1.12] tracking-[-0.015em] text-ink-primary">
            Bukan Kumpulan Skill, Murni Manajer Lokal
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,48fr)_minmax(0,52fr)] lg:gap-12">
          <div
            className="min-w-0 rounded-lg border border-border-default bg-canvas p-5 sm:p-6"
            aria-label="Diagram alur pembacaan direktori lokal AGY Skill Vault"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <span className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                Alur Data Read-Only
              </span>
              <span className="rounded-[4px] border border-info-border bg-info-bg px-2 py-0.5 font-mono text-[0.6875rem] font-medium text-info">
                Read-Only
              </span>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              <div className="rounded-md border border-border-subtle bg-inset p-4">
                <div className="flex items-center gap-2 text-[0.78125rem] font-semibold text-ink-primary">
                  <HardDrives size={16} className="shrink-0 text-ink-secondary" aria-hidden="true" />
                  <span>3 Direktori Skill Lokal di Laptop Kamu</span>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {SOURCE_DIRS.map((dir) => (
                    <li
                      key={dir}
                      className="rounded-[4px] border border-border-subtle bg-code px-2.5 py-1.5 font-mono text-[0.75rem] text-ink-secondary"
                    >
                      {dir}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex justify-center text-ink-muted" aria-hidden="true">
                <ArrowDown size={18} />
              </div>

              <div className="rounded-md border border-accent-border bg-accent-subtle p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <ArrowsClockwise size={16} className="shrink-0 text-accent-text" aria-hidden="true" />
                  <ShieldCheck size={16} className="shrink-0 text-accent-text" aria-hidden="true" />
                  <span className="text-[0.84375rem] font-semibold text-ink-primary">
                    Rust File Watcher (notify) + Read-Only Guard
                  </span>
                </div>
                <p className="mt-1.5 text-[0.8125rem] leading-[1.5] text-ink-secondary">
                  Mendeteksi perubahan file secara real-time tanpa hak tulis ke folder skill sumber.
                </p>
              </div>

              <div className="flex justify-center text-ink-muted" aria-hidden="true">
                <ArrowDown size={18} />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-md border border-border-default bg-surface p-4">
                  <div className="flex items-center gap-2">
                    <img
                      src="./logo.png"
                      alt=""
                      width={20}
                      height={20}
                      className="h-5 w-5 rounded-[3px] object-contain"
                    />
                    <span className="font-heading text-[0.9375rem] font-semibold uppercase tracking-[0.02em] text-ink-primary">
                      AGY Skill Vault (Tauri v2)
                    </span>
                  </div>
                  <p className="mt-1.5 text-[0.8125rem] leading-[1.5] text-ink-secondary">
                    Katalog pack, pencarian Ctrl+K, reader SKILL.md, dan pantauan pemakaian lokal.
                  </p>
                </div>

                <div className="rounded-md border border-dashed border-border-control bg-code p-4">
                  <div className="flex items-center gap-2 text-[0.78125rem] font-semibold text-ink-primary">
                    <Database size={15} className="shrink-0 text-info" aria-hidden="true" />
                    <span>Kurasi Terpisah</span>
                  </div>
                  <code className="mt-2 block break-words font-mono text-[0.7rem] leading-[1.5] text-ink-secondary">
                    %APPDATA%\<wbr />agy-skill-vault\<wbr />curation.json
                  </code>
                  <p className="mt-1.5 text-[0.75rem] leading-[1.45] text-ink-muted">
                    Pin, tag, catatan pribadi, dan riwayat buka.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="min-w-0 divide-y divide-border-subtle border-y border-border-subtle">
            {EDITORIAL_ROWS.map((row) => (
              <article key={row.num} className="flex gap-4 py-5 first:pt-5 last:pb-5 sm:gap-5">
                <span className="mt-0.5 shrink-0 font-mono text-[0.8125rem] font-medium text-accent-text tabular-nums">
                  {row.num}
                </span>
                <div className="min-w-0">
                  <h3 className="text-[1rem] font-semibold text-ink-primary">{row.title}</h3>
                  <p className="mt-1.5 text-[0.875rem] leading-[1.6] text-ink-secondary">
                    {row.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
