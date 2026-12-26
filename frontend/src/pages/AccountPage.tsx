import { useState } from 'react';
import { Link } from 'react-router-dom';
import { isCoordinator, useAuth } from '../auth/authContext';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { ThemeSelect } from '../components/ThemeSelect';

const ROLE_LABELS = { member: 'Member', coordinator: 'Coordinator' } as const;

const SHORTCUTS = [
  { to: '/my/requests', title: 'My listings', text: 'Your requests and offers, and where each one stands.' },
  { to: '/matches', title: 'Arrangements', text: 'Help you are giving or receiving.' },
  { to: '/notifications', title: 'Notifications', text: 'What has changed since you last looked.' }
];
const COORDINATOR_SHORTCUT = {
  to: '/coordinator',
  title: 'Coordinator',
  text: 'Review posts, invite people and see your community.'
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase();

const CARD = 'rounded-lg border border-brand-100 bg-surface';

export function AccountPage() {
  const { state, signOut } = useAuth();
  const [error, setError] = useState(false);
  if (state.phase !== 'signedIn') return null;
  const { user, memberships } = state.session;
  const shortcuts = isCoordinator(state.session) ? [...SHORTCUTS, COORDINATOR_SHORTCUT] : SHORTCUTS;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className={`${CARD} flex items-center gap-4 p-5`}>
        <span
          aria-hidden="true"
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xl font-bold text-brand-900"
        >
          {initials(user.displayName)}
        </span>
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-bold text-brand-900">{user.displayName}</h1>
          <p className="break-words text-ink-muted">{user.email}</p>
        </div>
      </header>

      <section aria-labelledby="communities" className="space-y-2">
        <h2 id="communities" className="text-lg font-semibold text-brand-900">
          Your communities
        </h2>
        {memberships.length === 0 ? (
          <p className="text-ink-muted">You do not have an active community membership.</p>
        ) : (
          <ul className={`${CARD} divide-y divide-brand-100`}>
            {memberships.map((membership) => (
              <li key={membership.communityId} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="min-w-0 break-words font-medium">{membership.communityName}</span>
                <Badge tone="brand">{ROLE_LABELS[membership.role]}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <nav aria-label="Your pages">
        <ul className={`${CARD} divide-y divide-brand-100`}>
          {shortcuts.map((item) => (
            <li key={item.to}>
              <Link to={item.to} className="block px-4 py-3 hover:bg-brand-50">
                <span className="block font-semibold text-brand-700">{item.title}</span>
                <span className="block text-sm text-ink-muted">{item.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="settings" className={`${CARD} space-y-4 p-5`}>
        <h2 id="settings" className="text-lg font-semibold text-brand-900">
          Settings
        </h2>
        <div className="max-w-xs">
          <ThemeSelect />
        </div>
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
    </div>
  );
}
