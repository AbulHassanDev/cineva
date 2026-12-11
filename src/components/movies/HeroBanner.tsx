import { Info, Play, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { TitleRecord } from '../../types/catalog';
import { formatLanguageLabel, formatRuntime, formatYear, getDetailPath } from '../../utils/media';
import { ArtworkImage } from '../common/ArtworkImage';
import { Button } from '../common/Button';
import { WatchlistButton } from '../user/WatchlistButton';

interface HeroBannerProps {
  title: TitleRecord;
  onWatchTrailer: (title: TitleRecord) => void;
}

export function HeroBanner({ title, onWatchTrailer }: HeroBannerProps) {
  const detailPath = getDetailPath(title.id, title.type);
  const year = formatYear(title.releaseDate);
  const runtime = formatRuntime(title.runtime, title.type);

  return (
    <section
      aria-label="Featured title"
      className="relative w-full h-[340px] md:h-[460px] lg:h-[520px] rounded-[14px] overflow-hidden bg-[#111319] border border-[#292D37]"
    >
      <ArtworkImage
        src={title.backdropPath}
        fallbackId={title.id}
        kind="backdrop"
        alt={`${title.title} backdrop`}
        titleText={title.title}
        subtitleText={title.genres.join(' · ')}
        priority
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Measured contrast scrim for WCAG AA text legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/65 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#08090D]/90 via-[#08090D]/45 to-transparent"
      />

      <div className="relative z-10 h-full flex flex-col justify-end p-5 sm:p-8 lg:p-12 max-w-2xl">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#A4A8B5] tabular-nums">
          <span className="text-[#FF5A36] font-medium">
            Featured {title.type === 'tv' ? 'Series' : 'Film'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{year}</span>
          {runtime && (
            <>
              <span aria-hidden="true">·</span>
              <span>{runtime}</span>
            </>
          )}
          {typeof title.rating === 'number' && title.rating > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-white">
                <Star className="w-3.5 h-3.5 text-[#FF5A36] fill-[#FF5A36]" aria-hidden="true" />
                {title.rating.toFixed(1)}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{formatLanguageLabel(title.originalLanguage)}</span>
        </div>

        <h1 className="mt-2 text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
          {title.title}
        </h1>

        <p className="mt-2.5 text-sm sm:text-base text-[#A4A8B5] line-clamp-2 sm:line-clamp-3 leading-relaxed">
          {title.overview}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {title.trailerUrl ? (
            <Button variant="primary" size="md" onClick={() => onWatchTrailer(title)}>
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              Official Trailer
            </Button>
          ) : (
            <Link to={detailPath}>
              <Button variant="primary" size="md">
                <Info className="w-4 h-4" aria-hidden="true" />
                Explore Title
              </Button>
            </Link>
          )}

          <Link to={detailPath}>
            <Button variant="secondary" size="md">
              <Info className="w-4 h-4" aria-hidden="true" />
              Details
            </Button>
          </Link>

          <WatchlistButton title={title} variant="button" size="md" />
        </div>
      </div>
    </section>
  );
}
