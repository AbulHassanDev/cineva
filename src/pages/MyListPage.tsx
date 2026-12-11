import { useEffect } from 'react';
import { Info, Star, Trash2 } from 'lucide-react';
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
      robots: 'noindex, nofollow',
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
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5 overflow-visible">
          {items.map((item) => {
            const detailPath = getDetailPath(item.titleId, item.type);
            const year = formatYear(item.releaseDate);
            const typeLabel = item.type === 'tv' ? 'Series' : 'Movie';
            return (
              <article
                key={item.id}
                className="cineva-zoom-card group relative flex flex-col"
              >
                <div className="cineva-zoom-shell relative aspect-[2/3] w-full">
                  <div
                    aria-hidden="true"
                    className="cineva-zoom-layer absolute inset-0 rounded-[12px] border border-[#FF5A36]/65 shadow-[0_24px_50px_-12px_rgba(0,0,0,0.94)]"
                  />

                  <div className="relative w-full h-full rounded-[12px] overflow-hidden bg-[#191C24] border border-[#292D37]">
                    <Link
                      to={detailPath}
                      aria-label={`View details for ${item.title}`}
                      className="block w-full h-full focus-visible:outline-2 focus-visible:outline-[#FF5A36]"
                    >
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
                      className="cineva-zoom-layer absolute top-2 right-2 z-20 w-10 h-10 rounded-[10px] bg-[#08090D]/85 border border-[#292D37] text-[#A4A8B5] hover:text-red-400 hover:border-red-400/50 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <div className="cineva-zoom-layer cineva-zoom-scrim hidden md:flex flex-col justify-end absolute inset-x-0 bottom-0 z-10 p-3 pt-16 bg-gradient-to-t from-[#08090D] via-[#08090D]/92 to-transparent">
                      <p className="text-[13px] font-semibold text-white leading-snug line-clamp-2 drop-shadow-sm">
                        {item.title}
                      </p>
                      <div className="mt-1 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] text-[#A4A8B5] tabular-nums">
                        <span>{year}</span>
                        <span>·</span>
                        <span>{typeLabel}</span>
                        {typeof item.rating === 'number' && item.rating > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 text-white font-medium">
                              <Star className="w-2.5 h-2.5 text-[#FF5A36] fill-[#FF5A36]" aria-hidden="true" />
                              {item.rating.toFixed(1)}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="cineva-zoom-actions mt-2.5 flex items-center">
                        <Link
                          to={detailPath}
                          tabIndex={-1}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-[8px] bg-[#191C24]/95 hover:bg-[#232734] border border-[#292D37] text-white text-[11px] font-medium transition-colors"
                        >
                          <Info className="w-3 h-3 text-[#A4A8B5] shrink-0" aria-hidden="true" />
                          <span>Details</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="cineva-zoom-caption mt-2.5 px-0.5">
                  <Link
                    to={detailPath}
                    className="block text-sm font-semibold text-white hover:text-[#FF5A36] truncate"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-1 text-xs text-[#A4A8B5] truncate tabular-nums">
                    {year} · {typeLabel} ·{' '}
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
