/**
 * Resolve a media path against Cloudflare R2 / CDN when configured.
 * Falls back to a same-origin path for local posters and dev without CDN.
 */
export function mediaUrl(path: string): string {
  const clean = path.replace(/^\//, "");
  const base = process.env.NEXT_PUBLIC_MEDIA_CDN_BASE?.trim().replace(/\/$/, "");

  if (base) {
    return `${base}/${clean}`;
  }

  return `/${clean}`;
}

export function hasMediaCdn(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_MEDIA_CDN_BASE?.trim());
}
