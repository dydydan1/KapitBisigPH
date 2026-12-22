import { Link } from 'react-router-dom';
import { useAuth } from '../auth/authContext';
import { ButtonLink } from './ButtonLink';

// How to help with a published request. A matched or finished request takes no more offers.
export function HelpAction({ requestId, status }: { requestId: string; status: string }) {
  const { state } = useAuth();
  if (status !== 'published') {
    return <p className="text-ink-muted">This request is not taking new offers.</p>;
  }
  if (state.phase === 'signedIn') {
    return <ButtonLink to={`/requests/${requestId}/help`}>Offer to help</ButtonLink>;
  }
  return (
    <p className="text-ink-muted">
      <Link to="/sign-in" className="font-medium text-brand-700 underline">
        Sign in
      </Link>{' '}
      to offer help. No contact details are shown.
    </p>
  );
}
