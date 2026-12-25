import { ExternalLink, Flag, Mail, MessageSquare, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { usePageSeo } from '@/hooks/usePageSeo';

export default function ContactPage() {
  usePageSeo({
    title: 'Kontak & Bantuan | Animexx',
    description:
      'Hubungi pengelola Animexx untuk laporan tautan streaming rusak, saran fitur, pertanyaan akun, atau permintaan penghapusan tautan resmi.',
    path: '/contact',
  });

  return (
    <div className="min-h-screen bg-[#07090F] pb-24 pt-28 sm:pt-32">
      <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#101626] via-[#0C101B] to-[#080B12] p-7 sm:p-10">
          <BrandLogo />
          <h1 className="mt-6 font-display text-3xl font-bold text-white sm:text-4xl">
            Kontak &amp; Bantuan Animexx
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
            Punya saran fitur, menemukan tautan episode yang bermasalah, ingin menanyakan soal
            akun, atau mewakili pemegang lisensi resmi? Kamu bisa menghubungi pengelola Animexx
            langsung melalui saluran di bawah ini.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <a
              href="mailto:wowmr51@gmail.com"
              className="flex items-start gap-3.5 rounded-2xl border border-[#F5B731]/30 bg-[#F5B731]/8 p-5 transition hover:border-[#F5B731]/60"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5B731] text-[#07090F]">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-sm font-bold text-white">Email Resmi</p>
                <p className="mt-0.5 text-sm font-semibold text-[#FCD34D]">wowmr51@gmail.com</p>
                <p className="mt-1 text-xs text-slate-400">
                  Untuk pertanyaan umum, kerja sama, permintaan hak cipta, dan kendala akun.
                </p>
              </div>
            </a>

            <a
              href="https://github.com/Squizyiinxx/anime-website/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-[#0E121C] p-5 transition hover:border-white/25"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/8 text-[#F5B731]">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div>
                <p className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-white">
                  Laporan Bug &amp; Fitur
                  <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                </p>
                <p className="mt-0.5 text-xs font-semibold text-slate-300">
                  GitHub @Squizyiinxx/anime-website
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Laporkan bug tampilan, episode tidak sesuai, atau usulkan fitur baru secara terbuka.
                </p>
              </div>
            </a>
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-5">
            <div className="flex items-center gap-2 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="font-display text-base font-bold">Hak Cipta &amp; Legalitas</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Animexx tidak menyimpan atau mengunggah file video anime di server sendiri. Semua
              tautan diarahkan ke kanal berlisensi resmi seperti YouTube (Muse Asia, Muse
              Indonesia, Ani-One), Bstation, iQIYI, Netflix, Crunchyroll, dan MANGA Plus.
            </p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-5">
            <div className="flex items-center gap-2 text-[#FCD34D]">
              <Flag className="h-5 w-5" />
              <h2 className="font-display text-base font-bold">Laporan Tautan Bermasalah</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Jika ada tautan platform yang tidak aktif atau salah arah, sebutkan judul anime dan
              URL halaman saat mengirim email agar dapat segera kami perbarui. Baca juga{' '}
              <Link to="/privacy" className="font-semibold text-[#F5B731] hover:underline">
                Kebijakan Privasi
              </Link>{' '}
              kami.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
