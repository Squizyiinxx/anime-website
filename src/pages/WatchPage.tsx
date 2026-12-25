import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Maximize2,
  Minimize2,
  Play,
  Share2,
  Sparkles,
  Star,
  Tv,
} from 'lucide-react';
import {
  useKitsuEnrichment,
  useMediaDetail,
  usePlaylistEntries,
  useYouTubeSourcesMeta,
} from '@/hooks/useAnimeQueries';
import { useAuth } from '@/hooks/useAuth';
import { usePageSeo } from '@/hooks/usePageSeo';
import { useWatchlist } from '@/hooks/useWatchlist';
import { showToast } from '@/lib/alerts';
import { YouTubePlaylistPlayer } from '@/components/anime/YouTubePlaylistPlayer';
import { WatchEpisodeSidebar } from '@/components/anime/WatchEpisodeSidebar';
import { WatchHub } from '@/components/anime/WatchHub';
import { MediaRail } from '@/components/anime/MediaRail';
import { DetailSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import { resolveWatchLinks } from '@/lib/streaming';
import {
  formatFormat,
  formatScore,
  formatSeason,
  formatStatus,
  getPreferredTitle,
} from '@/lib/format';

interface PlayerSource {
  id: string;
  listId: string | null;
  videoId: string | null;
  label: string;
  subtitle: string;
  externalUrl: string;
  kind: 'playlist' | 'video' | 'trailer';
  isRestricted: boolean;
  isUltra: boolean;
}

const PLAYLIST_PAGE_SIZE = 16;

export default function WatchPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const numericId = Number(id);
  const initialEpParam = Math.max(0, Number(searchParams.get('ep') || '1') - 1);

  const { data: media, isLoading, isError, refetch } = useMediaDetail(numericId, 'ANIME');
  const title = media ? getPreferredTitle(media.title) : '';

  const { data: kitsu } = useKitsuEnrichment(media?.idMal, title, Boolean(media));
  const { capabilities } = useAuth();
  const { getEntry, toggleWatchlist, toggleWatchedEpisode } = useWatchlist();

  const [selectedSourceState, setSelectedSourceState] = useState({ id: numericId, sourceId: '' });
  const [playlistState, setPlaylistState] = useState<{
    key: string;
    activeIdx: number;
    page: number;
    autoPlay: boolean;
  }>({
    key: '',
    activeIdx: initialEpParam,
    page: Math.floor(initialEpParam / PLAYLIST_PAGE_SIZE),
    autoPlay: false,
  });
  const [theaterWide, setTheaterWide] = useState(false);

  const savedEntry = media ? getEntry(media.id) : undefined;
  const watchedSet = useMemo(
    () => new Set(savedEntry?.watchedEpisodes ?? []),
    [savedEntry?.watchedEpisodes]
  );

  const resolved = useMemo(
    () => (media ? resolveWatchLinks(media, kitsu?.streamingLinks ?? []) : null),
    [media, kitsu?.streamingLinks]
  );

  const youtubeEmbeds = useMemo(() => resolved?.youtubeEmbeds ?? [], [resolved]);
  const ytMetaQueries = useYouTubeSourcesMeta(youtubeEmbeds);

  const sources = useMemo<PlayerSource[]>(() => {
    if (!media) return [];
    const list: PlayerSource[] = youtubeEmbeds.map((yt, idx) => {
      const meta = ytMetaQueries[idx]?.data;
      const author = meta?.author_name || yt.channelHint;
      const rawTitle = meta?.title || '';
      const isUltra = rawTitle.toUpperCase().includes('ULTRA');
      const isViz =
        yt.isLikelyRestricted || author.toLowerCase().includes('vizmedia');

      return {
        id: yt.id,
        listId: yt.listId,
        videoId: yt.videoId,
        label:
          yt.kind === 'playlist'
            ? `${author}${isUltra ? ' (Member ULTRA)' : isViz ? ' (Buka di YouTube)' : ' (Gratis)'}`
            : author,
        subtitle: rawTitle || 'Playlist YouTube Resmi',
        externalUrl: yt.watchUrl,
        kind: yt.kind,
        isRestricted: isViz,
        isUltra,
      };
    });

    if (media.trailer?.site === 'youtube' && media.trailer.id) {
      list.push({
        id: `trailer-${media.trailer.id}`,
        listId: null,
        videoId: media.trailer.id,
        label: 'Trailer Resmi',
        subtitle: `Cuplikan resmi ${title}`,
        externalUrl: `https://www.youtube.com/watch?v=${media.trailer.id}`,
        kind: 'trailer',
        isRestricted: false,
        isUltra: false,
      });
    }
    return list;
  }, [media, title, youtubeEmbeds, ytMetaQueries]);

  const activeSourceId =
    selectedSourceState.id === numericId &&
    sources.some((s) => s.id === selectedSourceState.sourceId)
      ? selectedSourceState.sourceId
      : sources[0]?.id ?? '';
  const activeSource = sources.find((s) => s.id === activeSourceId) ?? null;

  const { data: playlistEntries = [], isLoading: isLoadingPlaylist } = usePlaylistEntries(
    activeSource?.kind === 'playlist' ? activeSource.listId : null,
    capabilities.functionUrls.userhub
  );

  const currentSourceKey = `${numericId}-${activeSource?.id ?? 'none'}`;

  const watchJsonLd = useMemo(() => {
    if (!media || !title) return null;
    return {
      '@context': 'https://schema.org',
      '@type': media.format === 'MOVIE' ? 'Movie' : 'TVSeries',
      name: title,
      image: media.bannerImage || media.coverImage.extraLarge,
      genre: media.genres,
      ...(media.episodes ? { numberOfEpisodes: media.episodes } : {}),
    };
  }, [media, title]);

  usePageSeo({
    title: title ? `Nonton ${title} Resmi & Gratis | Animexx` : 'Ruang Nonton Anime Resmi | Animexx',
    description: title
      ? `Tonton ${title} secara legal melalui YouTube resmi atau platform streaming berlisensi lengkap dengan daftar episode dan catatan progres di Animexx.`
      : 'Ruang nonton anime resmi dan legal di Animexx.',
    path: `/watch/${numericId}`,
    image: media?.bannerImage || media?.coverImage.extraLarge || null,
    type: media?.format === 'MOVIE' ? 'video.movie' : 'video.tv_show',
    jsonLd: watchJsonLd,
  });
  const activePlaylistIdx =
    playlistState.key === currentSourceKey ? playlistState.activeIdx : initialEpParam;
  const playlistPage =
    playlistState.key === currentSourceKey
      ? playlistState.page
      : Math.floor(initialEpParam / PLAYLIST_PAGE_SIZE);
  const shouldAutoPlay =
    playlistState.key === currentSourceKey ? playlistState.autoPlay : false;

  if (isLoading) return <DetailSkeleton />;

  if (isError || !media || !resolved) {
    return (
      <div className="mx-auto max-w-3xl px-4 pb-20 pt-32">
        <EmptyState
          variant="error"
          title="Ruang nonton tidak tersedia"
          description="Gagal memuat informasi anime. Coba muat ulang halaman."
          actionLabel="Muat Ulang"
          onAction={() => {
            void refetch();
          }}
        />
      </div>
    );
  }

  const isEmbeddablePlaylistMode = Boolean(
    activeSource && activeSource.kind === 'playlist' && activeSource.listId
  );
  const hasFreeEmbeddablePlaylist = sources.some(
    (s) => s.kind === 'playlist' && !s.isRestricted && !s.isUltra
  );

  const selectedPlaylistEntry = isEmbeddablePlaylistMode
    ? playlistEntries[activePlaylistIdx]
    : undefined;
  const playerVideoId = isEmbeddablePlaylistMode
    ? selectedPlaylistEntry?.videoId ?? null
    : activeSource?.videoId ?? null;

  const externalWatchUrl = selectedPlaylistEntry && activeSource?.listId
    ? `https://www.youtube.com/watch?v=${selectedPlaylistEntry.videoId}&list=${activeSource.listId}`
    : activeSource?.externalUrl ?? '#';

  const score = formatScore(media.averageScore);
  const quickWatchButtons = [...resolved.freeOfficialLinks, ...resolved.fallbackLinks].slice(0, 3);
  const recommendations = media.recommendations.nodes
    .map((n) => n.mediaRecommendation)
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Link ruang nonton berhasil disalin!', 'success');
    } catch {
      showToast('Salin URL langsung dari address bar browser.', 'info');
    }
  };

  return (
    <div className="min-h-screen bg-[#05070D] pb-24 pt-20 sm:pt-24">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/details/${media.id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0E121C] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#F5B731]/50 hover:text-[#FCD34D]"
            >
              <ArrowLeft className="h-4 w-4" />
              Detail Anime
            </Link>
            <Link
              to="/free"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Katalog Putar di Web
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheaterWide((prev) => !prev)}
              className="hidden cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E121C] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/25 lg:inline-flex"
            >
              {theaterWide ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              {theaterWide ? 'Mode Normal' : 'Mode Bioskop'}
            </button>
            <button
              type="button"
              onClick={() => toggleWatchlist(media)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                savedEntry
                  ? 'border-[#F5B731]/55 bg-[#F5B731]/16 text-[#FCD34D]'
                  : 'border-white/10 bg-[#0E121C] text-slate-200 hover:border-white/25'
              }`}
            >
              {savedEntry ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              {savedEntry ? 'Tersimpan' : '+ Watchlist'}
            </button>
            <button
              type="button"
              onClick={() => {
                void handleShare();
              }}
              aria-label="Bagikan"
              className="cursor-pointer rounded-xl border border-white/10 bg-[#0E121C] p-2 text-slate-300 transition hover:text-white"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className={`grid gap-6 ${theaterWide ? 'lg:grid-cols-1' : 'lg:grid-cols-12'}`}>
          <div className={`space-y-4 ${theaterWide ? '' : 'lg:col-span-8'}`}>
            <div className="overflow-hidden rounded-3xl border border-white/10 bg-black shadow-2xl shadow-black/80">
              {activeSource ? (
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 text-xs ${
                    activeSource.kind === 'playlist' && !activeSource.isRestricted && !activeSource.isUltra
                      ? 'border-emerald-500/25 bg-emerald-950/60 text-emerald-200'
                      : 'border-amber-500/25 bg-amber-950/45 text-amber-200'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {activeSource.kind === 'playlist' && !activeSource.isRestricted && !activeSource.isUltra ? (
                      <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                    )}
                    <p className="truncate font-semibold">
                      {activeSource.kind === 'playlist' && !activeSource.isRestricted && !activeSource.isUltra
                        ? `Sedang diputar • ${selectedPlaylistEntry?.title || activeSource.subtitle}`
                        : activeSource.isRestricted
                        ? 'Video ini memiliki batas usia di YouTube. Tonton lewat tombol Buka di YouTube atau Bstation.'
                        : activeSource.isUltra
                        ? 'Khusus member Ani-One ULTRA, atau tonton di Bstation / Muse Indonesia'
                        : 'Trailer Resmi • Episode lengkap tersedia di Bstation, Netflix, atau platform resmi di bawah'}
                    </p>
                  </div>

                  {activeSource.kind === 'trailer' ? (
                    <Link
                      to="/free"
                      className="shrink-0 font-bold text-[#FCD34D] hover:underline"
                    >
                      Cari yang Gratis di Web &rarr;
                    </Link>
                  ) : null}
                </div>
              ) : null}

              {activeSource ? (
                <div className="relative aspect-video w-full bg-black">
                  {isEmbeddablePlaylistMode && isLoadingPlaylist && !playerVideoId ? (
                    <div className="flex h-full w-full items-center justify-center bg-black text-xs font-semibold text-slate-400">
                      Memuat episode YouTube Resmi...
                    </div>
                  ) : (
                    <YouTubePlaylistPlayer
                      listId={activeSource.listId}
                      videoId={playerVideoId}
                      selectedIndex={activePlaylistIdx}
                      autoPlay={shouldAutoPlay}
                      title={selectedPlaylistEntry?.title || `${title} - ${activeSource.label}`}
                    />
                  )}
                </div>
              ) : (
                <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden p-6 text-center">
                  <img
                    src={media.bannerImage || media.coverImage.extraLarge}
                    alt={title}
                    className="absolute inset-0 h-full w-full object-cover opacity-25 blur-xs"
                  />
                  <div className="relative z-10 max-w-md space-y-3">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5B731]/20 text-[#F5B731]">
                      <Tv className="h-7 w-7" />
                    </span>
                    <h2 className="font-display text-lg font-bold text-white">
                      Video Belum Tersedia di Sini
                    </h2>
                    <p className="text-xs leading-relaxed text-slate-300">
                      Kamu tetap bisa menonton serial ini lewat pilihan platform resmi di bawah,
                      seperti Bstation, iQIYI, Netflix, atau Muse Indonesia.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 bg-[#0B0F19] px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-center gap-2">
                  {sources.map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() =>
                        setSelectedSourceState({ id: numericId, sourceId: src.id })
                      }
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        activeSource?.id === src.id
                          ? src.kind === 'playlist' && !src.isRestricted && !src.isUltra
                            ? 'bg-emerald-400 text-[#07090F]'
                            : 'bg-[#F5B731] text-[#07090F]'
                          : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Play className="h-3 w-3 fill-current" />
                      {src.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isEmbeddablePlaylistMode && playlistEntries.length > 1 ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={activePlaylistIdx <= 0}
                        onClick={() => {
                          const prevIdx = Math.max(0, activePlaylistIdx - 1);
                          setPlaylistState({
                            key: currentSourceKey,
                            activeIdx: prevIdx,
                            page: Math.floor(prevIdx / PLAYLIST_PAGE_SIZE),
                            autoPlay: true,
                          });
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Ep Sebelumnya
                      </button>
                      <button
                        type="button"
                        disabled={activePlaylistIdx >= playlistEntries.length - 1}
                        onClick={() => {
                          const nextIdx = Math.min(playlistEntries.length - 1, activePlaylistIdx + 1);
                          setPlaylistState({
                            key: currentSourceKey,
                            activeIdx: nextIdx,
                            page: Math.floor(nextIdx / PLAYLIST_PAGE_SIZE),
                            autoPlay: true,
                          });
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        Ep Berikutnya
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : null}

                  {activeSource ? (
                    <a
                      href={externalWatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#F5B731]/50 hover:text-[#FCD34D]"
                    >
                      Buka di YouTube
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-3xl border border-white/8 bg-[#0E121C] p-5 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {hasFreeEmbeddablePlaylist ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                      <Sparkles className="h-3 w-3" />
                      Bisa Ditonton di Sini
                    </span>
                  ) : null}
                  {score ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FCD34D] tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-[#F5B731]" />
                      {score}
                    </span>
                  ) : null}
                  <span className="text-xs text-slate-400">
                    {formatFormat(media.format)} • {formatStatus(media.status)} •{' '}
                    {formatSeason(media.season, media.seasonYear)}
                  </span>
                </div>
                <h1 className="mt-2 font-display text-xl font-bold text-white sm:text-2xl">
                  {title}
                </h1>
              </div>

              <div className="flex flex-wrap gap-2">
                {quickWatchButtons.map((btn) => (
                  <a
                    key={btn.id}
                    href={btn.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/6 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#F5B731]/50 hover:text-[#FCD34D]"
                  >
                    {btn.site}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          <aside className={`${theaterWide ? '' : 'lg:col-span-4'}`}>
            <WatchEpisodeSidebar
              media={media}
              kitsuEpisodes={kitsu?.episodes ?? []}
              isEmbeddablePlaylistMode={isEmbeddablePlaylistMode}
              playlistEntries={playlistEntries}
              isLoadingPlaylist={isLoadingPlaylist}
              activePlaylistIdx={activePlaylistIdx}
              playlistPage={playlistPage}
              pageSize={PLAYLIST_PAGE_SIZE}
              watchedSet={watchedSet}
              onSelectPlaylistEpisode={(idx) => {
                setPlaylistState({
                  key: currentSourceKey,
                  activeIdx: idx,
                  page: Math.floor(idx / PLAYLIST_PAGE_SIZE),
                  autoPlay: true,
                });
              }}
              onChangePlaylistPage={(nextPage) => {
                setPlaylistState((prev) => ({
                  key: currentSourceKey,
                  activeIdx: prev.key === currentSourceKey ? prev.activeIdx : initialEpParam,
                  page: nextPage,
                  autoPlay: prev.key === currentSourceKey ? prev.autoPlay : false,
                }));
              }}
              onToggleWatched={(epNum) => toggleWatchedEpisode(media, epNum)}
            />
          </aside>
        </div>

        <WatchHub media={media} kitsuLinks={kitsu?.streamingLinks ?? []} hideTheaterBanner />

        {recommendations.length > 0 ? (
          <MediaRail
            title="Lanjut Nonton Rekomendasi Serupa"
            items={recommendations}
          />
        ) : null}
      </div>
    </div>
  );
}

