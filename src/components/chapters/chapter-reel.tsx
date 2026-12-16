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
import {
  buildWorldTransform,
  transitionStyleForEdge,
} from "@/lib/chapter-transitions";
import {
  ensureGsapPlugins,
  ScrollTrigger,
  useLenisScrollTrigger,
} from "@/hooks/use-lenis-scrolltrigger";
import styles from "./chapter-reel.module.scss";

type Props = {
  /** When false, chapter copy stays hidden (splash / video handoff). */
  contentArmed?: boolean;
  onSurfaceReady?: () => void;
};

/** Scroll distance per chapter edge, in viewport heights. */
const CHAPTER_VH = 1.32;
const LAST_INDEX = chapters.length - 1;
const SNAP_POINTS = LAST_INDEX;

function clampProgress(value: number) {
  return Math.min(LAST_INDEX, Math.max(0, value));
}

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
  const rootRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const stepRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const { setPostHero, registerChapterScroll } = useSiteNavigation();

  useLenisScrollTrigger(true);

  const morphFrame = useMemo(
    () => resolveMorphFrame(progress, chapters.length),
    [progress],
  );

  const transitionStyle = useMemo(
    () => transitionStyleForEdge(morphFrame.from, morphFrame.to),
    [morphFrame.from, morphFrame.to],
  );

  const worldMotion = useMemo(() => {
    if (morphFrame.isSettled) {
      return { peak: 0, dir: 1 as const };
    }
    const peak = Math.sin(morphFrame.morph * Math.PI);
    const dir = morphFrame.to >= morphFrame.from ? 1 : -1;
    return { peak, dir };
  }, [morphFrame]);

  const activeId = chapters[activeIndex]?.id ?? "signal";

  const syncFromProgress = useCallback((value: number) => {
    const next = clampProgress(value);
    setProgress(next);
    const frame = resolveMorphFrame(next, chapters.length);
    setActiveIndex(frame.activeIndex);
    if (frame.isSettled) {
      stepRef.current = frame.activeIndex;
    }
  }, []);

  const scrollToIndex = useCallback(
    (nextIndex: number, immediate = false) => {
      if (nextIndex < 0 || nextIndex > LAST_INDEX) return;
      stepRef.current = nextIndex;
      const trigger = triggerRef.current;
      if (!trigger || !lenis) {
        syncFromProgress(nextIndex);
        return;
      }
      const span = trigger.end - trigger.start;
      const target =
        trigger.start + (SNAP_POINTS === 0 ? 0 : (nextIndex / SNAP_POINTS) * span);
      lenis.scrollTo(target, {
        immediate,
        duration: immediate ? 0 : 0.72,
        easing: (t: number) => 1 - Math.pow(1 - t, 3),
      });
    },
    [lenis, syncFromProgress],
  );

  useEffect(() => {
    ensureGsapPlugins();
    setPostHero(true);
    // Real scroll drives the reel — unlock document.
    document.documentElement.classList.remove("cinema-lock");

    return () => {
      triggerRef.current?.kill();
      triggerRef.current = null;
    };
  }, [setPostHero]);

  useEffect(() => {
    const root = rootRef.current;
    const pin = pinRef.current;
    if (!root || !pin) return;

    ensureGsapPlugins();
    triggerRef.current?.kill();

    const trigger = ScrollTrigger.create({
      id: "chapter-reel",
      trigger: root,
      start: "top top",
      end: () => `+=${Math.round(window.innerHeight * CHAPTER_VH * SNAP_POINTS)}`,
      pin,
      pinSpacing: true,
      // Slightly tighter scrub — transitions read faster without feeling stiff.
      scrub: 0.22,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      snap: {
        // One neighboring chapter max — no flying through the reel.
        snapTo: (value) => {
          if (SNAP_POINTS <= 0) return 0;
          const raw = Math.round(value * SNAP_POINTS);
          const from = stepRef.current;
          const next = Math.max(from - 1, Math.min(from + 1, raw));
          stepRef.current = next;
          return next / SNAP_POINTS;
        },
        duration: { min: 0.28, max: 0.55 },
        delay: 0.06,
        ease: "power2.inOut",
        inertia: false,
        onComplete: () => {
          const locked = clampProgress(stepRef.current);
          stepRef.current = locked;
          syncFromProgress(locked);
        },
      },
      onUpdate: (self) => {
        syncFromProgress(self.progress * SNAP_POINTS);
      },
    });

    triggerRef.current = trigger;
    ScrollTrigger.refresh();

    return () => {
      trigger.kill();
      if (triggerRef.current === trigger) {
        triggerRef.current = null;
      }
    };
  }, [syncFromProgress]);

  useEffect(() => {
    if (!lenis) return;

    const previousWheel = lenis.options.wheelMultiplier;
    const previousTouch = lenis.options.touchMultiplier;

    const syncLenisState = () => {
      const modalOpen = document.documentElement.dataset.modalOpen === "true";
      if (!contentArmed || modalOpen) {
        lenis.stop();
        return;
      }
      document.documentElement.classList.remove("cinema-lock");
      // Calmer wheel so snap can catch each plate.
      lenis.options.wheelMultiplier = 0.42;
      lenis.options.touchMultiplier = 0.75;
      lenis.start();
    };

    syncLenisState();

    if (contentArmed) {
      window.requestAnimationFrame(() => {
        lenis.scrollTo(0, { immediate: true });
        stepRef.current = 0;
        ScrollTrigger.refresh();
        syncFromProgress(0);
      });
    }

    const observer = new MutationObserver(syncLenisState);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-modal-open"],
    });

    return () => {
      observer.disconnect();
      lenis.options.wheelMultiplier = previousWheel;
      lenis.options.touchMultiplier = previousTouch;
    };
  }, [contentArmed, lenis, syncFromProgress]);

  useEffect(() => {
    registerChapterScroll((id) => {
      if (!isChapterId(id)) return;
      scrollToIndex(getChapterIndex(id));
    });
    return () => registerChapterScroll(null);
  }, [registerChapterScroll, scrollToIndex]);

  useEffect(() => {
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

      const base = Math.round(progress);
      if (
        event.key === "ArrowDown" ||
        event.key === "PageDown" ||
        event.key === " "
      ) {
        event.preventDefault();
        scrollToIndex(base + 1);
      }
      if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        scrollToIndex(base - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [contentArmed, progress, scrollToIndex]);

  const { peak, dir } = worldMotion;
  const worldStyle = {
    transform: buildWorldTransform(transitionStyle, peak, dir),
  };

  return (
    <div ref={rootRef} className={styles.reel}>
      <div
        ref={pinRef}
        className={styles.pin}
        aria-label={intl.formatMessage({ id: "chapters.reducedMotionLabel" })}
      >
        <div className={styles.world} style={worldStyle}>
          <OglMorphPlane
            chapters={chapters}
            progress={progress}
            transitionMode={transitionStyle.mode}
            enabled
            onSurfaceReady={onSurfaceReady}
          />
          <div className={styles.stages}>
            {chapters.map((chapter, index) => {
              let copyOpacity = 0;
              if (morphFrame.isSettled) {
                copyOpacity = index === morphFrame.activeIndex ? 1 : 0;
              } else if (index === morphFrame.from) {
                copyOpacity = Math.max(0, 1 - morphFrame.morph * 2.8);
              } else if (index === morphFrame.to) {
                copyOpacity = Math.max(0, (morphFrame.morph - 0.88) * 8.5);
              }

              const isInteractive =
                contentArmed &&
                morphFrame.isSettled &&
                index === morphFrame.activeIndex;

              const depth =
                (1 - (contentArmed ? copyOpacity : 0)) * 28 +
                peak * transitionStyle.copyY;

              return (
                <ChapterStage
                  key={chapter.id}
                  chapter={chapter}
                  isActive={contentArmed && copyOpacity > 0.02}
                  isAccessible={isInteractive}
                  progressOpacity={contentArmed ? copyOpacity : 0}
                  revealKey={`${chapter.id}-${isInteractive ? "on" : "off"}`}
                  style={{
                    transform: `translate3d(${dir * transitionStyle.copyX * peak}px, ${depth}px, 0)`,
                    pointerEvents: isInteractive ? "auto" : "none",
                  }}
                />
              );
            })}
          </div>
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

      <CinemaChrome
        activeId={activeId}
        progress={progress}
        visible={contentArmed}
        onSelectChapter={scrollToIndex}
      />
    </div>
  );
}
