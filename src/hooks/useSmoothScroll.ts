import { useEffect, type RefObject } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function useSmoothScroll(
  containerRef: RefObject<HTMLElement | null>,
  contentKey?: string
) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Reset canvas scroll position on route change before motion guard / Lenis setup
    container.scrollTop = 0;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      return;
    }

    const contentEl = container.firstElementChild as HTMLElement | null;
    const lenis = new Lenis({
      wrapper: container,
      content: contentEl ?? container,
      lerp: 0.14,
      duration: 0.55,
      smoothWheel: true,
      gestureOrientation: 'vertical',
    });

    const handleLenisScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on('scroll', handleLenisScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      const reveals = container.querySelectorAll<HTMLElement>('[data-section-reveal]');
      reveals.forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 10,
          duration: 0.3,
          ease: 'power1.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            scroller: container,
            start: 'top 92%',
            once: true,
          },
        });
      });
    }, container);

    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.off('scroll', handleLenisScroll);
      lenis.destroy();
    };
  }, [containerRef, contentKey]);
}
