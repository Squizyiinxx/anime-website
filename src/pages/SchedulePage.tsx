import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Clock, Play, Star } from 'lucide-react';
import { useDaySchedule } from '@/hooks/useAnimeQueries';
import { usePageSeo } from '@/hooks/usePageSeo';
import {
  formatCountdown,
  formatLocalClock,
  formatScore,
  getPreferredTitle,
} from '@/lib/format';
import { EmptyState } from '@/components/ui/EmptyState';

interface DayTab {
  offset: number;
  dayName: string;
  dateLabel: string;
  startUnix: number;
  endUnix: number;
}

function buildWeekTabs(): DayTab[] {
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayFormatter = new Intl.DateTimeFormat('id-ID', { weekday: 'long' });
  const dateFormatter = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });

  return Array.from({ length: 7 }, (_, offset) => {
    const start = new Date(base);
    start.setDate(base.getDate() + offset);
    const end = new Date(start);
    end.setDate(start.getDate() + 1);
    return {
      offset,
      dayName: offset === 0 ? 'Hari Ini' : offset === 1 ? 'Besok' : dayFormatter.format(start),
      dateLabel: dateFormatter.format(start),
      startUnix: Math.floor(start.getTime() / 1000),
      endUnix: Math.floor(end.getTime() / 1000) - 1,
    };
  });
}

export default function SchedulePage() {
  const tabs = useMemo(() => buildWeekTabs(), []);
  const [selectedOffset, setSelectedOffset] = useState(0);
  const currentTab = tabs[selectedOffset] ?? tabs[0];

  usePageSeo({
    title: 'Jadwal Tayang Anime Mingguan & Simulcast Terbaru | Animexx',
    description:
      'Cek jadwal rilis episode anime terbaru hari ini dan sepanjang minggu secara otomatis sesuai zona waktu perangkat kamu.',
    path: '/schedule',
  });

  const { data: entries = [], isLoading, isError, refetch } = useDaySchedule(
    currentTab.startUnix,
    currentTab.endUnix
  );

  const [nowUnix, setNowUnix] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowUnix(Math.floor(Date.now() / 1000));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#07090F] pb-24 pt-24 sm:pt-28">
      <div className="mx-auto max-w-7xl space-y-7 px-4 sm:px-6 lg:px-8">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-[#F5B731] uppercase">
            <CalendarDays className="h-3.5 w-3.5" />
            Simulcast Live
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
            Jadwal Tayang Mingguan
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Jam tayang otomatis disesuaikan dengan zona waktu perangkat kamu.
          </p>
        </div>

        <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const active = tab.offset === selectedOffset;
            return (
              <button
                key={tab.offset}
                type="button"
                onClick={() => setSelectedOffset(tab.offset)}
                className={`flex min-w-[116px] shrink-0 cursor-pointer flex-col items-start rounded-2xl border px-4 py-3 text-left transition ${
                  active
                    ? 'border-[#F5B731] bg-[#F5B731]/14 text-white shadow-lg shadow-[#F5B731]/10'
                    : 'border-white/8 bg-[#0E121C] text-slate-300 hover:border-white/20 hover:bg-[#141A29]'
                }`}
              >
                <span className={`font-display text-sm font-bold ${active ? 'text-[#FCD34D]' : 'text-white'}`}>
                  {tab.dayName}
                </span>
                <span className="mt-0.5 text-xs text-slate-400">{tab.dateLabel}</span>
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className="h-32 rounded-2xl skeleton-shimmer" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            variant="error"
            title="Gagal memuat jadwal tayang"
            description="Jadwal tayang sedang tidak bisa dimuat. Coba muat ulang sebentar lagi."
            actionLabel="Muat Ulang"
            onAction={() => {
              void refetch();
            }}
          />
        ) : entries.length === 0 ? (
          <EmptyState
            title="Belum ada jadwal tayang terdaftar"
            description="Tidak ada episode baru yang tercatat pada tanggal ini."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {entries.map((entry) => {
              const title = getPreferredTitle(entry.media.title);
              const score = formatScore(entry.media.averageScore);
              const aired = entry.airingAt <= nowUnix;

              return (
                <Link
                  key={entry.id}
                  to={`/details/${entry.media.id}#nonton`}
                  className="group flex gap-3.5 rounded-2xl border border-white/8 bg-[#0E121C] p-3 transition hover:-translate-y-0.5 hover:border-[#F5B731]/45 hover:bg-[#131928]"
                >
                  <img
                    src={entry.media.coverImage.large}
                    alt={title}
                    loading="lazy"
                    className="h-28 w-20 shrink-0 rounded-xl object-cover bg-slate-900"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F5B731]/14 px-2 py-0.5 text-xs font-bold text-[#FCD34D] tabular-nums">
                          <Clock className="h-3 w-3" />
                          {formatLocalClock(entry.airingAt)}
                        </span>
                        {score ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 tabular-nums">
                            <Star className="h-3 w-3 fill-[#F5B731] text-[#F5B731]" />
                            {score}
                          </span>
                        ) : null}
                      </div>

                      <h2 className="mt-2 line-clamp-2 font-display text-sm font-bold leading-snug text-white group-hover:text-[#F5B731]">
                        {title}
                      </h2>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          aired
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        Ep {entry.episode} • {aired ? 'Sudah Rilis' : formatCountdown(entry.airingAt - nowUnix)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-[#F5B731]">
                        <Play className="h-3 w-3 fill-current" />
                        Nonton
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
