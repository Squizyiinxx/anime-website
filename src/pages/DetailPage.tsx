import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Film,
  Play,
  Share2,
  Star,
  Tv,
  Users,
} from 'lucide-react';
import { useKitsuEnrichment, useMediaDetail } from '@/hooks/useAnimeQueries';
import { usePageSeo } from '@/hooks/usePageSeo';
import { useWatchlist } from '@/hooks/useWatchlist';
import { showToast } from '@/lib/alerts';
import { WatchHub } from '@/components/anime/WatchHub';
import { MediaRail } from '@/components/anime/MediaRail';
import { TrailerModal } from '@/components/anime/TrailerModal';
import { DetailSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  formatCompactNumber,
  formatCountdown,
  formatFormat,
  formatRelationType,
  formatScore,
  formatSeason,
  formatSource,
  formatStatus,
  getPreferredTitle,
  sanitizeHexColor,
  stripHtml,
} from '@/lib/format';
import type { MediaType, WatchlistStatus } from '@/types/anilist';

interface DetailPageProps {
  mediaType?: MediaType;
}

const EPISODE_CHUNK = 24;

export default function DetailPage({ mediaType = 'ANIME' }: DetailPageProps) {
  const { id } = useParams();
  const { hash } = useLocation();
  const numericId = Number(id);

  const { data: media, isLoading, isError, refetch } = useMediaDetail(numericId, mediaType);
  const { data: kitsu } = useKitsuEnrichment(
    media?.idMal,
    media ? getPreferredTitle(media.title) : '',
    Boolean(media && mediaType === 'ANIME')
  );
  const { getEntry, toggleWatchlist, updateStatus, toggleWatchedEpisode } = useWatchlist();

  const [trailerOpen, setTrailerOpen] = useState(false);
  const [epPageState, setEpPageState] = useState({ id: numericId, page: 0 });
  const [synopsisState, setSynopsisState] = useState({ id: numericId, expanded: false });

  const episodePage = epPageState.id === numericId ? epPageState.page : 0;
  const expandedSynopsis = synopsisState.id === numericId ? synopsisState.expanded : false;
  const setEpisodePage = (page: number) => setEpPageState({ id: numericId, page });
  const toggleSynopsis = () =>
    setSynopsisState({ id: numericId, expanded: !expandedSynopsis });

  const seoTitle = media ? getPreferredTitle(media.title) : '';
  const seoSynopsis = media ? stripHtml(media.description).slice(0, 158) : '';
  const detailJsonLd = useMemo(() => {
    if (!media) return null;
    const schemaType =
      mediaType === 'MANGA' ? 'Book' : media.format === 'MOVIE' ? 'Movie' : 'TVSeries';
    const ld: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': schemaType,
      name: seoTitle,
      description: stripHtml(media.description).slice(0, 320),
      image: media.bannerImage || media.coverImage.extraLarge,
      genre: media.genres,
    };
    if (media.episodes && schemaType === 'TVSeries') {
      ld.numberOfEpisodes = media.episodes;
    }
    if (media.averageScore) {
      ld.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: (media.averageScore / 10).toFixed(1),
        bestRating: '10',
        worstRating: '1',
        ratingCount: Math.max(1, media.popularity || 100),
      };
    }
    return ld;
  }, [media, mediaType, seoTitle]);

  usePageSeo({
    title: seoTitle
      ? `${seoTitle} - Sinopsis, Rating & Tempat Nonton Resmi | Animexx`
      : 'Detail Anime & Manga | Animexx',
    description:
      seoSynopsis ||
      'Lihat sinopsis, skor komunitas, daftar episode, dan tempat nonton atau baca resmi di Animexx.',
    path: mediaType === 'MANGA' ? `/manga/${numericId}` : `/details/${numericId}`,
    image: media?.bannerImage || media?.coverImage.extraLarge || null,
    type: mediaType === 'MANGA' ? 'book' : media?.format === 'MOVIE' ? 'video.movie' : 'video.tv_show',
    jsonLd: detailJsonLd,
  });

  useEffect(() => {
    if (hash === '#nonton' && media) {
      const target = document.getElementById('nonton');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash, media]);

  const savedEntry = media ? getEntry(media.id) : undefined;
  const watchedSet = useMemo(
    () => new Set(savedEntry?.watchedEpisodes ?? []),
    [savedEntry?.watchedEpisodes]
  );

  if (isLoading) return <DetailSkeleton />;

  if (isError || !media) {
    return (
      <div className="mx-auto max-w-3xl px-4 pb-20 pt-32">
        <EmptyState
          variant="error"
          title="Judul tidak ditemukan"
          description="Data anime atau manga yang diminta tidak tersedia atau terjadi gangguan jaringan."
          actionLabel="Coba Lagi"
          onAction={() => {
            void refetch();
          }}
        />
      </div>
    );
  }

  const title = getPreferredTitle(media.title);
  const accent = sanitizeHexColor(media.coverImage.color);
  const score = formatScore(media.averageScore);
  const synopsis = stripHtml(media.description);
  const youtubeTrailerId = media.trailer?.site === 'youtube' ? media.trailer.id : null;
  const isManga = media.type === 'MANGA';

  const totalEpisodes = media.episodes ?? (media.nextAiringEpisode ? media.nextAiringEpisode.episode - 1 : 0);
  const chunkCount = totalEpisodes > 0 ? Math.ceil(totalEpisodes / EPISODE_CHUNK) : 0;
  const chunkStart = episodePage * EPISODE_CHUNK + 1;
  const chunkEnd = Math.min(totalEpisodes, (episodePage + 1) * EPISODE_CHUNK);

  const recommendations = media.recommendations.nodes
    .map((n) => n.mediaRecommendation)
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const mainStudio = media.studios?.nodes?.[0]?.name;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Link halaman berhasil disalin!', 'success');
    } catch {
      showToast('Salin URL langsung dari address bar browser.', 'info');
    }
  };

  return (
    <div className="min-h-screen bg-[#07090F] pb-24">
      <div className="relative h-[300px] w-full overflow-hidden sm:h-[380px] lg:h-[440px]">
        <img
          src={media.bannerImage || media.coverImage.extraLarge}
          alt={title}
          className="h-full w-full object-cover object-center scale-105 blur-[1px] sm:blur-0"
        />
        <div
          className="absolute inset-0 opacity-35"
          style={{
            background: `radial-gradient(circle at 25% 30%, ${accent}55, transparent 60%)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090F] via-[#07090F]/55 to-[#07090F]/40" />
      </div>

      <div className="relative z-10 mx-auto -mt-36 max-w-7xl space-y-10 px-4 sm:-mt-44 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:gap-8">
          <div className="mx-auto w-44 shrink-0 sm:w-52 md:mx-0 md:w-56">
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#0E121C] shadow-2xl shadow-black/70">
              <img
                src={media.coverImage.extraLarge || media.coverImage.large}
                alt={title}
                className="aspect-[2/3] w-full object-cover"
              />
            </div>

            {savedEntry ? (
              <div className="mt-3">
                <label className="sr-only" htmlFor="watchlist-status">Status Watchlist</label>
                <select
                  id="watchlist-status"
                  value={savedEntry.status}
                  onChange={(e) => updateStatus(media.id, e.target.value as WatchlistStatus)}
                  className="w-full cursor-pointer rounded-xl border border-[#F5B731]/40 bg-[#0E121C] px-3 py-2 text-xs font-bold text-[#FCD34D] focus:outline-none"
                >
                  <option value="plan">Status: Rencana {isManga ? 'Baca' : 'Tonton'}</option>
                  <option value="watching">Status: Sedang {isManga ? 'Dibaca' : 'Ditonton'}</option>
                  <option value="completed">Status: Selesai</option>
                </select>
              </div>
            ) : null}
          </div>

          <div className="flex-1 space-y-4 md:pt-12">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#F5B731]/16 border border-[#F5B731]/35 px-3 py-1 text-xs font-bold text-[#FCD34D]">
                {formatFormat(media.format)}
              </span>
              <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 text-xs font-semibold text-slate-200">
                {formatStatus(media.status)}
              </span>
              {score ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-[#FCD34D] tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#F5B731] text-[#F5B731]" />
                  {score} / 10
                </span>
              ) : null}
              {media.nextAiringEpisode ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 border border-rose-500/35 px-3 py-1 text-xs font-bold text-rose-300 tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  Ep {media.nextAiringEpisode.episode} dalam {formatCountdown(media.nextAiringEpisode.timeUntilAiring)}
                </span>
              ) : null}
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
                {title}
              </h1>
              {(() => {
                const subTitles = [
                  media.title.romaji && media.title.romaji.toLowerCase() !== title.toLowerCase()
                    ? media.title.romaji
                    : null,
                  media.title.native && media.title.native.toLowerCase() !== title.toLowerCase()
                    ? media.title.native
                    : null,
                ].filter(Boolean);
                return subTitles.length > 0 ? (
                  <p className="mt-1.5 text-sm text-slate-400">{subTitles.join(' • ')}</p>
                ) : null;
              })()}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isManga ? (
                <a
                  href="#nonton"
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#F5B731] px-6 py-3 text-sm font-extrabold text-[#07090F] shadow-xl shadow-[#F5B731]/20 transition hover:bg-[#FFCA4B]"
                >
                  <Play className="h-4.5 w-4.5 fill-[#07090F]" />
                  Baca Sekarang
                </a>
              ) : (
                <Link
                  to={`/watch/${media.id}`}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#F5B731] px-6 py-3 text-sm font-extrabold text-[#07090F] shadow-xl shadow-[#F5B731]/20 transition hover:bg-[#FFCA4B]"
                >
                  <Play className="h-4.5 w-4.5 fill-[#07090F]" />
                  Tonton Sekarang
                </Link>
              )}

              {youtubeTrailerId ? (
                <button
                  type="button"
                  onClick={() => setTrailerOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/14 bg-white/8 px-5 py-3 text-sm font-bold text-white transition hover:border-white/28 hover:bg-white/14"
                >
                  <Tv className="h-4.5 w-4.5 text-[#F5B731]" />
                  Putar Trailer
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => toggleWatchlist(media)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl border px-5 py-3 text-sm font-bold transition ${
                  savedEntry
                    ? 'border-[#F5B731]/55 bg-[#F5B731]/16 text-[#FCD34D]'
                    : 'border-white/14 bg-[#0E121C] text-slate-200 hover:border-white/28 hover:bg-white/10'
                }`}
              >
                {savedEntry ? <BookmarkCheck className="h-4.5 w-4.5" /> : <Bookmark className="h-4.5 w-4.5" />}
                {savedEntry ? 'Tersimpan' : '+ Watchlist'}
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleShare();
                }}
                aria-label="Bagikan halaman"
                className="inline-flex cursor-pointer items-center justify-center rounded-2xl border border-white/12 bg-[#0E121C] p-3 text-slate-300 transition hover:border-white/25 hover:text-white"
              >
                <Share2 className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {media.genres.map((genre) => (
                <Link
                  key={genre}
                  to={`/explore?genre=${encodeURIComponent(genre)}`}
                  className="rounded-xl border border-white/8 bg-[#0E121C] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#F5B731]/50 hover:text-[#FCD34D]"
                >
                  {genre}
                </Link>
              ))}
            </div>

            <div className="rounded-2xl border border-white/8 bg-[#0E121C]/75 p-4 sm:p-5">
              <p
                className={`whitespace-pre-line text-sm leading-relaxed text-slate-300 ${
                  expandedSynopsis ? '' : 'line-clamp-4'
                }`}
              >
                {synopsis}
              </p>
              {synopsis.length > 260 ? (
                <button
                  type="button"
                  onClick={toggleSynopsis}
                  className="mt-2 cursor-pointer text-xs font-bold text-[#F5B731] hover:underline"
                >
                  {expandedSynopsis ? 'Tampilkan lebih sedikit' : 'Baca selengkapnya'}
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-3">
                <p className="text-[11px] font-medium text-slate-400">
                  {isManga ? 'Chapter / Volume' : 'Episode & Durasi'}
                </p>
                <p className="mt-1 font-display text-sm font-bold text-white tabular-nums">
                  {isManga
                    ? `${media.chapters ?? '?'} Ch • ${media.volumes ?? '?'} Vol`
                    : `${media.episodes ?? '?'} Ep • ${media.duration ?? '?'} mnt`}
                </p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-3">
                <p className="text-[11px] font-medium text-slate-400">Musim / Rilis</p>
                <p className="mt-1 font-display text-sm font-bold text-white">
                  {formatSeason(media.season, media.seasonYear || media.startDate?.year)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-3">
                <p className="text-[11px] font-medium text-slate-400">
                  {mainStudio ? 'Studio' : 'Sumber'}
                </p>
                <p className="mt-1 truncate font-display text-sm font-bold text-white">
                  {mainStudio || formatSource(media.source)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-3">
                <p className="text-[11px] font-medium text-slate-400">Popularitas</p>
                <p className="mt-1 inline-flex items-center gap-1 font-display text-sm font-bold text-white tabular-nums">
                  <Users className="h-3.5 w-3.5 text-[#F5B731]" />
                  {formatCompactNumber(media.popularity)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <WatchHub media={media} kitsuLinks={kitsu?.streamingLinks ?? []} />

        {!isManga && media.streamingEpisodes.length === 0 && (kitsu?.episodes?.length ?? 0) > 0 ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Panduan Episode ({kitsu?.episodes.length}+ Episode)
                </h2>
                <p className="text-xs text-slate-400">
                  Daftar episode dan cuplikan gambar dari serial ini.
                </p>
              </div>
              <Link
                to={`/watch/${media.id}`}
                className="text-xs font-bold text-[#F5B731] hover:underline"
              >
                Buka Ruang Nonton &rarr;
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {kitsu!.episodes.slice(0, 8).map((ep) => (
                <Link
                  key={ep.id}
                  to={`/watch/${media.id}`}
                  className="group overflow-hidden rounded-2xl border border-white/8 bg-[#0E121C] transition hover:-translate-y-0.5 hover:border-[#F5B731]/50"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                    {ep.thumbnail ? (
                      <img
                        src={ep.thumbnail}
                        alt={ep.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-600">
                        <Film className="h-8 w-8" />
                      </div>
                    )}
                    <span className="absolute left-2 top-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold text-[#FCD34D] backdrop-blur-md tabular-nums">
                      Ep {ep.number}
                    </span>
                  </div>
                  <div className="p-3">
                    <p className="line-clamp-1 text-xs font-semibold text-slate-200 group-hover:text-[#FCD34D]">
                      {ep.title}
                    </p>
                    {ep.airdate ? (
                      <p className="mt-0.5 text-[11px] text-slate-500">{ep.airdate}</p>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {!isManga && media.streamingEpisodes.length > 0 ? (
          <section className="space-y-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Episode Streaming Tersedia ({media.streamingEpisodes.length})
              </h2>
              <p className="text-xs text-slate-400">
                Pilih episode untuk langsung membuka halaman nonton.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {media.streamingEpisodes.slice(0, 12).map((ep, idx) => (
                <Link
                  key={`${ep.url ?? idx}`}
                  to={`/watch/${media.id}?ep=${idx + 1}`}
                  className="group overflow-hidden rounded-2xl border border-white/8 bg-[#0E121C] transition hover:-translate-y-0.5 hover:border-[#F5B731]/50"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                    {ep.thumbnail ? (
                      <img
                        src={ep.thumbnail}
                        alt={ep.title || `Episode ${idx + 1}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-600">
                        <Film className="h-8 w-8" />
                      </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition group-hover:opacity-100">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F5B731] text-[#07090F] shadow-xl">
                        <Play className="h-5 w-5 fill-current translate-x-[1px]" />
                      </span>
                    </div>
                    <span className="absolute left-2 top-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold text-[#FCD34D] backdrop-blur-md tabular-nums">
                      Ep {idx + 1}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <p className="line-clamp-1 text-xs font-semibold text-slate-200 group-hover:text-[#FCD34D]">
                      {ep.title || `Episode ${idx + 1}`}
                    </p>
                    <Play className="h-3.5 w-3.5 shrink-0 text-[#F5B731]" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {!isManga && totalEpisodes > 0 ? (
          <section className="space-y-4 rounded-3xl border border-white/8 bg-[#0E121C]/75 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                  Pelacak Progres Episode
                </h2>
                <p className="text-xs text-slate-400">
                  Klik nomor episode untuk menandai yang sudah kamu tonton ({watchedSet.size} / {totalEpisodes} selesai).
                </p>
              </div>
              {chunkCount > 1 ? (
                <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
                  {Array.from({ length: chunkCount }, (_, idx) => {
                    const start = idx * EPISODE_CHUNK + 1;
                    const end = Math.min(totalEpisodes, (idx + 1) * EPISODE_CHUNK);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setEpisodePage(idx)}
                        className={`shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold tabular-nums transition ${
                          episodePage === idx
                            ? 'bg-[#F5B731] text-[#07090F]'
                            : 'border border-white/10 bg-[#07090F] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {start}-{end}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
              {Array.from({ length: chunkEnd - chunkStart + 1 }, (_, i) => {
                const epNum = chunkStart + i;
                const watched = watchedSet.has(epNum);
                return (
                  <button
                    key={epNum}
                    type="button"
                    onClick={() => toggleWatchedEpisode(media, epNum)}
                    className={`flex cursor-pointer items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-bold tabular-nums transition ${
                      watched
                        ? 'border-[#F5B731]/60 bg-[#F5B731]/18 text-[#FCD34D]'
                        : 'border-white/8 bg-[#07090F] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {watched ? <Check className="h-3 w-3" /> : null}
                    {epNum}
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {media.characters.edges.length > 0 ? (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">
              Karakter &amp; Pengisi Suara
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {media.characters.edges.map((edge) => {
                const va = edge.voiceActors[0];
                return (
                  <div
                    key={edge.node.id}
                    className="flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-white/8 bg-[#0E121C] p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={edge.node.image.large}
                        alt={edge.node.name.full}
                        loading="lazy"
                        className="h-16 w-12 shrink-0 rounded-xl object-cover bg-slate-900"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-white">
                          {edge.node.name.full}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {edge.role === 'MAIN' ? 'Karakter Utama' : 'Pendukung'}
                        </p>
                      </div>
                    </div>
                    {va ? (
                      <div className="flex min-w-0 items-center gap-3 text-right">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-200">
                            {va.name.full}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">Seiyuu (JP)</p>
                        </div>
                        <img
                          src={va.image.medium}
                          alt={va.name.full}
                          loading="lazy"
                          className="h-16 w-12 shrink-0 rounded-xl object-cover bg-slate-900"
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {media.relations.edges.length > 0 ? (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Seri Terkait</h2>
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
              {media.relations.edges.slice(0, 10).map((rel) => (
                <Link
                  key={`${rel.relationType}-${rel.node.id}`}
                  to={rel.node.type === 'MANGA' ? `/manga/${rel.node.id}` : `/details/${rel.node.id}`}
                  className="group flex w-64 shrink-0 items-center gap-3 rounded-2xl border border-white/8 bg-[#0E121C] p-2.5 transition hover:border-[#F5B731]/50"
                >
                  <img
                    src={rel.node.coverImage.large}
                    alt={getPreferredTitle(rel.node.title)}
                    loading="lazy"
                    className="h-20 w-14 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-[#F5B731]">
                      {formatRelationType(rel.relationType)}
                    </p>
                    <p className="mt-0.5 line-clamp-2 font-display text-xs font-bold text-white group-hover:text-[#FCD34D]">
                      {getPreferredTitle(rel.node.title)}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatFormat(rel.node.format)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {recommendations.length > 0 ? (
          <MediaRail
            title="Rekomendasi Serupa"
            subtitle="Penggemar judul ini juga menyukai seri berikut"
            items={recommendations}
          />
        ) : null}
      </div>

      <TrailerModal
        youtubeId={trailerOpen ? youtubeTrailerId : null}
        title={title}
        onClose={() => setTrailerOpen(false)}
      />
    </div>
  );
}
