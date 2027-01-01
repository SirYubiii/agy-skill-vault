export interface LoadingSkeletonProps {
  message?: string;
}

export function LoadingSkeleton({
  message = 'Memindai 3 direktori skill lokal (custom, plugin, builtin)...',
}: LoadingSkeletonProps) {
  return (
    <div
      className="mx-auto w-full max-w-[1240px] space-y-8"
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      <div className="flex flex-col gap-2">
        <div className="h-7 w-40 animate-pulse rounded-[var(--radius-sm)] bg-[var(--bg-surface)]" />
        <p className="text-[0.8125rem] text-[var(--text-muted)]">{message}</p>
      </div>

      <section className="space-y-3" aria-hidden="true">
        <div className="h-5 w-36 animate-pulse rounded-[var(--radius-sm)] bg-[var(--bg-surface)]" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={`top-${idx}`}
              className="h-[98px] animate-pulse rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
            >
              <div className="h-4 w-2/3 rounded bg-[var(--bg-surface-hover)]" />
              <div className="mt-3 h-3 w-1/2 rounded bg-[var(--bg-active)]" />
              <div className="mt-4 h-3 w-1/3 rounded bg-[var(--bg-active)]" />
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3" aria-hidden="true">
        <div className="h-5 w-44 animate-pulse rounded-[var(--radius-sm)] bg-[var(--bg-surface)]" />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={`mid-${idx}`}
              className="h-[136px] animate-pulse rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-[var(--radius-md)] bg-[var(--bg-active)]" />
                <div className="h-4 w-1/2 rounded bg-[var(--bg-surface-hover)]" />
              </div>
              <div className="mt-3 h-3 w-full rounded bg-[var(--bg-active)]" />
              <div className="mt-2 h-3 w-4/5 rounded bg-[var(--bg-active)]" />
              <div className="mt-5 h-3 w-2/5 rounded bg-[var(--bg-surface-hover)]" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
