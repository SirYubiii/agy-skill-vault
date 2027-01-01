import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[var(--radius-sm)] border px-1.5 py-0.5 text-[0.75rem] font-medium leading-[1.2] whitespace-nowrap',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--bg-inset)] text-[var(--text-secondary)] border-[var(--border-default)]',
        accent:
          'bg-[var(--accent-subtle)] text-[var(--accent-text)] border-[var(--accent-border)]',
        warn:
          'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] border-[var(--status-warn-border)]',
        err:
          'bg-[var(--status-err-bg)] text-[var(--status-err-text)] border-[var(--status-err-border)]',
        info:
          'bg-[var(--status-info-bg)] text-[var(--status-info-text)] border-[var(--status-info-border)]',
        muted:
          'bg-transparent text-[var(--text-muted)] border-[var(--border-subtle)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
