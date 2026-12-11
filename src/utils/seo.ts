import type { PlaybackEntitlementResponse, TitleRecord } from '../types/catalog';

export function getSiteOrigin(): string {
  const configured = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim().replace(/\/+$/, '');
  if (
    configured &&
    /^https?:\/\//i.test(configured) &&
    !/^https?:\/\/(localhost|127\.0\.0\.1|ais-dev-|ais-pre-)/i.test(configured)
  ) {
    return configured;
  }
  return window.location.origin;
}

export function resolveAbsoluteUrl(pathOrUrl: string, origin = getSiteOrigin()): string {
  if (!pathOrUrl) return `${origin}/favicon.svg`;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${origin}${normalizedPath}`;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function updateJsonLd(payload: Record<string, unknown>): void {
  let script = document.getElementById('cineva-jsonld') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'cineva-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

export interface PageMetaOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  ogType?: string;
  ogImage?: string;
  robots?: string;
  jsonLd?: Record<string, unknown>;
}

export function updatePageMeta(opts: PageMetaOptions): void {
  const origin = getSiteOrigin();
  const fullTitle = opts.title.includes('Cineva') ? opts.title : `${opts.title} – Cineva`;
  const canonicalPath = opts.canonicalPath || window.location.pathname;
  const canonicalHref = resolveAbsoluteUrl(canonicalPath, origin);
  const ogImageUrl = resolveAbsoluteUrl(opts.ogImage || '/favicon.svg', origin);
  const ogType = opts.ogType || 'website';
  const robots = opts.robots || 'index, follow';

  document.title = fullTitle;

  upsertMeta('name', 'description', opts.description);
  upsertMeta('name', 'robots', robots);

  upsertMeta('property', 'og:title', fullTitle);
  upsertMeta('property', 'og:description', opts.description);
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:url', canonicalHref);
  upsertMeta('property', 'og:image', ogImageUrl);

  upsertMeta('name', 'twitter:title', fullTitle);
  upsertMeta('name', 'twitter:description', opts.description);
  upsertMeta('name', 'twitter:image', ogImageUrl);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalHref);

  updateJsonLd(opts.jsonLd || buildWebsiteJsonLd(origin));
}

export function buildWebsiteJsonLd(
  origin = getSiteOrigin(),
  featuredItems?: TitleRecord[]
): Record<string, unknown> {
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: 'Cineva',
      url: origin,
      logo: {
        '@type': 'ImageObject',
        url: `${origin}/favicon.svg`,
      },
      description:
        'Curated movie and TV series discovery platform featuring regional cinema collections, search, official trailers, and personal watchlists.',
    },
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      name: 'Cineva',
      url: origin,
      publisher: { '@id': `${origin}/#organization` },
      description:
        'Discover trending movies, TV series, regional cinema, official trailers, and manage your personal watchlist with Cineva.',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${origin}/search?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ];

  if (featuredItems && featuredItems.length > 0) {
    graph.push({
      '@type': 'ItemList',
      name: 'Featured & Trending Discovery Highlights',
      numberOfItems: Math.min(featuredItems.length, 10),
      itemListElement: featuredItems.slice(0, 10).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: buildTitleSummaryNode(origin, item),
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

function buildTitleSummaryNode(origin: string, item: TitleRecord): Record<string, unknown> {
  const path =
    item.type === 'tv'
      ? `/series/${encodeURIComponent(item.id)}`
      : `/title/${encodeURIComponent(item.id)}`;
  const node: Record<string, unknown> = {
    '@type': item.type === 'tv' ? 'TVSeries' : 'Movie',
    name: item.title,
    url: `${origin}${path}`,
    image: resolveAbsoluteUrl(item.posterPath, origin),
  };
  if (item.releaseDate) {
    node.datePublished = item.releaseDate;
  }
  if (item.genres.length > 0) {
    node.genre = item.genres;
  }
  if (item.originalLanguage) {
    node.inLanguage = item.originalLanguage;
  }
  return node;
}

export function buildCollectionJsonLd(params: {
  origin?: string;
  name: string;
  description: string;
  path: string;
  items: TitleRecord[];
}): Record<string, unknown> {
  const origin = params.origin || getSiteOrigin();
  const url = resolveAbsoluteUrl(params.path, origin);

  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: params.name,
    description: params.description,
    url,
    isPartOf: {
      '@type': 'WebSite',
      name: 'Cineva',
      url: origin,
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: params.items.length,
      itemListElement: params.items.slice(0, 12).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: buildTitleSummaryNode(origin, item),
      })),
    },
  };
}

export function buildTitleJsonLd(
  title: TitleRecord,
  entitlement?: PlaybackEntitlementResponse,
  origin = getSiteOrigin()
): Record<string, unknown> {
  const detailPath =
    title.type === 'tv'
      ? `/series/${encodeURIComponent(title.id)}`
      : `/title/${encodeURIComponent(title.id)}`;
  const url = `${origin}${detailPath}`;

  const entity: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': title.type === 'tv' ? 'TVSeries' : 'Movie',
    name: title.title,
    description: title.overview,
    url,
    image: [
      resolveAbsoluteUrl(title.posterPath, origin),
      resolveAbsoluteUrl(title.backdropPath, origin),
    ],
    inLanguage: title.originalLanguage,
  };

  if (title.releaseDate) {
    entity.datePublished = title.releaseDate;
  }

  if (title.genres.length > 0) {
    entity.genre = title.genres;
  }

  if (title.director) {
    entity.director = {
      '@type': 'Person',
      name: title.director,
    };
  }

  if (title.cast.length > 0) {
    entity.actor = title.cast.slice(0, 10).map((member) => ({
      '@type': 'Person',
      name: member.name,
    }));
  }

  if (title.type === 'movie' && typeof title.runtime === 'number' && title.runtime > 0) {
    entity.duration = `PT${title.runtime}M`;
  }

  if (typeof title.rating === 'number' && title.rating > 0) {
    entity.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(title.rating.toFixed(1)),
      bestRating: 10,
      worstRating: 1,
    };
  }

  if (title.type === 'tv' && title.seasons && title.seasons.length > 0) {
    entity.numberOfSeasons = title.seasons.length;
    const totalEpisodes = title.seasons.reduce(
      (sum, season) => sum + (season.episodeCount || season.episodes.length),
      0
    );
    if (totalEpisodes > 0) {
      entity.numberOfEpisodes = totalEpisodes;
    }
  }

  if (title.trailerUrl) {
    const videoObj: Record<string, unknown> = {
      '@type': 'VideoObject',
      name: `${title.title} – Official Trailer`,
      description: `Official trailer for ${title.title}.`,
      embedUrl: title.trailerUrl,
      thumbnailUrl: resolveAbsoluteUrl(title.backdropPath || title.posterPath, origin),
    };
    if (title.releaseDate) {
      videoObj.uploadDate = title.releaseDate;
    }
    entity.trailer = videoObj;
  }

  // Factual rights & playback disclosure without inventing playback claims
  if (entitlement?.authorized) {
    entity.potentialAction = {
      '@type': 'WatchAction',
      target: `${origin}/watch/${encodeURIComponent(title.id)}`,
    };
  } else {
    entity.additionalProperty = [
      {
        '@type': 'PropertyValue',
        name: 'CatalogAvailability',
        value: title.trailerUrl
          ? 'Discovery metadata and official trailer only; no active licensed full-stream source verified.'
          : 'Discovery metadata and release details only; full-title playback is disabled.',
      },
      {
        '@type': 'PropertyValue',
        name: 'MetadataSource',
        value: title.dataSource === 'tmdb' ? 'TMDB API' : 'Cineva Curated Catalog',
      },
    ];
  }

  return entity;
}
