import { mediaUrl, hasMediaCdn } from "@/lib/media-url";

export const splashVideoSrc = hasMediaCdn()
  ? mediaUrl("splashscreen.mp4")
  : "";

export type BootMetricId =
  | "coreTemp"
  | "hullPressure"
  | "navLock"
  | "powerDraw"
  | "signalGain";

export const bootMetricOrder: BootMetricId[] = [
  "coreTemp",
  "hullPressure",
  "navLock",
  "powerDraw",
  "signalGain",
];

/** Total cinematic boot length before auto-enter */
export const SPLASH_DURATION_MS = 5200;
