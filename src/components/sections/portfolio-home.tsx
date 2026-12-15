'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChapterReel } from '@/components/chapters/chapter-reel';
import { SiteNavigationProvider } from '@/components/navigation/site-navigation-context';
import { SiteFooter } from '@/components/sections/site-footer';
import { BootSplash } from '@/components/splash/boot-splash';
import { partnerProjects } from '@/data/portfolio-content';
import styles from './portfolio-home.module.scss';

type Props = {
  projectsIndex?: React.ReactNode;
};

export function PortfolioHome({ projectsIndex }: Props) {
  const [bootDone, setBootDone] = useState(false);

  useEffect(() => {
    // Fresh session: always restart from splash → chapter 0, never keep URL position.
    if (window.location.hash) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`,
      );
    }
    window.scrollTo(0, 0);
  }, []);

  const handleBootComplete = useCallback(() => {
    setBootDone(true);
  }, []);

  return (
    <SiteNavigationProvider initialPostHero>
      <main className={styles.site}>
        {!bootDone ? <BootSplash onComplete={handleBootComplete} /> : null}
        {bootDone ? (
          <>
            <ChapterReel projectsIndex={projectsIndex} />
            <div className={styles.cinemaFooter}>
              <SiteFooter partners={partnerProjects} />
            </div>
          </>
        ) : null}
      </main>
    </SiteNavigationProvider>
  );
}
