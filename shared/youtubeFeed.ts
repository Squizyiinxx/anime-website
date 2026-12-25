export interface YouTubePlaylistEntry {
  videoId: string;
  title: string;
  thumbnail: string;
  published: string;
}

const VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

export function isValidYouTubeListId(listId: string): boolean {
  return /^[a-zA-Z0-9_-]{10,80}$/.test(listId);
}

function extractInnerTubeItems(data: unknown): YouTubePlaylistEntry[] {
  const seen = new Set<string>();
  const items: YouTubePlaylistEntry[] = [];

  function walk(node: unknown): void {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const el of node) walk(el);
      return;
    }

    const obj = node as Record<string, unknown>;

    if (obj.lockupViewModel && typeof obj.lockupViewModel === 'object') {
      const m = obj.lockupViewModel as Record<string, unknown>;
      const contentId = typeof m.contentId === 'string' ? m.contentId : '';
      const watchVid = (
        (m.rendererContext as Record<string, unknown> | undefined)?.commandContext as
          | Record<string, unknown>
          | undefined
      )?.onTap as Record<string, unknown> | undefined;
      const innertubeVid = (
        (watchVid?.innertubeCommand as Record<string, unknown> | undefined)?.watchEndpoint as
          | Record<string, unknown>
          | undefined
      )?.videoId;
      const vid = VIDEO_ID_RE.test(contentId)
        ? contentId
        : typeof innertubeVid === 'string' && VIDEO_ID_RE.test(innertubeVid)
        ? innertubeVid
        : '';

      const meta = (
        (m.metadata as Record<string, unknown> | undefined)?.lockupMetadataViewModel as
          | Record<string, unknown>
          | undefined
      )?.title as Record<string, unknown> | undefined;
      const title = typeof meta?.content === 'string' ? meta.content.trim() : '';

      if (vid && !seen.has(vid)) {
        seen.add(vid);
        items.push({
          videoId: vid,
          title: title || `Episode ${items.length + 1}`,
          thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          published: '',
        });
      }
    }

    if (obj.playlistVideoRenderer && typeof obj.playlistVideoRenderer === 'object') {
      const vr = obj.playlistVideoRenderer as Record<string, unknown>;
      const vid = typeof vr.videoId === 'string' ? vr.videoId : '';
      const titleObj = vr.title as Record<string, unknown> | undefined;
      const runs = Array.isArray(titleObj?.runs) ? titleObj.runs : [];
      const firstRunText =
        runs[0] && typeof (runs[0] as Record<string, unknown>).text === 'string'
          ? String((runs[0] as Record<string, unknown>).text)
          : '';
      const simpleText = typeof titleObj?.simpleText === 'string' ? titleObj.simpleText : '';
      const title = (firstRunText || simpleText).trim();

      if (VIDEO_ID_RE.test(vid) && !seen.has(vid)) {
        seen.add(vid);
        items.push({
          videoId: vid,
          title: title || `Episode ${items.length + 1}`,
          thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          published: '',
        });
      }
    }

    for (const v of Object.values(obj)) {
      walk(v);
    }
  }

  walk(data);
  return items;
}

async function fetchViaInnerTube(listId: string, gl = 'ID'): Promise<YouTubePlaylistEntry[]> {
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/browse?prettyPrint=false', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20250101.00.00',
            hl: 'en',
            gl,
          },
        },
        browseId: `VL${listId}`,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return [];
    const data: unknown = await res.json();
    return extractInnerTubeItems(data);
  } catch {
    return [];
  }
}

async function fetchViaAtomXml(listId: string): Promise<YouTubePlaylistEntry[]> {
  try {
    const feedUrl = `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(listId)}`;
    const res = await fetch(feedUrl, {
      headers: {
        Accept: 'application/atom+xml, application/xml, text/xml',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return [];

    const xml = await res.text();
    const entries: YouTubePlaylistEntry[] = [];
    const seen = new Set<string>();
    const entryBlocks = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];

    for (const block of entryBlocks) {
      const vidMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
      const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
      const pubMatch = block.match(/<published>([^<]+)<\/published>/);
      const videoId = vidMatch?.[1]?.trim();
      if (!videoId || !VIDEO_ID_RE.test(videoId) || seen.has(videoId)) continue;

      seen.add(videoId);
      entries.push({
        videoId,
        title: decodeXmlEntities(titleMatch?.[1]?.trim() || `Episode ${entries.length + 1}`),
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        published: pubMatch?.[1]?.trim() || '',
      });
    }

    return entries;
  } catch {
    return [];
  }
}

export async function fetchYouTubePlaylistFeed(
  listId: string
): Promise<YouTubePlaylistEntry[]> {
  if (!isValidYouTubeListId(listId)) {
    return [];
  }

  const innerId = await fetchViaInnerTube(listId, 'ID');
  if (innerId.length > 0) {
    return innerId;
  }

  const atomEntries = await fetchViaAtomXml(listId);
  if (atomEntries.length > 0) {
    return atomEntries;
  }

  // Final regional retry (helpful for Muse India / regional channels)
  return fetchViaInnerTube(listId, 'IN');
}
