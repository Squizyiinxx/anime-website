import { Database, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { usePageSeo } from '@/hooks/usePageSeo';

export default function PrivacyPage() {
  usePageSeo({
    title: 'Kebijakan Privasi | Animexx',
    description:
      'Penjelasan lengkap mengenai data yang dikumpulkan, hak pengguna, akses tanpa login, dan keamanan akun di Animexx.',
    path: '/privacy',
  });

  return (
    <div className="min-h-screen bg-[#07090F] pb-24 pt-28 sm:pt-32">
      <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#101626] via-[#0C101B] to-[#080B12] p-7 sm:p-10">
          <BrandLogo />
          <h1 className="mt-6 font-display text-3xl font-bold text-white sm:text-4xl">
            Kebijakan Privasi Animexx
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
            Animexx menghormati privasi setiap pengunjung. Halaman ini menjelaskan data apa saja
            yang digunakan saat kamu menjelajahi katalog, menonton anime gratis, maupun ketika
            memilih membuat akun pribadi untuk menyimpan Watchlist.
          </p>
        </div>

        <section className="space-y-4">
          <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-300" />
              1. Menjelajah &amp; Menonton Tanpa Akun
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Kamu dapat membuka seluruh katalog anime, jadwal tayang mingguan, film anime, manga,
              dan tontonan gratis YouTube resmi tanpa harus membuat akun atau membagikan data
              pribadi. Kami tidak memasang iklan pop-up atau pelacak pihak ketiga yang mengganggu.
            </p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Database className="h-5 w-5 text-[#F5B731]" />
              2. Data yang Disimpan Jika Membuat Akun
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Jika kamu mendaftar melalui Email atau masuk dengan Google, kami hanya menyimpan
              informasi yang dibutuhkan untuk fitur akun pribadi: nama tampilan, alamat email,
              catatan profil (opsional), foto profil yang kamu unggah (opsional), daftar Watchlist,
              status tontonan (Sedang Ditonton, Rencana Tonton, Selesai), dan progres episode.
            </p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Lock className="h-5 w-5 text-sky-300" />
              3. Keamanan &amp; Layanan Pihak Ketiga
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Data akun dan Watchlist dipisahkan secara ketat per pengguna dengan autentikasi
              terenkripsi dan tidak pernah dijual ke pihak lain. Saat kamu memutar video YouTube
              resmi atau membuka tautan platform resmi (Bstation, iQIYI, Netflix, Crunchyroll,
              MANGA Plus), interaksi tersebut tunduk pada kebijakan privasi masing-masing platform.
            </p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-[#0E121C] p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Trash2 className="h-5 w-5 text-rose-300" />
              4. Kontrol &amp; Penghapusan Data
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Kamu dapat menghapus daftar Watchlist, mengubah catatan profil, atau menghapus foto
              profil kapan saja dari halaman Profil dan Watchlist. Untuk permintaan penghapusan
              akun permanen, silakan hubungi kami melalui halaman{' '}
              <Link to="/contact" className="font-semibold text-[#F5B731] hover:underline">
                Kontak &amp; Bantuan
              </Link>{' '}
              atau email ke{' '}
              <a
                href="mailto:wowmr51@gmail.com"
                className="font-semibold text-[#F5B731] hover:underline"
              >
                wowmr51@gmail.com
              </a>
              .
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
