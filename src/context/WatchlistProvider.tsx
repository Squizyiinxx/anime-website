import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import type { SealedLiveQuery } from '@neon/realtime/client';
import { RealtimeProvider, useLiveQuery } from '@neon/realtime-react';
import type { MediaCardItem, MediaFormat, WatchlistEntry, WatchlistStatus } from '@/types/anilist';
import { getPreferredTitle } from '@/lib/format';
import { useAuth } from '@/hooks/useAuth';
import { getNeonRealtimeClient } from '@/lib/realtimeClient';
import { promptAuthRequired, showToast } from '@/lib/alerts';
import {
  WatchlistContext,
  type WatchlistContextValue,
  type WatchlistRealtimeState,
} from './watchlistContext';

interface WatchlistLiveRow {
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

interface SealedWatchlistState {
  sealedQuery: SealedLiveQuery<WatchlistLiveRow>;
  initialRows: WatchlistLiveRow[];
}

function getLocalUserStorageKey(userId: string): string {
  return `animexx_watchlist_u_${userId}`;
}

function loadUserLocalItems(userId: string): WatchlistEntry[] {
  try {
    const raw = window.localStorage.getItem(getLocalUserStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is WatchlistEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'number' &&
        typeof item.title === 'string'
    );
  } catch {
    return [];
  }
}

function saveUserLocalItems(userId: string, items: WatchlistEntry[]): void {
  try {
    window.localStorage.setItem(getLocalUserStorageKey(userId), JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

function toLiveRow(entry: WatchlistEntry): WatchlistLiveRow {
  return {
    media_id: String(entry.id),
    media_type: entry.type,
    title: entry.title,
    cover_image: entry.coverImage,
    score: entry.score,
    format: entry.format,
    episodes: entry.episodes,
    chapters: entry.chapters,
    status: entry.status,
    watched_episodes: entry.watchedEpisodes,
    last_watched_episode: entry.lastWatchedEpisode ?? null,
    updated_at: new Date(entry.updatedAt),
  };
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

function WatchlistLiveSubscriber({
  sealedQuery,
  initialRows,
  refreshQuery,
  onLiveRows,
  onStatusChange,
  awaitTxIdRef,
}: {
  sealedQuery: SealedLiveQuery<WatchlistLiveRow>;
  initialRows: WatchlistLiveRow[];
  refreshQuery: () => Promise<SealedLiveQuery<WatchlistLiveRow>>;
  onLiveRows: (entries: WatchlistEntry[]) => void;
  onStatusChange: (status: WatchlistRealtimeState) => void;
  awaitTxIdRef: { current: ((txid: string, timeoutMs?: number) => Promise<void>) | null };
}) {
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

export function WatchlistProvider({ children }: { children: ReactNode }) {
  const { user, capabilities, getAccessToken } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState<WatchlistEntry[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [sealedState, setSealedState] = useState<SealedWatchlistState | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<WatchlistRealtimeState>('off');
  const awaitTxIdRef = useRef<((txid: string, timeoutMs?: number) => Promise<void>) | null>(null);

  const realtimeClient = useMemo(
    () =>
      capabilities.mode === 'neon-auth' && capabilities.realtimeUrl
        ? getNeonRealtimeClient(capabilities.realtimeUrl)
        : null,
    [capabilities.mode, capabilities.realtimeUrl]
  );

  const fetchSealedWatchlistQuery = useCallback(async (): Promise<
    SealedLiveQuery<WatchlistLiveRow>
  > => {
    const token = await getAccessToken();
    if (!token) {
      throw new Error('Sesi login belum siap untuk sinkronisasi otomatis.');
    }
    const res = await fetch('/api/realtime/watchlist', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error(`Gagal seal query (${res.status})`);
    }
    return (await res.json()) as SealedLiveQuery<WatchlistLiveRow>;
  }, [getAccessToken]);

  useEffect(() => {
    let active = true;

    async function loadForUser() {
      if (!user) {
        setItems([]);
        setSealedState(null);
        setRealtimeStatus('off');
        setIsSyncing(false);
        return;
      }

      if (capabilities.mode === 'neon-auth') {
        setIsSyncing(true);
        try {
          const token = await getAccessToken();
          if (!active || !token) {
            setItems([]);
            setSealedState(null);
            return;
          }

          let loadedItems: WatchlistEntry[] = [];
          const res = await fetch('/api/watchlist', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!active) return;

          if (res.ok) {
            const json = (await res.json()) as { items?: WatchlistEntry[] };
            loadedItems = Array.isArray(json.items) ? json.items : [];
          }
          setItems(loadedItems);

          if (capabilities.realtimeUrl) {
            try {
              const sealed = await fetchSealedWatchlistQuery();
              if (active) {
                setSealedState({
                  sealedQuery: sealed,
                  initialRows: loadedItems.map(toLiveRow),
                });
              }
            } catch {
              if (active) setSealedState(null);
            }
          }
        } catch {
          if (active) {
            setItems([]);
            setSealedState(null);
          }
        } finally {
          if (active) setIsSyncing(false);
        }
      } else {
        setSealedState(null);
        setRealtimeStatus('off');
        setItems(loadUserLocalItems(user.id));
        setIsSyncing(false);
      }
    }

    void loadForUser();
    return () => {
      active = false;
    };
  }, [user, capabilities.mode, capabilities.realtimeUrl, getAccessToken, fetchSealedWatchlistQuery]);

  const requireAccount = useCallback(
    async (featureLabel: string): Promise<boolean> => {
      if (user) return true;
      const goToAuth = await promptAuthRequired(featureLabel);
      if (goToAuth) {
        navigate('/auth');
      }
      return false;
    },
    [user, navigate]
  );

  const entryMap = useMemo(() => {
    const map = new Map<number, WatchlistEntry>();
    for (const item of items) {
      map.set(item.id, item);
    }
    return map;
  }, [items]);

  const isInWatchlist = useCallback(
    (id: number) => Boolean(user && entryMap.has(id)),
    [user, entryMap]
  );
  const getEntry = useCallback(
    (id: number) => (user ? entryMap.get(id) : undefined),
    [user, entryMap]
  );

  const syncTxId = useCallback(async (txid: string | null | undefined) => {
    if (txid && awaitTxIdRef.current) {
      try {
        await awaitTxIdRef.current(txid, 10_000);
      } catch {
        // Non-blocking timeout on txid wait
      }
    }
  }, []);

  const persistUpsert = useCallback(
    async (entry: WatchlistEntry) => {
      if (!user || capabilities.mode !== 'neon-auth') return;
      const token = await getAccessToken();
      if (!token) return;
      try {
        const res = await fetch('/api/watchlist', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(entry),
        });
        if (res.ok) {
          const json = (await res.json()) as { txid?: string };
          await syncTxId(json.txid);
        }
      } catch {
        showToast('Gagal menyimpan perubahan. Periksa koneksi internetmu lalu coba lagi.', 'error');
      }
    },
    [user, capabilities.mode, getAccessToken, syncTxId]
  );

  const toggleWatchlist = useCallback(
    async (media: MediaCardItem, status: WatchlistStatus = 'plan') => {
      if (!(await requireAccount('Watchlist & Simpan Anime'))) return;
      if (!user) return;

      const title = getPreferredTitle(media.title);
      const exists = entryMap.has(media.id);

      if (exists) {
        setItems((prev) => {
          const next = prev.filter((item) => item.id !== media.id);
          if (capabilities.mode !== 'neon-auth') saveUserLocalItems(user.id, next);
          return next;
        });
        showToast(`"${title}" dihapus dari Watchlist`, 'info');

        if (capabilities.mode === 'neon-auth') {
          const token = await getAccessToken();
          if (token) {
            const res = await fetch(`/api/watchlist?id=${media.id}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
              const json = (await res.json()) as { txid?: string | null };
              await syncTxId(json.txid);
            }
          }
        }
        return;
      }

      const newEntry: WatchlistEntry = {
        id: media.id,
        type: media.type,
        title,
        coverImage: media.coverImage.extraLarge || media.coverImage.large,
        score: media.averageScore,
        format: media.format,
        episodes: media.episodes,
        chapters: media.chapters,
        status,
        watchedEpisodes: [],
        lastWatchedEpisode: null,
        updatedAt: Date.now(),
      };

      setItems((prev) => {
        const next = [newEntry, ...prev];
        if (capabilities.mode !== 'neon-auth') saveUserLocalItems(user.id, next);
        return next;
      });
      showToast(`"${title}" disimpan ke akunmu!`, 'success');
      await persistUpsert(newEntry);
    },
    [requireAccount, user, entryMap, capabilities.mode, getAccessToken, syncTxId, persistUpsert]
  );

  const updateStatus = useCallback(
    async (id: number, status: WatchlistStatus) => {
      if (!(await requireAccount('Ubah Status Tontonan'))) return;
      if (!user) return;

      setItems((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, status, updatedAt: Date.now() } : item
        );
        if (capabilities.mode !== 'neon-auth') saveUserLocalItems(user.id, next);
        return next;
      });
      showToast('Status & riwayat tontonan diperbarui', 'info');

      if (capabilities.mode === 'neon-auth') {
        const token = await getAccessToken();
        if (token) {
          const res = await fetch('/api/watchlist', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ id, status }),
          });
          if (res.ok) {
            const json = (await res.json()) as { txid?: string | null };
            await syncTxId(json.txid);
          }
        }
      }
    },
    [requireAccount, user, capabilities.mode, getAccessToken, syncTxId]
  );

  const toggleWatchedEpisode = useCallback(
    async (media: MediaCardItem, episodeNumber: number) => {
      if (!(await requireAccount('Riwayat Progres Episode'))) return;
      if (!user) return;

      const title = getPreferredTitle(media.title);
      const existing = entryMap.get(media.id);

      let updatedEntry: WatchlistEntry;
      if (!existing) {
        updatedEntry = {
          id: media.id,
          type: media.type,
          title,
          coverImage: media.coverImage.extraLarge || media.coverImage.large,
          score: media.averageScore,
          format: media.format,
          episodes: media.episodes,
          chapters: media.chapters,
          status: 'watching',
          watchedEpisodes: [episodeNumber],
          lastWatchedEpisode: episodeNumber,
          updatedAt: Date.now(),
        };
        showToast(`Episode ${episodeNumber} dicatat ke riwayat`, 'success');
      } else {
        const hasEp = existing.watchedEpisodes.includes(episodeNumber);
        const nextWatched = hasEp
          ? existing.watchedEpisodes.filter((ep) => ep !== episodeNumber)
          : [...existing.watchedEpisodes, episodeNumber].sort((a, b) => a - b);

        const nextStatus: WatchlistStatus =
          media.episodes && nextWatched.length >= media.episodes
            ? 'completed'
            : nextWatched.length > 0
            ? 'watching'
            : existing.status;

        updatedEntry = {
          ...existing,
          watchedEpisodes: nextWatched,
          lastWatchedEpisode: hasEp
            ? nextWatched[nextWatched.length - 1] ?? null
            : episodeNumber,
          status: nextStatus,
          updatedAt: Date.now(),
        };
        showToast(
          hasEp
            ? `Tanda Episode ${episodeNumber} dibatalkan`
            : `Episode ${episodeNumber} selesai ditonton`,
          hasEp ? 'info' : 'success'
        );
      }

      setItems((prev) => {
        const rest = prev.filter((item) => item.id !== media.id);
        const next = [updatedEntry, ...rest];
        if (capabilities.mode !== 'neon-auth') saveUserLocalItems(user.id, next);
        return next;
      });

      await persistUpsert(updatedEntry);
    },
    [requireAccount, user, entryMap, capabilities.mode, persistUpsert]
  );

  const removeFromWatchlist = useCallback(
    async (id: number) => {
      if (!(await requireAccount('Kelola Watchlist'))) return;
      if (!user) return;

      setItems((prev) => {
        const next = prev.filter((item) => item.id !== id);
        if (capabilities.mode !== 'neon-auth') saveUserLocalItems(user.id, next);
        return next;
      });
      showToast('Item dihapus dari Watchlist', 'info');

      if (capabilities.mode === 'neon-auth') {
        const token = await getAccessToken();
        if (token) {
          const res = await fetch(`/api/watchlist?id=${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const json = (await res.json()) as { txid?: string | null };
            await syncTxId(json.txid);
          }
        }
      }
    },
    [requireAccount, user, capabilities.mode, getAccessToken, syncTxId]
  );

  const clearWatchlist = useCallback(async () => {
    if (!(await requireAccount('Kelola Watchlist'))) return;
    if (!user) return;

    setItems([]);
    if (capabilities.mode !== 'neon-auth') {
      saveUserLocalItems(user.id, []);
    } else {
      const token = await getAccessToken();
      if (token) {
        const res = await fetch('/api/watchlist?id=all', {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const json = (await res.json()) as { txid?: string | null };
          await syncTxId(json.txid);
        }
      }
    }
    showToast('Seluruh Watchlist & riwayat dibersihkan', 'warning');
  }, [requireAccount, user, capabilities.mode, getAccessToken, syncTxId]);

  const value = useMemo<WatchlistContextValue>(
    () => ({
      items,
      isSyncing,
      realtimeStatus,
      isInWatchlist,
      getEntry,
      toggleWatchlist,
      updateStatus,
      toggleWatchedEpisode,
      removeFromWatchlist,
      clearWatchlist,
    }),
    [
      items,
      isSyncing,
      realtimeStatus,
      isInWatchlist,
      getEntry,
      toggleWatchlist,
      updateStatus,
      toggleWatchedEpisode,
      removeFromWatchlist,
      clearWatchlist,
    ]
  );

  const liveSubscriber =
    realtimeClient && user && capabilities.mode === 'neon-auth' && sealedState ? (
      <WatchlistLiveSubscriber
        sealedQuery={sealedState.sealedQuery}
        initialRows={sealedState.initialRows}
        refreshQuery={fetchSealedWatchlistQuery}
        onLiveRows={setItems}
        onStatusChange={setRealtimeStatus}
        awaitTxIdRef={awaitTxIdRef}
      />
    ) : null;

  const content = (
    <WatchlistContext.Provider value={value}>
      {liveSubscriber}
      {children}
    </WatchlistContext.Provider>
  );

  return realtimeClient ? (
    <RealtimeProvider client={realtimeClient}>{content}</RealtimeProvider>
  ) : (
    content
  );
}

