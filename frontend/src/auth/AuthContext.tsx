import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ApiError,
  apiFetch,
  postJson,
  refreshAccessToken,
  setAccessToken,
  setOnLoggedOut,
} from '../lib/api';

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
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<CurrentUser | null>(null);
  // True until we know whether a refresh cookie from an earlier visit still works
  const [loading, setLoading] = useState(true);

  const endSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setOnLoggedOut(endSession);
  }, [endSession]);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        if (await refreshAccessToken()) {
          const me = await apiFetch<CurrentUser>('/me');
          if (!cancelled) setUser(me);
        }
      } catch {
        // Server not reachable: stay logged out, the login page shows its own errors
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const finishLogin = useCallback(async (accessToken: string) => {
    setAccessToken(accessToken);
    setUser(await apiFetch<CurrentUser>('/me'));
  }, []);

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

  const value = useMemo(
    () => ({ user, loading, login, loginWithTotp, logout }),
    [user, loading, login, loginWithTotp, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
