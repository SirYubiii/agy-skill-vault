import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Subtle 1px border highlight accent color (kept strictly flat with zero glow). */
  borderColor?: string;
}

/**
 * Restrained React Bits inspired border-follow highlight card.
 * Uses a 1px masked hairline overlay that follows pointer position with zero neon glow,
 * zero surface gradient wash, and automatic suppression under prefers-reduced-motion.
 */
const SpotlightCard = React.forwardRef<HTMLDivElement, SpotlightCardProps>(
  ({ className, borderColor = 'rgba(124, 140, 164, 0.55)', children, onPointerMove, onPointerLeave, ...props }, ref) => {
    const [coords, setCoords] = React.useState<{ x: number; y: number; active: boolean }>({
      x: 0,
      y: 0,
      active: false,
    });
    const reducedMotionRef = React.useRef(false);

    React.useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotionRef.current = mq.matches;
      const handleChange = (e: MediaQueryListEvent) => {
        reducedMotionRef.current = e.matches;
        if (e.matches) {
          setCoords((prev) => (prev.active ? { ...prev, active: false } : prev));
        }
      };
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }, []);

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      onPointerMove?.(e);
      if (reducedMotionRef.current || e.pointerType !== 'mouse') return;
      const rect = e.currentTarget.getBoundingClientRect();
      setCoords({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      });
    };

    const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
      onPointerLeave?.(e);
      setCoords((prev) => (prev.active ? { ...prev, active: false } : prev));
    };

    return (
      <div
        ref={ref}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={cn(
          'relative rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors duration-[var(--duration-fast)] hover:border-[var(--border-default)] hover:bg-[var(--bg-surface-hover)]',
          className
        )}
        {...props}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px rounded-[var(--radius-lg)] transition-opacity duration-[var(--duration-fast)]"
          style={{
            opacity: coords.active ? 1 : 0,
            padding: '1px',
            background: `radial-gradient(180px circle at ${coords.x}px ${coords.y}px, ${borderColor}, transparent 70%)`,
            WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }}
        />
        {children}
      </div>
    );
  }
);
SpotlightCard.displayName = 'SpotlightCard';

export { SpotlightCard };
