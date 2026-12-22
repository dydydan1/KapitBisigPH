import { createContext, useContext } from 'react';
import type { SessionInfo } from '../types/api';

export type AuthState =
  | { phase: 'loading' }
  | { phase: 'signedOut' }
  | { phase: 'signedIn'; session: SessionInfo }
  // The session check failed, so it is unknown whether anyone is signed in.
  | { phase: 'unavailable' };

export interface Auth {
  state: AuthState;
  // Asks the server again. Call after sign-in, registration, or a 401.
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<Auth>({
  state: { phase: 'loading' },
  refresh: async () => undefined,
  signOut: async () => undefined
});

export const useAuth = (): Auth => useContext(AuthContext);

export const isCoordinator = (session: SessionInfo): boolean =>
  session.memberships.some((membership) => membership.role === 'coordinator');
