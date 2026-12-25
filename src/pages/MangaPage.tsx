import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useMangaCatalog } from '@/hooks/useAnimeQueries';
import { usePageSeo } from '@/hooks/usePageSeo';
import { useDebounce } from '@/hooks/useDebounce';
import { MediaCard } from '@/components/anime/MediaCard';
import { CardGridSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import type { MediaSort } from '@/types/anilist';

const MANGA_TABS: { sort: MediaSort; label: string }[] = [
  { sort: 'POPULARITY_DESC', label: 'Terpopuler' },
  { sort: 'SCORE_DESC', label: 'Rating Tertinggi' },
  { sort: 'TRENDING_DESC', label: 'Trending' },
  { sort: 'FAVOURITES_DESC', label: 'Favorit' },
];

export default function MangaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const sort = (searchParams.get('sort') || 'POPULARITY_DESC') as MediaSort;
  const page = Math.max(1, Number(searchParams.get('page') || '1'));

  const [draftState, setDraftState] = useState({ synced: urlQuery, value: urlQuery });
  const searchInput = draftState.synced === urlQuery ? draftState.value : urlQuery;
  const setSearchInput = (value: string) => setDraftState({ synced: urlQuery, value });
  const debouncedSearch = useDebounce(searchInput, 360);

  useEffect(() => {
    if (debouncedSearch.trim() !== urlQuery) {
      const next = new URLSearchParams(searchParams);
      if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim());
      else next.delete('q');
      next.delete('page');
      setSearchParams(next, { replace: true });
    }
  }, [debouncedSearch, urlQuery, searchParams, setSearchParams]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  usePageSeo({
    title: 'Katalog Manga & Light Novel Populer Resmi | Animexx',
    description:
      'Jelajahi manga dan light novel terbaik lengkap dengan rating, jumlah chapter, dan tautan baca resmi seperti MANGA Plus.',
    path: '/manga',
  });

  const { data, isLoading, isFetching, isError, refetch } = useMangaCatalog(
    sort,
    debouncedSearch,
    page
  );

  return (
    <div className="min-h-screen bg-[#07090F] pb-24 pt-24 sm:pt-28">
      <div className="mx-auto max-w-7xl space-y-7 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-[#38BDF8] uppercase">
              <BookOpen className="h-3.5 w-3.5" />
              Perpustakaan Manga
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              Manga &amp; Light Novel
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Temukan manga terpopuler lengkap dengan informasi chapter dan link baca legal.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari manga..."
              className="w-full rounded-2xl border border-white/10 bg-[#0E121C] py-2.5 pl-10 pr-9 text-sm text-white placeholder-slate-500 transition focus:border-[#38BDF8]/60 focus:outline-none"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Hapus pencarian manga"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {MANGA_TABS.map((tab) => (
            <button
              key={tab.sort}
              type="button"
              onClick={() => updateParam('sort', tab.sort)}
              className={`shrink-0 cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
                sort === tab.sort
                  ? 'bg-[#38BDF8] text-[#07090F]'
                  : 'border border-white/10 bg-[#0E121C] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <CardGridSkeleton count={15} />
        ) : isError ? (
          <EmptyState
            variant="error"
            title="Gagal memuat katalog manga"
            description="Katalog manga sedang sibuk. Silakan coba lagi sebentar lagi."
            actionLabel="Muat Ulang"
            onAction={() => {
              void refetch();
            }}
          />
        ) : !data?.media.length ? (
          <EmptyState
            title="Manga tidak ditemukan"
            description={`Tidak ada hasil untuk "${debouncedSearch}". Coba kata kunci lain.`}
            actionLabel="Hapus Pencarian"
            onAction={() => setSearchInput('')}
          />
        ) : (
          <div className={`space-y-8 transition-opacity ${isFetching ? 'opacity-65' : 'opacity-100'}`}>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {data.media.map((manga, idx) => (
                <MediaCard
                  key={manga.id}
                  media={manga}
                  rank={!debouncedSearch && page === 1 && idx < 10 ? idx + 1 : undefined}
                />
              ))}
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateParam('page', String(Math.max(1, page - 1)))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E121C] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#38BDF8]/50 hover:text-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </button>
              <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-bold text-[#38BDF8] tabular-nums">
                Halaman {page}
              </span>
              <button
                type="button"
                disabled={!data.pageInfo.hasNextPage}
                onClick={() => updateParam('page', String(page + 1))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E121C] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#38BDF8]/50 hover:text-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-35"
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
