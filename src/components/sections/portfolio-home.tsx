"use client";

import { useCallback, useEffect, useState } from "react";
import { ChapterReel } from "@/components/chapters/chapter-reel";
import { SiteNavigationProvider } from "@/components/navigation/site-navigation-context";
import { BootSplash } from "@/components/splash/boot-splash";
import styles from "./portfolio-home.module.scss";

type HandoffPhase = "booting" | "revealing" | "live";

export function PortfolioHome() {
  const [phase, setPhase] = useState<HandoffPhase>("booting");
  const [splashMounted, setSplashMounted] = useState(true);
  const [cinemaMounted, setCinemaMounted] = useState(false);
  const [surfaceReady, setSurfaceReady] = useState(false);

  useEffect(() => {
    // Fresh session: always restart from splash → chapter 0, never keep URL position.
    if (window.location.hash) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
    window.scrollTo(0, 0);
  }, []);

  // Mount cinema only when splash starts exiting — avoids dual video+WebGL load.
  const handleExitStart = useCallback(() => {
    setCinemaMounted(true);
  }, []);

  const handleBootComplete = useCallback(() => {
    setPhase("revealing");
    setSplashMounted(false);
  }, []);

  const handleSurfaceReady = useCallback(() => {
    setSurfaceReady(true);
  }, []);

  // Unlock copy only once splash is gone AND the first plate has a frame.
  useEffect(() => {
    if (phase !== "revealing") return;
    if (!surfaceReady) return;

    const timer = window.setTimeout(() => setPhase("live"), 220);
    return () => window.clearTimeout(timer);
  }, [phase, surfaceReady]);

  // Fallback if CDN stalls — still enter live after a beat.
  useEffect(() => {
    if (phase !== "revealing") return;
    const timer = window.setTimeout(() => setPhase("live"), 3200);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const cinemaVisible = phase !== "booting";
  const contentArmed = phase === "live";

  return (
    <SiteNavigationProvider initialPostHero>
      <main className={styles.site}>
        {splashMounted ? (
          <BootSplash
            onExitStart={handleExitStart}
            onComplete={handleBootComplete}
          />
        ) : null}

        {cinemaMounted ? (
          <div
            className={styles.cinemaLayer}
            data-visible={cinemaVisible ? "true" : "false"}
          >
            <ChapterReel
              contentArmed={contentArmed}
              onSurfaceReady={handleSurfaceReady}
            />
          </div>
        ) : null}
      </main>
    </SiteNavigationProvider>
  );
}
