import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle,
  Info,
  Warning,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import type { ToastItem, ToastTone } from '@/components/shell/types';
import { cn } from '@/lib/utils';

export interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const TONE_STYLES: Record<
  ToastTone,
  { border: string; iconColor: string; Icon: typeof Info }
> = {
  success: {
    border: 'border-[var(--accent-border)]',
    iconColor: 'text-[var(--accent-text)]',
    Icon: CheckCircle,
  },
  info: {
    border: 'border-[var(--border-control)]',
    iconColor: 'text-[var(--status-info-text)]',
    Icon: Info,
  },
  warn: {
    border: 'border-[var(--status-warn-border)]',
    iconColor: 'text-[var(--status-warn-text)]',
    Icon: Warning,
  },
  error: {
    border: 'border-[var(--status-err-border)]',
    iconColor: 'text-[var(--status-err-text)]',
    Icon: WarningCircle,
  },
};

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-10 right-4 z-[var(--z-toast)] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const style = TONE_STYLES[toast.tone];
          const Icon = style.Icon;
          return (
            <motion.div
              key={toast.id}
              role={toast.tone === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'pointer-events-auto flex items-start gap-2.5 rounded-[var(--radius-lg)] border bg-[var(--bg-elevated)] px-3 py-2.5 text-[0.8125rem] text-[var(--text-primary)] shadow-[var(--shadow-popover)]',
                style.border
              )}
            >
              <Icon
                size={16}
                weight="regular"
                aria-hidden="true"
                className={cn('mt-0.5 shrink-0', style.iconColor)}
              />
              <span className="min-w-0 flex-1 leading-[1.4]">{toast.message}</span>
              <button
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() => onDismiss(toast.id)}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              >
                <X size={14} weight="regular" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
