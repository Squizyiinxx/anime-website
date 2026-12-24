import { getAuthCapabilities, getRequestUser } from './auth.ts';
import {
  clearAllUserWatchlist,
  deleteUserWatchlistItem,
  ensureDatabaseSchema,
  getUserWatchlist,
  updateUserWatchlistStatus,
  upsertUserWatchlistItem,
  type DbWatchlistEntry,
  type WatchlistStatusValue,
} from './db.ts';

const VALID_STATUSES = new Set<WatchlistStatusValue>(['watching', 'plan', 'completed']);

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}

export async function handleWatchlistRequest(request: Request): Promise<Response> {
  const { mode } = getAuthCapabilities();
  if (mode !== 'neon-auth') {
    return jsonResponse({ mode: 'local', items: [] }, 200);
  }

  try {
    await ensureDatabaseSchema();
    const user = await getRequestUser(request);
    if (!user?.userId) {
      return jsonResponse({ error: 'Silakan login untuk mengakses data pribadi.' }, 401);
    }

    const userId = user.userId;
    const method = request.method.toUpperCase();

    if (method === 'GET') {
      const items = await getUserWatchlist(userId);
      return jsonResponse({ mode: 'neon-auth', items });
    }

    if (method === 'PUT') {
      const payload = (await request.json()) as Partial<DbWatchlistEntry>;
      if (
        typeof payload.id !== 'number' ||
        !Number.isFinite(payload.id) ||
        typeof payload.title !== 'string' ||
        typeof payload.coverImage !== 'string'
      ) {
        return jsonResponse({ error: 'Data item watchlist tidak valid.' }, 400);
      }

      const status: WatchlistStatusValue = VALID_STATUSES.has(payload.status as WatchlistStatusValue)
        ? (payload.status as WatchlistStatusValue)
        : 'plan';
      const watchedEpisodes = Array.isArray(payload.watchedEpisodes)
        ? payload.watchedEpisodes.filter((n): n is number => Number.isInteger(n) && n > 0)
        : [];
      const lastWatched =
        typeof payload.lastWatchedEpisode === 'number'
          ? payload.lastWatchedEpisode
          : watchedEpisodes[watchedEpisodes.length - 1] ?? null;

      const { item, txid } = await upsertUserWatchlistItem(userId, {
        id: payload.id,
        type: payload.type === 'MANGA' ? 'MANGA' : 'ANIME',
        title: payload.title,
        coverImage: payload.coverImage,
        score: typeof payload.score === 'number' ? Math.round(payload.score) : null,
        format: typeof payload.format === 'string' ? payload.format : null,
        episodes: typeof payload.episodes === 'number' ? payload.episodes : null,
        chapters: typeof payload.chapters === 'number' ? payload.chapters : null,
        status,
        watchedEpisodes,
        lastWatchedEpisode: lastWatched,
      });
      return jsonResponse({ item, txid });
    }

    if (method === 'PATCH') {
      const payload = (await request.json()) as { id?: number; status?: string };
      if (
        typeof payload.id !== 'number' ||
        !VALID_STATUSES.has(payload.status as WatchlistStatusValue)
      ) {
        return jsonResponse({ error: 'Payload pembaruan status tidak valid.' }, 400);
      }
      const { item, txid } = await updateUserWatchlistStatus(
        userId,
        payload.id,
        payload.status as WatchlistStatusValue
      );
      return jsonResponse({ item, txid });
    }

    if (method === 'DELETE') {
      const url = new URL(request.url);
      const idParam = url.searchParams.get('id');
      if (idParam === 'all') {
        const { txid } = await clearAllUserWatchlist(userId);
        return jsonResponse({ ok: true, txid });
      }
      const mediaId = Number(idParam);
      if (!Number.isFinite(mediaId) || mediaId <= 0) {
        return jsonResponse({ error: 'ID media tidak valid.' }, 400);
      }
      const { txid } = await deleteUserWatchlistItem(userId, mediaId);
      return jsonResponse({ ok: true, txid });
    }

    return jsonResponse({ error: 'Method tidak didukung.' }, 405);
  } catch (err) {
    console.error('Watchlist API error:', err);
    return jsonResponse({ error: 'Gagal memproses data watchlist di database.' }, 500);
  }
}
