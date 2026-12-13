import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';

export interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isVerified: boolean;
  authBusy: boolean;
  authError: string | null;
  emailProviderDisabledNotice: boolean;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signInWithEmail: (email: string, password: string) => Promise<User | null>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<User | null>;
  resendVerificationEmail: () => Promise<void>;
  refreshUserVerification: () => Promise<boolean>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapAuthError(err: unknown): { message: string; emailDisabled?: boolean } {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return {
        emailDisabled: true,
        message:
          'Email/Password sign-in is not yet enabled in this Firebase project. Open Firebase Console -> Authentication -> Sign-in method -> enable Email/Password, or use Google Sign-In right now.',
      };
    case 'auth/popup-closed-by-user':
      return { message: 'Google sign-in popup was closed before completing authentication.' };
    case 'auth/popup-blocked':
      return {
        message:
          'Browser blocked the Google sign-in popup. Allow popups for this site and try again.',
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return { message: 'Invalid email or password. Double-check your credentials and try again.' };
    case 'auth/email-already-in-use':
      return { message: 'An account already exists with this email address. Try signing in instead.' };
    case 'auth/weak-password':
      return { message: 'Password must be at least 6 characters long.' };
    case 'auth/invalid-email':
      return { message: 'Please enter a valid email address.' };
    case 'auth/too-many-requests':
      return { message: 'Too many authentication attempts. Please wait a moment before retrying.' };
    default:
      return {
        message:
          err instanceof Error ? err.message : 'Authentication failed. Please try again.',
      };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [emailProviderDisabledNotice, setEmailProviderDisabledNotice] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setEmailProviderDisabledNotice(false);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    setEmailProviderDisabledNotice(false);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setUser(cred.user);
      return cred.user;
    } catch (err) {
      const mapped = mapAuthError(err);
      setAuthError(mapped.message);
      return null;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    setEmailProviderDisabledNotice(false);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setUser(cred.user);
      return cred.user;
    } catch (err) {
      const mapped = mapAuthError(err);
      setAuthError(mapped.message);
      setEmailProviderDisabledNotice(Boolean(mapped.emailDisabled));
      return null;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    setEmailProviderDisabledNotice(false);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim().slice(0, 120) });
      }
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-fatal if verification email dispatch fails; user can resend from verification prompt
      }
      setUser(cred.user);
      return cred.user;
    } catch (err) {
      const mapped = mapAuthError(err);
      setAuthError(mapped.message);
      setEmailProviderDisabledNotice(Boolean(mapped.emailDisabled));
      return null;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      const mapped = mapAuthError(err);
      setAuthError(mapped.message);
      throw err;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const refreshUserVerification = useCallback(async () => {
    if (!auth.currentUser) return false;
    setAuthBusy(true);
    try {
      await auth.currentUser.reload();
      const refreshed = auth.currentUser;
      setUser(refreshed ? ({ ...refreshed } as User) : null);
      return Boolean(refreshed?.emailVerified);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setUser(null);
      setAuthError(null);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const isVerified = Boolean(user?.emailVerified);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      isVerified,
      authBusy,
      authError,
      emailProviderDisabledNotice,
      clearAuthError,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resendVerificationEmail,
      refreshUserVerification,
      logout,
      getIdToken,
    }),
    [
      user,
      authReady,
      isVerified,
      authBusy,
      authError,
      emailProviderDisabledNotice,
      clearAuthError,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resendVerificationEmail,
      refreshUserVerification,
      logout,
      getIdToken,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
