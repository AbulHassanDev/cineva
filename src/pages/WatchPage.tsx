import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ErrorState } from '../components/common/ErrorState';
import { AuthorizedPlayer } from '../components/movies/AuthorizedPlayer';
import { TrailerModal } from '../components/movies/TrailerModal';
import { useAuth } from '../hooks/useAuth';
import { usePlaybackEntitlement, useTitleDetail } from '../hooks/useCatalog';
import { trackTrailerPlay } from '../services/analyticsService';
import { getDetailPath } from '../utils/media';
import { updatePageMeta } from '../utils/seo';

export function WatchPage() {
  const { id = '' } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const seasonNum = searchParams.get('s');
  const episodeNum = searchParams.get('e');

  const { profile } = useAuth();
  const territory = profile?.preferredRegion || 'US';

  const detailQuery = useTitleDetail(id);
  const entitlementQuery = usePlaybackEntitlement(id, territory);
  const [trailerOpen, setTrailerOpen] = useState(false);

  const title = detailQuery.data?.title;

  useEffect(() => {
    if (title) {
      updatePageMeta({
        title: `Watch ${title.title} – Cineva`,
        description: `Playback availability and official trailer for ${title.title}.`,
        canonicalPath: `/watch/${encodeURIComponent(title.id)}`,
        robots: 'noindex, nofollow',
        ogImage: title.backdropPath || title.posterPath || '/favicon.svg',
      });
    }
  }, [title]);

  if (detailQuery.isLoading || entitlementQuery.isLoading) {
    return (
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 space-y-6 animate-pulse">
        <div className="h-6 w-40 rounded bg-[#191C24]" />
        <div className="aspect-video w-full rounded-[14px] bg-[#111319] border border-[#292D37]" />
      </div>
    );
  }

  if (detailQuery.isError || !title || !entitlementQuery.data) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <ErrorState
          title="Unable to verify playback"
          message="We could not verify rights or locate this title."
          onRetry={() => {
            void detailQuery.refetch();
            void entitlementQuery.refetch();
          }}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to={getDetailPath(title.id, title.type)}
          className="inline-flex items-center gap-2 text-sm text-[#A4A8B5] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to {title.title}
        </Link>
        {seasonNum && episodeNum && (
          <span className="text-xs font-mono text-[#A4A8B5]">
            Season {seasonNum} · Episode {episodeNum}
          </span>
        )}
      </div>

      <AuthorizedPlayer
        title={title}
        entitlement={entitlementQuery.data}
        onOpenTrailer={() => {
          setTrailerOpen(true);
          trackTrailerPlay({ titleId: title.id, type: title.type, source: 'watch' });
        }}
      />

      <TrailerModal
        title={trailerOpen ? title : null}
        onClose={() => setTrailerOpen(false)}
      />
    </div>
  );
}
