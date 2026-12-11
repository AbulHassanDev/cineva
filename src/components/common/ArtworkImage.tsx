import { useState } from 'react';
import { Film } from 'lucide-react';
import { getSafeImageUrl } from '../../utils/media';

interface ArtworkImageProps {
  src?: string;
  fallbackId: string;
  kind: 'poster' | 'backdrop';
  alt: string;
  titleText: string;
  subtitleText?: string;
  className?: string;
  priority?: boolean;
}

export function ArtworkImage({
  src,
  fallbackId,
  kind,
  alt,
  titleText,
  subtitleText,
  className = '',
  priority = false,
}: ArtworkImageProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = getSafeImageUrl(src, `/api/artwork/${kind}/${encodeURIComponent(fallbackId)}`);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col justify-between p-4 bg-[#191C24] border border-[#292D37] text-white select-none ${className}`}
      >
        <div className="flex items-center justify-between text-[#A4A8B5]">
          <Film className="w-5 h-5 text-[#FF5A36]" aria-hidden="true" />
          <span className="text-[11px] font-mono uppercase tracking-wider">Cineva</span>
        </div>
        <div>
          <p className="text-sm font-semibold leading-snug line-clamp-2">{titleText}</p>
          {subtitleText && (
            <p className="mt-1 text-xs text-[#A4A8B5] truncate">{subtitleText}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
