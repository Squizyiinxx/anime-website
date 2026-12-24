import { useQueries, useQuery, keepPreviousData } from '@tanstack/react-query';
import {
  fetchDaySchedule,
  fetchExploreMedia,
  fetchGenres,
  fetchHomeFeed,
  fetchMangaCatalog,
  fetchMediaDetail,
  fetchMoviesCatalog,
  fetchQuickSearch,
} from '@/lib/anilist';
import { fetchKitsuEnrichment } from '@/lib/kitsu';
import { fetchPlaylistEntries, fetchYouTubeOEmbed, type PlayableYouTubeSource } from '@/lib/streaming';
import type { ExploreFilters, MediaSort, MediaType } from '@/types/anilist';

export function useHomeFeed() {
  return useQuery({
    queryKey: ['home-feed'],
    queryFn: ({ signal }) => fetchHomeFeed(signal),
    staleTime: 1000 * 60 * 10,
  });
}

export function useGenres() {
  return useQuery({
    queryKey: ['genres'],
    queryFn: ({ signal }) => fetchGenres(signal),
    staleTime: 1000 * 60 * 60,
  });
}

export function useExploreMedia(filters: ExploreFilters) {
  return useQuery({
    queryKey: ['explore', filters],
    queryFn: ({ signal }) => fetchExploreMedia(filters, signal),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
}

export function useQuickSearch(query: string, type: MediaType) {
  return useQuery({
    queryKey: ['quick-search', type, query],
    queryFn: ({ signal }) => fetchQuickSearch(query, type, signal),
    enabled: query.trim().length >= 2,
    staleTime: 1000 * 60 * 5,
  });
}

export function useMediaDetail(id: number, type: MediaType = 'ANIME') {
  return useQuery({
    queryKey: ['media-detail', type, id],
    queryFn: ({ signal }) => fetchMediaDetail(id, type, signal),
    enabled: Number.isFinite(id) && id > 0,
    staleTime: 1000 * 60 * 15,
  });
}

export function useDaySchedule(startUnix: number, endUnix: number) {
  return useQuery({
    queryKey: ['schedule', startUnix, endUnix],
    queryFn: ({ signal }) => fetchDaySchedule(startUnix, endUnix, signal),
    staleTime: 1000 * 60 * 5,
  });
}

export function useMoviesCatalog(sort: MediaSort, page: number) {
  return useQuery({
    queryKey: ['movies', sort, page],
    queryFn: ({ signal }) => fetchMoviesCatalog(sort, page, signal),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 10,
  });
}

export function useMangaCatalog(sort: MediaSort, search: string, page: number) {
  return useQuery({
    queryKey: ['manga', sort, search, page],
    queryFn: ({ signal }) => fetchMangaCatalog(sort, search, page, signal),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 10,
  });
}

export function useKitsuEnrichment(
  malId: number | null | undefined,
  fallbackTitle: string,
  enabled: boolean
) {
  return useQuery({
    queryKey: ['kitsu-enrichment', malId ?? 0, fallbackTitle],
    queryFn: ({ signal }) => fetchKitsuEnrichment(malId ?? null, fallbackTitle, signal),
    enabled: enabled && Boolean(malId || fallbackTitle),
    staleTime: 1000 * 60 * 30,
    retry: 0,
  });
}

export function useYouTubeSourcesMeta(sources: PlayableYouTubeSource[]) {
  return useQueries({
    queries: sources.map((src) => ({
      queryKey: ['yt-oembed', src.watchUrl],
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchYouTubeOEmbed(src.watchUrl, signal),
      staleTime: 1000 * 60 * 60,
      retry: 0,
    })),
  });
}

export function usePlaylistVideosOEmbed(videoIds: string[], offset: number, limit = 16) {
  const slice = videoIds.slice(offset, offset + limit);
  return useQueries({
    queries: slice.map((vid) => ({
      queryKey: ['yt-video-oembed', vid],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchYouTubeOEmbed(`https://www.youtube.com/watch?v=${vid}`, signal),
      staleTime: 1000 * 60 * 60 * 6,
      retry: 0,
    })),
  });
}

export function usePlaylistEntries(
  listId: string | null | undefined,
  userhubBaseUrl?: string | null
) {
  return useQuery({
    queryKey: ['yt-playlist-entries', listId ?? '', userhubBaseUrl ?? ''],
    queryFn: ({ signal }) => fetchPlaylistEntries(listId!, userhubBaseUrl, signal),
    enabled: Boolean(listId),
    staleTime: 1000 * 60 * 30,
    retry: 2,
  });
}
