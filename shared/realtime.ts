import { createRealtime, rawSql, type RealtimeServer, type SealedLiveQuery } from '@neon/realtime/server';
import { getDatabaseName, isDatabaseConfigured } from './db.ts';

export interface WatchlistLiveRow {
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

let _realtime: RealtimeServer<never> | null = null;

export function isRealtimeConfigured(): boolean {
  return Boolean(
    isDatabaseConfigured() &&
      process.env.NEON_REALTIME_URL?.trim() &&
      process.env.NEON_REALTIME_SECRET?.trim()
  );
}

function getRealtimeServer(): RealtimeServer<never> {
  if (!isRealtimeConfigured()) {
    throw new Error('Neon Realtime belum dikonfigurasi.');
  }
  if (!_realtime) {
    _realtime = createRealtime({
      secret: process.env.NEON_REALTIME_SECRET!.trim(),
      db: getDatabaseName(),
    });
  }
  return _realtime;
}

export async function sealWatchlistLiveQuery(
  userId: string
): Promise<SealedLiveQuery<WatchlistLiveRow>> {
  const realtime = getRealtimeServer();
  const query = rawSql<WatchlistLiveRow>(
    `SELECT media_id, media_type, title, cover_image, score, format, episodes, chapters, status, watched_episodes, last_watched_episode, updated_at
     FROM watchlist_items
     WHERE user_id = $1
     ORDER BY updated_at DESC`,
    [userId]
  );
  return realtime.seal({ query });
}
