import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Play,
  Search,
  ShieldCheck,
  Tv,
  X,
} from 'lucide-react';
import { useExploreMedia, useGenres } from '@/hooks/useAnimeQueries';
import { usePageSeo } from '@/hooks/usePageSeo';
import { useDebounce } from '@/hooks/useDebounce';
import { hasPlayableYouTubeLinks } from '@/lib/streaming';
import { MediaCard } from '@/components/anime/MediaCard';
import { CardGridSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';

type FreePlatformKey = 'YouTube' | 'Bilibili TV' | 'iQ';

const FREE_PLATFORMS: {
  key: FreePlatformKey;
  label: string;
  desc: string;
}[] = [
  {
    key: 'YouTube',
    label: 'YouTube Resmi (Putar di Web)',
    desc: 'Koleksi Muse Asia, Ani-One Asia, dan kanal resmi yang bisa langsung diputar di sini',
  },
  {
    key: 'Bilibili TV',
    label: 'Bstation / Bilibili (Sub Indo)',
    desc: 'Katalog anime Sub Indo paling lengkap & gratis/freemium di Indonesia',
  },
  {
    key: 'iQ',
    label: 'iQIYI (Sub Indo)',
    desc: 'Koleksi anime populer gratis dengan subtitle Bahasa Indonesia',
  },
];

const OFFICIAL_CHANNELS = [
  {
    name: 'Muse Indonesia',
    tag: 'Gratis • Sub Indo',
    url: 'https://www.youtube.com/@MuseIndonesia/playlists',
    color: '#EF4444',
  },
  {
    name: 'Ani-One Indonesia',
    tag: 'Gratis • Sub Indo',
    url: 'https://www.youtube.com/@AniOneIndonesia/playlists',
    color: '#F97316',
  },
  {
    name: 'Muse Asia',
    tag: 'Gratis • Eng Sub',
    url: 'https://www.youtube.com/@MuseAsia/playlists',
    color: '#EC4899',
  },
  {
    name: 'Ani-One Asia',
    tag: 'Free & ULTRA',
    url: 'https://www.youtube.com/@AniOneAsia/playlists',
    color: '#F59E0B',
  },
  {
    name: 'Bstation Anime ID',
    tag: 'Gratis / VIP • ID',
    url: 'https://www.bilibili.tv/id/anime',
    color: '#00A1D6',
  },
];

export default function FreeWatchPage() {
  const [platform, setPlatform] = useState<FreePlatformKey>('YouTube');
  const [onlyDirectEmbed, setOnlyDirectEmbed] = useState(true);
  const [genre, setGenre] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);

  usePageSeo({
    title: 'Nonton Anime Gratis & Resmi Sub Indo / Eng Sub | Animexx',
    description:
      'Kumpulan anime berlisensi gratis dan legal di YouTube Resmi (Muse Asia, Muse Indonesia, Ani-One), Bstation, dan iQIYI yang bisa langsung ditonton tanpa iklan berbahaya.',
    path: '/free',
  });

  const debouncedSearch = useDebounce(searchInput, 360);
  const { data: genres = [] } = useGenres();

  const { data, isLoading, isFetching, isError, refetch } = useExploreMedia({
    type: 'ANIME',
    licensedBy: platform,
    genre: genre || undefined,
    search: debouncedSearch.trim() || undefined,
    sort: debouncedSearch.trim() ? undefined : 'POPULARITY_DESC',
    page,
    perPage: 24,
  });

  const rawItems = data?.media ?? [];
  const displayedItems =
    platform === 'YouTube' && onlyDirectEmbed
      ? rawItems.filter((item) => hasPlayableYouTubeLinks(item.externalLinks))
      : rawItems;

  return (
    <div className="min-h-screen bg-[#07090F] pb-24 pt-24 sm:pt-28">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        {/* Hero Header */}
        <div className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950/50 via-[#0E121C] to-[#0B0F1A] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-3 py-1 text-xs font-extrabold text-[#07090F]">
                  <Play className="h-3.5 w-3.5 fill-current" />
                  100% Gratis &amp; Legal
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Tanpa Iklan Berbahaya
                </span>
              </div>
              <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
                Nonton Anime Gratis &amp; Resmi
              </h1>
              <p className="text-sm leading-relaxed text-slate-300">
                Koleksi anime berlisensi gratis di <strong className="text-white">YouTube Resmi</strong> (bisa langsung
                diputar di sini) serta katalog gratis/freemium Sub Indo di{' '}
                <strong className="text-white">Bstation</strong> dan{' '}
                <strong className="text-white">iQIYI</strong>.
              </p>
            </div>

            <div className="relative w-full lg:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari anime gratis..."
                className="w-full rounded-2xl border border-white/12 bg-[#07090F]/90 py-3 pl-10 pr-9 text-sm text-white placeholder-slate-500 transition focus:border-emerald-400/60 focus:outline-none"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setPage(1);
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Curated Indonesian Free Official Channels */}
          <div className="mt-6 border-t border-white/8 pt-5">
            <p className="mb-3 text-xs font-bold tracking-wider text-slate-400 uppercase">
              Kanal Resmi Gratis (Sub Indo &amp; Asia)
            </p>
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {OFFICIAL_CHANNELS.map((ch) => (
                <a
                  key={ch.name}
                  href={ch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex shrink-0 items-center gap-2.5 rounded-2xl border border-white/10 bg-[#07090F]/85 px-3.5 py-2.5 transition hover:-translate-y-0.5 hover:border-white/25"
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${ch.color}22` }}
                  >
                    <Tv className="h-4 w-4" style={{ color: ch.color }} />
                  </span>
                  <div>
                    <p className="font-display text-xs font-bold text-white group-hover:text-emerald-300">
                      {ch.name}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400">{ch.tag}</p>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-500 group-hover:text-white" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Platform Switcher + Controls */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {FREE_PLATFORMS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    setPlatform(p.key);
                    setPage(1);
                  }}
                  className={`shrink-0 cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                    platform === p.key
                      ? 'bg-emerald-400 text-[#07090F]'
                      : 'border border-white/10 bg-[#0E121C] text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {platform === 'YouTube' ? (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-[#0E121C] px-3.5 py-2 text-xs font-semibold text-slate-200">
                <input
                  type="checkbox"
                  checked={onlyDirectEmbed}
                  onChange={(e) => setOnlyDirectEmbed(e.target.checked)}
                  className="h-4 w-4 accent-emerald-400"
                />
                Hanya yang bisa diputar langsung
              </label>
            ) : null}
          </div>

          <p className="text-xs text-slate-400">
            {FREE_PLATFORMS.find((p) => p.key === platform)?.desc}
          </p>

          {/* Genre Filter Strip */}
          {genres.length > 0 ? (
            <div className="no-scrollbar flex gap-2 overflow-x-auto py-0.5">
              <button
                type="button"
                onClick={() => {
                  setGenre('');
                  setPage(1);
                }}
                className={`shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  !genre
                    ? 'bg-[#F5B731] text-[#07090F]'
                    : 'border border-white/8 bg-[#0E121C] text-slate-300 hover:border-white/20'
                }`}
              >
                Semua Genre
              </button>
              {genres.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGenre(genre === g ? '' : g);
                    setPage(1);
                  }}
                  className={`shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    genre === g
                      ? 'bg-[#F5B731] text-[#07090F]'
                      : 'border border-white/8 bg-[#0E121C] text-slate-300 hover:border-[#F5B731]/40 hover:text-white'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Grid Results */}
        {isLoading ? (
          <CardGridSkeleton count={12} />
        ) : isError ? (
          <EmptyState
            variant="error"
            title="Gagal memuat katalog gratis"
            description="Gagal memuat katalog saat ini. Coba muat ulang sebentar lagi."
            actionLabel="Coba Lagi"
            onAction={() => {
              void refetch();
            }}
          />
        ) : displayedItems.length === 0 ? (
          <EmptyState
            title="Tidak ada judul di halaman ini"
            description={
              onlyDirectEmbed && platform === 'YouTube'
                ? 'Matikan filter "Hanya yang bisa diputar langsung" atau buka halaman berikutnya.'
                : 'Coba ubah kata kunci pencarian atau pilih genre lain.'
            }
            actionLabel={onlyDirectEmbed && platform === 'YouTube' ? 'Tampilkan Semua YouTube' : 'Reset'}
            onAction={() => {
              if (onlyDirectEmbed && platform === 'YouTube') {
                setOnlyDirectEmbed(false);
              } else {
                setSearchInput('');
                setGenre('');
                setPage(1);
              }
            }}
          />
        ) : (
          <div className={`space-y-8 transition-opacity ${isFetching ? 'opacity-65' : 'opacity-100'}`}>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {displayedItems.map((item) => (
                <MediaCard key={item.id} media={item} linkToWatch />
              ))}
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E121C] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-emerald-400/50 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </button>
              <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-bold text-emerald-300 tabular-nums">
                Halaman {page}
              </span>
              <button
                type="button"
                disabled={!data?.pageInfo.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E121C] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-emerald-400/50 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-35"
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
