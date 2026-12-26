import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/authContext';
import { ApiError, needsSessionCheck } from '../services/apiClient';

export type AsyncState<T> =
  | { phase: 'loading' }
  | { phase: 'ready'; data: T }
  | { phase: 'error'; status: number | null; message: string };

// Plain-language messages. The server's own wording is not shown to visitors.
export function describeError(error: unknown): { status: number | null; message: string } {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return { status: 429, message: 'Too many requests right now. Please wait a moment and try again.' };
    }
    if (error.status === 404) {
      return { status: 404, message: 'This could not be found.' };
    }
    return { status: error.status, message: 'Something went wrong while loading this. Please try again.' };
  }
  return { status: null, message: 'The service could not be reached. Check your connection and try again.' };
}

// Runs a fetch when the component mounts and again whenever `key` changes.
// `key` must describe everything the fetch depends on.
export function useApiResource<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  key: string
): { state: AsyncState<T>; reload: () => void } {
  const [state, setState] = useState<AsyncState<T>>({ phase: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const { refresh } = useAuth();

  useEffect(() => {
    const controller = new AbortController();
    setState({ phase: 'loading' });

    fetcher(controller.signal)
      .then((data) => setState({ phase: 'ready', data }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          // An ended session sends the person to sign in, not to a "Try again" that cannot work.
          if (needsSessionCheck(error)) void refresh();
          setState({ phase: 'error', ...describeError(error) });
        }
      });

    return () => controller.abort();
    // The fetcher is rebuilt on every render, so `key` and `attempt` decide when to run again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  return { state, reload };
}
