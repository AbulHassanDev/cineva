import { useEffect } from 'react';
import { Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArtworkImage } from '../components/common/ArtworkImage';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { CardGridSkeleton } from '../components/common/LoadingSkeleton';
import { useAuth } from '../hooks/useAuth';
import { useWatchlist } from '../hooks/useWatchlist';
import { formatLanguageLabel, formatYear, getDetailPath } from '../utils/media';
import { updatePageMeta } from '../utils/seo';

export function MyListPage() {
  const { user, authReady, openLoginModal } = useAuth();
  const { items, isLoading, isError, removeFromWatchlist, refetch } = useWatchlist();

  useEffect(() => {
    updatePageMeta({
      title: 'My List – Cineva',
      description: 'View and manage movies and TV series saved to your personal Cineva watchlist.',
      canonicalPath: '/my-list',
    });
  }, []);

  if (!authReady) {
    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
        <CardGridSkeleton count={6} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          title="Sign in to access My List"
          description="Save movies and TV series to your personal watchlist and keep them synced across sessions."
          action={
            <Button variant="primary" size="md" onClick={() => openLoginModal()}>
              Sign in with Google
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">My List</h1>
          <p className="mt-1 text-sm text-[#A4A8B5] tabular-nums">
            {items.length} saved {items.length === 1 ? 'title' : 'titles'} in your watchlist
          </p>
        </div>
        <Link to="/movies">
          <Button variant="secondary" size="sm">
            Discover more titles
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <CardGridSkeleton count={6} />
      ) : isError ? (
        <ErrorState
          message="Could not load your saved watchlist from Firestore."
          onRetry={() => void refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="Your watchlist is empty"
          description="Tap the bookmark button on any movie or series card to save it here for later."
          action={
            <Link to="/">
              <Button variant="primary" size="md">
                Browse featured catalog
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
          {items.map((item) => {
            const detailPath = getDetailPath(item.titleId, item.type);
            return (
              <article key={item.id} className="group flex flex-col">
                <div className="relative aspect-[2/3] rounded-[12px] overflow-hidden bg-[#191C24] border border-[#292D37]">
                  <Link to={detailPath} className="block w-full h-full">
                    <ArtworkImage
                      src={item.posterPath}
                      fallbackId={item.titleId}
                      kind="poster"
                      alt={`${item.title} poster`}
                      titleText={item.title}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeFromWatchlist(item.titleId)}
                    aria-label={`Remove ${item.title} from My List`}
                    className="absolute top-2 right-2 w-10 h-10 rounded-[10px] bg-[#08090D]/85 border border-[#292D37] text-[#A4A8B5] hover:text-red-400 hover:border-red-400/50 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-2.5 px-0.5">
                  <Link
                    to={detailPath}
                    className="block text-sm font-semibold text-white hover:text-[#FF5A36] truncate"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-1 text-xs text-[#A4A8B5] truncate tabular-nums">
                    {formatYear(item.releaseDate)} · {item.type === 'tv' ? 'Series' : 'Movie'} ·{' '}
                    {formatLanguageLabel(item.originalLanguage || 'en')}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
