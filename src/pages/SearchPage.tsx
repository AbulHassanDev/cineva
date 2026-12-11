import { useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { CardGridSkeleton } from '../components/common/LoadingSkeleton';
import { SearchBar } from '../components/common/SearchBar';
import { MovieGrid } from '../components/movies/MovieGrid';
import { useSearchCatalog } from '../hooks/useCatalog';
import { useDebounce } from '../hooks/useDebounce';
import { useRecommendationChat } from '../hooks/useRecommendationChat';
import { trackSearch } from '../services/analyticsService';
import { buildWebsiteJsonLd, getSiteOrigin, updatePageMeta } from '../utils/seo';

export function SearchPage() {
  const { openChat } = useRecommendationChat();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [queryText, setQueryText] = useState(initialQ);
  const [type, setType] = useState<'all' | 'movie' | 'tv'>('all');
  const [genre, setGenre] = useState('all');
  const [language, setLanguage] = useState('all');
  const [year, setYear] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setQueryText(searchParams.get('q') || '');
  }, [searchParams]);

  const debouncedQ = useDebounce(queryText, 300);

  const searchQuery = useSearchCatalog({
    q: debouncedQ,
    type: type === 'all' ? undefined : type,
    genre,
    language,
    year,
    page,
    limit: 18,
  });

  useEffect(() => {
    const hasQueryOrFilters =
      Boolean(debouncedQ.trim()) ||
      type !== 'all' ||
      genre !== 'all' ||
      language !== 'all' ||
      year !== 'all';
    const items = searchQuery.data?.items || [];
    updatePageMeta({
      title: queryText ? `Search: ${queryText} – Cineva` : 'Search Catalog – Cineva',
      description: 'Search movies and TV series by title, actor, genre, language, or release year on Cineva.',
      canonicalPath: '/search',
      robots: hasQueryOrFilters ? 'noindex, follow' : 'index, follow',
      ogImage: items[0]?.backdropPath || items[0]?.posterPath || '/favicon.svg',
      jsonLd: buildWebsiteJsonLd(getSiteOrigin(), items),
    });
  }, [queryText, debouncedQ, type, genre, language, year, searchQuery.data?.items]);

  useEffect(() => {
    const trimmed = debouncedQ.trim();
    const hasFilters = type !== 'all' || genre !== 'all' || language !== 'all' || year !== 'all';
    if (!searchQuery.isFetched || (!trimmed && !hasFilters)) return;
    trackSearch({
      queryLength: trimmed.length,
      resultsCount: searchQuery.data?.total ?? 0,
      type,
      hasFilters,
    });
  }, [debouncedQ, type, genre, language, year, searchQuery.isFetched, searchQuery.data?.total]);

  const handleCommit = (nextQ: string) => {
    setQueryText(nextQ);
    setPage(1);
    if (nextQ) {
      setSearchParams({ q: nextQ });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Search Catalog</h1>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openChat(queryText ? `Recommend titles similar to ${queryText}` : undefined)}
          >
            <MessageSquare className="w-4 h-4 text-[#FF5A36]" aria-hidden="true" />
            Ask Mood Concierge
          </Button>
        </div>
        <div className="max-w-2xl">
          <SearchBar initialQuery={queryText} onQueryCommit={handleCommit} autoFocus />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <div className="inline-flex rounded-[8px] bg-[#111319] border border-[#292D37] p-1">
            {(['all', 'movie', 'tv'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-[6px] transition-colors cursor-pointer ${
                  type === t ? 'bg-[#FF5A36] text-white' : 'text-[#A4A8B5] hover:text-white'
                }`}
              >
                {t === 'all' ? 'All Types' : t === 'movie' ? 'Movies' : 'TV Series'}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter search by genre"
            value={genre}
            onChange={(e) => {
              setGenre(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#111319] border border-[#292D37] text-xs sm:text-sm text-white focus:border-[#FF5A36] focus:outline-none"
          >
            <option value="all">All Genres</option>
            <option value="Action">Action</option>
            <option value="Drama">Drama</option>
            <option value="Thriller">Thriller</option>
            <option value="Sci-Fi">Sci-Fi</option>
            <option value="Mystery">Mystery</option>
            <option value="Romance">Romance</option>
            <option value="Comedy">Comedy</option>
            <option value="Crime">Crime</option>
          </select>

          <select
            aria-label="Filter search by language"
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#111319] border border-[#292D37] text-xs sm:text-sm text-white focus:border-[#FF5A36] focus:outline-none"
          >
            <option value="all">All Languages</option>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="ko">Korean</option>
            <option value="zh">Mandarin</option>
            <option value="ta">Tamil</option>
            <option value="te">Telugu</option>
            <option value="ml">Malayalam</option>
            <option value="pa">Punjabi</option>
          </select>

          <select
            aria-label="Filter search by year"
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#111319] border border-[#292D37] text-xs sm:text-sm text-white focus:border-[#FF5A36] focus:outline-none"
          >
            <option value="all">All Years</option>
            <option value="2027">2027</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
          </select>
        </div>
      </div>

      {searchQuery.isLoading ? (
        <CardGridSkeleton />
      ) : searchQuery.isError ? (
        <ErrorState
          message="Search service encountered an error. Please try again."
          onRetry={() => void searchQuery.refetch()}
        />
      ) : searchQuery.data && searchQuery.data.items.length > 0 ? (
        <div className="space-y-6">
          <p className="text-xs text-[#A4A8B5] tabular-nums">
            Showing {searchQuery.data.items.length} of {searchQuery.data.total}{' '}
            {searchQuery.data.total === 1 ? 'result' : 'results'}
            {debouncedQ ? ` for “${debouncedQ}”` : ''}
          </p>
          <MovieGrid items={searchQuery.data.items} />
          {searchQuery.data.totalPages > 1 && (
            <div className="pt-4 flex items-center justify-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-xs text-[#A4A8B5] tabular-nums">
                Page {searchQuery.data.page} of {searchQuery.data.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= searchQuery.data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      ) : (
        <EmptyState
          title={debouncedQ ? `No titles found for “${debouncedQ}”` : 'No matching titles'}
          description="Try searching by another title, cast member, genre, or release year."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQueryText('');
                setType('all');
                setGenre('all');
                setLanguage('all');
                setYear('all');
                setSearchParams({});
              }}
            >
              Clear search & filters
            </Button>
          }
        />
      )}
    </div>
  );
}
