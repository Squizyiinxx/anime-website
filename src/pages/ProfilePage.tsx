import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Camera,
  CheckCircle2,
  Clock,
  History,
  LogOut,
  Play,
  Radio,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { usePageSeo } from '@/hooks/usePageSeo';
import { useWatchlist } from '@/hooks/useWatchlist';
import { confirmDialog, showAlertModal } from '@/lib/alerts';
import { fetchUserHubActivity, type UserHubActivitySummary } from '@/lib/neonFunctions';

function formatRelativeTime(ms: number | string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

export default function ProfilePage() {
  const {
    user,
    isLoading,
    capabilities,
    profileAvatarUrl,
    profileBio,
    getAccessToken,
    updateProfile,
    removeAvatar,
    signOut,
  } = useAuth();
  const { items, realtimeStatus } = useWatchlist();
  const navigate = useNavigate();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [bioDraft, setBioDraft] = useState<string | null>(null);
  const [savingBio, setSavingBio] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [fnActivity, setFnActivity] = useState<UserHubActivitySummary | null>(null);
  const bioValue = bioDraft ?? profileBio;

  usePageSeo({
    title: 'Profil Akun | Animexx',
    description: 'Kelola profil, foto, dan statistik tontonan akun Animexx.',
    path: '/profile',
    noIndex: true,
  });

  useEffect(() => {
    let active = true;
    async function loadFunctionSummary() {
      if (!user || capabilities.mode !== 'neon-auth' || !capabilities.functionUrls.userhub) {
        setFnActivity(null);
        return;
      }
      const token = await getAccessToken();
      if (!active || !token) return;
      const summary = await fetchUserHubActivity(capabilities.functionUrls.userhub, token);
      if (active) setFnActivity(summary);
    }
    void loadFunctionSummary();
    return () => {
      active = false;
    };
  }, [user, capabilities.mode, capabilities.functionUrls.userhub, getAccessToken, items.length, profileAvatarUrl]);

  if (!isLoading && !user) {
    return <Navigate to="/auth" replace />;
  }

  if (!user) return null;

  const watchingCount = items.filter((i) => i.status === 'watching').length;
  const planCount = items.filter((i) => i.status === 'plan').length;
  const completedCount = items.filter((i) => i.status === 'completed').length;
  const totalEpisodesWatched = items.reduce((sum, i) => sum + i.watchedEpisodes.length, 0);
  const recentHistory = [...items].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8);
  const displayAvatar = profileAvatarUrl || user.image;

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (capabilities.mode !== 'neon-auth' || !capabilities.storageEnabled) {
      await showAlertModal({
        icon: 'info',
        title: 'Ganti Foto Profil Belum Tersedia',
        text: 'Fitur unggah foto profil sedang tidak tersedia saat ini.',
      });
      return;
    }

    setUploadingAvatar(true);
    try {
      const res = await updateProfile({ avatarFile: file });
      if (res.error) {
        await showAlertModal({
          icon: 'error',
          title: 'Upload Gagal',
          text: res.error,
        });
      }
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveBio = async () => {
    setSavingBio(true);
    try {
      const res = await updateProfile({ bio: bioValue });
      if (!res.error) {
        setBioDraft(null);
      } else {
        await showAlertModal({
          icon: 'error',
          title: 'Gagal Menyimpan Catatan',
          text: res.error,
        });
      }
    } finally {
      setSavingBio(false);
    }
  };

  const handleRemoveAvatar = async () => {
    const ok = await confirmDialog({
      title: 'Hapus Foto Profil?',
      text: 'Foto profil kustom kamu akan dihapus.',
      confirmText: 'Ya, Hapus Foto',
      cancelText: 'Batal',
      danger: true,
    });
    if (ok) {
      await removeAvatar();
    }
  };

  const handleLogout = async () => {
    const ok = await confirmDialog({
      title: 'Keluar dari Akun?',
      text: 'Kamu tetap bisa menonton anime tanpa akun, namun Watchlist dan Riwayat baru tersedia setelah masuk kembali.',
      confirmText: 'Ya, Keluar',
      cancelText: 'Batal',
    });
    if (ok) {
      await signOut();
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-[#07090F] pb-24 pt-24 sm:pt-28">
      <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 rounded-3xl border border-white/10 bg-gradient-to-br from-[#101626] via-[#0E121C] to-[#0A0E17] p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex items-center gap-4">
            <div className="relative">
              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt={user.name}
                  className="h-16 w-16 rounded-2xl border border-white/15 object-cover sm:h-20 sm:w-20"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FCD34D] to-[#D97706] font-display text-xl font-extrabold text-[#07090F] sm:h-20 sm:w-20">
                  {initials}
                </div>
              )}
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                title="Ganti foto profil"
                aria-label="Ganti foto profil"
                className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#F5B731] text-[#07090F] shadow-lg transition hover:bg-[#FFCA4B] disabled:opacity-60"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => void handleAvatarChange(e)}
                className="hidden"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-white">{user.name}</h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    capabilities.mode === 'neon-auth'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {capabilities.mode === 'neon-auth' ? 'Akun Aktif' : 'Akun Lokal'}
                </span>
                {realtimeStatus === 'live' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">
                    <Radio className="h-3 w-3 animate-pulse" />
                    Sinkron Otomatis
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-sm text-slate-400">{user.email}</p>
              {fnActivity?.lastActivityAt ? (
                <p className="mt-0.5 text-xs text-slate-500">
                  Aktivitas terakhir {formatRelativeTime(fnActivity.lastActivityAt)}
                </p>
              ) : null}
              {profileAvatarUrl ? (
                <button
                  type="button"
                  onClick={() => void handleRemoveAvatar()}
                  className="mt-1.5 inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-rose-300 hover:underline"
                >
                  <Trash2 className="h-3 w-3" />
                  Hapus Foto
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/watchlist"
              className="inline-flex items-center gap-2 rounded-xl bg-[#F5B731] px-4 py-2.5 text-xs font-extrabold text-[#07090F] transition hover:bg-[#FFCA4B]"
            >
              <Bookmark className="h-4 w-4" />
              Buka Watchlist
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </div>
        </div>

        <section className="rounded-2xl border border-white/8 bg-[#0E121C] p-5">
          <label htmlFor="profile-bio" className="block text-xs font-bold tracking-wider text-slate-300 uppercase">
            Tentang Saya
          </label>
          <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
            <input
              id="profile-bio"
              type="text"
              maxLength={280}
              value={bioValue}
              onChange={(e) => setBioDraft(e.target.value)}
              placeholder="Contoh: Suka anime fantasi, misteri, atau garapan MAPPA..."
              className="flex-1 rounded-xl border border-white/10 bg-[#07090F] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#F5B731]/60 focus:outline-none"
            />
            <button
              type="button"
              disabled={savingBio}
              onClick={() => void handleSaveBio()}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/8 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#F5B731] hover:text-[#07090F] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {savingBio ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300">
              <Play className="h-3.5 w-3.5" />
              Sedang Ditonton
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
              {watchingCount}
            </p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FCD34D]">
              <Clock className="h-3.5 w-3.5" />
              Rencana Tonton
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
              {planCount}
            </p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Selesai
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
              {completedCount}
            </p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300">
              <Sparkles className="h-3.5 w-3.5" />
              Total Ep Ditonton
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
              {totalEpisodesWatched}
            </p>
          </div>
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
              <History className="h-5 w-5 text-[#F5B731]" />
              Riwayat Aktivitas Terakhir
            </h2>
            <Link to="/watchlist" className="text-xs font-bold text-[#F5B731] hover:underline">
              Lihat Semua &rarr;
            </Link>
          </div>

          {recentHistory.length === 0 ? (
            <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-8 text-center text-sm text-slate-400">
              Belum ada riwayat tontonan di akun ini. Mulai tonton atau simpan anime ke Watchlist!
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {recentHistory.map((item) => (
                <Link
                  key={item.id}
                  to={item.type === 'MANGA' ? `/manga/${item.id}` : `/watch/${item.id}`}
                  className="flex items-center gap-3.5 rounded-2xl border border-white/8 bg-[#0E121C] p-3 transition hover:border-[#F5B731]/45"
                >
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    loading="lazy"
                    className="h-16 w-12 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {item.status === 'completed'
                        ? 'Selesai'
                        : item.status === 'watching'
                        ? 'Sedang Ditonton'
                        : 'Rencana Tonton'}
                      {item.lastWatchedEpisode ? ` • Terakhir Ep ${item.lastWatchedEpisode}` : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Diperbarui {formatRelativeTime(item.updatedAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}


