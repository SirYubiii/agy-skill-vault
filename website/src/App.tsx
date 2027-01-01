import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Header } from '@site/components/Header';
import { HeroSection } from '@site/components/HeroSection';
import { ShowcaseSection } from '@site/components/ShowcaseSection';
import { ArchitectureSection } from '@site/components/ArchitectureSection';
import { InstallSection } from '@site/components/InstallSection';
import { Footer } from '@site/components/Footer';
import { useLandingScroll } from '@site/hooks/useLandingScroll';
import { FALLBACK_RELEASE, loadReleaseMetadata, type ReleaseMetadata } from '@site/lib/release';

export default function App() {
  const [release, setRelease] = useState<ReleaseMetadata>(FALLBACK_RELEASE);
  const [loading, setLoading] = useState(true);
  const { scrollToHash } = useLandingScroll();

  useEffect(() => {
    let cancelled = false;
    loadReleaseMetadata()
      .then((meta) => {
        if (!cancelled) setRelease(meta);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-canvas text-ink-primary">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-on-accent"
        >
          Lewati ke konten utama
        </a>
        <Header release={release} onNavigate={scrollToHash} />
        <main id="main-content" className="flex-1">
          <HeroSection release={release} loading={loading} />
          <ShowcaseSection />
          <ArchitectureSection />
          <InstallSection release={release} />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
