import { useState } from 'react';
import { Info, Play, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { TitleRecord } from '../../types/catalog';
import { formatLanguageLabel, formatYear, getDetailPath } from '../../utils/media';
import { ArtworkImage } from '../common/ArtworkImage';
import { WatchlistButton } from '../user/WatchlistButton';
import { TrailerModal } from './TrailerModal';

interface MovieCardProps {
  title: TitleRecord;
  compact?: boolean;
}

export function MovieCard({ title, compact = false }: MovieCardProps) {
  const [trailerOpen, setTrailerOpen] = useState(false);
  const detailPath = getDetailPath(title.id, title.type);
  const year = formatYear(title.releaseDate);
  const typeLabel = title.type === 'tv' ? 'Series' : 'Movie';
  const primaryGenre = title.genres?.[0];

  return (
    <article
      className={`cineva-zoom-card group relative flex flex-col shrink-0 ${
        compact ? 'w-[144px] sm:w-[162px] lg:w-[172px]' : 'w-full'
      }`}
    >
      {/* GPU-composited zoom wrapper (transform only) */}
      <div className="cineva-zoom-shell relative aspect-[2/3] w-full">
        {/* Static shadow & accent highlight plate revealed via GPU-composited opacity */}
        <div
          aria-hidden="true"
          className="cineva-zoom-layer absolute inset-0 rounded-[12px] border border-[#FF5A36]/65 shadow-[0_24px_50px_-12px_rgba(0,0,0,0.94)]"
        />

        {/* Inner clipped poster container */}
        <div className="relative w-full h-full rounded-[12px] overflow-hidden bg-[#191C24] border border-[#292D37]">
          <Link
            to={detailPath}
            aria-label={`View details for ${title.title}`}
            className="block w-full h-full focus-visible:outline-2 focus-visible:outline-[#FF5A36]"
          >
            <ArtworkImage
              src={title.posterPath}
              fallbackId={title.id}
              kind="poster"
              alt={`${title.title} poster`}
              titleText={title.title}
              subtitleText={`${year} · ${typeLabel}`}
              className="w-full h-full object-cover"
            />
          </Link>

          {/* Always accessible on mobile touch; revealed smoothly on desktop hover/focus */}
          <div className="cineva-zoom-layer absolute top-2 right-2 z-20">
            <WatchlistButton title={title} variant="icon" />
          </div>

          {/* Netflix-style desktop hover/focus metadata & action scrim (opacity only) */}
          <div className="cineva-zoom-layer cineva-zoom-scrim hidden md:flex flex-col justify-end absolute inset-x-0 bottom-0 z-10 p-3 pt-16 bg-gradient-to-t from-[#08090D] via-[#08090D]/92 to-transparent">
            <p className="text-[13px] font-semibold text-white leading-snug line-clamp-2 drop-shadow-sm">
              {title.title}
            </p>

            <div className="mt-1 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] text-[#A4A8B5] tabular-nums">
              <span>{year}</span>
              {typeof title.rating === 'number' && title.rating > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 text-white font-medium">
                    <Star className="w-2.5 h-2.5 text-[#FF5A36] fill-[#FF5A36]" aria-hidden="true" />
                    {title.rating.toFixed(1)}
                  </span>
                </>
              )}
              {primaryGenre && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[78px]">{primaryGenre}</span>
                </>
              )}
            </div>

            <div className="cineva-zoom-actions mt-2.5 flex items-center gap-1.5">
              {title.trailerUrl ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setTrailerOpen(true);
                  }}
                  aria-label={`Play official trailer for ${title.title}`}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-[8px] bg-[#FF5A36] hover:bg-[#e84b28] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                  <span>Trailer</span>
                </button>
              ) : null}

              <Link
                to={detailPath}
                tabIndex={-1}
                className={`${
                  title.trailerUrl ? 'px-2.5' : 'flex-1 justify-center px-2.5'
                } inline-flex items-center gap-1 py-1.5 rounded-[8px] bg-[#191C24]/95 hover:bg-[#232734] border border-[#292D37] text-white text-[11px] font-medium transition-colors`}
              >
                <Info className="w-3 h-3 text-[#A4A8B5] shrink-0" aria-hidden="true" />
                <span>Details</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Fixed-height caption preserves grid/row rhythm */}
      <div className="cineva-zoom-caption mt-2.5 px-0.5">
        <Link
          to={detailPath}
          className="block text-sm font-semibold text-white hover:text-[#FF5A36] transition-colors truncate"
        >
          {title.title}
        </Link>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-[#A4A8B5] truncate tabular-nums">
          <span>{year}</span>
          <span aria-hidden="true">·</span>
          <span>{typeLabel}</span>
          {typeof title.rating === 'number' && title.rating > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 text-white/90">
                <Star className="w-3 h-3 text-[#FF5A36] fill-[#FF5A36]" aria-hidden="true" />
                {title.rating.toFixed(1)}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{formatLanguageLabel(title.originalLanguage)}</span>
        </div>
      </div>

      {trailerOpen && <TrailerModal title={title} onClose={() => setTrailerOpen(false)} />}
    </article>
  );
}
