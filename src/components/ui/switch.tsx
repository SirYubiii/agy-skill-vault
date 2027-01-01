import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      'peer inline-flex h-5 w-9 shrink-0 items-center rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--bg-inset)] transition-colors duration-[var(--duration-fast)] data-[state=checked]:border-[var(--accent-border)] data-[state=checked]:bg-[var(--accent-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-55',
      className
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      className={cn(
        'pointer-events-none block h-3.5 w-3.5 translate-x-0.5 rounded-[2px] bg-[var(--text-muted)] transition-transform duration-[var(--duration-fast)] data-[state=checked]:translate-x-[17px] data-[state=checked]:bg-[var(--accent)]'
      )}
    />
  </SwitchPrimitive.Root>
));
Switch.displayName = SwitchPrimitive.Root.displayName;

export { Switch };
