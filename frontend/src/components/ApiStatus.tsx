import { useApiHealth } from '../hooks/useApiHealth';
import { LoadingState } from './LoadingState';

// Shows whether the app can reach the API. This is a developer aid for Phase 1,
// not a user-facing feature.
export function ApiStatus() {
  const health = useApiHealth();

  if (health.phase === 'loading') {
    return <LoadingState label="Checking the service" />;
  }

  if (health.phase === 'error') {
    return (
      <p role="alert" className="text-danger">
        The service is not reachable right now. {health.message}
      </p>
    );
  }

  return (
    <p role="status" className="text-brand-700">
      The service is running.
    </p>
  );
}
