import { Calendar, Clock, Film, Globe, Star } from 'lucide-react';
import type { TitleRecord } from '../../types/catalog';
import { formatLanguageLabel, formatRuntime, formatYear } from '../../utils/media';

interface MovieMetadataProps {
  title: TitleRecord;
}

export function MovieMetadata({ title }: MovieMetadataProps) {
  const year = formatYear(title.releaseDate);
  const runtime = formatRuntime(title.runtime, title.type);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#A4A8B5] tabular-nums">
        <span className="inline-flex items-center gap-1.5 text-white font-medium">
          <Film className="w-4 h-4 text-[#FF5A36]" aria-hidden="true" />
          {title.type === 'tv' ? 'TV Series' : 'Feature Film'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="w-4 h-4" aria-hidden="true" />
          {title.releaseDate || year}
        </span>
        {runtime && (
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4" aria-hidden="true" />
            {runtime}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <Globe className="w-4 h-4" aria-hidden="true" />
          {formatLanguageLabel(title.originalLanguage)}
        </span>
        {typeof title.rating === 'number' && title.rating > 0 && (
          <span className="inline-flex items-center gap-1 text-white font-medium">
            <Star className="w-4 h-4 text-[#FF5A36] fill-[#FF5A36]" aria-hidden="true" />
            {title.rating.toFixed(1)} / 10
          </span>
        )}
      </div>

      <div className="text-sm text-[#A4A8B5]">
        <span className="text-white font-medium">Genres: </span>
        {title.genres.join(' · ')}
      </div>

      {title.director && (
        <div className="text-sm text-[#A4A8B5]">
          <span className="text-white font-medium">
            {title.type === 'tv' ? 'Creator / Director: ' : 'Director: '}
          </span>
          {title.director}
        </div>
      )}
    </div>
  );
}
