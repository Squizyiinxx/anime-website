import { attachDatabasePool } from '@neon/functions';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { Pool } from 'pg';
import { fetchYouTubePlaylistFeed, isValidYouTubeListId } from '../shared/youtubeFeed.ts';

interface PoolConfig {
  pool: Pool;
}

let cached: PoolConfig | null = null;
let jwksResolver: ReturnType<typeof createRemoteJWKSet> | null = null;

function getPool(): Pool {
  if (!cached) {
    const rawUrl = process.env.DATABASE_URL;
    if (!rawUrl) {
      throw new Error('DATABASE_URL is not configured in Neon Function runtime');
    }
    const connectionString = rawUrl.replace('sslmode=require', 'sslmode=verify-full');
    const pool = new Pool({ connectionString, max: 5 });
    attachDatabasePool(pool);
    cached = { pool };
  }
  return cached.pool;
}

function getJwks() {
  const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
  if (!jwksUrl) {
    throw new Error('NEON_AUTH_JWKS_URL is not configured');
  }
  if (!jwksResolver) {
    jwksResolver = createRemoteJWKSet(new URL(jwksUrl));
  }
  return jwksResolver;
}

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Cache-Control': 'no-store',
  };
}

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: corsHeaders() });
}

async function authenticateBearer(request: Request): Promise<{ userId: string } | null> {
  const header = request.headers.get('authorization');
  if (!header?.toLowerCase().startsWith('bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;

  const authBaseUrl = process.env.NEON_AUTH_BASE_URL;
  if (!authBaseUrl) return null;

  try {
    const issuer = new URL(authBaseUrl).origin;
    const { payload } = await jwtVerify(token, getJwks(), { issuer: [issuer, authBaseUrl] });
    if (!payload.sub || typeof payload.sub !== 'string') return null;
    return { userId: payload.sub };
  } catch {
    return null;
  }
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (request.method !== 'GET') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const url = new URL(request.url);
  const path = url.pathname;

  if (path === '/' || path === '/health') {
    return json({
      ok: true,
      service: 'userhub',
      branch: process.env.NEON_BRANCH ?? 'unknown',
      branchId: process.env.NEON_BRANCH_ID ?? 'unknown',
      runtime: 'neon-functions-node24',
      timestamp: new Date().toISOString(),
    });
  }

  if (path === '/youtube-playlist') {
    const listId = url.searchParams.get('list')?.trim() ?? '';
    if (!isValidYouTubeListId(listId)) {
      return json({ items: [], error: 'Invalid playlist id' }, 400);
    }
    try {
      const items = await fetchYouTubePlaylistFeed(listId);
      return Response.json(
        { items },
        {
          status: 200,
          headers: {
            ...corsHeaders(),
            'Cache-Control':
              items.length > 0
                ? 'public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400'
                : 'no-store',
          },
        }
      );
    } catch {
      return json({ items: [] }, 502);
    }
  }

  if (path === '/community-trending') {
    try {
      const pool = getPool();
      const result = await pool.query<{
        media_id: string | number;
        media_type: string;
        title: string;
        cover_image: string;
        format: string | null;
        score: number | null;
        save_count: number;
      }>(
        `SELECT
           media_id,
           media_type,
           MAX(title) AS title,
           MAX(cover_image) AS cover_image,
           MAX(format) AS format,
           MAX(score) AS score,
           COUNT(*)::int AS save_count
         FROM watchlist_items
         GROUP BY media_id, media_type
         ORDER BY save_count DESC, MAX(updated_at) DESC
         LIMIT 8`
      );
      return json({
        branch: process.env.NEON_BRANCH ?? 'unknown',
        items: result.rows.map((r) => ({
          id: Number(r.media_id),
          type: r.media_type === 'MANGA' ? 'MANGA' : 'ANIME',
          title: r.title,
          coverImage: r.cover_image,
          format: r.format,
          score: r.score,
          saveCount: r.save_count,
        })),
      });
    } catch (err) {
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === '42P01') {
        return json({ branch: process.env.NEON_BRANCH ?? 'unknown', items: [] });
      }
      console.error('community-trending error:', err);
      return json({ error: 'Database query failed' }, 500);
    }
  }

  if (path === '/me/activity') {
    const authUser = await authenticateBearer(request);
    if (!authUser) {
      return json({ error: 'Unauthorized' }, 401);
    }

    try {
      const pool = getPool();
      const summaryResult = await pool.query<{
        total_saved: number;
        watching_count: number;
        plan_count: number;
        completed_count: number;
        total_episodes: number;
        last_activity_at: Date | string | null;
      }>(
        `SELECT
           COUNT(*)::int AS total_saved,
           COUNT(*) FILTER (WHERE status = 'watching')::int AS watching_count,
           COUNT(*) FILTER (WHERE status = 'plan')::int AS plan_count,
           COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_count,
           COALESCE(SUM(COALESCE(array_length(watched_episodes, 1), 0)), 0)::int AS total_episodes,
           MAX(updated_at) AS last_activity_at
         FROM watchlist_items
         WHERE user_id = $1`,
        [authUser.userId]
      );

      let hasCustomAvatar = false;
      try {
        const profileRes = await pool.query<{ avatar_key: string | null }>(
          'SELECT avatar_key FROM user_profiles WHERE user_id = $1 LIMIT 1',
          [authUser.userId]
        );
        hasCustomAvatar = Boolean(profileRes.rows[0]?.avatar_key);
      } catch (err) {
        if ((err as { code?: string })?.code !== '42P01') throw err;
      }

      const row = summaryResult.rows[0];
      return json({
        userId: authUser.userId,
        branch: process.env.NEON_BRANCH ?? 'unknown',
        totalSaved: row?.total_saved ?? 0,
        watchingCount: row?.watching_count ?? 0,
        planCount: row?.plan_count ?? 0,
        completedCount: row?.completed_count ?? 0,
        totalEpisodesWatched: row?.total_episodes ?? 0,
        hasCustomAvatar,
        lastActivityAt: row?.last_activity_at
          ? new Date(row.last_activity_at).toISOString()
          : null,
      });
    } catch (err) {
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === '42P01') {
        return json({
          userId: authUser.userId,
          branch: process.env.NEON_BRANCH ?? 'unknown',
          totalSaved: 0,
          watchingCount: 0,
          planCount: 0,
          completedCount: 0,
          totalEpisodesWatched: 0,
          hasCustomAvatar: false,
          lastActivityAt: null,
        });
      }
      console.error('me/activity error:', err);
      return json({ error: 'Database query failed' }, 500);
    }
  }

  return json({ error: 'Not found' }, 404);
}

