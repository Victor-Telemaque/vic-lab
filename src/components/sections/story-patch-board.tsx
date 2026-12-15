"use client";

import Image from "next/image";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import {
  inspirationalPatches,
  type InspirationalPatch,
} from "@/data/portfolio-content";
import styles from "./story-patch-board.module.scss";

type PlacedPatch = {
  id: string;
  src: string;
  alt: string;
  x: number;
  y: number;
  rotate: number;
};

type Props = {
  active?: boolean;
};

function placementToPoint(
  patch: InspirationalPatch,
  layerWidth: number,
  layerHeight: number,
  stampWidth: number,
): { x: number; y: number } {
  const top = (parseFloat(patch.placement.top) / 100) * layerHeight;
  let x = 0;

  if (patch.placement.left) {
    x = (parseFloat(patch.placement.left) / 100) * layerWidth;
  } else if (patch.placement.right) {
    const right = (parseFloat(patch.placement.right) / 100) * layerWidth;
    x = layerWidth - right - stampWidth;
  }

  return { x, y: top };
}

export function StoryPatchBoard({ active = true }: Props) {
  const intl = useIntl();
  const shouldReduceMotion = useReducedMotion();
  const layerRef = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<PlacedPatch[]>([]);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const sortedPatches = useMemo(
    () =>
      [...inspirationalPatches].sort((a, b) => a.appearOrder - b.appearOrder),
    [],
  );

  const nextIndex = placed.length;
  const allStuck = nextIndex >= sortedPatches.length;

  const clearPatches = useCallback(() => {
    setPlaced([]);
    setActiveDragId(null);
  }, []);

  const stickNext = useCallback(() => {
    if (allStuck) {
      clearPatches();
      return;
    }

    const patch = sortedPatches[nextIndex];
    if (!patch) return;

    const layer = layerRef.current;
    const width = layer?.offsetWidth ?? window.innerWidth;
    const height = layer?.offsetHeight ?? window.innerHeight;
    const stampWidth = Math.min(
      280,
      Math.max(150, width * 0.22),
    );
    const point = placementToPoint(patch, width, height, stampWidth);

    setPlaced((current) => [
      ...current,
      {
        id: patch.id,
        src: patch.src,
        alt: patch.alt,
        x: point.x,
        y: point.y,
        rotate: patch.rotate,
      },
    ]);
  }, [allStuck, clearPatches, nextIndex, sortedPatches]);

  useEffect(() => {
    if (!active) {
      clearPatches();
    }
  }, [active, clearPatches]);

  useEffect(() => {
    if (!activeDragId) {
      delete document.documentElement.dataset.modalOpen;
      return;
    }
    document.documentElement.dataset.modalOpen = "true";
    return () => {
      delete document.documentElement.dataset.modalOpen;
    };
  }, [activeDragId]);

  useEffect(() => {
    if (placed.length === 0) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        clearPatches();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clearPatches, placed.length]);

  const handleDragEnd = useCallback((id: string, info: PanInfo) => {
    setActiveDragId(null);
    setPlaced((current) =>
      current.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              x: entry.x + info.offset.x,
              y: entry.y + info.offset.y,
            }
          : entry,
      ),
    );
  }, []);

  return (
    <div className={styles.root} aria-hidden={!active}>
      <button
        type="button"
        className={styles.cta}
        onClick={stickNext}
        aria-pressed={placed.length > 0}
      >
        <span className={styles.ctaHalftone} aria-hidden />
        <span className={styles.ctaInner}>
          <span className={styles.ctaLabel}>
            {allStuck
              ? intl.formatMessage({ id: "story.patchesClose" })
              : intl.formatMessage({ id: "story.patchesCta" })}
          </span>
          <span className={styles.ctaHint}>
            {allStuck
              ? intl.formatMessage({ id: "story.patchesHintDone" })
              : intl.formatMessage(
                  { id: "story.patchesHintProgress" },
                  { current: nextIndex + 1, total: sortedPatches.length },
                )}
          </span>
        </span>
      </button>

      <div
        ref={layerRef}
        className={styles.layer}
        aria-live="polite"
        aria-label={intl.formatMessage({ id: "story.patchesAria" })}
      >
        <AnimatePresence>
          {placed.map((entry) => (
            <DraggablePatch
              key={entry.id}
              entry={entry}
              isActive={activeDragId === entry.id}
              reduceMotion={Boolean(shouldReduceMotion)}
              onDragStart={() => setActiveDragId(entry.id)}
              onDragEnd={(info) => handleDragEnd(entry.id, info)}
            />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

type DraggablePatchProps = {
  entry: PlacedPatch;
  isActive: boolean;
  reduceMotion: boolean;
  onDragStart: () => void;
  onDragEnd: (info: PanInfo) => void;
};

function DraggablePatch({
  entry,
  isActive,
  reduceMotion,
  onDragStart,
  onDragEnd,
}: DraggablePatchProps) {
  const intl = useIntl();
  const [hasLanded, setHasLanded] = useState(reduceMotion);

  return (
    <motion.div
      className={`${styles.patch} ${isActive ? styles.patchDragging : ""}`}
      style={{ top: 0, left: 0 }}
      initial={
        reduceMotion
          ? false
          : {
              x: entry.x,
              y: entry.y - 72,
              opacity: 0,
              scale: 1.85,
              rotate: entry.rotate - 24,
              filter: "blur(5px)",
            }
      }
      animate={{
        x: entry.x,
        y: entry.y,
        opacity: 1,
        scale: 1,
        rotate: entry.rotate,
        filter: "blur(0px)",
      }}
      exit={{
        opacity: 0,
        scale: 0.75,
        transition: { duration: 0.2 },
      }}
      transition={
        hasLanded
          ? { x: { duration: 0 }, y: { duration: 0 }, rotate: { duration: 0 } }
          : {
              type: "spring",
              stiffness: 420,
              damping: 14,
              mass: 0.8,
            }
      }
      drag
      dragMomentum={false}
      dragElastic={0.08}
      whileDrag={{
        scale: 1.08,
        rotate: entry.rotate + 5,
        zIndex: 40,
      }}
      onDragStart={onDragStart}
      onDragEnd={(_, info) => onDragEnd(info)}
      onAnimationComplete={() => setHasLanded(true)}
      role="group"
      aria-label={`${entry.alt}. ${intl.formatMessage({ id: "patches.dragHint" })}`}
    >
      <span className={styles.patchImpact} aria-hidden />
      <span className={styles.patchPop} aria-hidden />
      <Image
        src={entry.src}
        alt=""
        width={640}
        height={640}
        sizes="(max-width: 520px) 160px, (max-width: 900px) 220px, 280px"
        className={styles.patchImage}
        draggable={false}
      />
    </motion.div>
  );
}
