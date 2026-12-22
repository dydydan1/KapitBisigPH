import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ApiError, getJson, postJson } from '../services/apiClient';
import type { DataResponse, SessionInfo } from '../types/api';
import { AuthContext } from './authContext';
import type { AuthState } from './authContext';

// Holds the signed-in user and CSRF token in memory. The session itself is an HttpOnly
// cookie this code cannot read. Public pages never wait for this check.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ phase: 'loading' });

  const refresh = useCallback(async () => {
    try {
      const { data } = await getJson<DataResponse<SessionInfo>>('/auth/session');
      setState({ phase: 'signedIn', session: data });
    } catch (error) {
      const signedOut = error instanceof ApiError && error.status === 401;
      setState({ phase: signedOut ? 'signedOut' : 'unavailable' });
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const csrfToken = state.phase === 'signedIn' ? state.session.csrfToken : undefined;
  const signOut = useCallback(async () => {
    try {
      await postJson('/auth/sign-out', {}, csrfToken);
      setState({ phase: 'signedOut' });
    } catch (error) {
      // Already ended or out of date: show what the server says. Otherwise report it.
      await refresh();
      if (!(error instanceof ApiError && (error.status === 401 || error.status === 403))) throw error;
    }
  }, [csrfToken, refresh]);

  const value = useMemo(() => ({ state, refresh, signOut }), [state, refresh, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
