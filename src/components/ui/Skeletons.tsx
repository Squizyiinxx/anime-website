export function HeroSkeleton() {
  return (
    <div className="relative h-[540px] sm:h-[600px] lg:h-[660px] w-full overflow-hidden bg-[#0B0F19]">
      <div className="absolute inset-0 skeleton-shimmer opacity-40" />
      <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-4">
          <div className="h-6 w-36 rounded-full skeleton-shimmer" />
          <div className="h-12 w-3/4 rounded-xl skeleton-shimmer" />
          <div className="h-4 w-full rounded-lg skeleton-shimmer" />
          <div className="h-4 w-5/6 rounded-lg skeleton-shimmer" />
          <div className="flex gap-3 pt-2">
            <div className="h-12 w-40 rounded-xl skeleton-shimmer" />
            <div className="h-12 w-36 rounded-xl skeleton-shimmer" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: count }, (_, idx) => (
        <div key={idx} className="space-y-2.5">
          <div className="aspect-[2/3] w-full rounded-2xl skeleton-shimmer" />
          <div className="h-4 w-5/6 rounded-md skeleton-shimmer" />
          <div className="h-3 w-1/2 rounded-md skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="min-h-screen bg-[#07090F]">
      <div className="h-[320px] sm:h-[400px] w-full skeleton-shimmer opacity-50" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-32 relative z-10 pb-20">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-48 sm:w-56 aspect-[2/3] rounded-2xl skeleton-shimmer shrink-0 mx-auto md:mx-0" />
          <div className="flex-1 space-y-4 pt-4">
            <div className="h-10 w-3/4 rounded-xl skeleton-shimmer" />
            <div className="h-5 w-1/2 rounded-lg skeleton-shimmer" />
            <div className="h-24 w-full rounded-xl skeleton-shimmer" />
            <div className="flex gap-3">
              <div className="h-11 w-40 rounded-xl skeleton-shimmer" />
              <div className="h-11 w-36 rounded-xl skeleton-shimmer" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
