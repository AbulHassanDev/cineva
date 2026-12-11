import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import type {
  CategoryRecord,
  CategoryResponse,
  HomeResponse,
  PaginatedTitlesResponse,
  PlaybackEntitlementResponse,
  TitleRecord,
  TitleType,
} from '../types/catalog';
import { apiRequest } from './apiClient';
import { db, handleFirestoreError, OperationType } from './firebase';

async function fetchPublishedFirestoreTitles(): Promise<TitleRecord[]> {
  try {
    const q = query(
      collection(db, 'titles'),
      where('isPublished', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Partial<TitleRecord>;
      return {
        id: data.id || d.id,
        tmdbId: data.tmdbId ?? null,
        type: data.type || 'movie',
        title: data.title || 'Untitled',
        overview: data.overview || '',
        posterPath: data.posterPath || `/api/artwork/poster/${d.id}`,
        backdropPath: data.backdropPath || `/api/artwork/backdrop/${d.id}`,
        releaseDate: data.releaseDate || '',
        rating: data.rating ?? null,
        runtime: data.runtime ?? null,
        genres: data.genres || ['Drama'],
        originalLanguage: data.originalLanguage || 'en',
        categoryIds: data.categoryIds || ['trending'],
        cast: [],
        trailerUrl: data.trailerUrl ?? null,
        trailerSite: data.trailerUrl ? 'youtube' : undefined,
        isFeatured: Boolean(data.isFeatured),
        isPublished: Boolean(data.isPublished),
        playbackStatus: data.playbackStatus || 'trailer_only',
        dataSource: 'firestore',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'titles');
  }
}

export const catalogService = {
  async getHome(): Promise<HomeResponse> {
    const [apiHome, fsTitles] = await Promise.all([
      apiRequest<HomeResponse>('/api/home'),
      fetchPublishedFirestoreTitles().catch(() => [] as TitleRecord[]),
    ]);

    if (fsTitles.length === 0) return apiHome;

    const featuredOverride = fsTitles.find((t) => t.isFeatured);
    const mergedRails = apiHome.rails.map((rail) => {
      const extras = fsTitles.filter(
        (t) => t.categoryIds.includes(rail.slug) && !rail.items.some((x) => x.id === t.id)
      );
      return extras.length > 0 ? { ...rail, items: [...extras, ...rail.items] } : rail;
    });

    return {
      usingDemoData: apiHome.usingDemoData,
      featured: featuredOverride || apiHome.featured,
      rails: mergedRails,
    };
  },

  async getTitles(params: {
    type?: TitleType;
    genre?: string;
    language?: string;
    year?: string;
    sort?: 'rating' | 'release' | 'title';
    page?: number;
    limit?: number;
  }): Promise<PaginatedTitlesResponse> {
    const search = new URLSearchParams();
    if (params.type) search.set('type', params.type);
    if (params.genre && params.genre !== 'all') search.set('genre', params.genre);
    if (params.language && params.language !== 'all') search.set('language', params.language);
    if (params.year && params.year !== 'all') search.set('year', params.year);
    if (params.sort) search.set('sort', params.sort);
    search.set('page', String(params.page ?? 1));
    search.set('limit', String(params.limit ?? 18));

    return apiRequest<PaginatedTitlesResponse>(`/api/titles?${search.toString()}`);
  },

  async search(params: {
    q: string;
    type?: TitleType;
    genre?: string;
    language?: string;
    year?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedTitlesResponse> {
    const search = new URLSearchParams();
    search.set('q', params.q);
    if (params.type) search.set('type', params.type);
    if (params.genre && params.genre !== 'all') search.set('genre', params.genre);
    if (params.language && params.language !== 'all') search.set('language', params.language);
    if (params.year && params.year !== 'all') search.set('year', params.year);
    search.set('page', String(params.page ?? 1));
    search.set('limit', String(params.limit ?? 18));

    return apiRequest<PaginatedTitlesResponse>(`/api/search?${search.toString()}`);
  },

  async getCategories(): Promise<{ categories: CategoryRecord[]; usingDemoData: boolean }> {
    return apiRequest<{ categories: CategoryRecord[]; usingDemoData: boolean }>('/api/categories');
  },

  async getCategory(slug: string, page = 1, pageLimit = 18): Promise<CategoryResponse> {
    return apiRequest<CategoryResponse>(
      `/api/categories/${encodeURIComponent(slug)}?page=${page}&limit=${pageLimit}`
    );
  },

  async getTitleDetail(id: string): Promise<{ title: TitleRecord; usingDemoData: boolean }> {
    try {
      return await apiRequest<{ title: TitleRecord; usingDemoData: boolean }>(
        `/api/titles/${encodeURIComponent(id)}`
      );
    } catch (apiError) {
      try {
        const snap = await getDoc(doc(db, 'titles', id));
        if (snap.exists()) {
          const data = snap.data() as TitleRecord;
          return { title: { ...data, id: snap.id, cast: data.cast || [], dataSource: 'firestore' }, usingDemoData: false };
        }
      } catch {
        // Ignore Firestore miss and throw primary API error
      }
      throw apiError;
    }
  },

  async getSimilarTitles(id: string): Promise<TitleRecord[]> {
    const res = await apiRequest<{ items: TitleRecord[] }>(`/api/titles/${encodeURIComponent(id)}/similar`);
    return res.items;
  },

  async checkPlaybackEntitlement(id: string, territory = 'US'): Promise<PlaybackEntitlementResponse> {
    return apiRequest<PlaybackEntitlementResponse>(
      `/api/titles/${encodeURIComponent(id)}/sources?territory=${encodeURIComponent(territory)}`
    );
  },
};
