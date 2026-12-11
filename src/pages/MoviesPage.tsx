import { useEffect, useState } from 'react';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { CardGridSkeleton } from '../components/common/LoadingSkeleton';
import { MovieGrid } from '../components/movies/MovieGrid';
import { useAuth } from '../hooks/useAuth';
import { useFilteredTitles } from '../hooks/useCatalog';
import { buildCollectionJsonLd, updatePageMeta } from '../utils/seo';

const GENRES = ['all', 'Action', 'Drama', 'Thriller', 'Sci-Fi', 'Comedy', 'Mystery', 'Romance', 'Crime'];
const LANGUAGES = [
  { code: 'all', label: 'All Languages' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'pa', label: 'Punjabi' },
];

export function MoviesPage() {
  const { preferredLanguage } = useAuth();
  const [genre, setGenre] = useState('all');
  const [language, setLanguage] = useState(preferredLanguage || 'all');
  const [year, setYear] = useState('all');
  const [sort, setSort] = useState<'release' | 'rating' | 'title'>('release');
  const [page, setPage] = useState(1);

  const query = useFilteredTitles({
    type: 'movie',
    genre,
    language,
    year,
    sort,
    page,
    limit: 18,
  });

  useEffect(() => {
    const items = query.data?.items || [];
    const description =
      'Browse curated feature films across Hollywood, Bollywood, South Indian, and Punjabi cinema.';
    updatePageMeta({
      title: 'Movies – Cineva',
      description,
      canonicalPath: '/movies',
      ogImage: items[0]?.backdropPath || items[0]?.posterPath || '/favicon.svg',
      jsonLd: buildCollectionJsonLd({
        name: 'Movies – Cineva',
        description,
        path: '/movies',
        items,
      }),
    });
  }, [query.data?.items]);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Movies</h1>
          <p className="mt-1 text-sm text-[#A4A8B5]">
            Explore theatrical features, regional cinema, and upcoming releases.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by genre"
            value={genre}
            onChange={(e) => {
              setGenre(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#111319] border border-[#292D37] text-sm text-white focus:border-[#FF5A36] focus:outline-none"
          >
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g === 'all' ? 'All Genres' : g}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by language"
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#111319] border border-[#292D37] text-sm text-white focus:border-[#FF5A36] focus:outline-none"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by release year"
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#111319] border border-[#292D37] text-sm text-white focus:border-[#FF5A36] focus:outline-none"
          >
            <option value="all">All Years</option>
            <option value="2027">2027</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>

          <select
            aria-label="Sort movies"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as 'release' | 'rating' | 'title');
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#111319] border border-[#292D37] text-sm text-white focus:border-[#FF5A36] focus:outline-none"
          >
            <option value="release">Newest Release</option>
            <option value="rating">Highest Rated</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {query.isLoading ? (
        <CardGridSkeleton />
      ) : query.isError ? (
        <ErrorState
          message="Unable to load movies right now."
          onRetry={() => void query.refetch()}
        />
      ) : query.data && query.data.items.length > 0 ? (
        <>
          <MovieGrid items={query.data.items} />
          {query.data.totalPages > 1 && (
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
                Page {query.data.page} of {query.data.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= query.data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="No movies match these filters"
          description="Try resetting your genre, language, or year selection."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setGenre('all');
                setLanguage('all');
                setYear('all');
                setPage(1);
              }}
            >
              Reset filters
            </Button>
          }
        />
      )}
    </div>
  );
}
