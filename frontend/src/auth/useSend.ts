import { ApiError, postJson } from '../services/apiClient';
import { useAuth } from './authContext';

// State-changing requests for a signed-in page. A lost session or role changes what the
// screen may show, so the server is asked again after a 401 or 403.
export function useSend() {
  const { state, refresh } = useAuth();
  const csrfToken = state.phase === 'signedIn' ? state.session.csrfToken : undefined;

  return async <T,>(path: string, body: object = {}, method: 'POST' | 'PUT' = 'POST'): Promise<T> => {
    try {
      return await postJson<T>(path, body, csrfToken, method);
    } catch (failure) {
      if (failure instanceof ApiError && (failure.status === 401 || failure.status === 403)) await refresh();
      throw failure;
    }
  };
}
