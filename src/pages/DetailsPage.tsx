import { useEffect, useState } from 'react';
import { Lock, Play, Tv } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ArtworkImage } from '../components/common/ArtworkImage';
import { Button } from '../components/common/Button';
import { ErrorState } from '../components/common/ErrorState';
import { MovieCarousel } from '../components/movies/MovieCarousel';
import { MovieMetadata } from '../components/movies/MovieMetadata';
import { TrailerModal } from '../components/movies/TrailerModal';
import { WatchlistButton } from '../components/user/WatchlistButton';
import { useAuth } from '../hooks/useAuth';
import { usePlaybackEntitlement, useSimilarTitles, useTitleDetail } from '../hooks/useCatalog';
import { trackTitleView, trackTrailerPlay } from '../services/analyticsService';
import { buildTitleJsonLd, updatePageMeta } from '../utils/seo';

export function DetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const territory = profile?.preferredRegion || 'US';

  const detailQuery = useTitleDetail(id);
  const similarQuery = useSimilarTitles(id);
  const entitlementQuery = usePlaybackEntitlement(id, territory);

  const [selectedSeason, setSelectedSeason] = useState(1);
  const [trailerOpen, setTrailerOpen] = useState(false);

  const title = detailQuery.data?.title;

  useEffect(() => {
    if (title?.seasons?.length) {
      setSelectedSeason(title.seasons[0].seasonNumber);
    }
  }, [title?.id, title?.seasons]);

  useEffect(() => {
    if (title) {
      updatePageMeta({
        title: `${title.title} – Cineva`,
        description: title.overview.slice(0, 155),
        canonicalPath:
          title.type === 'tv'
            ? `/series/${encodeURIComponent(title.id)}`
            : `/title/${encodeURIComponent(title.id)}`,
        ogType: title.type === 'tv' ? 'video.tv_show' : 'video.movie',
        ogImage: title.backdropPath || title.posterPath || '/favicon.svg',
        jsonLd: buildTitleJsonLd(title, entitlementQuery.data),
      });
    }
  }, [title, entitlementQuery.data]);

  useEffect(() => {
    if (title) {
      trackTitleView({
        titleId: title.id,
        type: title.type,
        language: title.originalLanguage,
      });
    }
  }, [title?.id]);

  if (detailQuery.isLoading) {
    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-8 animate-pulse">
        <div className="h-[260px] sm:h-[380px] rounded-[14px] bg-[#111319] border border-[#292D37]" />
        <div className="h-8 w-64 rounded bg-[#191C24]" />
        <div className="h-24 max-w-2xl rounded bg-[#191C24]" />
      </div>
    );
  }

  if (detailQuery.isError || !title) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <ErrorState
          title="Title not found"
          message="We could not locate this movie or series in the catalog."
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const activeSeason = title.seasons?.find((s) => s.seasonNumber === selectedSeason) || title.seasons?.[0];
  const isAuthorizedPlayback = Boolean(entitlementQuery.data?.authorized);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-10">
      {/* Cinematic Backdrop + Poster Header */}
      <section className="relative rounded-[14px] overflow-hidden bg-[#111319] border border-[#292D37]">
        <div className="relative h-[220px] sm:h-[340px] lg:h-[420px]">
          <ArtworkImage
            src={title.backdropPath}
            fallbackId={title.id}
            kind="backdrop"
            alt={`${title.title} backdrop`}
            titleText={title.title}
            priority
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#111319] via-[#111319]/60 to-transparent"
          />
        </div>

        <div className="relative z-10 px-5 sm:px-8 pb-8 -mt-20 sm:-mt-28 flex flex-col md:flex-row gap-6 sm:gap-8 items-start">
          <div className="w-[140px] sm:w-[190px] aspect-[2/3] rounded-[12px] overflow-hidden bg-[#191C24] border border-[#292D37] shadow-2xl shrink-0">
            <ArtworkImage
              src={title.posterPath}
              fallbackId={title.id}
              kind="poster"
              alt={`${title.title} poster`}
              titleText={title.title}
              priority
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex-1 min-w-0 pt-2 md:pt-14 space-y-4">
            <div>
              {title.tagline && (
                <p className="text-xs sm:text-sm text-[#FF5A36] font-medium">{title.tagline}</p>
              )}
              <h1 className="mt-1 text-2xl sm:text-4xl font-bold text-white tracking-tight">
                {title.title}
              </h1>
            </div>

            <MovieMetadata title={title} />

            <p className="text-sm sm:text-base text-[#A4A8B5] leading-relaxed max-w-3xl">
              {title.overview}
            </p>

            {/* Primary Action Row */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {title.trailerUrl && (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    setTrailerOpen(true);
                    trackTrailerPlay({ titleId: title.id, type: title.type, source: 'details' });
                  }}
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  Watch Official Trailer
                </Button>
              )}

              {isAuthorizedPlayback ? (
                <Link to={`/watch/${encodeURIComponent(title.id)}`}>
                  <Button variant="secondary" size="md">
                    <Play className="w-4 h-4" aria-hidden="true" />
                    Play Licensed Stream
                  </Button>
                </Link>
              ) : (
                <Link to={`/watch/${encodeURIComponent(title.id)}`}>
                  <Button variant="secondary" size="md">
                    <Lock className="w-4 h-4 text-[#A4A8B5]" aria-hidden="true" />
                    Availability & Rights
                  </Button>
                </Link>
              )}

              <WatchlistButton title={title} variant="button" size="md" />
            </div>

            {entitlementQuery.data && !entitlementQuery.data.authorized && (
              <p className="text-xs text-[#A4A8B5]">
                {entitlementQuery.data.reason}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Cast Section */}
      {title.cast.length > 0 && (
        <section aria-label="Cast" className="space-y-4">
          <h2 className="text-xl font-semibold text-white">Cast</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
            {title.cast.map((member) => (
              <div
                key={member.id}
                className="p-3.5 rounded-[10px] bg-[#111319] border border-[#292D37]"
              >
                <p className="text-sm font-medium text-white truncate">{member.name}</p>
                <p className="mt-0.5 text-xs text-[#A4A8B5] truncate">{member.character}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TV Series Season Selector & Episode Guide */}
      {title.type === 'tv' && title.seasons && title.seasons.length > 0 && (
        <section aria-label="Seasons and episodes" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-xl font-semibold text-white">Seasons & Episodes</h2>
            <div className="flex flex-wrap items-center gap-2">
              {title.seasons.map((season) => {
                const active = season.seasonNumber === activeSeason?.seasonNumber;
                return (
                  <button
                    key={season.seasonNumber}
                    type="button"
                    onClick={() => setSelectedSeason(season.seasonNumber)}
                    className={`px-3.5 py-2 rounded-[8px] text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FF5A36] border-[#FF5A36] text-white'
                        : 'bg-[#111319] border-[#292D37] text-[#A4A8B5] hover:text-white'
                    }`}
                  >
                    {season.name}
                  </button>
                );
              })}
            </div>
          </div>

          {activeSeason && (
            <div className="rounded-[12px] bg-[#111319] border border-[#292D37] divide-y divide-[#292D37]">
              {activeSeason.episodes.length > 0 ? (
                activeSeason.episodes.map((ep) => (
                  <div
                    key={ep.episodeNumber}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2.5 text-xs text-[#A4A8B5] tabular-nums">
                        <span className="font-mono text-[#FF5A36]">
                          E{String(ep.episodeNumber).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{ep.runtime} min</span>
                        {ep.airDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{ep.airDate}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-medium text-white">{ep.title}</h3>
                      <p className="text-sm text-[#A4A8B5] leading-relaxed">{ep.overview}</p>
                    </div>
                    <div className="shrink-0">
                      <Link
                        to={`/watch/${encodeURIComponent(title.id)}?s=${activeSeason.seasonNumber}&e=${ep.episodeNumber}`}
                      >
                        <Button variant="secondary" size="sm">
                          {isAuthorizedPlayback ? (
                            <>
                              <Play className="w-3.5 h-3.5" aria-hidden="true" />
                              Play Episode
                            </>
                          ) : (
                            <>
                              <Tv className="w-3.5 h-3.5" aria-hidden="true" />
                              Check Access
                            </>
                          )}
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-sm text-[#A4A8B5]">
                  {activeSeason.name} includes {activeSeason.episodeCount} episodes.{' '}
                  {activeSeason.overview}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Similar Titles */}
      {similarQuery.data && similarQuery.data.length > 0 && (
        <MovieCarousel title="Similar Titles" items={similarQuery.data} />
      )}

      <TrailerModal
        title={trailerOpen ? title : null}
        onClose={() => setTrailerOpen(false)}
      />
    </div>
  );
}
