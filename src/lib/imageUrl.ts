const ALLOWED_CDN_HOSTS = new Set([
  's4.anilist.co',
  'i.ytimg.com',
  'media.kitsu.app',
]);

function isNetlifyHost(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.toLowerCase().endsWith('.netlify.app');
}

export function optimizeImageUrl(
  rawUrl: string | null | undefined,
  width: number,
  quality = 75
): string {
  if (!rawUrl) return '';
  if (!isNetlifyHost()) return rawUrl;

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' || !ALLOWED_CDN_HOSTS.has(parsed.hostname)) {
      return rawUrl;
    }
    return `/.netlify/images?url=${encodeURIComponent(rawUrl)}&w=${width}&q=${quality}`;
  } catch {
    return rawUrl;
  }
}
