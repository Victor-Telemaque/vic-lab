/**
 * Remap continuous reel progress into hold + morph windows.
 * Within each chapter unit [i, i+1]:
 * - [0, hold]: settled on chapter i (morph = 0)
 * - (hold, 1-hold): active displacement morph
 * - [1-hold, 1]: settled on chapter i+1 (morph = 1)
 */
/** Wider holds so snapped views feel planted before the next morph. */
export const CHAPTER_HOLD = 0.2;

export type MorphFrame = {
  from: number;
  to: number;
  /** 0 = only from, 1 = only to */
  morph: number;
  /** True when fully settled on a single chapter */
  isSettled: boolean;
  /** Chapter index considered "active" for copy / nav */
  activeIndex: number;
};

export function resolveMorphFrame(
  progress: number,
  chapterCount: number,
  hold = CHAPTER_HOLD,
): MorphFrame {
  const max = Math.max(0, chapterCount - 1);
  const clamped = Math.min(max, Math.max(0, progress));
  const from = Math.min(max, Math.floor(clamped));
  const to = Math.min(max, from + 1);
  const local = clamped - from;

  if (from === to) {
    return {
      from,
      to,
      morph: 0,
      isSettled: true,
      activeIndex: from,
    };
  }

  if (local <= hold) {
    return {
      from,
      to,
      morph: 0,
      isSettled: true,
      activeIndex: from,
    };
  }

  if (local >= 1 - hold) {
    return {
      from,
      to,
      morph: 1,
      isSettled: true,
      activeIndex: to,
    };
  }

  const morphSpan = 1 - hold * 2;
  const morph = (local - hold) / morphSpan;
  // Near-linear with a soft linger around the peak so the warp reads longer.
  const eased = morph * 0.72 + (morph * morph * (3 - 2 * morph)) * 0.28;

  return {
    from,
    to,
    morph: eased,
    isSettled: false,
    activeIndex: eased < 0.5 ? from : to,
  };
}
