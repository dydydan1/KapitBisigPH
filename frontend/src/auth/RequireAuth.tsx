import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { isCoordinator, useAuth } from './authContext';

// Keeps signed-out visitors, and members on coordinator pages, out of the screen. This is
// for convenience only: the API checks every request itself.
export function RequireAuth({ role }: { role?: 'coordinator' }) {
  const { state, refresh } = useAuth();
  const location = useLocation();

  if (state.phase === 'loading') {
    return <LoadingState label="Checking your sign-in" />;
  }
  if (state.phase === 'unavailable') {
    return (
      <EmptyState
        title="Your sign-in could not be checked"
        message="The service did not answer. Try again in a moment."
        action={<Button onClick={() => void refresh()}>Try again</Button>}
      />
    );
  }
  if (state.phase === 'signedOut') {
    return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  }
  if (role === 'coordinator' && !isCoordinator(state.session)) {
    return <EmptyState title="For coordinators only" message="Only a community coordinator can open this page." />;
  }
  return <Outlet />;
}
