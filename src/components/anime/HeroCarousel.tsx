import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Flame,
  Play,
  Star,
  Tv,
} from 'lucide-react';
import type { MediaCardItem } from '@/types/anilist';
import {
  formatFormat,
  formatScore,
  formatSeason,
  getPreferredTitle,
  stripHtml,
} from '@/lib/format';
import { useWatchlist } from '@/hooks/useWatchlist';
import { optimizeImageUrl } from '@/lib/imageUrl';

interface HeroCarouselProps {
  items: MediaCardItem[];
  onPlayTrailer: (youtubeId: string, title: string) => void;
}

export function HeroCarousel({ items, onPlayTrailer }: HeroCarouselProps) {
  const slides = items.filter((item) => item.bannerImage || item.coverImage.extraLarge).slice(0, 6);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const { isInWatchlist, toggleWatchlist } = useWatchlist();

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const active = slides[safeIndex];

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  if (!active) return null;

  const title = getPreferredTitle(active.title);
  const score = formatScore(active.averageScore);
  const synopsis = stripHtml(active.description);
  const saved = isInWatchlist(active.id);
  const youtubeTrailerId = active.trailer?.site === 'youtube' ? active.trailer.id : null;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % slides.length);

  return (
    <section
      aria-label="Spotlight Anime Trending"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative min-h-[560px] w-full overflow-hidden sm:min-h-[620px] lg:min-h-[680px]"
    >
      <div className="absolute inset-0">
        <img
          key={active.id}
          src={optimizeImageUrl(active.bannerImage || active.coverImage.extraLarge, 960, 72)}
          srcSet={`${optimizeImageUrl(active.bannerImage || active.coverImage.extraLarge, 640, 70)} 640w, ${optimizeImageUrl(active.bannerImage || active.coverImage.extraLarge, 1200, 74)} 1200w`}
          sizes="100vw"
          alt={title}
          width={1280}
          height={720}
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center transition-opacity duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07090F] via-[#07090F]/80 to-[#07090F]/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090F] via-[#07090F]/35 to-[#07090F]/60" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[560px] max-w-7xl flex-col justify-end px-4 pb-14 pt-28 sm:min-h-[620px] sm:px-6 sm:pb-16 lg:min-h-[680px] lg:px-8">
        <div className="grid min-w-0 items-end gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5B731]/16 border border-[#F5B731]/35 px-3 py-1 text-xs font-bold text-[#FCD34D]">
                <Flame className="h-3.5 w-3.5 fill-[#F5B731]" />
                Trending #{safeIndex + 1}
              </span>
              {score ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-black/45 px-3 py-1 text-xs font-bold text-white backdrop-blur-md tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#F5B731] text-[#F5B731]" />
                  {score} / 10
                </span>
              ) : null}
              <span className="rounded-full border border-white/10 bg-black/45 px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur-md">
                {formatFormat(active.format)} • {formatSeason(active.season, active.seasonYear)}
              </span>
              {active.episodes ? (
                <span className="hidden rounded-full border border-white/10 bg-black/45 px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur-md sm:inline-block">
                  {active.episodes} Episode
                </span>
              ) : null}
            </div>

            <h2 className="font-display text-2xl font-bold leading-[1.18] text-white break-words sm:text-5xl lg:text-6xl">
              {title}
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {active.genres.slice(0, 4).map((genre) => (
                <Link
                  key={genre}
                  to={`/explore?genre=${encodeURIComponent(genre)}`}
                  className="rounded-lg border border-white/10 bg-white/6 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-[#F5B731]/50 hover:text-[#FCD34D]"
                >
                  {genre}
                </Link>
              ))}
            </div>

            <p className="line-clamp-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {synopsis}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={`/watch/${active.id}`}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#F5B731] px-6 py-3.5 text-sm font-extrabold text-[#07090F] shadow-xl shadow-[#F5B731]/25 transition hover:bg-[#FFCA4B] active:scale-[0.99]"
              >
                <Play className="h-4.5 w-4.5 fill-[#07090F]" />
                Tonton Sekarang
              </Link>

              {youtubeTrailerId ? (
                <button
                  type="button"
                  onClick={() => onPlayTrailer(youtubeTrailerId, title)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-5 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:border-white/30 hover:bg-white/15"
                >
                  <Tv className="h-4.5 w-4.5 text-[#F5B731]" />
                  Lihat Trailer
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => toggleWatchlist(active)}
                aria-label={saved ? `Hapus ${title} dari Watchlist` : `Simpan ${title} ke Watchlist`}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl border px-4 py-3.5 text-sm font-bold backdrop-blur-md transition-colors ${
                  saved
                    ? 'border-[#F5B731]/60 bg-[#F5B731]/20 text-[#FCD34D]'
                    : 'border-white/15 bg-black/40 text-slate-200 hover:border-white/30 hover:bg-white/10'
                }`}
              >
                {saved ? <BookmarkCheck className="h-4.5 w-4.5" /> : <Bookmark className="h-4.5 w-4.5" />}
                <span className="hidden sm:inline">{saved ? 'Di Watchlist' : 'Watchlist'}</span>
              </button>
            </div>
          </div>

          <div className="hidden lg:col-span-4 lg:flex lg:flex-col lg:items-end lg:gap-4">
            <Link
              to={`/details/${active.id}`}
              className="group relative w-44 overflow-hidden rounded-2xl border border-white/15 bg-[#0E121C] shadow-2xl shadow-black/70 transition-transform duration-300 hover:-translate-y-1"
            >
              <img
                src={optimizeImageUrl(active.coverImage.extraLarge || active.coverImage.large, 320, 75)}
                alt={title}
                width={176}
                height={264}
                decoding="async"
                className="aspect-[2/3] w-full object-cover"
              />
            </Link>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between gap-4">
          <div className="flex flex-1 max-w-md items-center gap-2">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Tampilkan spotlight ${idx + 1}: ${getPreferredTitle(slide.title)}`}
                className="relative h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/20"
              >
                {idx === safeIndex ? (
                  <span
                    key={`bar-${slide.id}-${paused ? 'p' : 'r'}`}
                    className={`block h-full w-full rounded-full bg-[#F5B731] ${
                      paused ? '' : 'hero-progress-bar'
                    }`}
                  />
                ) : idx < safeIndex ? (
                  <span className="block h-full w-full rounded-full bg-[#F5B731]/55" />
                ) : null}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Slide sebelumnya"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/12 bg-black/45 text-white backdrop-blur-md transition hover:border-[#F5B731]/60 hover:text-[#F5B731]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Slide berikutnya"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/12 bg-black/45 text-white backdrop-blur-md transition hover:border-[#F5B731]/60 hover:text-[#F5B731]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
