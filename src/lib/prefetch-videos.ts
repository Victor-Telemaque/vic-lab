const warmed = new Set<string>();

/**
 * Warm CDN/local video URLs so first paint/play is faster.
 * Safe to call multiple times.
 */
export function prefetchVideos(urls: string[]) {
  if (typeof document === "undefined") return;

  for (const url of urls) {
    if (!url || warmed.has(url)) continue;
    warmed.add(url);

    const video = document.createElement("video");
    video.muted = true;
    video.defaultMuted = true;
    video.preload = "auto";
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.src = url;
    // Kick the network without attaching to DOM
    void video.load();
  }
}
