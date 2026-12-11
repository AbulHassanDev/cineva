import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import type { TitleRecord, WatchlistItemRecord } from '../types/catalog';
import { apiRequest } from './apiClient';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

function makeDocId(uid: string, titleId: string): string {
  const cleanTitle = titleId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${uid}_${cleanTitle}`.slice(0, 128);
}

export const watchlistService = {
  async list(uid: string): Promise<WatchlistItemRecord[]> {
    try {
      const q = query(
        collection(db, 'watchlists'),
        where('userId', '==', uid),
        limit(100)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<WatchlistItemRecord, 'id'>),
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'watchlists');
    }
  },

  async add(title: TitleRecord): Promise<WatchlistItemRecord> {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      throw new Error('Authentication required to save to My List.');
    }

    const docId = makeDocId(uid, title.id);
    const payload = {
      userId: uid,
      titleId: title.id.slice(0, 128),
      type: title.type,
      title: title.title.slice(0, 200),
      posterPath: (title.posterPath || '').slice(0, 500),
      releaseDate: (title.releaseDate || '').slice(0, 32),
      rating: typeof title.rating === 'number' ? title.rating : null,
      originalLanguage: (title.originalLanguage || 'en').slice(0, 16),
      addedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'watchlists', docId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `watchlists/${docId}`);
    }

    // Best-effort server index sync
    void apiRequest('/api/watchlist', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({
        titleId: title.id,
        title: title.title,
        type: title.type,
      }),
    }).catch(() => undefined);

    return {
      id: docId,
      userId: uid,
      titleId: title.id,
      type: title.type,
      title: title.title,
      posterPath: title.posterPath,
      releaseDate: title.releaseDate,
      rating: title.rating,
      originalLanguage: title.originalLanguage,
    };
  },

  async remove(titleId: string): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      throw new Error('Authentication required to update My List.');
    }

    const docId = makeDocId(uid, titleId);
    try {
      await deleteDoc(doc(db, 'watchlists', docId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `watchlists/${docId}`);
    }

    void apiRequest(`/api/watchlist/${encodeURIComponent(titleId)}`, {
      method: 'DELETE',
      requireAuth: true,
    }).catch(() => undefined);
  },
};
