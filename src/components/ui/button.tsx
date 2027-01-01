import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] text-[0.8125rem] font-medium leading-none transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] disabled:pointer-events-none disabled:opacity-55',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--accent)] text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] border border-transparent font-semibold',
        secondary:
          'bg-[var(--bg-active)] text-[var(--text-primary)] hover:bg-[#2E3F5C] border border-[var(--border-default)]',
        outline:
          'bg-transparent text-[var(--text-primary)] border border-[var(--border-control)] hover:bg-[var(--bg-surface-hover)]',
        ghost:
          'bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]',
        danger:
          'bg-[var(--status-err-bg)] text-[var(--status-err-text)] border border-[var(--status-err-border)] hover:bg-[#3A171C]',
      },
      size: {
        sm: 'h-8 px-2.5 text-[0.75rem]',
        md: 'h-9 px-3',
        lg: 'h-10 px-4 text-[0.875rem]',
        icon: 'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'outline',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = 'button', ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
