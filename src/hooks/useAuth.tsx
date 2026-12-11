import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { apiRequest } from '../services/apiClient';
import { auth, googleProvider } from '../services/firebase';
import { profileService } from '../services/profileService';
import type { UserProfileRecord } from '../types/catalog';

interface AuthContextValue {
  user: User | null;
  profile: UserProfileRecord | null;
  authReady: boolean;
  isAdmin: boolean;
  preferredLanguage: string;
  setPreferredLanguage: (lang: string) => void;
  loginModalOpen: boolean;
  openLoginModal: (onAfterLogin?: () => void) => void;
  closeLoginModal: () => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  authError: string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [preferredLanguage, setPreferredLanguageState] = useState<string>(() => {
    try {
      return localStorage.getItem('cineva_lang') || 'all';
    } catch {
      return 'all';
    }
  });
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncUserSession = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }

    try {
      const ensured = await profileService.ensureProfile(firebaseUser);
      setProfile(ensured);
      if (ensured.preferredLanguage && ensured.preferredLanguage !== 'en') {
        setPreferredLanguageState(ensured.preferredLanguage);
      }
    } catch {
      // Fallback profile snapshot if Firestore rules/quota fail transiently
      setProfile({
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || 'Cineva Viewer',
        email: firebaseUser.email || '',
        photoURL: firebaseUser.photoURL || '',
        role: 'viewer',
      });
    }

    try {
      const serverProfile = await apiRequest<{ isAdmin: boolean }>('/api/profile', {
        requireAuth: true,
      });
      setIsAdmin(Boolean(serverProfile.isAdmin));
    } catch {
      setIsAdmin(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await syncUserSession(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [syncUserSession]);

  const setPreferredLanguage = useCallback((lang: string) => {
    setPreferredLanguageState(lang);
    try {
      localStorage.setItem('cineva_lang', lang);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const openLoginModal = useCallback((onAfterLogin?: () => void) => {
    setAuthError(null);
    setPendingAction(() => onAfterLogin || null);
    setLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setLoginModalOpen(false);
    setPendingAction(null);
    setAuthError(null);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await syncUserSession(result.user);
      setLoginModalOpen(false);
      if (pendingAction) {
        const cb = pendingAction;
        setPendingAction(null);
        cb();
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google Sign-In failed. Please try again.';
      setAuthError(msg.includes('popup-closed-by-user') ? 'Sign-in window was closed before completing.' : msg);
      throw error;
    }
  }, [pendingAction, syncUserSession]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncUserSession(auth.currentUser);
    }
  }, [syncUserSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        preferredLanguage,
        setPreferredLanguage,
        loginModalOpen,
        openLoginModal,
        closeLoginModal,
        signInWithGoogle,
        logout,
        refreshProfile,
        authError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside FirebaseAuthProvider');
  return ctx;
}
