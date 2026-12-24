import { createContext } from 'react';
import type { MediaCardItem, WatchlistEntry, WatchlistStatus } from '@/types/anilist';

export type WatchlistRealtimeState =
  | 'off'
  | 'connecting'
  | 'live'
  | 'stale'
  | 'error'
  | 'closed';

export interface WatchlistContextValue {
  items: WatchlistEntry[];
  isSyncing: boolean;
  realtimeStatus: WatchlistRealtimeState;
  isInWatchlist: (id: number) => boolean;
  getEntry: (id: number) => WatchlistEntry | undefined;
  toggleWatchlist: (media: MediaCardItem, status?: WatchlistStatus) => Promise<void>;
  updateStatus: (id: number, status: WatchlistStatus) => Promise<void>;
  toggleWatchedEpisode: (media: MediaCardItem, episodeNumber: number) => Promise<void>;
  removeFromWatchlist: (id: number) => Promise<void>;
  clearWatchlist: () => Promise<void>;
}

export const WatchlistContext = createContext<WatchlistContextValue | null>(null);
