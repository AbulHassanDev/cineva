import { Bookmark, Check } from 'lucide-react';
import { useWatchlist } from '../../hooks/useWatchlist';
import type { TitleRecord } from '../../types/catalog';
import { Button } from '../common/Button';

interface WatchlistButtonProps {
  title: TitleRecord;
  variant?: 'icon' | 'button';
  size?: 'sm' | 'md' | 'lg';
}

export function WatchlistButton({
  title,
  variant = 'button',
  size = 'md',
}: WatchlistButtonProps) {
  const { isInWatchlist, toggleWatchlist, isPending } = useWatchlist();
  const saved = isInWatchlist(title.id);

  if (variant === 'icon') {
    return (
      <button
        type="button"
        disabled={isPending}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleWatchlist(title);
        }}
        aria-label={saved ? `Remove ${title.title} from My List` : `Add ${title.title} to My List`}
        aria-pressed={saved}
        className={`w-10 h-10 rounded-[10px] flex items-center justify-center border transition-colors cursor-pointer ${
          saved
            ? 'bg-[#FF5A36] border-[#FF5A36] text-white'
            : 'bg-[#08090D]/85 border-[#292D37] text-white hover:border-[#FF5A36]'
        }`}
      >
        {saved ? (
          <Check className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Bookmark className="w-4 h-4" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <Button
      variant={saved ? 'primary' : 'secondary'}
      size={size}
      disabled={isPending}
      onClick={() => toggleWatchlist(title)}
      aria-pressed={saved}
    >
      {saved ? (
        <>
          <Check className="w-4 h-4" aria-hidden="true" />
          In My List
        </>
      ) : (
        <>
          <Bookmark className="w-4 h-4" aria-hidden="true" />
          Add to My List
        </>
      )}
    </Button>
  );
}
