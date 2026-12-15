"use client";

import { useReducedMotion } from "framer-motion";
import { useLenis } from "lenis/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { CinemaChrome } from "@/components/chapters/cinema-chrome";
import { ChapterStage } from "@/components/chapters/chapter-stage";
import { OglMorphPlane } from "@/components/chapters/ogl-morph-plane";
import { useSiteNavigation } from "@/components/navigation/site-navigation-context";
import {
  chapters,
  getChapterIndex,
  isChapterId,
  type ChapterId,
} from "@/data/chapters";
import { resolveMorphFrame } from "@/lib/chapter-progress";
import { ensureGsapPlugins, gsap } from "@/hooks/use-lenis-scrolltrigger";
import styles from "./chapter-reel.module.scss";

type Props = {
  /** When false, chapter copy stays hidden (splash / video handoff). */
  contentArmed?: boolean;
  onSurfaceReady?: () => void;
};

const TRANSITION_DURATION = 2.15;
const WHEEL_THRESHOLD = 18;
const TOUCH_THRESHOLD = 42;
const LAST_INDEX = chapters.length - 1;

export function ChapterReel({
  contentArmed = true,
  onSurfaceReady,
}: Props) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return (
      <ChapterReelStatic
        contentArmed={contentArmed}
        onSurfaceReady={onSurfaceReady}
      />
    );
  }

  return (
    <ChapterReelMotion
      contentArmed={contentArmed}
      onSurfaceReady={onSurfaceReady}
    />
  );
}

function ChapterReelStatic({
  contentArmed = true,
  onSurfaceReady,
}: Props) {
  const intl = useIntl();
  const [activeId, setActiveId] = useState<ChapterId>("signal");
  const { setPostHero, registerChapterScroll } = useSiteNavigation();

  useEffect(() => {
    setPostHero(true);
  }, [setPostHero]);

  useEffect(() => {
    registerChapterScroll((id) => {
      document.getElementById(id)?.scrollIntoView({ behavior: "auto" });
    });
    return () => registerChapterScroll(null);
  }, [registerChapterScroll]);

  useEffect(() => {
    onSurfaceReady?.();
  }, [onSurfaceReady]);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    chapters.forEach((chapter) => {
      const el = document.getElementById(chapter.id);
      if (!el) return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveId(chapter.id);
        },
        { threshold: 0.55 },
      );
      observer.observe(el);
      observers.push(observer);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  return (
    <div className={styles.reel}>
      <div
        className={styles.staticStack}
        aria-label={intl.formatMessage({ id: "chapters.reducedMotionLabel" })}
      >
        {chapters.map((chapter) => (
          <div key={chapter.id} className={styles.staticChapter}>
            {chapter.videoSrc ? (
              <video
                className={styles.staticVideo}
                src={chapter.videoSrc}
                muted
                playsInline
                loop
                autoPlay
                preload="metadata"
              />
            ) : (
              <div className={styles.staticFallback} aria-hidden />
            )}
            <div className={styles.staticOverlay} aria-hidden />
            <div className={styles.staticStage}>
              <ChapterStage
                chapter={chapter}
                isActive
                isAccessible={Boolean(contentArmed)}
              />
            </div>
          </div>
        ))}
      </div>
      <CinemaChrome activeId={activeId} />
    </div>
  );
}

function ChapterReelMotion({
  contentArmed = true,
  onSurfaceReady,
}: Props) {
  const intl = useIntl();
  const lenis = useLenis();
  const pinRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef({ value: 0 });
  const indexRef = useRef(0);
  const animatingRef = useRef(false);
  const touchStartY = useRef<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const { setPostHero, registerChapterScroll } = useSiteNavigation();

  useEffect(() => {
    if (!lenis) return;
    lenis.stop();
    lenis.scrollTo(0, { immediate: true });
  }, [lenis]);

  const morphFrame = useMemo(
    () => resolveMorphFrame(progress, chapters.length),
    [progress],
  );

  const activeId = chapters[activeIndex]?.id ?? "signal";

  const goToIndex = useCallback((nextIndex: number) => {
    if (animatingRef.current) {
      return;
    }

    if (nextIndex < 0 || nextIndex > LAST_INDEX) {
      return;
    }

    document.documentElement.classList.add("cinema-lock");
    animatingRef.current = true;

    const from = progressRef.current.value;
    const target = nextIndex;

    gsap.killTweensOf(progressRef.current);
    gsap.fromTo(
      progressRef.current,
      { value: from },
      {
        value: target,
        duration: TRANSITION_DURATION,
        ease: "power2.inOut",
        onUpdate: () => {
          setProgress(progressRef.current.value);
        },
        onComplete: () => {
          progressRef.current.value = target;
          indexRef.current = target;
          setProgress(target);
          setActiveIndex(target);
          animatingRef.current = false;
        },
      },
    );
  }, []);

  useEffect(() => {
    ensureGsapPlugins();
    setPostHero(true);
    document.documentElement.classList.add("cinema-lock");

    if (window.location.hash) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }

    return () => {
      document.documentElement.classList.remove("cinema-lock");
      gsap.killTweensOf(progressRef.current);
    };
  }, [setPostHero]);

  useEffect(() => {
    registerChapterScroll((id) => {
      if (!isChapterId(id)) return;
      goToIndex(getChapterIndex(id));
    });
    return () => registerChapterScroll(null);
  }, [registerChapterScroll, goToIndex]);

  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      if (document.documentElement.dataset.modalOpen === "true") {
        return;
      }
      if (!contentArmed) {
        event.preventDefault();
        return;
      }

      event.preventDefault();
      if (animatingRef.current) return;
      if (Math.abs(event.deltaY) < WHEEL_THRESHOLD) return;

      if (event.deltaY > 0) {
        goToIndex(indexRef.current + 1);
      } else {
        goToIndex(indexRef.current - 1);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        !contentArmed ||
        document.documentElement.dataset.modalOpen === "true"
      ) {
        return;
      }

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.closest("input, textarea, select, [contenteditable='true']") ||
          target.isContentEditable)
      ) {
        return;
      }

      if (
        event.key === "ArrowDown" ||
        event.key === "PageDown" ||
        event.key === " "
      ) {
        event.preventDefault();
        goToIndex(indexRef.current + 1);
      }
      if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        goToIndex(indexRef.current - 1);
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      touchStartY.current = event.touches[0]?.clientY ?? null;
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (
        !contentArmed ||
        touchStartY.current == null ||
        document.documentElement.dataset.modalOpen === "true"
      ) {
        return;
      }
      const endY = event.changedTouches[0]?.clientY ?? touchStartY.current;
      const delta = touchStartY.current - endY;
      touchStartY.current = null;
      if (Math.abs(delta) < TOUCH_THRESHOLD) return;
      if (delta > 0) goToIndex(indexRef.current + 1);
      else goToIndex(indexRef.current - 1);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [contentArmed, goToIndex]);

  return (
    <div className={styles.reel}>
      <div
        ref={pinRef}
        className={styles.pin}
        aria-label={intl.formatMessage({ id: "chapters.reducedMotionLabel" })}
      >
        <OglMorphPlane
          chapters={chapters}
          progress={progress}
          enabled
          onSurfaceReady={onSurfaceReady}
        />
        <div className={styles.stages}>
          {chapters.map((chapter, index) => {
            let copyOpacity = 0;
            if (morphFrame.isSettled) {
              copyOpacity = index === morphFrame.activeIndex ? 1 : 0;
            } else if (index === morphFrame.from) {
              copyOpacity = Math.max(0, 1 - morphFrame.morph * 2.2);
            } else if (index === morphFrame.to) {
              copyOpacity = Math.max(0, (morphFrame.morph - 0.55) * 2.2);
            }

            const isInteractive =
              contentArmed &&
              morphFrame.isSettled &&
              index === morphFrame.activeIndex;

            return (
              <ChapterStage
                key={chapter.id}
                chapter={chapter}
                isActive={contentArmed && copyOpacity > 0.02}
                isAccessible={isInteractive}
                progressOpacity={contentArmed ? copyOpacity : 0}
                revealKey={`${chapter.id}-${isInteractive ? "on" : "off"}`}
                style={{
                  transform: `translate3d(0, ${(1 - (contentArmed ? copyOpacity : 0)) * 28}px, 0)`,
                  pointerEvents: isInteractive ? "auto" : "none",
                }}
              />
            );
          })}
        </div>
        <p
          className={styles.scrollHint}
          style={{
            opacity:
              contentArmed && activeIndex === 0 && morphFrame.isSettled ? 1 : 0,
          }}
        >
          {intl.formatMessage({ id: "chapters.scrollHint" })}
        </p>
      </div>

      <CinemaChrome activeId={activeId} visible={contentArmed} />
    </div>
  );
}
