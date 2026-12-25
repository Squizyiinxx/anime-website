import { getAuthCapabilities } from '../../shared/auth.ts';
import { handleProfileRequest } from '../../shared/profileHandler.ts';
import { handleRealtimeWatchlistRequest } from '../../shared/realtimeHandler.ts';
import { handleWatchlistRequest } from '../../shared/watchlistHandler.ts';
import { fetchYouTubePlaylistFeed, isValidYouTubeListId } from '../../shared/youtubeFeed.ts';

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const subPath = url.pathname
    .replace(/^\/\.netlify\/functions\/api\/?/, '')
    .replace(/^\/api\/?/, '')
    .replace(/\/+$/, '');

  if (subPath === 'auth/capabilities') {
    return Response.json(getAuthCapabilities(), {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  if (subPath === 'youtube-playlist') {
    const listId = url.searchParams.get('list')?.trim() ?? '';
    if (!isValidYouTubeListId(listId)) {
      return Response.json({ items: [], error: 'Invalid playlist id' }, { status: 400 });
    }
    try {
      const items = await fetchYouTubePlaylistFeed(listId);
      return Response.json(
        { items },
        {
          status: 200,
          headers: {
            'Cache-Control':
              items.length > 0
                ? 'public, s-maxage=3600, stale-while-revalidate=86400'
                : 'no-store',
          },
        }
      );
    } catch {
      return Response.json({ items: [] }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
    }
  }

  if (subPath === 'watchlist') {
    return handleWatchlistRequest(request);
  }

  if (subPath === 'profile') {
    return handleProfileRequest(request);
  }

  if (subPath === 'realtime/watchlist') {
    return handleRealtimeWatchlistRequest(request);
  }

  return Response.json({ error: 'Not found' }, { status: 404 });
}
