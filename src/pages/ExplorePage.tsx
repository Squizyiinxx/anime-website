import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useExploreMedia, useGenres } from '@/hooks/useAnimeQueries';
import { usePageSeo } from '@/hooks/usePageSeo';
import { useDebounce } from '@/hooks/useDebounce';
import { MediaCard } from '@/components/anime/MediaCard';
import { CardGridSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import type { MediaFormat, MediaSort, MediaStatus } from '@/types/anilist';

const SORT_OPTIONS: { value: MediaSort; label: string }[] = [
  { value: 'POPULARITY_DESC', label: 'Terpopuler' },
  { value: 'TRENDING_DESC', label: 'Sedang Trending' },
  { value: 'SCORE_DESC', label: 'Rating Tertinggi' },
  { value: 'FAVOURITES_DESC', label: 'Paling Difavoritkan' },
  { value: 'START_DATE_DESC', label: 'Rilis Terbaru' },
];

const FORMAT_OPTIONS: { value: MediaFormat | ''; label: string }[] = [
  { value: '', label: 'Semua Format' },
  { value: 'TV', label: 'TV Series' },
  { value: 'MOVIE', label: 'Movie' },
  { value: 'OVA', label: 'OVA' },
  { value: 'ONA', label: 'ONA' },
  { value: 'SPECIAL', label: 'Spesial' },
];

const STATUS_OPTIONS: { value: MediaStatus | ''; label: string }[] = [
  { value: '', label: 'Semua Status' },
  { value: 'RELEASING', label: 'Sedang Tayang' },
  { value: 'FINISHED', label: 'Selesai' },
  { value: 'NOT_YET_RELEASED', label: 'Segera Tayang' },
];

const PLATFORM_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Semua Platform' },
  { value: 'YouTube', label: 'YouTube (Gratis)' },
  { value: 'Bilibili TV', label: 'Bstation (Bilibili)' },
  { value: 'Netflix', label: 'Netflix' },
  { value: 'Crunchyroll', label: 'Crunchyroll' },
  { value: 'iQ', label: 'iQIYI' },
  { value: 'WeTV', label: 'WeTV' },
  { value: 'Disney Plus', label: 'Disney+' },
  { value: 'Amazon Prime Video', label: 'Prime Video' },
];

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const genre = searchParams.get('genre') || '';
  const format = (searchParams.get('format') || '') as MediaFormat | '';
  const status = (searchParams.get('status') || '') as MediaStatus | '';
  const platform = searchParams.get('platform') || '';
  const sort = (searchParams.get('sort') || 'POPULARITY_DESC') as MediaSort;
  const page = Math.max(1, Number(searchParams.get('page') || '1'));

  const [draftState, setDraftState] = useState({ synced: initialQuery, value: initialQuery });
  const searchInput = draftState.synced === initialQuery ? draftState.value : initialQuery;
  const setSearchInput = (value: string) => setDraftState({ synced: initialQuery, value });
  const debouncedSearch = useDebounce(searchInput, 380);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') {
      next.delete('page');
    }
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const currentQ = searchParams.get('q') || '';
    if (debouncedSearch.trim() !== currentQ) {
      const next = new URLSearchParams(searchParams);
      if (debouncedSearch.trim()) {
        next.set('q', debouncedSearch.trim());
      } else {
        next.delete('q');
      }
      next.delete('page');
      setSearchParams(next, { replace: true });
    }
  }, [debouncedSearch, searchParams, setSearchParams]);

  const { data: genres = [] } = useGenres();
  const { data, isLoading, isFetching, isError, refetch } = useExploreMedia({
    type: 'ANIME',
    search: debouncedSearch.trim() || undefined,
    genre: genre || undefined,
    format,
    status,
    licensedBy: platform || undefined,
    sort,
    page,
    perPage: 24,
  });

  const hasActiveFilters = Boolean(searchInput.trim() || genre || format || status || platform || sort !== 'POPULARITY_DESC');

  usePageSeo({
    title: genre
      ? `Anime Genre ${genre} Terbaik & Terbaru | Animexx`
      : platform
      ? `Anime Resmi di ${platform === 'Bilibili TV' ? 'Bstation' : platform} | Animexx`
      : 'Jelajah Katalog Anime Lengkap & Resmi | Animexx',
    description:
      'Cari dan filter ribuan katalog anime berdasarkan genre, status tayang, format TV/Movie/OVA, rating komunitas, dan platform streaming resmi.',
    path: '/explore',
  });

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#07090F] pb-24 pt-24 sm:pt-28">
      <div className="mx-auto max-w-7xl space-y-7 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#F5B731] uppercase">
              Katalog Anime
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              {platform ? `Tersedia di ${platform === 'Bilibili TV' ? 'Bstation' : platform}` : genre ? `Genre ${genre}` : 'Jelajahi Semua Anime'}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Filter berdasarkan genre, status tayang, format, dan rating komunitas.
            </p>
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-rose-400/50 hover:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filter
            </button>
          ) : null}
        </div>

        <div className="space-y-4 rounded-3xl border border-white/8 bg-[#0E121C]/90 p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari judul anime..."
                className="w-full rounded-xl border border-white/10 bg-[#07090F] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 transition focus:border-[#F5B731]/60 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:col-span-8">
              <select
                aria-label="Filter format"
                value={format}
                onChange={(e) => updateParam('format', e.target.value)}
                className="rounded-xl border border-white/10 bg-[#07090F] px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-[#F5B731]/60 focus:outline-none sm:text-sm"
              >
                {FORMAT_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              <select
                aria-label="Filter platform streaming"
                value={platform}
                onChange={(e) => updateParam('platform', e.target.value)}
                className="rounded-xl border border-white/10 bg-[#07090F] px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-[#F5B731]/60 focus:outline-none sm:text-sm"
              >
                {PLATFORM_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              <select
                aria-label="Filter status"
                value={status}
                onChange={(e) => updateParam('status', e.target.value)}
                className="rounded-xl border border-white/10 bg-[#07090F] px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-[#F5B731]/60 focus:outline-none sm:text-sm"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              <select
                aria-label="Urutkan anime"
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="rounded-xl border border-white/10 bg-[#07090F] px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-[#F5B731]/60 focus:outline-none sm:text-sm"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {genres.length > 0 ? (
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400" />
              <div className="no-scrollbar flex gap-2 overflow-x-auto py-0.5">
                <button
                  type="button"
                  onClick={() => updateParam('genre', '')}
                  className={`shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    !genre
                      ? 'bg-[#F5B731] text-[#07090F]'
                      : 'border border-white/8 bg-[#07090F] text-slate-300 hover:border-white/20'
                  }`}
                >
                  Semua Genre
                </button>
                {genres.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => updateParam('genre', genre === g ? '' : g)}
                    className={`shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      genre === g
                        ? 'bg-[#F5B731] text-[#07090F]'
                        : 'border border-white/8 bg-[#07090F] text-slate-300 hover:border-[#F5B731]/40 hover:text-white'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {isLoading ? (
          <CardGridSkeleton count={18} />
        ) : isError ? (
          <EmptyState
            variant="error"
            title="Gagal memuat katalog"
            description="Terjadi kendala saat memuat katalog. Coba muat ulang sebentar lagi."
            actionLabel="Coba Lagi"
            onAction={() => {
              void refetch();
            }}
          />
        ) : !data?.media.length ? (
          <EmptyState
            title="Tidak ada anime yang cocok"
            description="Coba ubah kata kunci pencarian atau reset filter genre & status."
            actionLabel="Reset Filter"
            onAction={resetFilters}
          />
        ) : (
          <div className={`space-y-8 transition-opacity ${isFetching ? 'opacity-65' : 'opacity-100'}`}>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {data.media.map((item) => (
                <MediaCard key={item.id} media={item} />
              ))}
            </div>

            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateParam('page', String(page - 1))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E121C] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#F5B731]/50 hover:text-[#F5B731] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </button>
              <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-bold text-[#F5B731] tabular-nums">
                Halaman {data.pageInfo.currentPage}
              </span>
              <button
                type="button"
                disabled={!data.pageInfo.hasNextPage}
                onClick={() => updateParam('page', String(page + 1))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E121C] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#F5B731]/50 hover:text-[#F5B731] disabled:cursor-not-allowed disabled:opacity-35"
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
