import { ISSUES_URL, RELEASES_PAGE_URL, REPO_URL } from '@site/lib/release';

export function Footer() {
  return (
    <footer className="bg-sidebar py-6">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5 text-[0.8125rem] text-ink-secondary">
          <img
            src="./logo.png"
            alt=""
            width={22}
            height={22}
            className="h-[22px] w-[22px] rounded-[3px] object-contain"
          />
          <span>AGY Skill Vault oleh SirYubiii</span>
        </div>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.8125rem]" aria-label="Tautan footer">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="text-ink-secondary transition-colors hover:text-ink-primary"
          >
            Kode Sumber
          </a>
          <a
            href={RELEASES_PAGE_URL}
            target="_blank"
            rel="noreferrer"
            className="text-ink-secondary transition-colors hover:text-ink-primary"
          >
            GitHub Releases
          </a>
          <a
            href={ISSUES_URL}
            target="_blank"
            rel="noreferrer"
            className="text-ink-secondary transition-colors hover:text-ink-primary"
          >
            Laporkan Masalah
          </a>
        </nav>
      </div>
    </footer>
  );
}
