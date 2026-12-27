import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, CalendarDays, Compass, Sparkles } from 'lucide-react';
import { useHomeFeed } from '@/hooks/useAnimeQueries';
import { usePageSeo } from '@/hooks/usePageSeo';
import { useWatchlist } from '@/hooks/useWatchlist';
import { HeroCarousel } from '@/components/anime/HeroCarousel';
import { MediaRail } from '@/components/anime/MediaRail';
import { TrailerModal } from '@/components/anime/TrailerModal';
import { CardGridSkeleton, HeroSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import { LazySection } from '@/components/ui/LazySection';
import { formatSeason, getCurrentAndNextSeason } from '@/lib/format';

export default function HomePage() {
  const { data, isLoading, isError, refetch } = useHomeFeed();
  const { items: watchlist } = useWatchlist();
  const [trailer, setTrailer] = useState<{ id: string; title: string } | null>(null);

  const { season, year, nextSeason, nextYear } = getCurrentAndNextSeason();

  usePageSeo({
    title: 'Animexx - Nonton & Jelajah Anime Resmi',
    description:
      'Nonton anime resmi gratis, cek jadwal tayang mingguan, film anime, dan katalog manga populer dari YouTube Muse, Ani-One, Bstation, dan iQIYI di Animexx.',
    path: '/',
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#07090F]">
        <h1 className="sr-only">Animexx - Nonton &amp; Jelajah Anime Resmi di Indonesia</h1>
        <HeroSkeleton />
        <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
          <CardGridSkeleton count={6} />
          <CardGridSkeleton count={6} />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 pb-20 pt-32">
        <h1 className="sr-only">Animexx - Nonton &amp; Jelajah Anime Resmi di Indonesia</h1>
        <EmptyState
          variant="error"
          title="Gagal memuat katalog anime"
          description="Server katalog sedang sibuk atau koneksi internetmu terganggu. Coba muat ulang sebentar lagi."
          actionLabel="Muat Ulang"
          onAction={() => {
            void refetch();
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090F]">
      <h1 className="sr-only">Animexx - Nonton &amp; Jelajah Anime Resmi di Indonesia</h1>
      <HeroCarousel
        items={data.trending}
        onPlayTrailer={(id, title) => setTrailer({ id, title })}
      />

      <div className="mx-auto w-full max-w-7xl min-w-0 space-y-14 px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        {watchlist.length > 0 ? (
          <section className="rounded-3xl border border-white/8 bg-[#0E121C]/70 p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5B731]/16 text-[#F5B731]">
                  <Bookmark className="h-4 w-4" />
                </span>
                <h2 className="font-display text-base font-bold text-white sm:text-lg">
                  Lanjutkan dari Watchlist ({watchlist.length})
                </h2>
              </div>
              <Link
                to="/watchlist"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5B731] hover:underline"
              >
                Kelola
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
              {watchlist.slice(0, 8).map((entry) => {
                const progress =
                  entry.episodes && entry.episodes > 0
                    ? Math.min(100, Math.round((entry.watchedEpisodes.length / entry.episodes) * 100))
                    : 0;
                return (
                  <Link
                    key={entry.id}
                    to={entry.type === 'MANGA' ? `/manga/${entry.id}` : `/details/${entry.id}`}
                    className="group flex w-64 shrink-0 items-center gap-3 rounded-2xl border border-white/8 bg-[#07090F]/80 p-2.5 transition hover:border-[#F5B731]/45"
                  >
                    <img
                      src={entry.coverImage}
                      alt={entry.title}
                      loading="lazy"
                      className="h-16 w-12 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold text-white group-hover:text-[#F5B731]">
                        {entry.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                        {entry.watchedEpisodes.length > 0
                          ? `${entry.watchedEpisodes.length}${entry.episodes ? ` / ${entry.episodes}` : ''} Ep ditonton`
                          : entry.status === 'completed'
                          ? 'Selesai ditonton'
                          : 'Rencana tonton'}
                      </p>
                      {progress > 0 ? (
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-[#F5B731]"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      ) : null}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4.5 w-4.5 text-[#F5B731]" />
              <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                Eksplorasi Genre
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/schedule"
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Jadwal Tayang Hari Ini
              </Link>
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#F5B731]/50 hover:text-[#F5B731]"
              >
                <Compass className="h-3.5 w-3.5" />
                Filter Lengkap
              </Link>
            </div>
          </div>

          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {data.genres.map((genre) => (
              <Link
                key={genre}
                to={`/explore?genre=${encodeURIComponent(genre)}`}
                className="shrink-0 rounded-xl border border-white/8 bg-[#0E121C] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:-translate-y-0.5 hover:border-[#F5B731]/55 hover:bg-[#F5B731]/12 hover:text-[#FCD34D]"
              >
                {genre}
              </Link>
            ))}
          </div>
        </section>

        <MediaRail
          title="Trending Sekarang"
          subtitle="Anime paling ramai diperbincangkan minggu ini"
          items={data.trending}
          viewAllTo="/explore?sort=TRENDING_DESC"
          showRank
        />

        <MediaRail
          title="Nonton Gratis Langsung di Web (YouTube Resmi)"
          subtitle="Anime resmi di YouTube seperti Muse Asia dan Ani-One yang bisa diputar langsung di sini"
          items={data.freeYoutube}
          viewAllTo="/free"
        />

        <LazySection minHeight={360}>
          <MediaRail
            title="Populer di Bstation (Sub Indo)"
            subtitle="Serial populer yang tersedia resmi di Bstation / Bilibili Indonesia"
            items={data.bstation}
            viewAllTo="/explore?platform=Bilibili%20TV"
          />
        </LazySection>

        <LazySection minHeight={360}>
          <MediaRail
            title={`Populer Musim ${formatSeason(season, year)}`}
            subtitle="Serial terbaru yang sedang tayang saat ini"
            items={data.seasonal}
            viewAllTo="/explore?status=RELEASING&sort=POPULARITY_DESC"
          />
        </LazySection>

        <LazySection minHeight={360}>
          <MediaRail
            title="Rating Tertinggi Sepanjang Masa"
            subtitle="Mahakarya anime dengan skor tertinggi komunitas global"
            items={data.topRated}
            viewAllTo="/explore?sort=SCORE_DESC"
          />
        </LazySection>

        <LazySection minHeight={360}>
          <MediaRail
            title={`Segera Hadir: ${formatSeason(nextSeason, nextYear)}`}
            subtitle="Judul yang paling dinantikan musim mendatang"
            items={data.upcoming}
            viewAllTo="/explore?status=NOT_YET_RELEASED&sort=POPULARITY_DESC"
          />
        </LazySection>

        <LazySection minHeight={360}>
          <MediaRail
            title="Anime Movie Pilihan"
            subtitle="Film layar lebar anime terbaik dengan visual memukau"
            items={data.movies}
            viewAllTo="/movie"
          />
        </LazySection>
      </div>

      <TrailerModal
        youtubeId={trailer?.id ?? null}
        title={trailer?.title ?? ''}
        onClose={() => setTrailer(null)}
      />
    </div>
  );
}
