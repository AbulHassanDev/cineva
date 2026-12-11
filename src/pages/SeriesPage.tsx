import { useEffect, useState } from 'react';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { CardGridSkeleton } from '../components/common/LoadingSkeleton';
import { MovieGrid } from '../components/movies/MovieGrid';
import { useFilteredTitles } from '../hooks/useCatalog';
import { buildCollectionJsonLd, updatePageMeta } from '../utils/seo';

const GENRES = ['all', 'Drama', 'Mystery', 'Thriller', 'Romance', 'History', 'Crime', 'Action'];
const LANGUAGES = [
  { code: 'all', label: 'All Languages' },
  { code: 'ko', label: 'Korean' },
  { code: 'zh', label: 'Mandarin' },
  { code: 'hi', label: 'Hindi' },
  { code: 'en', label: 'English' },
];

export function SeriesPage() {
  const [genre, setGenre] = useState('all');
  const [language, setLanguage] = useState('all');
  const [year, setYear] = useState('all');
  const [sort, setSort] = useState<'release' | 'rating' | 'title'>('rating');
  const [page, setPage] = useState(1);

  const query = useFilteredTitles({
    type: 'tv',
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
      'Explore K-Dramas, C-Dramas, Indian dramas, and acclaimed television series with season guides.';
    updatePageMeta({
      title: 'TV Series – Cineva',
      description,
      canonicalPath: '/tv-shows',
      ogImage: items[0]?.backdropPath || items[0]?.posterPath || '/favicon.svg',
      jsonLd: buildCollectionJsonLd({
        name: 'TV Series – Cineva',
        description,
        path: '/tv-shows',
        items,
      }),
    });
  }, [query.data?.items]);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">TV Series</h1>
          <p className="mt-1 text-sm text-[#A4A8B5]">
            Multi-season series, K-Drama, C-Drama, and acclaimed limited runs.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter series by genre"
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
            aria-label="Filter series by language"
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
            aria-label="Filter series by year"
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#111319] border border-[#292D37] text-sm text-white focus:border-[#FF5A36] focus:outline-none"
          >
            <option value="all">All Years</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>

          <select
            aria-label="Sort series"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as 'release' | 'rating' | 'title');
              setPage(1);
            }}
            className="px-3 py-2 rounded-[8px] bg-[#111319] border border-[#292D37] text-sm text-white focus:border-[#FF5A36] focus:outline-none"
          >
            <option value="rating">Highest Rated</option>
            <option value="release">Newest Release</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {query.isLoading ? (
        <CardGridSkeleton />
      ) : query.isError ? (
        <ErrorState
          message="Unable to load TV series right now."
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
          title="No TV series match these filters"
          description="Adjust your selected genre, language, or release year."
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
