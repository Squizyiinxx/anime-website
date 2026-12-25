import { fetchYouTubePlaylistFeed, isValidYouTubeListId } from '../shared/youtubeFeed';

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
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
    return Response.json(
      { items: [] },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
