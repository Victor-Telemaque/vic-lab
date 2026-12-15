"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useScrollToSection } from "@/hooks/use-scroll-to-section";

type ChapterScrollHandler = ((sectionId: string) => void) | null;

type SiteNavigationContextValue = {
  navigateToSection: (sectionId: string) => void;
  registerChapterScroll: (handler: ChapterScrollHandler) => void;
  /** @deprecated Hero gate removed — no-op kept for transitional callers */
  registerHeroExit: (playExit: (() => void) | null) => void;
  /** @deprecated Hero gate removed — no-op kept for transitional callers */
  setHeroGated: (gated: boolean) => void;
  isPostHero: boolean;
  setPostHero: (value: boolean) => void;
};

const SiteNavigationContext = createContext<SiteNavigationContextValue | null>(
  null,
);

type ProviderProps = {
  children: ReactNode;
  initialPostHero?: boolean;
};

export function SiteNavigationProvider({
  children,
  initialPostHero = true,
}: ProviderProps) {
  const scrollToSection = useScrollToSection();
  const chapterScrollRef = useRef<ChapterScrollHandler>(null);
  const [isPostHero, setPostHero] = useState(initialPostHero);

  const registerChapterScroll = useCallback((handler: ChapterScrollHandler) => {
    chapterScrollRef.current = handler;
  }, []);

  const registerHeroExit = useCallback((_playExit: (() => void) | null) => {
    // Legacy no-op: chapter reel replaced the hero exit gate.
  }, []);

  const setHeroGated = useCallback((_gated: boolean) => {
    // Legacy no-op.
  }, []);

  const navigateToSection = useCallback(
    (sectionId: string) => {
      if (chapterScrollRef.current) {
        chapterScrollRef.current(sectionId);
        return;
      }
      scrollToSection(sectionId);
    },
    [scrollToSection],
  );

  return (
    <SiteNavigationContext.Provider
      value={{
        navigateToSection,
        registerChapterScroll,
        registerHeroExit,
        setHeroGated,
        isPostHero,
        setPostHero,
      }}
    >
      {children}
    </SiteNavigationContext.Provider>
  );
}

export function useSiteNavigation() {
  const context = useContext(SiteNavigationContext);
  if (!context) {
    throw new Error(
      "useSiteNavigation must be used within SiteNavigationProvider",
    );
  }
  return context;
}
