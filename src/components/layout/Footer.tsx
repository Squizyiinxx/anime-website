import { Link } from 'react-router-dom';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';

const SOCIALS = [
  { label: 'GitHub', href: 'https://github.com/squizyiinxx' },
  { label: 'Instagram', href: 'https://www.instagram.com/julrhmn_/' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/jul21/' },
  { label: 'Facebook', href: 'https://facebook.com/ijulemce' },
];

export function Footer() {
  return (
    <footer className="border-t border-white/8 bg-[#05070C] pb-24 pt-14 lg:pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <Link to="/">
              <BrandLogo />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              Platform eksplorasi anime, film, jadwal tayang mingguan, dan manga modern yang
              menghubungkan penggemar ke sumber streaming resmi &amp; legal secara aman.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Streaming Resmi &amp; Gratis • Katalog Terbaru
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 md:col-span-7 sm:grid-cols-3">
            <div>
              <h3 className="font-display text-sm font-bold tracking-wide text-white uppercase">
                Jelajahi
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                <li><Link to="/free" className="transition hover:text-emerald-300">Gratis di Web</Link></li>
                <li><Link to="/explore" className="transition hover:text-[#F5B731]">Katalog Anime</Link></li>
                <li><Link to="/schedule" className="transition hover:text-[#F5B731]">Jadwal Tayang</Link></li>
                <li><Link to="/movie" className="transition hover:text-[#F5B731]">Anime Movie</Link></li>
                <li><Link to="/manga" className="transition hover:text-[#F5B731]">Manga Populer</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold tracking-wide text-white uppercase">
                Fitur
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                <li><Link to="/watchlist" className="transition hover:text-[#F5B731]">Watchlist Saya</Link></li>
                <li><Link to="/explore?genre=Action" className="transition hover:text-[#F5B731]">Genre Action</Link></li>
                <li><Link to="/explore?genre=Romance" className="transition hover:text-[#F5B731]">Genre Romance</Link></li>
                <li><Link to="/about" className="transition hover:text-[#F5B731]">Tentang Animexx</Link></li>
                <li><Link to="/contact" className="transition hover:text-[#F5B731]">Kontak &amp; Bantuan</Link></li>
                <li><Link to="/privacy" className="transition hover:text-[#F5B731]">Kebijakan Privasi</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold tracking-wide text-white uppercase">
                Kreator
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                {SOCIALS.map((social) => (
                  <li key={social.label}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 transition hover:text-[#F5B731]"
                    >
                      {social.label}
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/6 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Animexx. Powered by Squizyiinxx.</p>
          <p className="text-center sm:text-right">
            Animexx tidak menghosting video bajakan. Semua tautan langsung mengarah ke platform resmi dan aman.
          </p>
        </div>
      </div>
    </footer>
  );
}
