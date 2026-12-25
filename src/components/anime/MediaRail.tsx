import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { MediaCardItem } from '@/types/anilist';
import { MediaCard } from './MediaCard';

interface MediaRailProps {
  title: string;
  subtitle?: string;
  items: MediaCardItem[];
  viewAllTo?: string;
  showRank?: boolean;
}

export function MediaRail({
  title,
  subtitle,
  items,
  viewAllTo,
  showRank = false,
}: MediaRailProps) {
  const railRef = useRef<HTMLDivElement>(null);

  if (!items.length) return null;

  const scrollRail = (direction: 'left' | 'right') => {
    const el = railRef.current;
    if (!el) return;
    const distance = Math.max(320, el.clientWidth * 0.78);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section className="min-w-0 space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
            {title}
          </h2>
          {subtitle ? <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">{subtitle}</p> : null}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={() => scrollRail('left')}
              aria-label={`Geser ${title} ke kiri`}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#0E121C] text-slate-300 transition hover:border-[#F5B731]/50 hover:text-[#F5B731]"
            >
              <ChevronLeft className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail('right')}
              aria-label={`Geser ${title} ke kanan`}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#0E121C] text-slate-300 transition hover:border-[#F5B731]/50 hover:text-[#F5B731]"
            >
              <ChevronRight className="h-4.5 w-4.5" />
            </button>
          </div>
          {viewAllTo ? (
            <Link
              to={viewAllTo}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#F5B731]/50 hover:text-[#F5B731]"
            >
              Semua
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>
      </div>

      <div
        ref={railRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 pt-1"
      >
        {items.slice(0, 10).map((media, index) => (
          <div
            key={media.id}
            className="w-[152px] shrink-0 snap-start sm:w-[178px] md:w-[192px] lg:w-[202px]"
          >
            <MediaCard media={media} rank={showRank ? index + 1 : undefined} />
          </div>
        ))}
      </div>
    </section>
  );
}
