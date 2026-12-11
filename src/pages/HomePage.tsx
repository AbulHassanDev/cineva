import { useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { SearchBar } from '../components/common/SearchBar';
import { CarouselSkeleton, HeroSkeleton } from '../components/common/LoadingSkeleton';
import { ErrorState } from '../components/common/ErrorState';
import { HeroBanner } from '../components/movies/HeroBanner';
import { MovieCarousel } from '../components/movies/MovieCarousel';
import { TrailerModal } from '../components/movies/TrailerModal';
import { useAuth } from '../hooks/useAuth';
import { useCategories, useHomeCatalog } from '../hooks/useCatalog';
import { useRecommendationChat } from '../hooks/useRecommendationChat';
import { trackTrailerPlay } from '../services/analyticsService';
import type { TitleRecord } from '../types/catalog';
import { buildWebsiteJsonLd, getSiteOrigin, updatePageMeta } from '../utils/seo';

export function HomePage() {
  const { preferredLanguage } = useAuth();
  const { openChat } = useRecommendationChat();
  const homeQuery = useHomeCatalog();
  const categoriesQuery = useCategories();
  const [trailerTitle, setTrailerTitle] = useState<TitleRecord | null>(null);

  useEffect(() => {
    const featured = homeQuery.data?.featured;
    const highlightItems = homeQuery.data?.rails?.[0]?.items;
    updatePageMeta({
      title: 'Cineva – Curated Movie & TV Discovery',
      description:
        'Discover trending movies, TV series, regional cinema, official trailers, and manage your personal watchlist with Cineva.',
      canonicalPath: '/',
      ogType: 'website',
      ogImage: featured?.backdropPath || featured?.posterPath || '/favicon.svg',
      jsonLd: buildWebsiteJsonLd(getSiteOrigin(), highlightItems),
    });
  }, [homeQuery.data]);

  const categories = categoriesQuery.data?.categories || [];

  const filterByLanguage = (items: TitleRecord[]) => {
    if (!preferredLanguage || preferredLanguage === 'all') return items;
    const filtered = items.filter((item) => item.originalLanguage === preferredLanguage);
    return filtered.length > 0 ? filtered : items;
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8 sm:space-y-10">
      {/* Search + Quick Collections + Mood Concierge Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 w-full lg:max-w-lg">
          <div className="flex-1 min-w-0">
            <SearchBar compact />
          </div>
          <Button variant="secondary" size="md" onClick={() => openChat()} className="shrink-0">
            <MessageSquare className="w-4 h-4 text-[#FF5A36]" aria-hidden="true" />
            <span>Ask AI</span>
          </Button>
        </div>
        {categories.length > 0 && (
          <nav aria-label="Quick collections" className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat.slug}
                to={`/category/${encodeURIComponent(cat.slug)}`}
                className="px-3.5 py-2 rounded-[8px] bg-[#111319] border border-[#292D37] text-xs font-medium text-[#A4A8B5] hover:text-white hover:border-[#FF5A36] transition-colors whitespace-nowrap shrink-0"
              >
                {cat.name}
              </Link>
            ))}
          </nav>
        )}
      </div>

      {/* Clearly labeled demo catalog notice when TMDB server credentials are not configured */}
      {homeQuery.data?.usingDemoData && (
        <div className="rounded-[10px] bg-[#111319] border border-[#292D37] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A4A8B5]">
          <span>
            Showing curated sample catalog data. Add <code className="font-mono text-white">TMDB_API_KEY</code> on the server to switch to live TMDB metadata.
          </span>
          <Link to="/about" className="text-[#FF5A36] hover:underline whitespace-nowrap">
            Learn more
          </Link>
        </div>
      )}

      {/* Hero Section */}
      {homeQuery.isLoading ? (
        <HeroSkeleton />
      ) : homeQuery.isError ? (
        <ErrorState
          message="Could not load featured collections from the catalog server."
          onRetry={() => void homeQuery.refetch()}
        />
      ) : homeQuery.data?.featured ? (
        <HeroBanner
          title={homeQuery.data.featured}
          onWatchTrailer={(t) => {
            setTrailerTitle(t);
            trackTrailerPlay({ titleId: t.id, type: t.type, source: 'hero' });
          }}
        />
      ) : null}

      {/* Horizontal Content Rails */}
      {homeQuery.isLoading ? (
        <CarouselSkeleton />
      ) : homeQuery.data?.rails ? (
        <div className="space-y-10">
          {homeQuery.data.rails.map((rail) => (
            <MovieCarousel
              key={rail.slug}
              title={rail.name}
              slug={rail.slug}
              description={rail.description}
              items={filterByLanguage(rail.items)}
            />
          ))}
        </div>
      ) : null}

      <TrailerModal title={trailerTitle} onClose={() => setTrailerTitle(null)} />
    </div>
  );
}
