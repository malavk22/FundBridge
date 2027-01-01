import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import {
  ApiError,
  apiFetch,
  postJson,
  refreshAccessToken,
  setAccessToken,
  setCurrentUserId,
  setOnLoggedOut,
  setOnUserChanged,
} from '../lib/api';
import { reloadPage } from '../lib/reload';

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  role: string;
  totpEnabled: boolean;
  org: { id: string; kind: 'STARTUP' | 'INVESTOR'; name: string; slug: string } | null;
  permission: 'OWNER' | 'EDITOR' | 'VIEWER' | null;
};

// "needsTotp" means the password was right and the person must now give the two-factor code
type LoginResult = { needsTotp: true; tempToken: string } | { needsTotp: false };
type LoginResponse = { needsTotp: true; tempToken: string } | { accessToken: string };

type AuthValue = {
  user: CurrentUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  loginWithTotp: (tempToken: string, code: string, isBackupCode: boolean) => Promise<void>;
  logout: () => Promise<void>;
  // Read /me again, after something changed the organisation or the role (creating or joining an org)
  refreshUser: () => Promise<void>;
  // Forget the user in this browser without calling the server (the server ended the session already)
  clearSession: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<CurrentUser | null>(null);
  // True until we know whether a refresh cookie from an earlier visit still works
  const [loading, setLoading] = useState(true);

  const endSession = useCallback(() => {
    setAccessToken(null);
    setCurrentUserId(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setOnLoggedOut(endSession);
    setOnUserChanged(() => {
      endSession();
      reloadPage(); // the page starts again and shows whoever the cookie belongs to now
    });
  }, [endSession]);

  const showUser = useCallback((me: CurrentUser) => {
    setCurrentUserId(me.id);
    setUser(me);
  }, []);

  // Once per page load. The ref also stops the development double-run of effects from asking /me twice.
  const restoreStarted = useRef(false);
  useEffect(() => {
    if (restoreStarted.current) return;
    restoreStarted.current = true;
    async function restoreSession() {
      try {
        if (await refreshAccessToken()) showUser(await apiFetch<CurrentUser>('/me'));
      } catch {
        // Server not reachable: stay logged out, the login page shows its own errors
      } finally {
        setLoading(false);
      }
    }
    restoreSession();
  }, [showUser]);

  // The login worked, now read the profile. One more try if that fails. If it still fails, end the
  // session again: the person must never be half logged in, or see "failed" while logged in.
  const finishLogin = useCallback(
    async (accessToken: string) => {
      setAccessToken(accessToken);
      try {
        try {
          showUser(await apiFetch<CurrentUser>('/me'));
        } catch {
          showUser(await apiFetch<CurrentUser>('/me'));
        }
      } catch (error) {
        await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
        endSession();
        throw error;
      }
    },
    [showUser, endSession],
  );

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      const result = await postJson<LoginResponse>('/auth/login', { email, password });
      if ('needsTotp' in result) return result;
      await finishLogin(result.accessToken);
      return { needsTotp: false };
    },
    [finishLogin],
  );

  const loginWithTotp = useCallback(
    async (tempToken: string, code: string, isBackupCode: boolean) => {
      const body = isBackupCode ? { tempToken, backupCode: code } : { tempToken, code };
      const result = await postJson<{ accessToken: string }>('/auth/login/totp', body);
      await finishLogin(result.accessToken);
    },
    [finishLogin],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch (error) {
      // A 401 means the server no longer knows this session, so there is nothing left to end.
      // Any other failure (no network, server error) is passed on: the session may still be
      // alive on the server, so the user stays logged in and the caller shows an error.
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
    endSession();
  }, [endSession]);

  const refreshUser = useCallback(async () => {
    showUser(await apiFetch<CurrentUser>('/me'));
  }, [showUser]);

  const value = useMemo(
    () => ({ user, loading, login, loginWithTotp, logout, refreshUser, clearSession: endSession }),
    [user, loading, login, loginWithTotp, logout, refreshUser, endSession],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
