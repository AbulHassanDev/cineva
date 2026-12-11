import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { UserProfileRecord } from '../types/catalog';
import { isSafeMediaUrl } from '../utils/media';
import { db, handleFirestoreError, OperationType } from './firebase';

export const profileService = {
  async ensureProfile(user: User): Promise<UserProfileRecord> {
    const ref = doc(db, 'users', user.uid);
    let existing: UserProfileRecord | null = null;

    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        existing = snap.data() as UserProfileRecord;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    }

    if (existing) {
      return existing;
    }

    const safePhoto = user.photoURL && isSafeMediaUrl(user.photoURL) ? user.photoURL.slice(0, 500) : '';

    const profile: UserProfileRecord = {
      uid: user.uid,
      displayName: (user.displayName || 'Cineva Viewer').slice(0, 100),
      email: (user.email || 'viewer@cineva.local').slice(0, 200),
      photoURL: safePhoto,
      preferredLanguage: 'en',
      preferredRegion: 'US',
      role: 'viewer',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(ref, profile);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
    }

    return profile;
  },

  async updatePreferences(
    uid: string,
    updates: { displayName: string; preferredLanguage: string; preferredRegion: string }
  ): Promise<void> {
    const ref = doc(db, 'users', uid);
    try {
      await updateDoc(ref, {
        displayName: updates.displayName.trim().slice(0, 100),
        preferredLanguage: updates.preferredLanguage.slice(0, 16),
        preferredRegion: updates.preferredRegion.slice(0, 16),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  },

  async deleteUserData(uid: string): Promise<void> {
    try {
      const wlQuery = query(
        collection(db, 'watchlists'),
        where('userId', '==', uid),
        limit(100)
      );
      const wlSnap = await getDocs(wlQuery);
      if (!wlSnap.empty) {
        const batch = writeBatch(db);
        wlSnap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
      await deleteDoc(doc(db, 'users', uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
    }
  },
};
