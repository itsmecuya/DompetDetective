import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  clearAccessToken,
  connectGoogleDrive,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
  testConnection,
} from '../firebase';
import { checkUserIsAdmin } from '../services/firestoreService';

export interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  hasDriveToken: boolean;
  accessToken: string | null;
  isAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: (options?: {
    includeDriveScopes?: boolean;
  }) => Promise<{ user: User; accessToken: string | null } | null>;
  connectDriveAccess: () => Promise<{ user: User; accessToken: string | null } | null>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
  invalidateDriveToken: () => void;
}

const defaultFirebaseContext: FirebaseContextValue = {
  authReady: false,
  user: null,
  hasDriveToken: false,
  accessToken: null,
  isAdmin: false,
  signingIn: false,
  authError: null,
  signInWithGoogle: async () => null,
  connectDriveAccess: async () => null,
  signOutUser: async () => {},
  clearAuthError: () => {},
  invalidateDriveToken: () => {},
};

const FirebaseContext = createContext<FirebaseContextValue>(defaultFirebaseContext);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => getAccessToken());
  const [isAdmin, setIsAdmin] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsubscribe = initAuth((nextUser) => {
      setUser(nextUser);
      setAccessToken(getAccessToken());
      setAuthReady(true);

      if (!nextUser) {
        setIsAdmin(false);
        return;
      }

      void checkUserIsAdmin(nextUser).then((adminStatus) => {
        setIsAdmin(adminStatus);
      });
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async (options?: { includeDriveScopes?: boolean }) => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await googleSignIn(options);
      setUser(result.user);
      setAccessToken(result.accessToken);
      const adminStatus = await checkUserIsAdmin(result.user);
      setIsAdmin(adminStatus);
      return result;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to complete Google sign-in.';
      setAuthError(message);
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const connectDriveAccess = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await connectGoogleDrive();
      setUser(result.user);
      setAccessToken(result.accessToken);
      const adminStatus = await checkUserIsAdmin(result.user);
      setIsAdmin(adminStatus);
      return result;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to authorize Google Drive backup access.';
      setAuthError(message);
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await logout();
      setAccessToken(null);
      setIsAdmin(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign-out failed.';
      setAuthError(message);
    }
  }, []);

  const invalidateDriveToken = useCallback(() => {
    clearAccessToken();
    setAccessToken(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        user,
        hasDriveToken: Boolean(accessToken),
        accessToken,
        isAdmin,
        signingIn,
        authError,
        signInWithGoogle,
        connectDriveAccess,
        signOutUser,
        clearAuthError,
        invalidateDriveToken,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase(): FirebaseContextValue {
  return useContext(FirebaseContext);
}
