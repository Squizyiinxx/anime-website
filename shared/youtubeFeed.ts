export interface YouTubePlaylistEntry {
  videoId: string;
  title: string;
  thumbnail: string;
  published: string;
}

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

export async function fetchYouTubePlaylistFeed(
  listId: string
): Promise<YouTubePlaylistEntry[]> {
  if (!isValidYouTubeListId(listId)) {
    return [];
  }

  const feedUrl = `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(listId)}`;
  const res = await fetch(feedUrl, {
    headers: {
      Accept: 'application/atom+xml, application/xml, text/xml',
    },
  });

  if (!res.ok) {
    return [];
  }

  const xml = await res.text();
  const entries: YouTubePlaylistEntry[] = [];
  const entryBlocks = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];

  for (const block of entryBlocks) {
    const vidMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const pubMatch = block.match(/<published>([^<]+)<\/published>/);
    const videoId = vidMatch?.[1]?.trim();
    if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) continue;

    entries.push({
      videoId,
      title: decodeXmlEntities(titleMatch?.[1]?.trim() || 'Episode'),
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      published: pubMatch?.[1]?.trim() || '',
    });
  }

  return entries;
}
