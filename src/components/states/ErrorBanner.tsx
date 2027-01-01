import { ArrowsClockwise, WarningCircle } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';

export interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorBanner({
  title = 'Terjadi kendala saat memuat data',
  message,
  onRetry,
  retryLabel = 'Coba Lagi',
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex w-full flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--status-err-border)] bg-[var(--status-err-bg)] p-4 sm:flex-row sm:items-start sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <WarningCircle
          size={20}
          weight="regular"
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-[var(--status-err-text)]"
        />
        <div className="min-w-0 space-y-1">
          <h3 className="text-[0.875rem] font-semibold text-[var(--status-err-text)]">
            {title}
          </h3>
          <p className="text-[0.8125rem] leading-[1.5] text-[var(--text-primary)]">{message}</p>
        </div>
      </div>

      {onRetry && (
        <Button
          variant="danger"
          size="sm"
          onClick={onRetry}
          className="shrink-0 self-start"
        >
          <ArrowsClockwise size={14} weight="regular" aria-hidden="true" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
