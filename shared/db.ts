import { attachDatabasePool } from '@vercel/functions';
import { Pool } from 'pg';

export type WatchlistMediaType = 'ANIME' | 'MANGA';
export type WatchlistStatusValue = 'watching' | 'plan' | 'completed';

export interface DbWatchlistEntry {
  id: number;
  type: WatchlistMediaType;
  title: string;
  coverImage: string;
  score: number | null;
  format: string | null;
  episodes: number | null;
  chapters: number | null;
  status: WatchlistStatusValue;
  watchedEpisodes: number[];
  lastWatchedEpisode: number | null;
  updatedAt: number;
}

export interface DbUserProfile {
  userId: string;
  avatarKey: string | null;
  bio: string;
  updatedAt: number;
}

interface WatchlistRow {
  media_id: string | number;
  media_type: string;
  title: string;
  cover_image: string;
  score: number | null;
  format: string | null;
  episodes: number | null;
  chapters: number | null;
  status: string;
  watched_episodes: number[] | null;
  last_watched_episode: number | null;
  updated_at: Date | string;
}

interface WatchlistMutationRow extends WatchlistRow {
  txid: string;
}

let _pool: Pool | null = null;
let _schemaEnsured: Promise<void> | null = null;

function normalizePgUrl(url: string): string {
  return url.replace('sslmode=require', 'sslmode=verify-full');
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && !url.includes('ep-example.ap-southeast-1'));
}

export function getDatabaseName(): string {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return 'neondb';
  try {
    const pathname = new URL(raw).pathname.replace(/^\/+/, '');
    return pathname || 'neondb';
  } catch {
    return 'neondb';
  }
}

export function getPgPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL belum dikonfigurasi.');
  }
  if (!_pool) {
    _pool = new Pool({
      connectionString: normalizePgUrl(process.env.DATABASE_URL!.trim()),
      max: 5,
    });
    _pool.on('error', (error: Error) => {
      console.error('Postgres pooled idle connection error:', error.message);
    });
    attachDatabasePool(_pool);
  }
  return _pool;
}

/**
 * DDL migrations must run against the direct (unpooled) connection string when available
 * per Neon Postgres best practices, falling back to pooled DATABASE_URL only if absent.
 */
export async function ensureDatabaseSchema(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  if (_schemaEnsured) return _schemaEnsured;

  _schemaEnsured = (async () => {
    const unpooledUrl = process.env.DATABASE_URL_UNPOOLED?.trim();
    const ddlConnection = unpooledUrl
      ? new Pool({ connectionString: normalizePgUrl(unpooledUrl), max: 1 })
      : null;
    const executor = ddlConnection ?? getPgPool();

    try {
      await executor.query(`
        CREATE TABLE IF NOT EXISTS watchlist_items (
          user_id text NOT NULL,
          media_id bigint NOT NULL,
          media_type text NOT NULL CHECK (media_type IN ('ANIME', 'MANGA')),
          title text NOT NULL,
          cover_image text NOT NULL,
          score integer,
          format text,
          episodes integer,
          chapters integer,
          status text NOT NULL DEFAULT 'plan' CHECK (status IN ('watching', 'plan', 'completed')),
          watched_episodes integer[] NOT NULL DEFAULT '{}',
          last_watched_episode integer,
          updated_at timestamptz NOT NULL DEFAULT now(),
          created_at timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (user_id, media_id)
        );
        CREATE INDEX IF NOT EXISTS watchlist_items_user_updated_idx
          ON watchlist_items (user_id, updated_at DESC);

        CREATE TABLE IF NOT EXISTS user_profiles (
          user_id text PRIMARY KEY,
          avatar_key text,
          bio text NOT NULL DEFAULT '',
          updated_at timestamptz NOT NULL DEFAULT now(),
          created_at timestamptz NOT NULL DEFAULT now()
        );
      `);
    } finally {
      if (ddlConnection) {
        await ddlConnection.end().catch(() => {});
      }
    }
  })().catch((err) => {
    _schemaEnsured = null;
    throw err;
  });

  return _schemaEnsured;
}

function mapRow(row: WatchlistRow): DbWatchlistEntry {
  return {
    id: Number(row.media_id),
    type: row.media_type === 'MANGA' ? 'MANGA' : 'ANIME',
    title: row.title,
    coverImage: row.cover_image,
    score: row.score,
    format: row.format,
    episodes: row.episodes,
    chapters: row.chapters,
    status:
      row.status === 'watching' || row.status === 'completed'
        ? row.status
        : 'plan',
    watchedEpisodes: Array.isArray(row.watched_episodes)
      ? row.watched_episodes
      : [],
    lastWatchedEpisode: row.last_watched_episode,
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

export async function getUserWatchlist(userId: string): Promise<DbWatchlistEntry[]> {
  await ensureDatabaseSchema();
  const pool = getPgPool();
  const result = await pool.query<WatchlistRow>(
    `SELECT media_id, media_type, title, cover_image, score, format, episodes, chapters, status, watched_episodes, last_watched_episode, updated_at
     FROM watchlist_items
     WHERE user_id = $1
     ORDER BY updated_at DESC`,
    [userId]
  );
  return result.rows.map(mapRow);
}

export async function upsertUserWatchlistItem(
  userId: string,
  entry: Omit<DbWatchlistEntry, 'updatedAt'>
): Promise<{ item: DbWatchlistEntry; txid: string }> {
  await ensureDatabaseSchema();
  const pool = getPgPool();
  const result = await pool.query<WatchlistMutationRow>(
    `INSERT INTO watchlist_items (
       user_id, media_id, media_type, title, cover_image, score, format,
       episodes, chapters, status, watched_episodes, last_watched_episode, updated_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, now())
     ON CONFLICT (user_id, media_id) DO UPDATE SET
       title = EXCLUDED.title,
       cover_image = EXCLUDED.cover_image,
       score = EXCLUDED.score,
       format = EXCLUDED.format,
       episodes = EXCLUDED.episodes,
       chapters = EXCLUDED.chapters,
       status = EXCLUDED.status,
       watched_episodes = EXCLUDED.watched_episodes,
       last_watched_episode = EXCLUDED.last_watched_episode,
       updated_at = now()
     RETURNING media_id, media_type, title, cover_image, score, format, episodes, chapters, status, watched_episodes, last_watched_episode, updated_at, pg_current_xact_id()::text AS txid`,
    [
      userId,
      entry.id,
      entry.type,
      entry.title,
      entry.coverImage,
      entry.score,
      entry.format,
      entry.episodes,
      entry.chapters,
      entry.status,
      entry.watchedEpisodes,
      entry.lastWatchedEpisode,
    ]
  );
  return {
    item: mapRow(result.rows[0]),
    txid: result.rows[0].txid,
  };
}

export async function updateUserWatchlistStatus(
  userId: string,
  mediaId: number,
  status: WatchlistStatusValue
): Promise<{ item: DbWatchlistEntry | null; txid: string | null }> {
  await ensureDatabaseSchema();
  const pool = getPgPool();
  const result = await pool.query<WatchlistMutationRow>(
    `UPDATE watchlist_items
     SET status = $3, updated_at = now()
     WHERE user_id = $1 AND media_id = $2
     RETURNING media_id, media_type, title, cover_image, score, format, episodes, chapters, status, watched_episodes, last_watched_episode, updated_at, pg_current_xact_id()::text AS txid`,
    [userId, mediaId, status]
  );
  const row = result.rows[0];
  return row
    ? { item: mapRow(row), txid: row.txid }
    : { item: null, txid: null };
}

export async function deleteUserWatchlistItem(
  userId: string,
  mediaId: number
): Promise<{ txid: string | null }> {
  await ensureDatabaseSchema();
  const pool = getPgPool();
  const result = await pool.query<{ txid: string }>(
    'DELETE FROM watchlist_items WHERE user_id = $1 AND media_id = $2 RETURNING pg_current_xact_id()::text AS txid',
    [userId, mediaId]
  );
  return { txid: result.rows[0]?.txid ?? null };
}

export async function clearAllUserWatchlist(
  userId: string
): Promise<{ txid: string | null }> {
  await ensureDatabaseSchema();
  const pool = getPgPool();
  const result = await pool.query<{ txid: string }>(
    'DELETE FROM watchlist_items WHERE user_id = $1 RETURNING pg_current_xact_id()::text AS txid',
    [userId]
  );
  return { txid: result.rows[0]?.txid ?? null };
}

export async function getUserProfileRecord(userId: string): Promise<DbUserProfile | null> {
  await ensureDatabaseSchema();
  const pool = getPgPool();
  const result = await pool.query<{
    user_id: string;
    avatar_key: string | null;
    bio: string;
    updated_at: Date | string;
  }>(
    'SELECT user_id, avatar_key, bio, updated_at FROM user_profiles WHERE user_id = $1 LIMIT 1',
    [userId]
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    userId: row.user_id,
    avatarKey: row.avatar_key,
    bio: row.bio,
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

export async function upsertUserProfileRecord(
  userId: string,
  updates: { avatarKey?: string | null; bio?: string }
): Promise<DbUserProfile> {
  await ensureDatabaseSchema();
  const pool = getPgPool();
  const hasAvatarKey = updates.avatarKey !== undefined;
  const hasBio = updates.bio !== undefined;

  const result = await pool.query<{
    user_id: string;
    avatar_key: string | null;
    bio: string;
    updated_at: Date | string;
  }>(
    `INSERT INTO user_profiles (user_id, avatar_key, bio, updated_at)
     VALUES ($1, $2, $3, now())
     ON CONFLICT (user_id) DO UPDATE SET
       avatar_key = CASE WHEN $4 THEN EXCLUDED.avatar_key ELSE user_profiles.avatar_key END,
       bio = CASE WHEN $5 THEN EXCLUDED.bio ELSE user_profiles.bio END,
       updated_at = now()
     RETURNING user_id, avatar_key, bio, updated_at`,
    [
      userId,
      updates.avatarKey ?? null,
      updates.bio ?? '',
      hasAvatarKey,
      hasBio,
    ]
  );
  const row = result.rows[0];
  return {
    userId: row.user_id,
    avatarKey: row.avatar_key,
    bio: row.bio,
    updatedAt: new Date(row.updated_at).getTime(),
  };
}
