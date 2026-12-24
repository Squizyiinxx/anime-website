interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none group">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FCD34D] via-[#F5B731] to-[#D97706] shadow-lg shadow-[#F5B731]/20 transition-transform duration-300 group-hover:scale-105">
        <svg
          viewBox="0 0 24 24"
          className="h-4.5 w-4.5 text-[#07090F] translate-x-[1px]"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M5 3.868c0-1.186 1.29-1.922 2.312-1.32l13.24 7.798c1.007.593 1.007 2.049 0 2.642l-13.24 7.798C6.29 21.388 5 20.652 5 19.466V3.868Z" />
        </svg>
      </span>
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-bold tracking-normal text-white">
            ANIME<span className="text-[#F5B731]">XX</span>
          </span>
          <span className="text-[10px] font-medium tracking-[0.18em] text-slate-400 uppercase">
            Stream Hub
          </span>
        </span>
      ) : null}
    </span>
  );
}
