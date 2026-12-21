import { useEffect, useState } from 'react';
import { fetchHealth } from '../services/healthService';

export type ApiHealthState =
  | { phase: 'loading' }
  | { phase: 'ok' }
  | { phase: 'error'; message: string };

// Checks once, when the component mounts, whether the API is reachable.
export function useApiHealth(): ApiHealthState {
  const [state, setState] = useState<ApiHealthState>({ phase: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    fetchHealth(controller.signal)
      .then(() => setState({ phase: 'ok' }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        const message = error instanceof Error ? error.message : 'The API could not be reached.';
        setState({ phase: 'error', message });
      });

    return () => controller.abort();
  }, []);

  return state;
}
