import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Clapperboard, Play, Star } from 'lucide-react';
import { useMoviesCatalog } from '@/hooks/useAnimeQueries';
import { usePageSeo } from '@/hooks/usePageSeo';
import { MediaCard } from '@/components/anime/MediaCard';
import { CardGridSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatScore, getPreferredTitle, stripHtml } from '@/lib/format';
import type { MediaSort } from '@/types/anilist';

const MOVIE_TABS: { sort: MediaSort; label: string }[] = [
  { sort: 'POPULARITY_DESC', label: 'Terpopuler' },
  { sort: 'SCORE_DESC', label: 'Rating Tertinggi' },
  { sort: 'TRENDING_DESC', label: 'Trending' },
  { sort: 'START_DATE_DESC', label: 'Terbaru' },
];

export default function MoviePage() {
  const [sort, setSort] = useState<MediaSort>('POPULARITY_DESC');
  const [page, setPage] = useState(1);

  usePageSeo({
    title: 'Rekomendasi Anime Movie Terbaik & Terbaru | Animexx',
    description:
      'Daftar film layar lebar anime rating tertinggi, terpopuler, dan rilis terbaru lengkap dengan sinopsis serta link nonton resmi.',
    path: '/movie',
  });

  const { data, isLoading, isFetching, isError, refetch } = useMoviesCatalog(sort, page);
  const featured = page === 1 ? data?.media.find((m) => m.bannerImage) ?? data?.media[0] : undefined;

  return (
    <div className="min-h-screen bg-[#07090F] pb-24 pt-24 sm:pt-28">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-[#F5B731] uppercase">
              <Clapperboard className="h-3.5 w-3.5" />
              Layar Lebar
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              Anime Movie
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Koleksi film layar lebar anime dengan animasi sinematik terbaik.
            </p>
          </div>

          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {MOVIE_TABS.map((tab) => (
              <button
                key={tab.sort}
                type="button"
                onClick={() => {
                  setSort(tab.sort);
                  setPage(1);
                }}
                className={`shrink-0 cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
                  sort === tab.sort
                    ? 'bg-[#F5B731] text-[#07090F]'
                    : 'border border-white/10 bg-[#0E121C] text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Featured Movie Banner */}
        {featured ? (
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0E121C]">
            <img
              src={featured.bannerImage || featured.coverImage.extraLarge}
              alt={getPreferredTitle(featured.title)}
              className="h-64 w-full object-cover sm:h-80"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#07090F] via-[#07090F]/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07090F] via-transparent to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
              <div className="max-w-xl space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#F5B731] px-2.5 py-0.5 text-[11px] font-extrabold text-[#07090F]">
                    PILIHAN UTAMA
                  </span>
                  {formatScore(featured.averageScore) ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-0.5 text-xs font-bold text-[#FCD34D]">
                      <Star className="h-3 w-3 fill-[#F5B731]" />
                      {formatScore(featured.averageScore)}
                    </span>
                  ) : null}
                </div>
                <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {getPreferredTitle(featured.title)}
                </h2>
                <p className="line-clamp-2 text-xs text-slate-300 sm:text-sm">
                  {stripHtml(featured.description)}
                </p>
                <div className="pt-1">
                  <Link
                    to={`/details/${featured.id}#nonton`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F5B731] px-5 py-2.5 text-xs font-extrabold text-[#07090F] transition hover:bg-[#FFCA4B] sm:text-sm"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Tonton &amp; Lihat Detail
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {isLoading ? (
          <CardGridSkeleton count={12} />
        ) : isError ? (
          <EmptyState
            variant="error"
            title="Gagal memuat daftar film"
            description="Terjadi kendala saat memuat daftar film. Coba muat ulang sebentar lagi."
            actionLabel="Coba Lagi"
            onAction={() => {
              void refetch();
            }}
          />
        ) : !data?.media.length ? (
          <EmptyState title="Film tidak ditemukan" description="Coba ubah kategori urutan di atas." />
        ) : (
          <div className={`space-y-8 transition-opacity ${isFetching ? 'opacity-65' : 'opacity-100'}`}>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {data.media.map((movie, idx) => (
                <MediaCard
                  key={movie.id}
                  media={movie}
                  rank={page === 1 && idx < 10 ? idx + 1 : undefined}
                />
              ))}
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E121C] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#F5B731]/50 hover:text-[#F5B731] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </button>
              <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-bold text-[#F5B731] tabular-nums">
                Halaman {page}
              </span>
              <button
                type="button"
                disabled={!data.pageInfo.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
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
