import type { TitleRecord } from '../../types/catalog';
import { MovieCard } from './MovieCard';

interface MovieGridProps {
  items: TitleRecord[];
}

export function MovieGrid({ items }: MovieGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5 overflow-visible">
      {items.map((item) => (
        <MovieCard key={item.id} title={item} />
      ))}
    </div>
  );
}
