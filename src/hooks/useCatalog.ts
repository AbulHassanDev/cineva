import { useQuery } from '@tanstack/react-query';
import { catalogService } from '../services/catalogService';
import type { TitleType } from '../types/catalog';

export function useHomeCatalog() {
  return useQuery({
    queryKey: ['catalog', 'home'],
    queryFn: () => catalogService.getHome(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useFilteredTitles(params: {
  type?: TitleType;
  genre?: string;
  language?: string;
  year?: string;
  sort?: 'rating' | 'release' | 'title';
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: ['catalog', 'titles', params],
    queryFn: () => catalogService.getTitles(params),
    staleTime: 1000 * 60 * 3,
  });
}

export function useSearchCatalog(params: {
  q: string;
  type?: TitleType;
  genre?: string;
  language?: string;
  year?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: ['catalog', 'search', params],
    queryFn: () => catalogService.search(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['catalog', 'categories'],
    queryFn: () => catalogService.getCategories(),
    staleTime: 1000 * 60 * 10,
  });
}

export function useCategoryTitles(slug: string, page = 1) {
  return useQuery({
    queryKey: ['catalog', 'category', slug, page],
    queryFn: () => catalogService.getCategory(slug, page, 18),
    enabled: Boolean(slug),
    staleTime: 1000 * 60 * 3,
  });
}

export function useTitleDetail(id: string) {
  return useQuery({
    queryKey: ['catalog', 'title', id],
    queryFn: () => catalogService.getTitleDetail(id),
    enabled: Boolean(id),
    staleTime: 1000 * 60 * 5,
  });
}

export function useSimilarTitles(id: string) {
  return useQuery({
    queryKey: ['catalog', 'similar', id],
    queryFn: () => catalogService.getSimilarTitles(id),
    enabled: Boolean(id),
    staleTime: 1000 * 60 * 5,
  });
}

export function usePlaybackEntitlement(id: string, territory = 'US') {
  return useQuery({
    queryKey: ['catalog', 'sources', id, territory],
    queryFn: () => catalogService.checkPlaybackEntitlement(id, territory),
    enabled: Boolean(id),
    staleTime: 1000 * 30,
  });
}
