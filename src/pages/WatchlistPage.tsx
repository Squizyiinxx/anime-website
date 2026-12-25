import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Clock,
  Cloud,
  Compass,
  Database,
  Flame,
  History,
  Lock,
  LogIn,
  Play,
  Radio,
  Star,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { usePageSeo } from '@/hooks/usePageSeo';
import { useWatchlist } from '@/hooks/useWatchlist';
import { confirmDialog } from '@/lib/alerts';
import { formatFormat, formatScore } from '@/lib/format';
import { fetchCommunityTrending, type CommunityTrendingItem } from '@/lib/neonFunctions';
import type { WatchlistStatus } from '@/types/anilist';

type FilterTab = 'all' | WatchlistStatus | 'manga' | 'history';

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'watching', label: 'Sedang Ditonton' },
  { key: 'plan', label: 'Rencana Tonton' },
  { key: 'completed', label: 'Selesai' },
  { key: 'manga', label: 'Manga' },
  { key: 'history', label: 'Riwayat Terbaru' },
];

function formatUpdatedAt(ms: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

export default function WatchlistPage() {
  usePageSeo({
    title: 'Watchlist & Riwayat Saya | Animexx',
    description: 'Kelola daftar anime dan manga pribadi kamu di Animexx.',
    path: '/watchlist',
    noIndex: true,
  });
  const { user, isLoading: authLoading, capabilities } = useAuth();
  const { items, isSyncing, realtimeStatus, updateStatus, removeFromWatchlist, clearWatchlist } =
    useWatchlist();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [communityTrending, setCommunityTrending] = useState<CommunityTrendingItem[]>([]);

  useEffect(() => {
    let active = true;
    async function loadCommunity() {
      if (!capabilities.functionUrls.userhub) return;
      const res = await fetchCommunityTrending(capabilities.functionUrls.userhub);
      if (active) setCommunityTrending(res.items);
    }
    void loadCommunity();
    return () => {
      active = false;
    };
  }, [capabilities.functionUrls.userhub, items.length]);

  if (!authLoading && !user) {
    return (
      <div className="min-h-screen bg-[#07090F] px-4 pb-24 pt-28 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-gradient-to-br from-[#0F1524] via-[#0E121C] to-[#080B12] p-8 text-center shadow-2xl sm:p-10">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F5B731]/16 text-[#F5B731]">
            <Lock className="h-8 w-8" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Watchlist &amp; Riwayat Khusus Pengguna Terdaftar
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-300">
            Data pribadi seperti <strong className="text-white">Watchlist</strong>, status{' '}
            <strong className="text-white">Sedang / Rencana / Selesai</strong>, dan{' '}
            <strong className="text-white">progres episode</strong> tersimpan aman di akun kamu dan bisa dibuka kembali lewat Google atau Email.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#F5B731] px-6 py-3 text-sm font-extrabold text-[#07090F] shadow-xl shadow-[#F5B731]/20 transition hover:bg-[#FFCA4B]"
            >
              <LogIn className="h-4 w-4" />
              Masuk / Daftar Akun
            </Link>
            <Link
              to="/free"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/12 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:border-emerald-400/50 hover:text-emerald-300"
            >
              <Play className="h-4 w-4 fill-current" />
              Tetap Nonton Gratis Tanpa Akun
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filtered =
    filter === 'history'
      ? [...items].sort((a, b) => b.updatedAt - a.updatedAt)
      : items.filter((item) => {
          if (filter === 'all') return true;
          if (filter === 'manga') return item.type === 'MANGA';
          return item.type === 'ANIME' && item.status === filter;
        });

  const handleClearAll = async () => {
    const confirmed = await confirmDialog({
      title: 'Bersihkan Semua Watchlist?',
      text: `Semua ${items.length} judul dan riwayat progres episode di akunmu akan dihapus permanen.`,
      confirmText: 'Ya, Bersihkan Semua',
      cancelText: 'Batal',
      danger: true,
    });
    if (confirmed) {
      await clearWatchlist();
    }
  };

  const handleRemoveOne = async (id: number, title: string) => {
    const confirmed = await confirmDialog({
      title: 'Hapus dari Watchlist?',
      text: `"${title}" beserta catatan progres episodenya akan dihapus dari akunmu.`,
      confirmText: 'Hapus',
      cancelText: 'Batal',
      danger: true,
    });
    if (confirmed) {
      await removeFromWatchlist(id);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090F] pb-24 pt-24 sm:pt-28">
      <div className="mx-auto max-w-7xl space-y-7 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-[#F5B731] uppercase">
                <Bookmark className="h-3.5 w-3.5" />
                Koleksi Akun • {user?.name}
              </p>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  capabilities.mode === 'neon-auth'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {capabilities.mode === 'neon-auth' ? (
                  <>
                    <Cloud className="h-3 w-3" />
                    Tersimpan di Akun
                  </>
                ) : (
                  <>
                    <Database className="h-3 w-3" />
                    Tersimpan Lokal
                  </>
                )}
              </span>
              {capabilities.mode === 'neon-auth' && realtimeStatus === 'live' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-bold text-sky-300">
                  <Radio className="h-3 w-3 animate-pulse" />
                  Sinkron Otomatis
                </span>
              ) : null}
            </div>
            <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              Watchlist &amp; Riwayat ({items.length})
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {isSyncing
                ? 'Memuat daftar tontonan kamu...'
                : 'Kelola daftar tontonan, status berjalan/rencana/selesai, dan riwayat episode kamu.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E121C] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/25"
            >
              <History className="h-3.5 w-3.5 text-[#F5B731]" />
              Profil &amp; Statistik
            </Link>
            {items.length > 0 ? (
              <button
                type="button"
                onClick={() => void handleClearAll()}
                className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Bersihkan Semua
              </button>
            ) : null}
          </div>
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`shrink-0 cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
                filter === tab.key
                  ? 'bg-[#F5B731] text-[#07090F]'
                  : 'border border-white/10 bg-[#0E121C] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-white/8 bg-[#0E121C]/75 px-6 py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5B731]/15 text-[#F5B731]">
              <Bookmark className="h-7 w-7" />
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              {items.length === 0 ? 'Watchlist akun masih kosong' : 'Belum ada item di kategori ini'}
            </h2>
            <p className="mt-2 max-w-md text-sm text-slate-400">
              Simpan anime favorit atau tandai episode yang selesai ditonton untuk melihat riwayatnya di sini.
            </p>
            <Link
              to="/explore"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F5B731] px-5 py-2.5 text-sm font-bold text-[#07090F] transition hover:bg-[#FFCA4B]"
            >
              <Compass className="h-4 w-4" />
              Jelajahi Anime
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((entry) => {
              const score = formatScore(entry.score);
              const detailPath =
                entry.type === 'MANGA' ? `/manga/${entry.id}` : `/watch/${entry.id}`;
              const progress =
                entry.episodes && entry.episodes > 0
                  ? Math.min(100, Math.round((entry.watchedEpisodes.length / entry.episodes) * 100))
                  : 0;

              return (
                <article
                  key={entry.id}
                  className="flex gap-3.5 rounded-2xl border border-white/8 bg-[#0E121C] p-3.5 transition hover:border-white/20"
                >
                  <Link to={detailPath} className="shrink-0">
                    <img
                      src={entry.coverImage}
                      alt={entry.title}
                      loading="lazy"
                      className="h-34 w-22 rounded-xl object-cover bg-slate-900"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-white/8 px-2 py-0.5 text-[10px] font-bold text-slate-200 uppercase">
                          {formatFormat(entry.format)}
                        </span>
                        {score ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FCD34D] tabular-nums">
                            <Star className="h-3 w-3 fill-[#F5B731]" />
                            {score}
                          </span>
                        ) : null}
                      </div>
                      <Link to={detailPath}>
                        <h3 className="mt-1.5 line-clamp-2 font-display text-sm font-bold text-white hover:text-[#F5B731]">
                          {entry.title}
                        </h3>
                      </Link>

                      <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-slate-500">
                        <Clock className="h-3 w-3" />
                        {formatUpdatedAt(entry.updatedAt)}
                        {entry.lastWatchedEpisode ? ` • Ep ${entry.lastWatchedEpisode}` : ''}
                      </p>

                      {entry.type === 'ANIME' ? (
                        <div className="mt-2">
                          <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                            <span>Progres Episode</span>
                            <span>
                              {entry.watchedEpisodes.length} / {entry.episodes ?? '?'}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-[#F5B731] transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <select
                        aria-label={`Ubah status ${entry.title}`}
                        value={entry.status}
                        onChange={(e) =>
                          void updateStatus(entry.id, e.target.value as WatchlistStatus)
                        }
                        className="flex-1 cursor-pointer rounded-xl border border-white/10 bg-[#07090F] px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:border-[#F5B731]/50 focus:outline-none"
                      >
                        <option value="plan">Rencana Tonton</option>
                        <option value="watching">Sedang Ditonton</option>
                        <option value="completed">Selesai</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleRemoveOne(entry.id, entry.title)}
                        aria-label={`Hapus ${entry.title}`}
                        className="cursor-pointer rounded-xl border border-white/10 bg-[#07090F] p-1.5 text-slate-400 transition hover:border-rose-500/40 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {communityTrending.length > 0 ? (
          <section className="space-y-3 pt-4">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-white">
              <Flame className="h-5 w-5 text-[#F5B731]" />
              Sering Disimpan Penonton Lain
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {communityTrending.map((item) => (
                <Link
                  key={`${item.type}_${item.id}`}
                  to={item.type === 'MANGA' ? `/manga/${item.id}` : `/watch/${item.id}`}
                  className="flex items-center gap-3 rounded-2xl border border-white/8 bg-[#0E121C] p-3 transition hover:border-[#F5B731]/40"
                >
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    loading="lazy"
                    className="h-14 w-10 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-xs font-bold text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {item.saveCount} pengguna menyimpan
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
