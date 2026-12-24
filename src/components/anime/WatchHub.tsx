import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ExternalLink,
  Globe,
  Play,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Tv,
} from 'lucide-react';
import type { KitsuStreamingLink, MediaDetailItem } from '@/types/anilist';
import { resolveWatchLinks, type WatchPlatformLink } from '@/lib/streaming';

interface WatchHubProps {
  media: MediaDetailItem;
  kitsuLinks?: KitsuStreamingLink[];
  hideTheaterBanner?: boolean;
}

type HubTab = 'all' | 'free' | 'subscription';

function PlatformCard({ item }: { item: WatchPlatformLink }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex items-center gap-3.5 overflow-hidden rounded-2xl border border-white/10 bg-[#0E121C] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-[#141A29]"
    >
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 shadow-inner"
        style={{ backgroundColor: `${item.color}22`, borderColor: `${item.color}55` }}
      >
        {item.icon ? (
          <img src={item.icon} alt={item.site} className="h-6 w-6 object-contain" loading="lazy" />
        ) : (
          <Globe className="h-5 w-5" style={{ color: item.color }} />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="truncate font-display text-sm font-bold text-white group-hover:text-[#FCD34D]">
            {item.site}
          </p>
          <span
            className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
            style={{ backgroundColor: `${item.color}24`, color: item.color }}
          >
            {item.badge}
          </span>
        </div>
        <p className="mt-0.5 truncate text-xs text-slate-400">{item.description}</p>
      </div>

      <ExternalLink className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
    </a>
  );
}

export function WatchHub({
  media,
  kitsuLinks = [],
  hideTheaterBanner = false,
}: WatchHubProps) {
  const [tab, setTab] = useState<HubTab>('all');
  const isManga = media.type === 'MANGA';
  const { youtubeEmbeds, freeOfficialLinks, subscriptionLinks, fallbackLinks } =
    resolveWatchLinks(media, kitsuLinks);

  const freeFallbacks = fallbackLinks.filter((l) => l.isFreeFriendly);
  const subFallbacks = fallbackLinks.filter((l) => !l.isFreeFriendly);
  const totalOfficial = freeOfficialLinks.length + subscriptionLinks.length;

  return (
    <section
      id="nonton"
      className="scroll-mt-24 rounded-3xl border border-white/10 bg-gradient-to-br from-[#0F1524] via-[#0B101B] to-[#0E121C] p-5 sm:p-7"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F5B731]/16 text-[#F5B731]">
            {isManga ? <BookOpen className="h-5 w-5" /> : <PlayCircle className="h-5 w-5" />}
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              {isManga ? 'Tempat Baca Resmi' : 'Tempat Nonton Resmi'}
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              Pilih platform resmi favoritmu, lengkap dengan pilihan gratis maupun berlangganan.
            </p>
          </div>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Resmi & Aman
        </span>
      </div>

      {/* In-App Theater Banner for Anime */}
      {!isManga && !hideTheaterBanner ? (
        <div
          className={`mt-5 flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center ${
            youtubeEmbeds.length > 0
              ? 'border-emerald-500/35 bg-emerald-500/10'
              : 'border-[#F5B731]/25 bg-[#F5B731]/8'
          }`}
        >
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                youtubeEmbeds.length > 0
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-[#F5B731]/20 text-[#F5B731]'
              }`}
            >
              {youtubeEmbeds.length > 0 ? (
                <Sparkles className="h-5 w-5" />
              ) : (
                <Tv className="h-5 w-5" />
              )}
            </span>
            <div>
              <p className="font-display text-sm font-bold text-white sm:text-base">
                {youtubeEmbeds.length > 0
                  ? `Bisa Langsung Nonton Gratis di Sini`
                  : 'Ruang Nonton & Progres Episode'}
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                {youtubeEmbeds.length > 0
                  ? `Tersedia ${youtubeEmbeds.length} kanal YouTube resmi (Muse / Ani-One) yang bisa diputar langsung tanpa pindah situs.`
                  : 'Tonton trailer resmi, catat episode yang sudah ditonton, atau buka langsung di platform pilihanmu.'}
              </p>
            </div>
          </div>

          <Link
            to={`/watch/${media.id}`}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold transition sm:text-sm ${
              youtubeEmbeds.length > 0
                ? 'bg-emerald-400 text-[#07090F] hover:bg-emerald-300'
                : 'bg-[#F5B731] text-[#07090F] hover:bg-[#FFCA4B]'
            }`}
          >
            <Play className="h-4 w-4 fill-current" />
            {youtubeEmbeds.length > 0 ? 'Tonton Gratis Sekarang' : 'Buka Ruang Nonton'}
          </Link>
        </div>
      ) : null}

      {/* Filter Tabs */}
      {!isManga ? (
        <div className="mt-5 flex flex-wrap gap-2">
          {(
            [
              { key: 'all', label: `Semua (${totalOfficial + fallbackLinks.length})` },
              { key: 'free', label: `Gratis & Sub Indo (${freeOfficialLinks.length + freeFallbacks.length})` },
              { key: 'subscription', label: `Berlangganan & Global (${subscriptionLinks.length + subFallbacks.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                tab === item.key
                  ? 'bg-[#F5B731] text-[#07090F]'
                  : 'border border-white/10 bg-[#07090F] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      {/* Free & Sub Indo Section */}
      {(tab === 'all' || tab === 'free') && (freeOfficialLinks.length > 0 || freeFallbacks.length > 0) ? (
        <div className="mt-5">
          <p className="mb-3 text-xs font-bold tracking-wider text-emerald-400 uppercase">
            {isManga ? 'Platform Baca Resmi & Gratis' : 'Gratis / Freemium & Populer di Indonesia'}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {freeOfficialLinks.map((item) => (
              <PlatformCard key={item.id} item={item} />
            ))}
            {freeFallbacks.map((item) => (
              <PlatformCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      ) : null}

      {/* Subscription & Global Section */}
      {(tab === 'all' || tab === 'subscription') && (subscriptionLinks.length > 0 || subFallbacks.length > 0) ? (
        <div className="mt-6 border-t border-white/8 pt-5">
          <p className="mb-3 text-xs font-bold tracking-wider text-[#F5B731] uppercase">
            Platform Berlangganan &amp; Katalog Global
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subscriptionLinks.map((item) => (
              <PlatformCard key={item.id} item={item} />
            ))}
            {subFallbacks.map((item) => (
              <PlatformCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
