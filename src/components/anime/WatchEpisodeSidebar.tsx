import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Loader2,
  Play,
  Search,
  Volume2,
} from 'lucide-react';
import type { YouTubePlaylistItem } from '@/lib/streaming';
import type { KitsuEpisode, MediaDetailItem } from '@/types/anilist';

interface WatchEpisodeSidebarProps {
  media: MediaDetailItem;
  kitsuEpisodes: KitsuEpisode[];
  isEmbeddablePlaylistMode: boolean;
  playlistEntries: YouTubePlaylistItem[];
  isLoadingPlaylist: boolean;
  activePlaylistIdx: number;
  playlistPage: number;
  pageSize: number;
  watchedSet: Set<number>;
  onSelectPlaylistEpisode: (index: number) => void;
  onChangePlaylistPage: (nextPage: number) => void;
  onToggleWatched: (episodeNumber: number) => void;
}

interface TrackerEpisode {
  number: number;
  title: string;
  thumbnail: string | null;
  meta: string | null;
}

interface PlaylistRow {
  index: number;
  videoId: string | null;
  title: string;
  thumbnail: string | null;
}

export function WatchEpisodeSidebar({
  media,
  kitsuEpisodes,
  isEmbeddablePlaylistMode,
  playlistEntries,
  isLoadingPlaylist,
  activePlaylistIdx,
  playlistPage,
  pageSize,
  watchedSet,
  onSelectPlaylistEpisode,
  onChangePlaylistPage,
  onToggleWatched,
}: WatchEpisodeSidebarProps) {
  const [epFilterState, setEpFilterState] = useState({ id: media.id, q: '' });

  const playlistRows = useMemo<PlaylistRow[]>(() => {
    if (playlistEntries.length > 0) {
      const rows: PlaylistRow[] = playlistEntries.map((item, idx) => ({
        index: idx,
        videoId: item.videoId,
        title: item.title,
        thumbnail: item.thumbnail,
      }));
      const targetTotal = Math.min(media.episodes ?? playlistEntries.length, 60);
      for (let idx = playlistEntries.length; idx < targetTotal; idx++) {
        rows.push({
          index: idx,
          videoId: null,
          title: `Episode ${idx + 1} (Playlist #${idx + 1})`,
          thumbnail: null,
        });
      }
      return rows;
    }

    const fallbackTotal = Math.min(media.episodes ?? 12, 48);
    return Array.from({ length: fallbackTotal }, (_, idx) => ({
      index: idx,
      videoId: null,
      title: `Episode ${idx + 1}`,
      thumbnail: null,
    }));
  }, [playlistEntries, media.episodes]);

  const trackerEpisodes = useMemo<TrackerEpisode[]>(() => {
    const alEps = media.streamingEpisodes ?? [];
    if (alEps.length > 0) {
      return alEps.map((ep, idx) => {
        const epNum = idx + 1;
        const kitsuMatch = kitsuEpisodes.find((k) => k.number === epNum);
        return {
          number: epNum,
          title: ep.title || kitsuMatch?.title || `Episode ${epNum}`,
          thumbnail: ep.thumbnail || kitsuMatch?.thumbnail || null,
          meta: kitsuMatch?.airdate ?? null,
        };
      });
    }

    if (kitsuEpisodes.length > 0) {
      return kitsuEpisodes.map((ep) => ({
        number: ep.number,
        title: ep.title,
        thumbnail: ep.thumbnail,
        meta:
          [ep.airdate, ep.length ? `${ep.length} mnt` : null]
            .filter(Boolean)
            .join(' • ') || null,
      }));
    }

    const total = Math.min(media.episodes ?? 12, 100);
    return Array.from({ length: total }, (_, idx) => ({
      number: idx + 1,
      title: `Episode ${idx + 1}`,
      thumbnail: null,
      meta: null,
    }));
  }, [media, kitsuEpisodes]);

  const epQuery = epFilterState.id === media.id ? epFilterState.q : '';
  const filteredTrackerEpisodes = epQuery.trim()
    ? trackerEpisodes.filter(
        (ep) =>
          String(ep.number).includes(epQuery.trim()) ||
          ep.title.toLowerCase().includes(epQuery.trim().toLowerCase())
      )
    : trackerEpisodes;

  const pageOffset = playlistPage * pageSize;
  const totalPlaylistVideos = playlistRows.length;
  const totalPlaylistPages = Math.max(1, Math.ceil(totalPlaylistVideos / pageSize));
  const visiblePlaylistRows = playlistRows.slice(pageOffset, pageOffset + pageSize);

  if (isEmbeddablePlaylistMode) {
    return (
      <div className="flex h-full max-h-[620px] flex-col overflow-hidden rounded-3xl border border-white/8 bg-[#0E121C]">
        <div className="space-y-2 border-b border-white/8 px-4 py-4 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-white">
              Daftar Episode
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 tabular-nums">
              {isLoadingPlaylist ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Memuat...
                </>
              ) : (
                `${totalPlaylistVideos} Episode`
              )}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Pilih episode di bawah untuk langsung memutar videonya.
          </p>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {visiblePlaylistRows.map((row) => {
            const isPlaying = row.index === activePlaylistIdx;
            const watched = watchedSet.has(row.index + 1);

            return (
              <div
                key={row.index}
                className={`flex items-center gap-2 rounded-2xl border p-2 transition ${
                  isPlaying
                    ? 'border-emerald-400/70 bg-emerald-500/12 shadow-md shadow-emerald-500/10'
                    : 'border-white/6 bg-[#07090F]/80 hover:border-white/20'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPlaylistEpisode(row.index)}
                  className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                >
                  <div className="relative h-14 w-22 shrink-0 overflow-hidden rounded-xl bg-slate-900">
                    {row.thumbnail ? (
                      <img
                        src={row.thumbnail}
                        alt={row.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-500">
                        <Play className="h-4 w-4 fill-current" />
                      </div>
                    )}
                    <span
                      className={`absolute bottom-1 left-1 rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        isPlaying
                          ? 'bg-emerald-400 text-[#07090F]'
                          : 'bg-black/80 text-white'
                      }`}
                    >
                      Ep {row.index + 1}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`line-clamp-2 text-xs font-semibold ${
                        isPlaying
                          ? 'text-emerald-300'
                          : 'text-slate-200 group-hover:text-white'
                      }`}
                    >
                      {row.title}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                      {isPlaying ? (
                        <>
                          <Volume2 className="h-3 w-3" />
                          Sedang diputar
                        </>
                      ) : (
                        'Putar episode'
                      )}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWatched(row.index + 1)}
                  aria-label={`Tandai episode ${row.index + 1} sudah ditonton`}
                  className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition ${
                    watched
                      ? 'border-[#F5B731] bg-[#F5B731] text-[#07090F]'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>

        {totalPlaylistPages > 1 ? (
          <div className="flex items-center justify-between border-t border-white/8 px-4 py-2.5 text-xs">
            <button
              type="button"
              disabled={playlistPage <= 0}
              onClick={() => onChangePlaylistPage(Math.max(0, playlistPage - 1))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-slate-200 disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="font-bold text-slate-300 tabular-nums">
              Hal {playlistPage + 1} / {totalPlaylistPages}
            </span>
            <button
              type="button"
              disabled={playlistPage >= totalPlaylistPages - 1}
              onClick={() => onChangePlaylistPage(Math.min(totalPlaylistPages - 1, playlistPage + 1))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-slate-200 disabled:opacity-35"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex h-full max-h-[620px] flex-col overflow-hidden rounded-3xl border border-white/8 bg-[#0E121C]">
      <div className="space-y-3 border-b border-white/8 px-4 py-4 sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-white">
            Catatan Episode ({trackerEpisodes.length})
          </h2>
          <span className="rounded-full bg-[#F5B731]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#FCD34D] tabular-nums">
            {watchedSet.size} / {trackerEpisodes.length}
          </span>
        </div>

        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/8 p-3 text-[11px] leading-relaxed text-amber-100/90">
          Tandai episode yang sudah kamu tonton di sini. Untuk menonton videonya, pilih salah satu platform resmi di bawah layar.
        </div>

        {trackerEpisodes.length > 16 ? (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={epQuery}
              onChange={(e) => setEpFilterState({ id: media.id, q: e.target.value })}
              placeholder="Cari nomor / judul episode..."
              className="w-full rounded-xl border border-white/10 bg-[#07090F] py-2 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-[#F5B731]/50 focus:outline-none"
            />
          </div>
        ) : null}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {filteredTrackerEpisodes.map((ep) => {
          const watched = watchedSet.has(ep.number);
          return (
            <button
              key={ep.number}
              type="button"
              onClick={() => onToggleWatched(ep.number)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-2 text-left transition ${
                watched
                  ? 'border-[#F5B731]/55 bg-[#F5B731]/12'
                  : 'border-white/6 bg-[#07090F]/80 hover:border-white/25'
              }`}
            >
              <div className="relative h-14 w-22 shrink-0 overflow-hidden rounded-xl bg-slate-900">
                {ep.thumbnail ? (
                  <img
                    src={ep.thumbnail}
                    alt={ep.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-600">
                    <Film className="h-5 w-5" />
                  </div>
                )}
                <span className="absolute bottom-1 left-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                  Ep {ep.number}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-xs font-semibold text-white">{ep.title}</p>
                <p className="mt-0.5 text-[10px] font-medium text-slate-400">
                  {watched ? 'Sudah ditonton' : ep.meta || 'Tandai sudah ditonton'}
                </p>
              </div>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition ${
                  watched
                    ? 'border-[#F5B731] bg-[#F5B731] text-[#07090F]'
                    : 'border-white/10 bg-white/5 text-slate-500'
                }`}
              >
                <Check className="h-4 w-4" />
              </span>
            </button>
          );
        })}
      </div>

      <div className="border-t border-white/8 p-3">
        <Link
          to="/free"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-3 py-2.5 text-xs font-extrabold text-[#07090F] transition hover:bg-emerald-300"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Lihat Anime yang Bisa Diputar di Web
        </Link>
      </div>
    </div>
  );
}
