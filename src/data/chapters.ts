import { mediaUrl } from "@/lib/media-url";

export const chapterIds = [
  "signal",
  "story",
  "projects",
  "delivery",
  "impact",
  "contact",
] as const;

export type ChapterId = (typeof chapterIds)[number];

export type ChapterOverlay = "dark" | "soft" | "warm";

export type ChapterDefinition = {
  id: ChapterId;
  /** Local lightweight poster (git). */
  posterSrc: string;
  /** CDN (or local fallback) loop — muted, no audio. */
  videoSrc: string;
  overlay: ChapterOverlay;
  navLabelKey: string;
  labelKey: string;
  titleKey: string;
  hookKey?: string;
  bodyKey?: string;
  bodySecondaryKey?: string;
  /** Optional tertiary line (story / about). */
  bodyTertiaryKey?: string;
};

/**
 * R2 object keys at bucket root (public r2.dev URL).
 * Local fallbacks reuse existing public assets when CDN is unset.
 */
const chapterCdnVideo: Record<ChapterId, string> = {
  signal: "creativity.mp4",
  story: "gamification.mp4",
  projects: "development.mp4",
  delivery: "pipeline.mp4",
  impact: "fast.mp4",
  contact: "connectivity.mp4",
};

const localVideoFallback: Partial<Record<ChapterId, string>> = {
  signal: "/assets/vidéo/7504970-uhd_3840_2160_30fps (1).mp4",
  delivery: "/assets/vidéo/7504970-uhd_3840_2160_30fps (1).mp4",
  impact: "/assets/vidéo/14482700_3840_2160_25fps.mp4",
};

function chapterVideoSrc(id: ChapterId): string {
  if (process.env.NEXT_PUBLIC_MEDIA_CDN_BASE?.trim()) {
    return mediaUrl(chapterCdnVideo[id]);
  }
  return localVideoFallback[id] ?? "";
}

export const chapters: ChapterDefinition[] = [
  {
    id: "signal",
    posterSrc: "/assets/story/peaceful-train.jpg",
    videoSrc: chapterVideoSrc("signal"),
    overlay: "dark",
    navLabelKey: "nav.chapters.signal",
    labelKey: "hero.kicker",
    titleKey: "hero.title",
    hookKey: "hero.lead",
  },
  {
    id: "story",
    posterSrc: "/assets/story/peaceful-train.jpg",
    videoSrc: chapterVideoSrc("story"),
    overlay: "warm",
    navLabelKey: "nav.chapters.story",
    labelKey: "story.label",
    titleKey: "about.title",
    hookKey: "about.hook",
    bodyKey: "story.text",
    bodySecondaryKey: "story.textSecondary",
    bodyTertiaryKey: "about.description",
  },
  {
    id: "projects",
    posterSrc: "/assets/story/peaceful-train.jpg",
    videoSrc: chapterVideoSrc("projects"),
    overlay: "soft",
    navLabelKey: "nav.chapters.projects",
    labelKey: "projects.label",
    titleKey: "projects.title",
    hookKey: "projects.hook",
    bodyKey: "projects.main",
  },
  {
    id: "delivery",
    posterSrc: "/assets/story/peaceful-train.jpg",
    videoSrc: chapterVideoSrc("delivery"),
    overlay: "dark",
    navLabelKey: "nav.chapters.delivery",
    labelKey: "delivery.label",
    titleKey: "delivery.title",
    hookKey: "delivery.hook",
    bodyKey: "delivery.main",
    bodySecondaryKey: "delivery.mainSecondary",
  },
  {
    id: "impact",
    posterSrc: "/assets/story/peaceful-train.jpg",
    videoSrc: chapterVideoSrc("impact"),
    overlay: "dark",
    navLabelKey: "nav.chapters.impact",
    labelKey: "why.label",
    titleKey: "why.title",
    hookKey: "why.hook",
    bodyKey: "why.main",
    bodySecondaryKey: "why.mainSecondary",
  },
  {
    id: "contact",
    posterSrc: "/assets/story/peaceful-train.jpg",
    videoSrc: chapterVideoSrc("contact"),
    overlay: "soft",
    navLabelKey: "nav.chapters.contact",
    labelKey: "contact.label",
    titleKey: "contact.title",
    hookKey: "contact.hook",
    bodyKey: "contact.description",
  },
];

export function getChapterIndex(id: ChapterId): number {
  return chapters.findIndex((chapter) => chapter.id === id);
}

export function isChapterId(value: string): value is ChapterId {
  return chapterIds.includes(value as ChapterId);
}

/** Scroll distance multiplier per chapter transition (viewport heights). */
export const CHAPTER_SCROLL_VH = 1.45;
