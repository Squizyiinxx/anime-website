import { useEffect, useMemo } from 'react';
import type { SealedLiveQuery } from '@neon/realtime/client';
import { RealtimeProvider, useLiveQuery } from '@neon/realtime-react';
import { getNeonRealtimeClient } from '@/lib/realtimeClient';
import type { MediaFormat, WatchlistEntry } from '@/types/anilist';
import type { WatchlistRealtimeState } from './watchlistContext';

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

function mapLiveRow(row: WatchlistLiveRow): WatchlistEntry {
  const updatedMs =
    row.updated_at instanceof Date
      ? row.updated_at.getTime()
      : new Date(row.updated_at).getTime();

  return {
    id: Number(row.media_id),
    type: row.media_type === 'MANGA' ? 'MANGA' : 'ANIME',
    title: row.title,
    coverImage: row.cover_image,
    score: row.score,
    format: row.format as MediaFormat | null,
    episodes: row.episodes,
    chapters: row.chapters,
    status:
      row.status === 'watching' || row.status === 'completed'
        ? row.status
        : 'plan',
    watchedEpisodes: Array.isArray(row.watched_episodes) ? row.watched_episodes : [],
    lastWatchedEpisode: row.last_watched_episode,
    updatedAt: Number.isFinite(updatedMs) ? updatedMs : Date.now(),
  };
}

interface InnerProps {
  sealedQuery: SealedLiveQuery<WatchlistLiveRow>;
  initialRows: WatchlistLiveRow[];
  refreshQuery: () => Promise<SealedLiveQuery<WatchlistLiveRow>>;
  onLiveRows: (entries: WatchlistEntry[]) => void;
  onStatusChange: (status: WatchlistRealtimeState) => void;
  awaitTxIdRef: { current: ((txid: string, timeoutMs?: number) => Promise<void>) | null };
}

function WatchlistLiveSubscriber({
  sealedQuery,
  initialRows,
  refreshQuery,
  onLiveRows,
  onStatusChange,
  awaitTxIdRef,
}: InnerProps) {
  const { data, status, utils } = useLiveQuery(sealedQuery, {
    refreshQuery,
    initialData: initialRows,
  });

  useEffect(() => {
    awaitTxIdRef.current = (txid: string, timeoutMs = 10_000) =>
      utils.awaitTxId(txid, timeoutMs);
    return () => {
      awaitTxIdRef.current = null;
    };
  }, [utils, awaitTxIdRef]);

  useEffect(() => {
    onStatusChange(status);
    return () => {
      onStatusChange('off');
    };
  }, [status, onStatusChange]);

  useEffect(() => {
    if (data !== undefined && status === 'live') {
      onLiveRows(data.map(mapLiveRow));
    }
  }, [data, status, onLiveRows]);

  return null;
}

export interface WatchlistRealtimeBridgeProps extends InnerProps {
  realtimeUrl: string;
}

export default function WatchlistRealtimeBridge({
  realtimeUrl,
  ...rest
}: WatchlistRealtimeBridgeProps) {
  const client = useMemo(() => getNeonRealtimeClient(realtimeUrl), [realtimeUrl]);
  if (!client) return null;

  return (
    <RealtimeProvider client={client}>
      <WatchlistLiveSubscriber {...rest} />
    </RealtimeProvider>
  );
}
