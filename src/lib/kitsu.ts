import type { KitsuEnrichment, KitsuEpisode, KitsuStreamingLink } from '@/types/anilist';

const KITSU_BASE = 'https://kitsu.io/api/edge';
const KITSU_HEADERS = {
  Accept: 'application/vnd.api+json',
};

interface KitsuResource {
  id: string;
  type: string;
  attributes: Record<string, unknown>;
  relationships?: Record<string, { data?: { id: string; type: string } | null }>;
}

interface KitsuResponse {
  data?: KitsuResource[];
  included?: KitsuResource[];
}

function inferSiteNameFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
    if (host.includes('crunchyroll')) return 'Crunchyroll';
    if (host.includes('netflix')) return 'Netflix';
    if (host.includes('hulu')) return 'Hulu';
    if (host.includes('amazon') || host.includes('primevideo')) return 'Amazon Prime Video';
    if (host.includes('hidive')) return 'HIDIVE';
    if (host.includes('tubi')) return 'Tubi (Gratis)';
    if (host.includes('retrocrush')) return 'RetroCrush (Gratis)';
    if (host.includes('youtube') || host.includes('youtu.be')) return 'YouTube';
    if (host.includes('bilibili')) return 'Bstation (Bilibili)';
    if (host.includes('disney')) return 'Disney+';
    if (host.includes('iq.com')) return 'iQIYI';
    if (host.includes('wetv')) return 'WeTV';
    if (host.includes('funimation')) return 'Funimation';
    return host.split('.')[0].toUpperCase();
  } catch {
    return 'Platform Resmi';
  }
}

async function resolveKitsuAnimeId(
  malId: number | null,
  fallbackTitle: string,
  signal?: AbortSignal
): Promise<string | null> {
  if (malId) {
    try {
      const mappingUrl = `${KITSU_BASE}/mappings?filter[externalSite]=myanimelist/anime&filter[externalId]=${malId}&include=item`;
      const res = await fetch(mappingUrl, { headers: KITSU_HEADERS, signal });
      if (res.ok) {
        const json = (await res.json()) as KitsuResponse;
        const kitsuId = json.data?.[0]?.relationships?.item?.data?.id;
        if (kitsuId) return kitsuId;
      }
    } catch {
      // Fall through to title lookup
    }
  }

  if (!fallbackTitle.trim()) return null;
  try {
    const searchUrl = `${KITSU_BASE}/anime?filter[text]=${encodeURIComponent(fallbackTitle)}&page[limit]=1`;
    const res = await fetch(searchUrl, { headers: KITSU_HEADERS, signal });
    if (!res.ok) return null;
    const json = (await res.json()) as KitsuResponse;
    return json.data?.[0]?.id ?? null;
  } catch {
    return null;
  }
}

export async function fetchKitsuEnrichment(
  malId: number | null,
  fallbackTitle: string,
  signal?: AbortSignal
): Promise<KitsuEnrichment> {
  const empty: KitsuEnrichment = {
    kitsuId: null,
    streamingLinks: [],
    episodes: [],
  };

  const kitsuId = await resolveKitsuAnimeId(malId, fallbackTitle, signal);
  if (!kitsuId) return empty;

  const [linksRes, epsRes] = await Promise.allSettled([
    fetch(`${KITSU_BASE}/anime/${kitsuId}/streaming-links?page[limit]=20`, {
      headers: KITSU_HEADERS,
      signal,
    }).then((r) => (r.ok ? (r.json() as Promise<KitsuResponse>) : { data: [] })),
    fetch(`${KITSU_BASE}/anime/${kitsuId}/episodes?page[limit]=20&sort=number`, {
      headers: KITSU_HEADERS,
      signal,
    }).then((r) => (r.ok ? (r.json() as Promise<KitsuResponse>) : { data: [] })),
  ]);

  const streamingLinks: KitsuStreamingLink[] = [];
  if (linksRes.status === 'fulfilled' && Array.isArray(linksRes.value.data)) {
    for (const item of linksRes.value.data) {
      const url = typeof item.attributes.url === 'string' ? item.attributes.url : '';
      if (!url) continue;
      const subs = Array.isArray(item.attributes.subs)
        ? item.attributes.subs.filter((s): s is string => typeof s === 'string')
        : [];
      const dubs = Array.isArray(item.attributes.dubs)
        ? item.attributes.dubs.filter((d): d is string => typeof d === 'string')
        : [];
      streamingLinks.push({
        id: item.id,
        site: inferSiteNameFromUrl(url),
        url,
        subs,
        dubs,
      });
    }
  }

  const episodes: KitsuEpisode[] = [];
  if (epsRes.status === 'fulfilled' && Array.isArray(epsRes.value.data)) {
    for (const ep of epsRes.value.data) {
      const number = typeof ep.attributes.number === 'number' ? ep.attributes.number : 0;
      if (number <= 0) continue;
      const thumbObj = ep.attributes.thumbnail as { original?: string } | null | undefined;
      episodes.push({
        id: ep.id,
        number,
        title:
          (typeof ep.attributes.canonicalTitle === 'string' && ep.attributes.canonicalTitle) ||
          `Episode ${number}`,
        synopsis: typeof ep.attributes.synopsis === 'string' ? ep.attributes.synopsis : null,
        airdate: typeof ep.attributes.airdate === 'string' ? ep.attributes.airdate : null,
        length: typeof ep.attributes.length === 'number' ? ep.attributes.length : null,
        thumbnail: thumbObj?.original ?? null,
      });
    }
  }

  return {
    kitsuId,
    streamingLinks,
    episodes,
  };
}
