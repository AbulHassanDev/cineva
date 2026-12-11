import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { trackWatchlistAction } from '../services/analyticsService';
import { watchlistService } from '../services/watchlistService';
import type { TitleRecord } from '../types/catalog';
import { useAuth } from './useAuth';

export function useWatchlist() {
  const { user, authReady, openLoginModal } = useAuth();
  const queryClient = useQueryClient();
  const uid = user?.uid;

  const listQuery = useQuery({
    queryKey: ['watchlist', uid],
    queryFn: () => watchlistService.list(uid!),
    enabled: Boolean(authReady && uid),
    staleTime: 60_000,
  });

  const addMutation = useMutation({
    mutationFn: (title: TitleRecord) => watchlistService.add(title),
    onSuccess: (_data, title) => {
      trackWatchlistAction({ action: 'add', titleId: title.id, type: title.type });
      void queryClient.invalidateQueries({ queryKey: ['watchlist', uid] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (titleId: string) => watchlistService.remove(titleId),
    onSuccess: (_data, titleId) => {
      const existing = (listQuery.data || []).find((item) => item.titleId === titleId);
      trackWatchlistAction({
        action: 'remove',
        titleId,
        type: existing?.type || 'movie',
      });
      void queryClient.invalidateQueries({ queryKey: ['watchlist', uid] });
    },
  });

  const isInWatchlist = (titleId: string): boolean => {
    return (listQuery.data || []).some((item) => item.titleId === titleId);
  };

  const toggleWatchlist = (title: TitleRecord) => {
    if (!user) {
      openLoginModal(() => {
        void addMutation.mutateAsync(title);
      });
      return;
    }
    if (isInWatchlist(title.id)) {
      removeMutation.mutate(title.id);
    } else {
      addMutation.mutate(title);
    }
  };

  return {
    items: listQuery.data || [],
    isLoading: listQuery.isLoading,
    isError: listQuery.isError,
    error: listQuery.error,
    isPending: addMutation.isPending || removeMutation.isPending,
    isInWatchlist,
    toggleWatchlist,
    removeFromWatchlist: (titleId: string) => removeMutation.mutate(titleId),
    refetch: listQuery.refetch,
  };
}
