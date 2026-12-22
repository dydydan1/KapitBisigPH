import { useState } from 'react';
import { useAuth } from '../auth/authContext';
import { Button } from '../components/Button';

const ROLE_LABELS = { member: 'Member', coordinator: 'Coordinator' } as const;

export function AccountPage() {
  const { state, signOut } = useAuth();
  const [error, setError] = useState(false);
  if (state.phase !== 'signedIn') return null;
  const { user, memberships } = state.session;

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold text-brand-900">{user.displayName}</h1>
      <p className="break-words text-ink-muted">{user.email}</p>
      <h2 className="text-lg font-semibold text-brand-900">Your communities</h2>
      {memberships.length === 0 ? (
        <p className="text-ink-muted">You do not have an active community membership.</p>
      ) : (
        <ul className="space-y-1">
          {memberships.map((membership) => (
            <li key={membership.communityId}>
              {membership.communityName}: {ROLE_LABELS[membership.role]}
            </li>
          ))}
        </ul>
      )}
      <Button
        onClick={() => {
          setError(false);
          signOut().catch(() => setError(true));
        }}
      >
        Sign out
      </Button>
      {error ? (
        <p role="alert" className="text-danger">
          You are still signed in. Check your connection and try again.
        </p>
      ) : null}
    </section>
  );
}
