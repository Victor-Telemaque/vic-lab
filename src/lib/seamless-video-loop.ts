type SeamlessLoopOptions = {
  /** Seconds trimmed from the end before seeking back (black/outro frames). */
  endPadSec?: number;
  /** Seconds skipped at the start after a manual wrap. */
  startPadSec?: number;
};

/**
 * Avoid native `loop` when the encoded file has a black/gap frame at the
 * seam. Seek just before the end so the decoder never paints that frame.
 */
export function attachSeamlessLoop(
  video: HTMLVideoElement,
  options: SeamlessLoopOptions = {},
): () => void {
  const endPad = options.endPadSec ?? 0.18;
  const startPad = options.startPadSec ?? 0.05;
  let wrapping = false;

  video.loop = false;

  const wrap = () => {
    if (wrapping) return;
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= endPad + startPad) return;

    const threshold = Math.max(startPad + 0.02, duration - endPad);
    if (video.currentTime < threshold) return;

    wrapping = true;
    try {
      video.currentTime = startPad;
    } catch {
      // Ignore seek abort while the media pipeline settles.
    }
    if (video.paused) {
      void video.play().catch(() => undefined);
    }
    // Allow the next wrap after the seek lands past startPad.
    window.setTimeout(() => {
      wrapping = false;
    }, 80);
  };

  const onTimeUpdate = () => wrap();
  const onEnded = () => {
    wrapping = false;
    try {
      video.currentTime = startPad;
    } catch {
      // ignore
    }
    void video.play().catch(() => undefined);
  };

  video.addEventListener("timeupdate", onTimeUpdate);
  video.addEventListener("ended", onEnded);

  return () => {
    video.removeEventListener("timeupdate", onTimeUpdate);
    video.removeEventListener("ended", onEnded);
  };
}
