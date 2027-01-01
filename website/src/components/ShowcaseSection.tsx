import { useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ClockCounterClockwise,
  FileText,
  MagnifyingGlass,
  Stack,
} from '@phosphor-icons/react';

interface ShowcaseTab {
  id: string;
  num: string;
  shortLabel: string;
  title: string;
  caption: string;
  windowLabel: string;
  image: string;
  alt: string;
  Icon: typeof Stack;
}

const TABS: ShowcaseTab[] = [
  {
    id: 'beranda',
    num: '01',
    shortLabel: 'Beranda',
    title: 'Beranda & Pantau Skill Jarang Dipakai',
    caption:
      'Satu tampilan untuk memantau skill yang sering dibuka, rekomendasi nyata dari file di disk, serta daftar skill lama yang belum pernah dipakai lagi.',
    windowLabel: 'AGY Skill Vault · Beranda',
    image: './screenshots/beranda.png',
    alt: 'Tangkapan layar Beranda AGY Skill Vault dengan rak pemakaian lokal dan daftar skill jarang dipakai',
    Icon: ClockCounterClockwise,
  },
  {
    id: 'katalog-pack',
    num: '02',
    shortLabel: 'Katalog Pack',
    title: 'Katalog Pack & Kategori',
    caption:
      'Puluhan skill di dalam satu plugin lokal seperti Superpowers, Figma, atau Vercel dikelompokkan rapi sebagai kartu pack yang bisa dibuka per kategori.',
    windowLabel: 'AGY Skill Vault · Katalog Pack',
    image: './screenshots/katalog-pack.png',
    alt: 'Tangkapan layar Katalog Pack AGY Skill Vault dengan kartu pack bertumpuk dan filter kategori',
    Icon: Stack,
  },
  {
    id: 'reader-drawer',
    num: '03',
    shortLabel: 'SKILL.md',
    title: 'Lihat Penjelasan SKILL.md & Catatan',
    caption:
      'Panel baca samping menampilkan ringkasan metadata, markdown lengkap, mode raw read-only, daftar file bundle, serta catatan pribadi yang tersimpan terpisah.',
    windowLabel: 'AGY Skill Vault · Reader Drawer',
    image: './screenshots/reader-drawer.png',
    alt: 'Tangkapan layar panel kanan Reader Drawer menampilkan penjelasan SKILL.md secara lengkap',
    Icon: FileText,
  },
  {
    id: 'command-search',
    num: '04',
    shortLabel: 'Cari Ctrl+K',
    title: 'Pencarian Instan Ctrl+K',
    caption:
      'Temukan skill yang sudah terpasang berdasarkan nama, deskripsi, tag, catatan pribadi, maupun teks di dalam SKILL.md dari satu jendela cepat.',
    windowLabel: 'AGY Skill Vault · Pencarian Ctrl+K',
    image: './screenshots/command-search.png',
    alt: 'Tangkapan layar dialog pencarian cepat Ctrl+K menembus seluruh skill lokal',
    Icon: MagnifyingGlass,
  },
];

export function ShowcaseSection() {
  const [activeId, setActiveId] = useState<string>('katalog-pack');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeTab = TABS.find((t) => t.id === activeId) ?? TABS[1];

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = TABS.findIndex((t) => t.id === activeId);
    let nextIndex = -1;

    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % TABS.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = TABS.length - 1;
    }

    if (nextIndex !== -1) {
      event.preventDefault();
      setActiveId(TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <section id="tampilan" className="border-b border-border-subtle bg-canvas py-16 lg:py-24">
      <div data-reveal className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-[64ch]">
          <p className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.06em] text-accent-text">
            Tampilan Aplikasi
          </p>
          <h2 className="mt-2 font-heading text-[clamp(1.75rem,3vw,2.375rem)] font-semibold uppercase leading-[1.12] tracking-[-0.015em] text-ink-primary">
            Lihat Cara Kerja Manajer Lokal di Desktop
          </h2>
          <p className="mt-3 text-[0.95rem] leading-[1.6] text-ink-secondary">
            Seluruh tangkapan layar berasal langsung dari aplikasi Windows yang membaca skill
            Antigravity lokal pada laptop pengguna.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,38fr)_minmax(0,62fr)] lg:gap-10">
          <div
            role="tablist"
            aria-label="Pilihan tampilan aplikasi AGY Skill Vault"
            onKeyDown={handleKeyDown}
            className="grid grid-cols-2 gap-2 lg:flex lg:flex-col lg:gap-0 lg:overflow-visible lg:divide-y lg:divide-border-subtle lg:border-y lg:border-border-subtle"
          >
            {TABS.map((tab, index) => {
              const isSelected = tab.id === activeId;
              const Icon = tab.Icon;

              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveId(tab.id)}
                  className={`relative flex min-h-[44px] items-center gap-2 rounded-md border px-3 py-2.5 text-left transition-colors lg:w-full lg:items-start lg:gap-3 lg:rounded-none lg:border-0 lg:px-4 lg:py-4 ${
                    isSelected
                      ? 'border-accent-border bg-active text-ink-primary'
                      : 'border-border-default bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink-primary lg:bg-transparent'
                  }`}
                >
                  {isSelected ? (
                    <span
                      aria-hidden="true"
                      className="hidden lg:block lg:absolute lg:inset-y-0 lg:left-0 lg:w-[2px] lg:bg-accent"
                    />
                  ) : null}

                  <span
                    className={`font-mono text-[0.75rem] font-medium tabular-nums lg:mt-0.5 ${
                      isSelected ? 'text-accent-text' : 'text-ink-muted'
                    }`}
                  >
                    {tab.num}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Icon
                        size={15}
                        aria-hidden="true"
                        className={isSelected ? 'shrink-0 text-accent-text' : 'shrink-0 text-ink-muted'}
                      />
                      <span className="text-[0.875rem] font-semibold lg:hidden">
                        {tab.shortLabel}
                      </span>
                      <span className="hidden text-[0.9375rem] font-semibold lg:inline">
                        {tab.title}
                      </span>
                    </div>
                    <p className="mt-1.5 hidden text-[0.84375rem] leading-[1.55] text-ink-secondary lg:block">
                      {tab.caption}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div
            id={`panel-${activeTab.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeTab.id}`}
            tabIndex={0}
            className="min-w-0 rounded-lg border border-border-default bg-sidebar shadow-[var(--shadow-window)]"
          >
            <div className="flex h-10 items-center justify-between gap-3 border-b border-border-subtle bg-inset px-4">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                <span className="truncate font-mono text-[0.75rem] text-ink-secondary">
                  {activeTab.windowLabel}
                </span>
              </div>
              <span className="shrink-0 font-mono text-[0.75rem] text-ink-muted tabular-nums">
                {activeTab.num} / 0{TABS.length}
              </span>
            </div>

            <div className="relative overflow-hidden bg-canvas">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                >
                  <img
                    src={activeTab.image}
                    alt={activeTab.alt}
                    width={1440}
                    height={900}
                    decoding="async"
                    className="block h-auto w-full"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="border-t border-border-subtle bg-surface px-4 py-3 lg:hidden">
              <h3 className="text-[0.9375rem] font-semibold text-ink-primary">{activeTab.title}</h3>
              <p className="mt-1 text-[0.84375rem] leading-[1.55] text-ink-secondary">
                {activeTab.caption}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
