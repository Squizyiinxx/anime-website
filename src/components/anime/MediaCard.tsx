import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Clock, Play, Star } from 'lucide-react';
import type { MediaCardItem } from '@/types/anilist';
import {
  formatCountdown,
  formatFormat,
  formatScore,
  getPreferredTitle,
} from '@/lib/format';
import { hasPlayableYouTubeLinks } from '@/lib/streaming';
import { useWatchlist } from '@/hooks/useWatchlist';
import { optimizeImageUrl } from '@/lib/imageUrl';

interface MediaCardProps {
  media: MediaCardItem;
  rank?: number;
  linkToWatch?: boolean;
}

export const MediaCard = memo(function MediaCard({
  media,
  rank,
  linkToWatch = false,
}: MediaCardProps) {
  const { isInWatchlist, toggleWatchlist } = useWatchlist();
  const saved = isInWatchlist(media.id);
  const title = getPreferredTitle(media.title);
  const score = formatScore(media.averageScore);
  const detailPath =
    media.type === 'MANGA'
      ? `/manga/${media.id}`
      : linkToWatch
      ? `/watch/${media.id}`
      : `/details/${media.id}`;
  const canWatchInApp = media.type === 'ANIME' && hasPlayableYouTubeLinks(media.externalLinks);

  const handlePrefetch = () => {
    if (media.type === 'MANGA' || !linkToWatch) {
      void import('@/pages/DetailPage');
    } else {
      void import('@/pages/WatchPage');
    }
  };

  return (
    <article className="card-grid-item group relative flex flex-col">
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-white/8 bg-[#0E121C] shadow-lg shadow-black/40 transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:border-[#F5B731]/45 group-hover:shadow-2xl group-hover:shadow-[#F5B731]/10">
        <Link to={detailPath} onMouseEnter={handlePrefetch} onFocus={handlePrefetch} className="block h-full w-full" aria-label={title}>
          <img
            src={optimizeImageUrl(media.coverImage.extraLarge || media.coverImage.large, 300, 72)}
            alt={title}
            width={220}
            height={330}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07090F] via-[#07090F]/15 to-transparent opacity-85 transition-opacity group-hover:opacity-95" />
        </Link>

        <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5">
          {rank !== undefined ? (
            <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-[#F5B731] px-2 font-display text-xs font-extrabold text-[#07090F] shadow-md tabular-nums">
              #{rank}
            </span>
          ) : null}
          {score ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#07090F]/80 px-2 py-1 text-xs font-bold text-[#FCD34D] backdrop-blur-md tabular-nums">
              <Star className="h-3 w-3 fill-[#F5B731] text-[#F5B731]" />
              {score}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWatchlist(media);
          }}
          aria-label={saved ? `Hapus ${title} dari Watchlist` : `Simpan ${title} ke Watchlist`}
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl backdrop-blur-md transition ${
            saved
              ? 'bg-[#F5B731] text-[#07090F] shadow-md'
              : 'bg-[#07090F]/75 text-white opacity-90 hover:bg-[#F5B731] hover:text-[#07090F] sm:opacity-0 sm:group-hover:opacity-100'
          }`}
        >
          {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
        </button>

        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex flex-wrap items-center justify-between gap-1.5">
          {canWatchInApp ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-400 px-2 py-0.5 text-[10px] font-extrabold text-[#07090F] shadow-md">
              <Play className="h-2.5 w-2.5 fill-current" />
              Gratis
            </span>
          ) : (
            <span className="rounded-md bg-white/12 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase backdrop-blur-md">
              {formatFormat(media.format)}
            </span>
          )}
          {media.nextAiringEpisode ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-md tabular-nums">
              <Clock className="h-2.5 w-2.5" />
              Ep {media.nextAiringEpisode.episode} • {formatCountdown(media.nextAiringEpisode.timeUntilAiring)}
            </span>
          ) : media.episodes ? (
            <span className="rounded-md bg-[#07090F]/80 px-2 py-0.5 text-[10px] font-semibold text-slate-200 backdrop-blur-md tabular-nums">
              {media.episodes} Ep
            </span>
          ) : media.chapters ? (
            <span className="rounded-md bg-[#07090F]/80 px-2 py-0.5 text-[10px] font-semibold text-slate-200 backdrop-blur-md tabular-nums">
              {media.chapters} Ch
            </span>
          ) : null}
        </div>
      </div>

      <Link to={detailPath} className="mt-2.5 block px-0.5">
        <h3 className="line-clamp-2 font-display text-sm font-bold leading-snug text-slate-100 transition-colors group-hover:text-[#F5B731]">
          {title}
        </h3>
        <p className="mt-1 truncate text-xs text-slate-400">
          {media.genres.slice(0, 2).join(' • ') || (media.seasonYear ? String(media.seasonYear) : 'Anime')}
        </p>
      </Link>
    </article>
  );
});
