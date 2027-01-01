import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowSquareOut, DownloadSimple, List, X } from '@phosphor-icons/react';
import { REPO_URL, type ReleaseMetadata } from '@site/lib/release';

interface HeaderProps {
  release: ReleaseMetadata;
  onNavigate: (hash: string) => void;
}

const NAV_LINKS = [
  { label: 'Tampilan', href: '#tampilan' },
  { label: 'Arsitektur', href: '#arsitektur' },
  { label: 'Instalasi', href: '#instalasi' },
];

export function Header({ release, onNavigate }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavClick = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href.startsWith('#')) {
      event.preventDefault();
      setMenuOpen(false);
      onNavigate(href);
    }
  };

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-border-subtle bg-sidebar md:h-16">
      <div className="mx-auto flex h-full w-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          onClick={(e) => handleNavClick(e, '#top')}
          className="inline-flex min-h-[44px] items-center gap-2.5 rounded-md pr-2 text-ink-primary transition-opacity hover:opacity-90"
        >
          <img
            src="./logo.png"
            alt=""
            width={30}
            height={30}
            className="h-[30px] w-[30px] shrink-0 rounded-[4px] object-contain"
          />
          <span className="font-heading text-[1.0625rem] font-semibold tracking-[0.02em] text-ink-primary sm:text-[1.125rem]">
            AGY SKILL VAULT
          </span>
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              className="inline-flex min-h-[40px] items-center rounded-md px-3 text-[0.875rem] font-medium text-ink-secondary transition-colors hover:bg-surface hover:text-ink-primary"
            >
              {item.label}
            </a>
          ))}
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 text-[0.875rem] font-medium text-ink-secondary transition-colors hover:bg-surface hover:text-ink-primary"
          >
            <span>GitHub</span>
            <ArrowSquareOut size={14} aria-hidden="true" />
          </a>
          <a
            href={release.downloadUrl}
            rel="noreferrer"
            className="ml-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-accent px-3.5 text-[0.8125rem] font-semibold text-ink-on-accent transition-colors hover:bg-accent-hover"
          >
            <DownloadSimple size={15} aria-hidden="true" />
            <span>Unduh</span>
          </a>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <a
            href={release.downloadUrl}
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-accent px-3 text-[0.8125rem] font-semibold text-ink-on-accent transition-colors hover:bg-accent-hover"
          >
            <DownloadSimple size={15} aria-hidden="true" />
            <span>Unduh</span>
          </a>

          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                aria-label="Buka menu navigasi"
                aria-expanded={menuOpen}
                className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-md border border-border-control bg-inset text-ink-primary transition-colors hover:bg-surface"
              >
                <List size={20} aria-hidden="true" />
              </button>
            </Dialog.Trigger>

            <AnimatePresence>
              {menuOpen ? (
                <Dialog.Portal forceMount>
                  <Dialog.Overlay asChild>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className="fixed inset-0 z-40 bg-[var(--bg-scrim)] md:hidden"
                    />
                  </Dialog.Overlay>
                  <Dialog.Content asChild aria-describedby={undefined}>
                    <motion.div
                      initial={{ x: '100%' }}
                      animate={{ x: 0 }}
                      exit={{ x: '100%' }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="fixed inset-y-0 right-0 z-50 flex w-[min(320px,88vw)] flex-col border-l border-border-default bg-elevated p-4 shadow-[var(--shadow-drawer)] md:hidden"
                    >
                      <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                        <Dialog.Title className="font-heading text-[1rem] font-semibold tracking-[0.02em] text-ink-primary">
                          MENU NAVIGASI
                        </Dialog.Title>
                        <Dialog.Close asChild>
                          <button
                            type="button"
                            aria-label="Tutup menu navigasi"
                            className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-md border border-border-control text-ink-primary transition-colors hover:bg-surface-hover"
                          >
                            <X size={18} aria-hidden="true" />
                          </button>
                        </Dialog.Close>
                      </div>

                      <nav className="mt-4 flex flex-col gap-1.5" aria-label="Navigasi seluler">
                        {NAV_LINKS.map((item) => (
                          <a
                            key={item.href}
                            href={item.href}
                            onClick={(e) => handleNavClick(e, item.href)}
                            className="flex min-h-[44px] items-center rounded-md px-3 text-[0.9375rem] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary"
                          >
                            {item.label}
                          </a>
                        ))}
                        <a
                          href={REPO_URL}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => setMenuOpen(false)}
                          className="flex min-h-[44px] items-center justify-between rounded-md px-3 text-[0.9375rem] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary"
                        >
                          <span>GitHub</span>
                          <ArrowSquareOut size={16} aria-hidden="true" />
                        </a>
                      </nav>

                      <div className="mt-auto border-t border-border-subtle pt-4">
                        <a
                          href={release.downloadUrl}
                          rel="noreferrer"
                          onClick={() => setMenuOpen(false)}
                          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-accent px-4 text-[0.875rem] font-semibold text-ink-on-accent transition-colors hover:bg-accent-hover"
                        >
                          <DownloadSimple size={17} aria-hidden="true" />
                          <span>Unduh Installer Windows (.exe)</span>
                        </a>
                        <p className="mt-2 text-center font-mono text-[0.75rem] text-ink-muted tabular-nums">
                          {release.tag} · Windows x64
                        </p>
                      </div>
                    </motion.div>
                  </Dialog.Content>
                </Dialog.Portal>
              ) : null}
            </AnimatePresence>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
