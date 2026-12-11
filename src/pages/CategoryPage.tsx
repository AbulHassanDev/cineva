import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { CardGridSkeleton } from '../components/common/LoadingSkeleton';
import { MovieGrid } from '../components/movies/MovieGrid';
import { useCategories, useCategoryTitles } from '../hooks/useCatalog';
import { buildCollectionJsonLd, updatePageMeta } from '../utils/seo';

export function CategoryPage() {
  const { slug = 'trending' } = useParams<{ slug: string }>();
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [slug]);

  const categoriesQuery = useCategories();
  const categoryQuery = useCategoryTitles(slug, page);

  const categoryName = categoryQuery.data?.category?.name || slug.replace(/-/g, ' ');

  useEffect(() => {
    const description =
      categoryQuery.data?.category?.description ||
      `Browse curated movies and TV series in ${categoryName} on Cineva.`;
    const items = categoryQuery.data?.items || [];
    updatePageMeta({
      title: `${categoryName} – Cineva`,
      description,
      canonicalPath: `/category/${encodeURIComponent(slug)}`,
      ogImage: items[0]?.backdropPath || items[0]?.posterPath || '/favicon.svg',
      jsonLd: buildCollectionJsonLd({
        name: `${categoryName} – Cineva Collection`,
        description,
        path: `/category/${encodeURIComponent(slug)}`,
        items,
      }),
    });
  }, [categoryName, categoryQuery.data?.category?.description, categoryQuery.data?.items, slug]);

  const categories = categoriesQuery.data?.categories || [];

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      {categories.length > 0 && (
        <nav aria-label="Collection categories" className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => {
            const active = cat.slug === slug;
            return (
              <Link
                key={cat.slug}
                to={`/category/${encodeURIComponent(cat.slug)}`}
                className={`px-3.5 py-2 rounded-[8px] text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'bg-[#FF5A36] border-[#FF5A36] text-white'
                    : 'bg-[#111319] border-[#292D37] text-[#A4A8B5] hover:text-white'
                }`}
              >
                {cat.name}
              </Link>
            );
          })}
        </nav>
      )}

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white capitalize">{categoryName}</h1>
        {categoryQuery.data?.category?.description && (
          <p className="mt-1 text-sm text-[#A4A8B5]">{categoryQuery.data.category.description}</p>
        )}
      </div>

      {categoryQuery.isLoading ? (
        <CardGridSkeleton />
      ) : categoryQuery.isError ? (
        <ErrorState
          message="Could not find or load this category collection."
          onRetry={() => void categoryQuery.refetch()}
        />
      ) : categoryQuery.data && categoryQuery.data.items.length > 0 ? (
        <>
          <MovieGrid items={categoryQuery.data.items} />
          {categoryQuery.data.totalPages > 1 && (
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
                Page {categoryQuery.data.page} of {categoryQuery.data.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= categoryQuery.data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="No titles in this collection yet"
          description="Explore another regional or genre collection above."
        />
      )}
    </div>
  );
}
