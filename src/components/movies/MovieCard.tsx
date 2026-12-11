import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { TitleRecord } from '../../types/catalog';
import { formatLanguageLabel, formatYear, getDetailPath } from '../../utils/media';
import { ArtworkImage } from '../common/ArtworkImage';
import { WatchlistButton } from '../user/WatchlistButton';

interface MovieCardProps {
  title: TitleRecord;
  compact?: boolean;
}

export function MovieCard({ title, compact = false }: MovieCardProps) {
  const detailPath = getDetailPath(title.id, title.type);
  const year = formatYear(title.releaseDate);
  const typeLabel = title.type === 'tv' ? 'Series' : 'Movie';

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className={`group relative flex flex-col shrink-0 ${
        compact ? 'w-[144px] sm:w-[162px] lg:w-[172px]' : 'w-full'
      }`}
    >
      <div className="relative aspect-[2/3] w-full rounded-[12px] overflow-hidden bg-[#191C24] border border-[#292D37]">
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
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Always reachable on mobile touch & keyboard focus; enhanced on hover */}
        <div className="absolute top-2 right-2 z-10 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity duration-150">
          <WatchlistButton title={title} variant="icon" />
        </div>
      </div>

      <div className="mt-2.5 px-0.5">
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
    </motion.article>
  );
}
