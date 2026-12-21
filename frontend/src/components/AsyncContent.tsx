import type { ReactNode } from 'react';
import type { AsyncState } from '../hooks/useApiResource';
import { Button } from './Button';
import { LoadingState } from './LoadingState';

interface AsyncContentProps<T> {
  state: AsyncState<T>;
  loadingLabel: string;
  onRetry?: () => void;
  children: (data: T) => ReactNode;
}

// Shows the loading state, a plain error message with a retry button (this also
// covers the "too many requests" case), or the content once it has arrived.
export function AsyncContent<T>({ state, loadingLabel, onRetry, children }: AsyncContentProps<T>) {
  if (state.phase === 'loading') {
    return <LoadingState label={loadingLabel} />;
  }

  if (state.phase === 'error') {
    return (
      <div role="alert" className="space-y-3 rounded-lg border border-danger/40 bg-surface p-4">
        <p className="text-danger">{state.message}</p>
        {onRetry ? <Button onClick={onRetry}>Try again</Button> : null}
      </div>
    );
  }

  return <>{children(state.data)}</>;
}
