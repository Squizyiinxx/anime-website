import type {
  ExternalLink,
  KitsuStreamingLink,
  MediaDetailItem,
} from '@/types/anilist';
import { getPreferredTitle } from './format';

export interface WatchPlatformLink {
  id: string;
  site: string;
  url: string;
  color: string;
  icon: string | null;
  badge: string;
  description: string;
  source: 'AniList' | 'Kitsu' | 'Pencarian Resmi';
  isFreeFriendly: boolean;
  isDirect: boolean;
}

export interface PlayableYouTubeSource {
  id: string;
  listId: string | null;
  videoId: string | null;
  label: string;
  channelHint: string;
  embedUrl: string;
  watchUrl: string;
  kind: 'playlist' | 'video';
  isLikelyRestricted: boolean;
}

export interface YouTubeOEmbedMeta {
  title: string;
  author_name: string;
  author_url: string;
  thumbnail_url: string;
}

export type EpisodeDestination =
  | 'tracker'
  | 'bstation'
  | 'muse-id'
  | 'anione'
  | 'iqiyi'
  | 'netflix'
  | 'crunchyroll';

const STREAMING_PRIORITY: Record<string, number> = {
  'bstation (bilibili)': 1,
  'bilibili tv': 1,
  bilibili: 1,
  youtube: 2,
  netflix: 3,
  crunchyroll: 4,
  iqiyi: 5,
  iq: 5,
  wetv: 6,
  'tubi (gratis)': 7,
  'retrocrush (gratis)': 8,
  'disney+': 9,
  'disney plus': 9,
  'amazon prime video': 10,
  'prime video': 10,
  viu: 11,
  vidio: 12,
  hulu: 13,
  hidive: 14,
  'manga plus': 1,
  viz: 2,
  'shonen jump': 3,
  'k manga': 4,
  webtoon: 5,
  bookwalker: 6,
};

const FREE_FRIENDLY_SITES = new Set([
  'youtube',
  'bstation (bilibili)',
  'bilibili tv',
  'bilibili',
  'iqiyi',
  'iq',
  'wetv',
  'tubi (gratis)',
  'tubi',
  'retrocrush (gratis)',
  'retrocrush',
  'viu',
  'vidio',
  'manga plus',
  'webtoon',
]);

const MANGA_READ_SITES = new Set([
  'manga plus',
  'viz',
  'shonen jump',
  'k manga',
  'webtoon',
  'bookwalker',
  'kodansha',
  'azuki',
  'comikey',
  'j-novel club',
  'yen press',
  'tapas',
  'tappytoon',
]);

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function classifyPlaylistPrefix(listId: string): {
  channelHint: string;
  isLikelyRestricted: boolean;
  priority: number;
} {
  if (listId.startsWith('PLPanbgyTozt')) {
    return { channelHint: 'Muse Indonesia', isLikelyRestricted: false, priority: 1 };
  }
  if (listId.startsWith('PLwLSw1_eDZl') || listId.startsWith('PLMvWCsColKaM')) {
    return { channelHint: 'Muse Asia', isLikelyRestricted: false, priority: 2 };
  }
  if (listId.startsWith('PLxSscENEp7J')) {
    return { channelHint: 'Ani-One Asia', isLikelyRestricted: false, priority: 3 };
  }
  if (listId.startsWith('PLpm1VVK4UL1')) {
    return { channelHint: 'Muse India', isLikelyRestricted: false, priority: 4 };
  }
  if (listId.startsWith('PLDDFkfLheQ9')) {
    return { channelHint: 'Viz Media', isLikelyRestricted: true, priority: 9 };
  }
  return { channelHint: 'YouTube Resmi', isLikelyRestricted: false, priority: 5 };
}

export function extractYouTubeEmbeds(links?: ExternalLink[]): PlayableYouTubeSource[] {
  if (!links?.length) return [];
  const results: (PlayableYouTubeSource & { _priority: number })[] = [];
  const seen = new Set<string>();

  for (const link of links) {
    if (!link.url || !isSafeHttpUrl(link.url)) continue;
    try {
      const parsed = new URL(link.url);
      const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
      if (!host.includes('youtube.com') && host !== 'youtu.be') continue;

      const listId = parsed.searchParams.get('list');
      if (listId && listId.length >= 10 && !seen.has(listId)) {
        seen.add(listId);
        const info = classifyPlaylistPrefix(listId);
        results.push({
          id: `yt-pl-${listId}`,
          listId,
          videoId: null,
          label: info.channelHint,
          channelHint: info.channelHint,
          embedUrl: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}&rel=0`,
          watchUrl: link.url,
          kind: 'playlist',
          isLikelyRestricted: info.isLikelyRestricted,
          _priority: info.priority,
        });
        continue;
      }

      const videoId =
        host === 'youtu.be'
          ? parsed.pathname.slice(1)
          : parsed.searchParams.get('v');
      if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId) && !seen.has(videoId)) {
        seen.add(videoId);
        results.push({
          id: `yt-vid-${videoId}`,
          listId: null,
          videoId,
          label: 'YouTube Resmi',
          channelHint: 'YouTube Resmi',
          embedUrl: `https://www.youtube.com/embed/${videoId}?rel=0`,
          watchUrl: link.url,
          kind: 'video',
          isLikelyRestricted: false,
          _priority: 6,
        });
      }
    } catch {
      // Ignore malformed URLs
    }
  }

  results.sort((a, b) => a._priority - b._priority);
  return results.map((item) => ({
    id: item.id,
    listId: item.listId,
    videoId: item.videoId,
    label: item.label,
    channelHint: item.channelHint,
    embedUrl: item.embedUrl,
    watchUrl: item.watchUrl,
    kind: item.kind,
    isLikelyRestricted: item.isLikelyRestricted,
  }));
}

export function hasPlayableYouTubeLinks(links?: ExternalLink[]): boolean {
  const embeds = extractYouTubeEmbeds(links);
  return embeds.some((src) => !src.isLikelyRestricted);
}

export async function fetchYouTubeOEmbed(
  url: string,
  signal?: AbortSignal
): Promise<YouTubeOEmbedMeta | null> {
  try {
    const endpoint = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`;
    const res = await fetch(endpoint, { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<YouTubeOEmbedMeta>;
    if (!data.title || !data.author_name) return null;
    return {
      title: data.title,
      author_name: data.author_name,
      author_url: data.author_url ?? '',
      thumbnail_url: data.thumbnail_url ?? '',
    };
  } catch {
    return null;
  }
}

export function buildEpisodeActionUrl(
  destination: EpisodeDestination,
  media: MediaDetailItem,
  episodeNumber: number,
  directEpisodeUrl?: string | null
): string | null {
  const title = getPreferredTitle(media.title);
  const encodedTitle = encodeURIComponent(title);
  const encodedEpQuery = encodeURIComponent(`${title} episode ${episodeNumber}`);
  const links = media.externalLinks ?? [];

  if (destination === 'tracker') return null;

  if (destination === 'crunchyroll') {
    if (directEpisodeUrl && isSafeHttpUrl(directEpisodeUrl)) {
      return directEpisodeUrl;
    }
    const cr = links.find((l) => l.site.toLowerCase().includes('crunchyroll') && isSafeHttpUrl(l.url));
    return cr?.url ?? `https://www.crunchyroll.com/search?q=${encodedTitle}`;
  }

  if (destination === 'bstation') {
    const bili = links.find((l) => l.site.toLowerCase().includes('bilibili') && isSafeHttpUrl(l.url));
    return bili?.url ?? `https://www.bilibili.tv/id/search-result?q=${encodedTitle}`;
  }

  if (destination === 'muse-id') {
    return `https://www.youtube.com/@MuseIndonesia/search?query=${encodedEpQuery}`;
  }

  if (destination === 'anione') {
    return `https://www.youtube.com/@AniOneAsia/search?query=${encodedEpQuery}`;
  }

  if (destination === 'iqiyi') {
    const iq = links.find(
      (l) => (l.site.toLowerCase() === 'iq' || l.site.toLowerCase().includes('iqiyi')) && isSafeHttpUrl(l.url)
    );
    return iq?.url ?? `https://www.iq.com/search?query=${encodedTitle}`;
  }

  if (destination === 'netflix') {
    const nf = links.find((l) => l.site.toLowerCase().includes('netflix') && isSafeHttpUrl(l.url));
    return nf?.url ?? `https://www.netflix.com/search?q=${encodedTitle}`;
  }

  return null;
}

function normalizeSiteColor(site: string, rawColor?: string | null): string {
  if (rawColor && /^#[0-9a-fA-F]{6}$/.test(rawColor)) return rawColor;
  const key = site.toLowerCase();
  if (key.includes('netflix')) return '#E50914';
  if (key.includes('crunchyroll')) return '#F47521';
  if (key.includes('bilibili') || key.includes('bstation')) return '#00A1D6';
  if (key.includes('youtube') || key.includes('muse') || key.includes('ani-one')) return '#FF0000';
  if (key.includes('iq')) return '#00CC36';
  if (key.includes('wetv')) return '#2FA3F9';
  if (key.includes('vidio')) return '#ED203F';
  if (key.includes('viu')) return '#F5B731';
  if (key.includes('tubi')) return '#FA382F';
  if (key.includes('disney')) return '#113CCF';
  if (key.includes('prime') || key.includes('amazon')) return '#00A8E1';
  if (key.includes('hidive')) return '#00BAFF';
  if (key.includes('hulu')) return '#1CE783';
  if (key.includes('manga plus')) return '#DC0A2D';
  return '#F5B731';
}

function normalizeSiteName(site: string): string {
  const key = site.toLowerCase();
  if (key === 'bilibili tv' || key === 'bilibili') return 'Bstation (Bilibili)';
  if (key === 'iq') return 'iQIYI';
  if (key === 'disney plus') return 'Disney+';
  return site;
}

export function resolveWatchLinks(
  media: MediaDetailItem,
  kitsuLinks: KitsuStreamingLink[] = []
): {
  youtubeEmbeds: PlayableYouTubeSource[];
  freeOfficialLinks: WatchPlatformLink[];
  subscriptionLinks: WatchPlatformLink[];
  fallbackLinks: WatchPlatformLink[];
} {
  const isManga = media.type === 'MANGA';
  const title = getPreferredTitle(media.title);
  const encodedTitle = encodeURIComponent(title);
  const links = media.externalLinks ?? [];

  const youtubeEmbeds = isManga ? [] : extractYouTubeEmbeds(links);

  const seenSites = new Set<string>();
  const seenUrls = new Set<string>();
  const allOfficial: WatchPlatformLink[] = [];

  let ytCount = 0;
  for (const link of links) {
    if (!link.url || !isSafeHttpUrl(link.url)) continue;
    const rawSite = link.site.toLowerCase();
    const isOfficialPlatform = isManga
      ? link.type === 'STREAMING' || MANGA_READ_SITES.has(rawSite)
      : link.type === 'STREAMING';
    if (!isOfficialPlatform) continue;

    const normalizedUrl = link.url.replace(/\/+$/, '');
    if (seenUrls.has(normalizedUrl)) continue;
    seenUrls.add(normalizedUrl);

    const siteName = normalizeSiteName(link.site);
    const siteKey = siteName.toLowerCase();

    if (siteKey === 'youtube') {
      ytCount += 1;
      if (ytCount > 3) continue;
    } else if (seenSites.has(siteKey)) {
      continue;
    }
    seenSites.add(siteKey);

    const isPlaylist = link.url.includes('playlist?list=');
    const listId = isPlaylist ? new URL(link.url).searchParams.get('list') ?? '' : '';
    const hint = listId ? classifyPlaylistPrefix(listId) : null;

    allOfficial.push({
      id: `al-${siteKey}-${ytCount || normalizedUrl}`,
      site:
        siteKey === 'youtube' && hint
          ? `YouTube (${hint.channelHint})`
          : siteName,
      url: link.url,
      color: normalizeSiteColor(siteName, link.color),
      icon: link.icon,
      badge: isPlaylist
        ? hint?.isLikelyRestricted
          ? 'Buka di YouTube'
          : 'Gratis di YouTube'
        : link.language
        ? `Resmi • ${link.language}`
        : 'Platform Resmi',
      description: isManga
        ? 'Baca resmi dan legal'
        : isPlaylist
        ? 'Tonton gratis dari kanal YouTube resmi'
        : 'Tonton di platform resmi',
      source: 'AniList',
      isFreeFriendly: FREE_FRIENDLY_SITES.has(siteKey) || isPlaylist,
      isDirect: true,
    });
  }

  for (const kLink of kitsuLinks) {
    if (!kLink.url || !isSafeHttpUrl(kLink.url)) continue;
    const normalizedUrl = kLink.url.replace(/\/+$/, '');
    if (seenUrls.has(normalizedUrl)) continue;

    const siteName = normalizeSiteName(kLink.site);
    const siteKey = siteName.toLowerCase();
    if (seenSites.has(siteKey)) continue;

    seenSites.add(siteKey);
    seenUrls.add(normalizedUrl);

    const langBadge = [
      kLink.subs.length > 0 ? 'Sub' : null,
      kLink.dubs.length > 0 ? 'Dub' : null,
    ]
      .filter(Boolean)
      .join(' / ');

    allOfficial.push({
      id: `kitsu-${kLink.id}`,
      site: siteName,
      url: kLink.url,
      color: normalizeSiteColor(siteName),
      icon: null,
      badge: langBadge ? `Resmi • ${langBadge}` : 'Platform Resmi',
      description: 'Tautan streaming resmi',
      source: 'Kitsu',
      isFreeFriendly: FREE_FRIENDLY_SITES.has(siteKey),
      isDirect: true,
    });
  }

  allOfficial.sort((a, b) => {
    const pA = STREAMING_PRIORITY[a.site.toLowerCase()] ?? (a.site.startsWith('YouTube') ? 2 : 99);
    const pB = STREAMING_PRIORITY[b.site.toLowerCase()] ?? (b.site.startsWith('YouTube') ? 2 : 99);
    return pA - pB;
  });

  const freeOfficialLinks = allOfficial.filter((item) => item.isFreeFriendly);
  const subscriptionLinks = allOfficial.filter((item) => !item.isFreeFriendly);

  const fallbackLinks: WatchPlatformLink[] = [];

  if (!isManga) {
    fallbackLinks.push({
      id: 'search-muse-id',
      site: 'Muse Indonesia (YouTube)',
      url: `https://www.youtube.com/@MuseIndonesia/search?query=${encodedTitle}`,
      color: '#FF0000',
      icon: null,
      badge: 'Gratis • Sub Indo',
      description: 'Cari tayangan gratis resmi Sub Indo di kanal Muse Indonesia',
      source: 'Pencarian Resmi',
      isFreeFriendly: true,
      isDirect: false,
    });

    fallbackLinks.push({
      id: 'search-anione',
      site: 'Ani-One Indonesia / Asia',
      url: `https://www.youtube.com/@AniOneAsia/search?query=${encodedTitle}`,
      color: '#FF3333',
      icon: null,
      badge: 'Gratis • Resmi',
      description: 'Cari tayangan gratis resmi di kanal YouTube Ani-One',
      source: 'Pencarian Resmi',
      isFreeFriendly: true,
      isDirect: false,
    });

    if (!seenSites.has('bstation (bilibili)')) {
      fallbackLinks.push({
        id: 'search-bstation',
        site: 'Bstation (Bilibili.tv)',
        url: `https://www.bilibili.tv/id/search-result?q=${encodedTitle}`,
        color: '#00A1D6',
        icon: null,
        badge: 'Gratis / VIP • ID',
        description: 'Katalog anime Sub Indo paling lengkap di Indonesia',
        source: 'Pencarian Resmi',
        isFreeFriendly: true,
        isDirect: false,
      });
    }

    if (!seenSites.has('iqiyi')) {
      fallbackLinks.push({
        id: 'search-iqiyi',
        site: 'iQIYI Indonesia',
        url: `https://www.iq.com/search?query=${encodedTitle}`,
        color: '#00CC36',
        icon: null,
        badge: 'Gratis / VIP • ID',
        description: 'Cek ketersediaan episode gratis Sub Indo di iQIYI',
        source: 'Pencarian Resmi',
        isFreeFriendly: true,
        isDirect: false,
      });
    }

    fallbackLinks.push({
      id: 'search-vidio',
      site: 'Vidio Anime',
      url: `https://www.vidio.com/search?q=${encodedTitle}`,
      color: '#ED203F',
      icon: null,
      badge: 'Resmi Indonesia',
      description: 'Cari katalog anime berlisensi resmi di Vidio',
      source: 'Pencarian Resmi',
      isFreeFriendly: true,
      isDirect: false,
    });

    if (!seenSites.has('crunchyroll')) {
      fallbackLinks.push({
        id: 'search-crunchyroll',
        site: 'Crunchyroll',
        url: `https://www.crunchyroll.com/search?q=${encodedTitle}`,
        color: '#F47521',
        icon: null,
        badge: 'Katalog Global',
        description: 'Cari di perpustakaan anime terbesar dunia',
        source: 'Pencarian Resmi',
        isFreeFriendly: false,
        isDirect: false,
      });
    }

    if (!seenSites.has('netflix')) {
      fallbackLinks.push({
        id: 'search-netflix',
        site: 'Netflix',
        url: `https://www.netflix.com/search?q=${encodedTitle}`,
        color: '#E50914',
        icon: null,
        badge: 'Katalog Resmi',
        description: 'Cek ketersediaan tayangan di Netflix',
        source: 'Pencarian Resmi',
        isFreeFriendly: false,
        isDirect: false,
      });
    }
  } else {
    if (!seenSites.has('manga plus')) {
      fallbackLinks.push({
        id: 'search-mangaplus',
        site: 'MANGA Plus by SHUEISHA',
        url: `https://mangaplus.shueisha.co.jp/search_result?keyword=${encodedTitle}`,
        color: '#DC0A2D',
        icon: null,
        badge: 'Gratis • Resmi',
        description: 'Baca resmi Shueisha (tersedia Bahasa Indonesia & Inggris)',
        source: 'Pencarian Resmi',
        isFreeFriendly: true,
        isDirect: false,
      });
    }
    fallbackLinks.push({
      id: 'search-anilist',
      site: 'AniList',
      url: media.siteUrl || `https://anilist.co/manga/${media.id}`,
      color: '#02A9FF',
      icon: null,
      badge: 'Database Resmi',
      description: 'Lihat info chapter & ulasan pembaca',
      source: 'AniList',
      isFreeFriendly: true,
      isDirect: true,
    });
  }

  if (media.idMal) {
    fallbackLinks.push({
      id: 'search-mal',
      site: 'MyAnimeList',
      url: `https://myanimelist.net/${isManga ? 'manga' : 'anime'}/${media.idMal}`,
      color: '#2E51A2',
      icon: null,
      badge: 'Database',
      description: 'Rating komunitas, ulasan & daftar karakter MAL',
      source: 'Pencarian Resmi',
      isFreeFriendly: true,
      isDirect: true,
    });
  }

  return {
    youtubeEmbeds,
    freeOfficialLinks,
    subscriptionLinks,
    fallbackLinks,
  };
}

export interface YouTubePlaylistItem {
  videoId: string;
  title: string;
  thumbnail: string;
  published: string;
}

const DEFAULT_USERHUB_FALLBACK =
  (import.meta.env.VITE_NEON_USERHUB_URL as string | undefined)?.trim() ||
  'https://br-steep-night-brjzna98-userhub.compute.c-6.ap-southeast-1.aws.neon.tech';

async function readPlaylistJson(
  endpoint: string,
  signal?: AbortSignal
): Promise<YouTubePlaylistItem[] | null> {
  try {
    const res = await fetch(endpoint, { signal });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const data = (await res.json()) as { items?: YouTubePlaylistItem[] };
    if (!Array.isArray(data.items)) return null;
    return data.items;
  } catch (err) {
    if (signal?.aborted) throw err;
    return null;
  }
}

export async function fetchPlaylistEntries(
  listId: string,
  userhubBaseUrl?: string | null,
  signal?: AbortSignal
): Promise<YouTubePlaylistItem[]> {
  const qs = `list=${encodeURIComponent(listId)}`;

  const localItems = await readPlaylistJson(`/api/youtube-playlist?${qs}`, signal);
  if (localItems && localItems.length > 0) {
    return localItems;
  }

  const remoteBase = (userhubBaseUrl?.trim() || DEFAULT_USERHUB_FALLBACK).replace(/\/+$/, '');
  if (remoteBase) {
    const remoteItems = await readPlaylistJson(`${remoteBase}/youtube-playlist?${qs}`, signal);
    if (remoteItems && remoteItems.length > 0) {
      return remoteItems;
    }
    if (remoteItems !== null) {
      return remoteItems;
    }
  }

  if (localItems !== null) {
    return localItems;
  }

  throw new Error('Gagal memuat daftar episode playlist');
}
