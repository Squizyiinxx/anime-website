import { Compass, ExternalLink, Mail, ShieldCheck, Sparkles, Tv } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { usePageSeo } from '@/hooks/usePageSeo';

const HIGHLIGHTS = [
  {
    name: 'Katalog & Jadwal Lengkap',
    desc: 'Jelajahi anime populer, musim terbaru, jadwal tayang harian, film layar lebar, sampai manga favorit dalam satu tempat.',
  },
  {
    name: 'Putar Langsung di Website',
    desc: 'Anime berlisensi gratis di YouTube seperti Muse Asia, Muse Indonesia, dan Ani-One bisa langsung ditonton tanpa keluar halaman.',
  },
  {
    name: 'Watchlist & Progres Episode',
    desc: 'Simpan judul yang sedang diikuti, rencana tonton, atau sudah tamat lengkap dengan catatan episode terakhir.',
  },
  {
    name: 'Ringan & Nyaman Dipakai',
    desc: 'Tampilan gelap yang ramah di mata, navigasi cepat di HP maupun laptop, serta pencarian judul secara instan.',
  },
];

export default function AboutPage() {
  usePageSeo({
    title: 'Tentang Animexx - Portal Anime & Manga Resmi',
    description:
      'Kenali Animexx, portal eksplorasi anime, jadwal tayang, manga populer, dan tempat nonton resmi serta legal di Indonesia.',
    path: '/about',
  });

  return (
    <div className="min-h-screen bg-[#07090F] pb-24 pt-28 sm:pt-32">
      <div className="mx-auto max-w-4xl space-y-10 px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#101626] via-[#0C101B] to-[#080B12] p-7 sm:p-10">
          <BrandLogo />
          <h1 className="mt-6 font-display text-3xl font-bold text-white sm:text-4xl">
            Tentang Animexx
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
            Animexx hadir untuk membantu kamu menemukan, mengikuti jadwal tayang, dan menonton
            anime maupun manga favorit dengan tampilan yang rapi, cepat, dan nyaman di berbagai
            layar.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            Demi kenyamanan dan keamanan bersama, seluruh tautan menonton dan baca manga selalu
            diarahkan ke platform resmi seperti Bstation (Bilibili), Crunchyroll, Netflix, YouTube
            (Muse &amp; Ani-One), iQIYI, dan MANGA Plus, tanpa pop-up atau situs berbahaya.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="mailto:wowmr51@gmail.com"
              className="inline-flex items-center gap-2 rounded-xl bg-[#F5B731] px-4 py-2.5 text-sm font-extrabold text-[#07090F] transition hover:bg-[#FFCA4B]"
            >
              <Mail className="h-4 w-4" />
              wowmr51@gmail.com
            </a>
            <a
              href="https://github.com/squizyiinxx"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-white/25 hover:bg-white/10"
            >
              <Tv className="h-4 w-4 text-[#F5B731]" />
              GitHub @squizyiinxx
              <ExternalLink className="h-3.5 w-3.5 opacity-60" />
            </a>
          </div>
        </div>

        <section className="space-y-4">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <Compass className="h-5 w-5 text-[#F5B731]" />
            Yang Tersedia di Animexx
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.name}
                className="rounded-2xl border border-white/8 bg-[#0E121C] p-5"
              >
                <p className="font-display text-base font-bold text-white">{item.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/6 p-5">
            <div className="flex items-center gap-2 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
              <h3 className="font-display text-base font-bold">Aman &amp; Legal</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Website ini tidak menghosting file video ilegal. Semua tautan streaming dan baca manga
              mengarahkan kamu ke penyedia berlisensi resmi dan kanal gratis terverifikasi.
            </p>
          </div>
          <div className="rounded-2xl border border-[#F5B731]/20 bg-[#F5B731]/6 p-5">
            <div className="flex items-center gap-2 text-[#FCD34D]">
              <Sparkles className="h-5 w-5" />
              <h3 className="font-display text-base font-bold">Terus Dikembangkan</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Dibuat oleh @ANIMEXX / Squizyiinxx. Saran fitur atau laporan tautan bermasalah selalu
              diterima dengan senang hati lewat kontak di atas.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
