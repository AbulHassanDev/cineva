import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { ContentSourceRecord, TitleRecord } from '../types/catalog';
import { apiRequest } from './apiClient';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export interface AdminSummary {
  totalTitles: number;
  publishedTitles: number;
  featuredTitles: number;
  categoriesCount: number;
  contentSourcesCount: number;
  tmdbConnected: boolean;
}

export const adminService = {
  async verifyAndGetSummary(): Promise<AdminSummary> {
    return apiRequest<AdminSummary>('/api/admin/summary', { requireAuth: true });
  },

  async listFirestoreTitles(): Promise<TitleRecord[]> {
    try {
      const snap = await getDocs(collection(db, 'titles'));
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
          isFeatured: Boolean(data.isFeatured),
          isPublished: Boolean(data.isPublished),
          playbackStatus: data.playbackStatus || 'trailer_only',
          dataSource: 'firestore',
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'titles');
    }
  },

  async saveTitle(input: {
    id?: string;
    type: 'movie' | 'tv';
    title: string;
    overview: string;
    releaseDate: string;
    rating?: number | null;
    runtime?: number | null;
    genres: string[];
    originalLanguage: string;
    categoryIds: string[];
    trailerUrl?: string | null;
    isFeatured: boolean;
    isPublished: boolean;
    playbackStatus: 'unavailable' | 'trailer_only' | 'licensed';
  }): Promise<TitleRecord> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Authentication required');

    const id = (input.id || `${input.type}_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_');

    // Verify server-side admin authorization first
    const serverRes = await apiRequest<{ title: TitleRecord }>('/api/admin/titles', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({ ...input, id }),
    });

    const firestorePayload = {
      id,
      type: input.type,
      title: input.title.trim().slice(0, 200),
      overview: input.overview.trim().slice(0, 2000),
      posterPath: `/api/artwork/poster/${id}`,
      backdropPath: `/api/artwork/backdrop/${id}`,
      releaseDate: input.releaseDate.slice(0, 32),
      rating: input.rating ?? null,
      runtime: input.runtime ?? null,
      genres: input.genres.slice(0, 10),
      originalLanguage: input.originalLanguage.slice(0, 16),
      categoryIds: input.categoryIds.slice(0, 10),
      ...(input.trailerUrl ? { trailerUrl: input.trailerUrl.slice(0, 500) } : {}),
      isFeatured: input.isFeatured,
      isPublished: input.isPublished,
      playbackStatus: input.playbackStatus,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    };

    try {
      await setDoc(doc(db, 'titles', id), firestorePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `titles/${id}`);
    }

    return serverRes.title;
  },

  async togglePublished(title: TitleRecord): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Authentication required');

    const nextState = !title.isPublished;
    await apiRequest(`/api/admin/titles/${encodeURIComponent(title.id)}`, {
      method: 'PATCH',
      requireAuth: true,
      body: JSON.stringify({ isPublished: nextState }),
    });

    try {
      await updateDoc(doc(db, 'titles', title.id), {
        isPublished: nextState,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    } catch {
      // Seed items might not yet exist in Firestore collection
    }
  },

  async deleteTitle(id: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'titles', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `titles/${id}`);
    }
  },

  async listContentSources(): Promise<ContentSourceRecord[]> {
    try {
      const snap = await getDocs(collection(db, 'contentSources'));
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ContentSourceRecord, 'id'>),
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'contentSources');
    }
  },

  async saveContentSource(input: {
    titleId: string;
    provider: string;
    sourceType: 'hls' | 'dash' | 'mp4';
    sourceReference: string;
    territories: string[];
    isLicensed: boolean;
    licenseStatus: 'active' | 'expired' | 'revoked' | 'pending';
    expiresAt: string | null;
  }): Promise<void> {
    const docId = `src_${input.titleId}`.slice(0, 128);
    await apiRequest('/api/admin/sources', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(input),
    });

    try {
      await setDoc(doc(db, 'contentSources', docId), {
        titleId: input.titleId,
        provider: input.provider.slice(0, 100),
        sourceType: input.sourceType,
        sourceReference: input.sourceReference.slice(0, 500),
        territories: input.territories.slice(0, 20),
        isLicensed: input.isLicensed,
        licenseStatus: input.licenseStatus,
        expiresAt: input.expiresAt,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `contentSources/${docId}`);
    }
  },
};

// Suppress unused import warning if limit is needed later
void limit;
