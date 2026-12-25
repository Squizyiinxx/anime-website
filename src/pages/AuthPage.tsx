import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Cloud,
  Database,
  Lock,
  Mail,
  Play,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { usePageSeo } from '@/hooks/usePageSeo';
import { BrandLogo } from '@/components/ui/BrandLogo';

export default function AuthPage() {
  const { user, isLoading, capabilities, signInEmail, signUpEmail, signInSocial } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  usePageSeo({
    title: 'Masuk atau Daftar Akun | Animexx',
    description: 'Masuk ke akun Animexx untuk menyimpan Watchlist dan riwayat tontonan pribadi.',
    path: '/auth',
    noIndex: true,
  });

  if (!isLoading && user) {
    return <Navigate to="/watchlist" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res =
        mode === 'login'
          ? await signInEmail(email, password)
          : await signUpEmail(name, email, password);

      if (res.error) {
        setError(res.error);
      } else {
        navigate('/watchlist');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090F] px-4 pb-24 pt-24 sm:px-6 sm:pt-28">
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-6 lg:col-span-6">
          <Link to="/" className="hidden lg:inline-block">
            <BrandLogo />
          </Link>

          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5B731]/30 bg-[#F5B731]/12 px-3 py-1 text-xs font-bold text-[#FCD34D]">
              {capabilities.mode === 'neon-auth' ? (
                <>
                  <Cloud className="h-3.5 w-3.5" />
                  Akun Animexx
                </>
              ) : (
                <>
                  <Database className="h-3.5 w-3.5" />
                  Akun Tersimpan Lokal
                </>
              )}
            </span>

            <h1 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
              Simpan Watchlist &amp; Riwayat Nonton di Akunmu
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Semua anime tetap bebas ditonton tanpa login. Buat atau masuk ke akun untuk menyimpan
              koleksi pribadi, status (<strong className="text-white">Sedang</strong>,{' '}
              <strong className="text-white">Rencana</strong>,{' '}
              <strong className="text-white">Selesai</strong>), serta episode terakhir yang kamu tonton.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-4">
              <p className="font-display text-sm font-bold text-white">Daftar Tontonan Rapi</p>
              <p className="mt-1 text-xs text-slate-400">
                Simpan judul favorit, atur status tontonan, dan lanjutkan episode terakhirmu kapan saja.
              </p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-4">
              <p className="font-display text-sm font-bold text-white">Sinkron Antar Perangkat</p>
              <p className="mt-1 text-xs text-slate-400">
                Masuk pakai Google atau Email agar koleksi dan foto profilmu tetap aman di perangkat apa pun.
              </p>
            </div>
          </div>

          <Link
            to="/free"
            className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300 hover:underline"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Atau lanjut nonton gratis tanpa akun
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-white/10 bg-[#0E121C] p-6 shadow-2xl shadow-black/70 sm:p-8">
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/8 bg-[#07090F] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`cursor-pointer rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
                  mode === 'login'
                    ? 'bg-[#F5B731] text-[#07090F]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`cursor-pointer rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
                  mode === 'register'
                    ? 'bg-[#F5B731] text-[#07090F]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Daftar Baru
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  void signInSocial('google');
                }}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 py-2.5 text-xs font-bold text-white transition hover:border-white/25 hover:bg-white/10"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12Z"
                  />
                </svg>
                Google
                {capabilities.providers.google ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" title="Login Google Tersedia" />
                ) : null}
              </button>

              <button
                type="button"
                onClick={() => {
                  void signInSocial('github');
                }}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 py-2.5 text-xs font-bold text-white transition hover:border-white/25 hover:bg-white/10"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2C6.48 2 2 6.58 2 12.22c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.36-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.4 9.4 0 0 1 12 6.83c.85 0 1.71.12 2.51.34 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.6.69.49A10.22 10.22 0 0 0 22 12.22C22 6.58 17.52 2 12 2Z" />
                </svg>
                GitHub
              </button>
            </div>

            <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
              <span className="h-px flex-1 bg-white/8" />
              <span>atau dengan Email</span>
              <span className="h-px flex-1 bg-white/8" />
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {mode === 'register' ? (
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Nama Lengkap / Panggilan
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Joel"
                      className="w-full rounded-xl border border-white/10 bg-[#07090F] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-[#F5B731]/60 focus:outline-none"
                    />
                  </div>
                </div>
              ) : null}

              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full rounded-xl border border-white/10 bg-[#07090F] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-[#F5B731]/60 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Kata Sandi (min. 6 karakter)
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/10 bg-[#07090F] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-[#F5B731]/60 focus:outline-none"
                  />
                </div>
              </div>

              {error ? (
                <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-300">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="w-full cursor-pointer rounded-xl bg-[#F5B731] py-3 text-sm font-extrabold text-[#07090F] shadow-xl shadow-[#F5B731]/20 transition hover:bg-[#FFCA4B] disabled:opacity-60"
              >
                {submitting
                  ? 'Memproses...'
                  : mode === 'login'
                  ? 'Masuk Sekarang'
                  : 'Buat Akun Sekarang'}
              </button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Data pribadi &amp; riwayat tontonan terisolasi per akun.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
