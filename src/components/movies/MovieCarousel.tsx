import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { TitleRecord } from '../../types/catalog';
import { MovieCard } from './MovieCard';

interface MovieCarouselProps {
  title: string;
  slug?: string;
  description?: string;
  items: TitleRecord[];
}

export function MovieCarousel({ title, slug, description, items }: MovieCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  if (items.length === 0) return null;

  const scrollByAmount = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(280, el.clientWidth * 0.75);
    el.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  return (
    <section aria-label={title} className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-baseline gap-4">
            <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight truncate">
              {title}
            </h2>
            {slug && (
              <Link
                to={`/category/${encodeURIComponent(slug)}`}
                className="text-xs font-medium text-[#FF5A36] hover:underline whitespace-nowrap shrink-0"
              >
                Explore all
              </Link>
            )}
          </div>
          {description && (
            <p className="mt-0.5 text-xs sm:text-sm text-[#A4A8B5] line-clamp-1">{description}</p>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label={`Scroll ${title} left`}
            className="w-9 h-9 rounded-[8px] bg-[#111319] border border-[#292D37] text-[#A4A8B5] hover:text-white hover:border-[#3c4252] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label={`Scroll ${title} right`}
            className="w-9 h-9 rounded-[8px] bg-[#111319] border border-[#292D37] text-[#A4A8B5] hover:text-white hover:border-[#3c4252] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar scroll-smooth pb-1 md:py-6 md:-my-6 md:px-4 md:-mx-4"
      >
        {items.map((item) => (
          <MovieCard key={item.id} title={item} compact />
        ))}
      </div>
    </section>
  );
}
