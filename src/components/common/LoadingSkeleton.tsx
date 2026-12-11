export function CardGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading titles"
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="animate-pulse">
          <div className="aspect-[2/3] w-full rounded-[12px] bg-[#191C24] border border-[#292D37]" />
          <div className="mt-2.5 h-4 w-3/4 rounded bg-[#191C24]" />
          <div className="mt-1.5 h-3 w-1/2 rounded bg-[#191C24]" />
        </div>
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading featured title"
      className="w-full h-[340px] md:h-[460px] lg:h-[520px] rounded-[14px] bg-[#111319] border border-[#292D37] animate-pulse"
    />
  );
}

export function CarouselSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading collections">
      {Array.from({ length: 3 }).map((_, rowIdx) => (
        <div key={rowIdx} className="space-y-3">
          <div className="h-6 w-48 rounded bg-[#191C24] animate-pulse" />
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((__, colIdx) => (
              <div
                key={colIdx}
                className="aspect-[2/3] rounded-[12px] bg-[#191C24] border border-[#292D37] animate-pulse"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
