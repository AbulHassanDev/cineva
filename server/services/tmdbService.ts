import type { CategoryRecord, TitleRecord, TitleType } from '../types.js';
import { SEED_CATEGORIES, SEED_TITLES } from '../data/seedCatalog.js';

interface TmdbConfiguration {
  images?: {
    secure_base_url?: string;
    poster_sizes?: string[];
    backdrop_sizes?: string[];
  };
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const TMDB_BASE = 'https://api.themoviedb.org/3';
const CACHE_TTL_MS = 1000 * 60 * 10;
const MAX_CACHE_ENTRIES = 500;
const cache = new Map<string, CacheEntry<unknown>>();
let adminCatalogOverrides = new Map<string, TitleRecord>();

const TMDB_GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  53: 'Thriller',
  10752: 'War',
  10759: 'Action & Adventure',
  10765: 'Sci-Fi & Fantasy',
};

function getTmdbAuth(): { apiKey?: string; bearer?: string } {
  const apiKey = process.env.TMDB_API_KEY?.trim();
  const bearer = process.env.TMDB_READ_ACCESS_TOKEN?.trim();
  return {
    apiKey: apiKey || undefined,
    bearer: bearer || undefined,
  };
}

export function isTmdbConfigured(): boolean {
  const { apiKey, bearer } = getTmdbAuth();
  return Boolean(apiKey || bearer);
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const { apiKey, bearer } = getTmdbAuth();
  if (!apiKey && !bearer) return null;

  const url = new URL(`${TMDB_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  if (apiKey && !bearer) {
    url.searchParams.set('api_key', apiKey);
  }

  const cacheKey = url.toString();
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value as T;
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const response = await fetch(url.toString(), {
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as T;
    if (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(cacheKey, { value: data, expiresAt: Date.now() + CACHE_TTL_MS });
    return data;
  } catch {
    return null;
  }
}

async function getImageConfig(): Promise<{ baseUrl: string; posterSize: string; backdropSize: string }> {
  const config = await tmdbFetch<TmdbConfiguration>('/configuration');
  const rawBaseUrl = config?.images?.secure_base_url || '';
  const baseUrl = rawBaseUrl.startsWith('https://') ? rawBaseUrl : 'https://image.tmdb.org/t/p/';
  const posterSizes = config?.images?.poster_sizes || ['w500'];
  const backdropSizes = config?.images?.backdrop_sizes || ['w1280'];
  const posterSize = posterSizes.includes('w500') ? 'w500' : posterSizes[posterSizes.length - 1] || 'original';
  const backdropSize = backdropSizes.includes('w1280')
    ? 'w1280'
    : backdropSizes[backdropSizes.length - 1] || 'original';
  return { baseUrl, posterSize, backdropSize };
}

interface TmdbMediaRaw {
  id: number;
  media_type?: 'movie' | 'tv' | 'person';
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  original_language?: string;
  runtime?: number;
  episode_run_time?: number[];
  tagline?: string;
}

function mapTmdbItem(
  raw: TmdbMediaRaw,
  imgCfg: { baseUrl: string; posterSize: string; backdropSize: string },
  forcedType?: TitleType,
  extraCategories: string[] = []
): TitleRecord {
  const type: TitleType = forcedType || (raw.media_type === 'tv' || (!raw.title && Boolean(raw.name)) ? 'tv' : 'movie');
  const id = `${type === 'tv' ? 'tmdb_tv' : 'tmdb_movie'}_${raw.id}`;
  const titleText = raw.title || raw.name || 'Untitled';
  const releaseDate = raw.release_date || raw.first_air_date || '';
  const genreNames =
    raw.genres?.map((g) => g.name) ||
    (raw.genre_ids || []).map((gid) => TMDB_GENRE_MAP[gid]).filter(Boolean);

  return {
    id,
    tmdbId: raw.id,
    type,
    title: titleText,
    tagline: raw.tagline || undefined,
    overview: raw.overview || 'Overview unavailable for this title.',
    posterPath: raw.poster_path
      ? `${imgCfg.baseUrl}${imgCfg.posterSize}${raw.poster_path}`
      : `/api/artwork/poster/${id}`,
    backdropPath: raw.backdrop_path
      ? `${imgCfg.baseUrl}${imgCfg.backdropSize}${raw.backdrop_path}`
      : `/api/artwork/backdrop/${id}`,
    releaseDate,
    rating: typeof raw.vote_average === 'number' && raw.vote_average > 0 ? Number(raw.vote_average.toFixed(1)) : null,
    runtime: raw.runtime ?? raw.episode_run_time?.[0] ?? null,
    genres: genreNames.length > 0 ? genreNames : ['Drama'],
    originalLanguage: raw.original_language || 'en',
    categoryIds: extraCategories,
    cast: [],
    trailerUrl: null,
    isFeatured: false,
    isPublished: true,
    playbackStatus: 'unavailable',
    dataSource: 'tmdb',
  };
}

export function upsertAdminOverride(record: TitleRecord): void {
  adminCatalogOverrides.set(record.id, record);
}

export function getAllBaseTitles(): TitleRecord[] {
  const merged = new Map<string, TitleRecord>();
  for (const item of SEED_TITLES) {
    merged.set(item.id, item);
  }
  for (const [id, override] of adminCatalogOverrides.entries()) {
    merged.set(id, override);
  }
  return Array.from(merged.values()).filter((t) => t.isPublished);
}

export function getCategoriesList(): CategoryRecord[] {
  return [...SEED_CATEGORIES].filter((c) => c.isActive).sort((a, b) => a.displayOrder - b.displayOrder);
}

export async function getHomeSections(): Promise<{
  usingDemoData: boolean;
  featured: TitleRecord;
  rails: Array<{ slug: string; name: string; description: string; items: TitleRecord[] }>;
}> {
  if (isTmdbConfigured()) {
    const imgCfg = await getImageConfig();
    const [trending, popularMovies, popularTv, upcoming, bollywood, kDrama, cDrama, southIndian] =
      await Promise.all([
        tmdbFetch<{ results: TmdbMediaRaw[] }>('/trending/all/week'),
        tmdbFetch<{ results: TmdbMediaRaw[] }>('/movie/popular'),
        tmdbFetch<{ results: TmdbMediaRaw[] }>('/tv/popular'),
        tmdbFetch<{ results: TmdbMediaRaw[] }>('/movie/upcoming'),
        tmdbFetch<{ results: TmdbMediaRaw[] }>('/discover/movie', { with_original_language: 'hi', sort_by: 'popularity.desc' }),
        tmdbFetch<{ results: TmdbMediaRaw[] }>('/discover/tv', { with_original_language: 'ko', sort_by: 'popularity.desc' }),
        tmdbFetch<{ results: TmdbMediaRaw[] }>('/discover/tv', { with_original_language: 'zh', sort_by: 'popularity.desc' }),
        tmdbFetch<{ results: TmdbMediaRaw[] }>('/discover/movie', { with_original_language: 'ta|te|ml', sort_by: 'popularity.desc' }),
      ]);

    if (trending?.results?.length) {
      const trendingItems = trending.results
        .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
        .slice(0, 14)
        .map((r) => mapTmdbItem(r, imgCfg, undefined, ['trending']));

      const featured = trendingItems[0];
      const rails = [
        {
          slug: 'trending',
          name: 'Trending Now',
          description: 'Most talked-about films and series this week.',
          items: trendingItems,
        },
        {
          slug: 'popular-movies',
          name: 'Popular Movies',
          description: 'Acclaimed feature films and theater standouts.',
          items: (popularMovies?.results || []).slice(0, 14).map((r) => mapTmdbItem(r, imgCfg, 'movie', ['popular-movies'])),
        },
        {
          slug: 'popular-tv',
          name: 'Popular TV Series',
          description: 'Series and limited runs trending worldwide.',
          items: (popularTv?.results || []).slice(0, 14).map((r) => mapTmdbItem(r, imgCfg, 'tv', ['popular-tv'])),
        },
        {
          slug: 'upcoming',
          name: 'Upcoming Releases',
          description: 'Anticipated theatrical premieres arriving soon.',
          items: (upcoming?.results || []).slice(0, 14).map((r) => mapTmdbItem(r, imgCfg, 'movie', ['upcoming'])),
        },
        {
          slug: 'bollywood',
          name: 'Bollywood',
          description: 'Hindi cinema highlights and theatrical dramas.',
          items: (bollywood?.results || []).slice(0, 14).map((r) => mapTmdbItem(r, imgCfg, 'movie', ['bollywood'])),
        },
        {
          slug: 'south-indian',
          name: 'South Indian',
          description: 'Tamil, Telugu, and Malayalam cinema standouts.',
          items: (southIndian?.results || []).slice(0, 14).map((r) => mapTmdbItem(r, imgCfg, 'movie', ['south-indian'])),
        },
        {
          slug: 'k-drama',
          name: 'K-Drama',
          description: 'Korean television dramas and mystery thrillers.',
          items: (kDrama?.results || []).slice(0, 14).map((r) => mapTmdbItem(r, imgCfg, 'tv', ['k-drama'])),
        },
        {
          slug: 'c-drama',
          name: 'C-Drama',
          description: 'Chinese historical sagas and contemporary dramas.',
          items: (cDrama?.results || []).slice(0, 14).map((r) => mapTmdbItem(r, imgCfg, 'tv', ['c-drama'])),
        },
      ].filter((r) => r.items.length > 0);

      if (featured) {
        return { usingDemoData: false, featured, rails };
      }
    }
  }

  const all = getAllBaseTitles();
  const featured = all.find((t) => t.isFeatured) || all[0];
  const categories = getCategoriesList();
  const rails = categories
    .map((cat) => ({
      slug: cat.slug,
      name: cat.name,
      description: cat.description,
      items: all.filter((t) => t.categoryIds.includes(cat.slug)),
    }))
    .filter((rail) => rail.items.length > 0);

  return {
    usingDemoData: true,
    featured,
    rails,
  };
}

export async function getFilteredTitles(opts: {
  type?: TitleType;
  genre?: string;
  language?: string;
  year?: string;
  sort?: 'rating' | 'release' | 'title';
  page: number;
  limit: number;
}): Promise<{
  usingDemoData: boolean;
  items: TitleRecord[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}> {
  let pool: TitleRecord[] = [];
  let usingDemoData = true;

  if (isTmdbConfigured()) {
    const imgCfg = await getImageConfig();
    const endpoint = opts.type === 'tv' ? '/discover/tv' : '/discover/movie';
    const params: Record<string, string> = {
      page: String(opts.page),
      sort_by: opts.sort === 'rating' ? 'vote_average.desc' : 'popularity.desc',
    };
    if (opts.language && opts.language !== 'all') {
      params.with_original_language = opts.language;
    }
    if (opts.year && opts.year !== 'all') {
      params[opts.type === 'tv' ? 'first_air_date_year' : 'primary_release_year'] = opts.year;
    }

    const res = await tmdbFetch<{ results: TmdbMediaRaw[]; total_results?: number; total_pages?: number }>(
      endpoint,
      params
    );
    if (res?.results?.length) {
      usingDemoData = false;
      pool = res.results.map((r) => mapTmdbItem(r, imgCfg, opts.type || 'movie'));
      if (opts.genre && opts.genre !== 'all') {
        const gLower = opts.genre.toLowerCase();
        pool = pool.filter((item) => item.genres.some((g) => g.toLowerCase() === gLower));
      }
      const total = res.total_results || pool.length;
      return {
        usingDemoData,
        items: pool.slice(0, opts.limit),
        page: opts.page,
        limit: opts.limit,
        total,
        totalPages: Math.max(1, Math.min(res.total_pages || 1, 50)),
      };
    }
  }

  pool = getAllBaseTitles();
  if (opts.type) {
    pool = pool.filter((t) => t.type === opts.type);
  }
  if (opts.genre && opts.genre !== 'all') {
    const gLower = opts.genre.toLowerCase();
    pool = pool.filter((t) => t.genres.some((g) => g.toLowerCase() === gLower));
  }
  if (opts.language && opts.language !== 'all') {
    pool = pool.filter((t) => t.originalLanguage.toLowerCase() === opts.language!.toLowerCase());
  }
  if (opts.year && opts.year !== 'all') {
    pool = pool.filter((t) => t.releaseDate.startsWith(opts.year!));
  }

  pool.sort((a, b) => {
    if (opts.sort === 'rating') {
      return (b.rating ?? 0) - (a.rating ?? 0);
    }
    if (opts.sort === 'title') {
      return a.title.localeCompare(b.title);
    }
    return b.releaseDate.localeCompare(a.releaseDate);
  });

  const total = pool.length;
  const totalPages = Math.max(1, Math.ceil(total / opts.limit));
  const start = (opts.page - 1) * opts.limit;

  return {
    usingDemoData,
    items: pool.slice(start, start + opts.limit),
    page: opts.page,
    limit: opts.limit,
    total,
    totalPages,
  };
}

export async function searchCatalog(opts: {
  q: string;
  type?: TitleType;
  genre?: string;
  language?: string;
  year?: string;
  page: number;
  limit: number;
}): Promise<{
  usingDemoData: boolean;
  items: TitleRecord[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}> {
  const query = opts.q.trim().toLowerCase();

  if (isTmdbConfigured() && query.length > 0) {
    const imgCfg = await getImageConfig();
    const res = await tmdbFetch<{ results: TmdbMediaRaw[]; total_results?: number; total_pages?: number }>(
      '/search/multi',
      { query: opts.q.trim(), page: String(opts.page) }
    );
    if (res?.results) {
      let items = res.results
        .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
        .map((r) => mapTmdbItem(r, imgCfg));

      if (opts.type) items = items.filter((i) => i.type === opts.type);
      if (opts.genre && opts.genre !== 'all') {
        items = items.filter((i) => i.genres.some((g) => g.toLowerCase() === opts.genre!.toLowerCase()));
      }
      if (opts.language && opts.language !== 'all') {
        items = items.filter((i) => i.originalLanguage === opts.language);
      }
      if (opts.year && opts.year !== 'all') {
        items = items.filter((i) => i.releaseDate.startsWith(opts.year!));
      }

      return {
        usingDemoData: false,
        items: items.slice(0, opts.limit),
        page: opts.page,
        limit: opts.limit,
        total: res.total_results || items.length,
        totalPages: Math.max(1, Math.min(res.total_pages || 1, 20)),
      };
    }
  }

  let pool = getAllBaseTitles();
  if (query.length > 0) {
    pool = pool.filter((item) => {
      const inTitle = item.title.toLowerCase().includes(query);
      const inOverview = item.overview.toLowerCase().includes(query);
      const inCast = item.cast.some((c) => c.name.toLowerCase().includes(query));
      const inGenre = item.genres.some((g) => g.toLowerCase().includes(query));
      const inYear = item.releaseDate.includes(query);
      const inDir = item.director?.toLowerCase().includes(query) ?? false;
      return inTitle || inOverview || inCast || inGenre || inYear || inDir;
    });
  }

  if (opts.type) pool = pool.filter((i) => i.type === opts.type);
  if (opts.genre && opts.genre !== 'all') {
    pool = pool.filter((i) => i.genres.some((g) => g.toLowerCase() === opts.genre!.toLowerCase()));
  }
  if (opts.language && opts.language !== 'all') {
    pool = pool.filter((i) => i.originalLanguage.toLowerCase() === opts.language!.toLowerCase());
  }
  if (opts.year && opts.year !== 'all') {
    pool = pool.filter((i) => i.releaseDate.startsWith(opts.year!));
  }

  const total = pool.length;
  const totalPages = Math.max(1, Math.ceil(total / opts.limit));
  const start = (opts.page - 1) * opts.limit;

  return {
    usingDemoData: true,
    items: pool.slice(start, start + opts.limit),
    page: opts.page,
    limit: opts.limit,
    total,
    totalPages,
  };
}

export async function getCategoryResults(
  slug: string,
  page: number,
  limit: number
): Promise<{
  category: CategoryRecord | null;
  items: TitleRecord[];
  usingDemoData: boolean;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}> {
  const category = getCategoriesList().find((c) => c.slug === slug) || null;
  if (!category) {
    return {
      category: null,
      items: [],
      usingDemoData: !isTmdbConfigured(),
      page,
      limit,
      total: 0,
      totalPages: 1,
    };
  }

  const home = await getHomeSections();
  const matchingRail = home.rails.find((r) => r.slug === slug);
  if (matchingRail && !home.usingDemoData) {
    const total = matchingRail.items.length;
    const start = (page - 1) * limit;
    return {
      category,
      items: matchingRail.items.slice(start, start + limit),
      usingDemoData: false,
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  const all = getAllBaseTitles().filter((t) => t.categoryIds.includes(slug));
  const total = all.length;
  const start = (page - 1) * limit;
  return {
    category,
    items: all.slice(start, start + limit),
    usingDemoData: true,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getTitleById(id: string): Promise<TitleRecord | null> {
  const override = adminCatalogOverrides.get(id);
  if (override) return override;

  const seedMatch = SEED_TITLES.find((t) => t.id === id);
  if (seedMatch) return seedMatch;

  if (isTmdbConfigured() && (id.startsWith('tmdb_movie_') || id.startsWith('tmdb_tv_'))) {
    const isTv = id.startsWith('tmdb_tv_');
    const numericId = id.replace(/^tmdb_(movie|tv)_/, '');
    if (/^\d+$/.test(numericId)) {
      const imgCfg = await getImageConfig();
      const endpoint = isTv ? `/tv/${numericId}` : `/movie/${numericId}`;
      const detail = await tmdbFetch<
        TmdbMediaRaw & {
          credits?: {
            cast?: Array<{ id: number; name: string; character: string; profile_path?: string | null }>;
            crew?: Array<{ job: string; name: string }>;
          };
          videos?: {
            results?: Array<{ site: string; type: string; key: string; official?: boolean }>;
          };
          seasons?: Array<{
            season_number: number;
            name: string;
            overview: string;
            episode_count: number;
            air_date?: string;
          }>;
        }
      >(endpoint, { append_to_response: 'credits,videos' });

      if (detail) {
        const mapped = mapTmdbItem(detail, imgCfg, isTv ? 'tv' : 'movie');
        const director = detail.credits?.crew?.find((c) => c.job === 'Director')?.name;
        const cast = (detail.credits?.cast || []).slice(0, 10).map((c) => ({
          id: String(c.id),
          name: c.name,
          character: c.character,
          profilePath: c.profile_path ? `${imgCfg.baseUrl}w185${c.profile_path}` : undefined,
        }));
        const trailer = detail.videos?.results?.find(
          (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
        );

        return {
          ...mapped,
          director,
          cast,
          trailerUrl: trailer ? `https://www.youtube.com/embed/${trailer.key}` : null,
          trailerSite: trailer ? 'youtube' : undefined,
          playbackStatus: trailer ? 'trailer_only' : 'unavailable',
          seasons: detail.seasons
            ?.filter((s) => s.season_number > 0)
            .map((s) => ({
              seasonNumber: s.season_number,
              name: s.name,
              overview: s.overview || 'Season metadata provided by TMDB.',
              episodeCount: s.episode_count,
              airDate: s.air_date || '',
              episodes: [],
            })),
        };
      }
    }
  }

  return null;
}

export async function getSimilarTitles(id: string): Promise<TitleRecord[]> {
  const current = await getTitleById(id);
  if (!current) return [];

  if (isTmdbConfigured() && current.tmdbId) {
    const imgCfg = await getImageConfig();
    const endpoint = current.type === 'tv' ? `/tv/${current.tmdbId}/similar` : `/movie/${current.tmdbId}/similar`;
    const res = await tmdbFetch<{ results: TmdbMediaRaw[] }>(endpoint);
    if (res?.results?.length) {
      return res.results.slice(0, 10).map((r) => mapTmdbItem(r, imgCfg, current.type));
    }
  }

  const all = getAllBaseTitles().filter((t) => t.id !== current.id);
  const scored = all
    .map((candidate) => {
      const sharedGenres = candidate.genres.filter((g) => current.genres.includes(g)).length;
      const sharedCats = candidate.categoryIds.filter((c) => current.categoryIds.includes(c)).length;
      const sameType = candidate.type === current.type ? 1 : 0;
      return { candidate, score: sharedGenres * 3 + sharedCats * 2 + sameType };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((x) => x.candidate);

  return scored;
}
