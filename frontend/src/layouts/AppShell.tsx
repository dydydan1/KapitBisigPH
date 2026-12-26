import { Link, NavLink, Outlet } from 'react-router-dom';
import { isCoordinator, useAuth } from '../auth/authContext';
import { ApiStatus } from '../components/ApiStatus';
import { ThemeToggle } from '../components/ThemeToggle';
import { NotificationBell } from '../notifications/NotificationBell';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/requests', label: 'Requests', end: false },
  { to: '/offers', label: 'Offers', end: false }
] as const;

// Shared page frame: skip link, header with navigation, main content area and
// footer. The navigation wraps under the name on narrow screens, so it needs
// no menu button.
export function AppShell() {
  const { state } = useAuth();
  // Account links appear once the session check has answered.
  const accountItems =
    state.phase === 'signedIn'
      ? [
          { to: '/my', label: 'My listings', end: false },
          { to: '/matches', label: 'Arrangements', end: false },
          ...(isCoordinator(state.session) ? [{ to: '/coordinator', label: 'Coordinator', end: false }] : []),
          { to: '/account', label: 'Account', end: false }
        ]
      : state.phase === 'signedOut'
        ? [{ to: '/sign-in', label: 'Sign in', end: false }]
        : [];

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded focus:bg-surface focus:px-4 focus:py-2"
      >
        Skip to main content
      </a>

      <header className="border-b border-brand-100 bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-semibold text-brand-700">
            {/* Decorative: the name next to it already says what this is. */}
            <img src="/logo-mark.png" alt="" width={40} height={40} className="h-10 w-10 rounded-md" />
            Kapit-Bisig PH
          </Link>
          <nav aria-label="Main">
            <ul className="flex flex-wrap gap-1">
              {[...NAV_ITEMS, ...accountItems].map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `inline-flex min-h-[44px] items-center rounded px-3 font-medium ${
                        isActive ? 'bg-brand-50 text-brand-900' : 'text-ink-muted hover:text-brand-700'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
              {state.phase === 'signedIn' ? (
                <li>
                  <NotificationBell />
                </li>
              ) : null}
              <li>
                <ThemeToggle />
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-brand-100 bg-surface">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-4 text-sm text-ink-muted">
          <p>
            For non-emergency community assistance only. In an emergency, contact official
            emergency services.
          </p>
          <ApiStatus />
        </div>
      </footer>
    </div>
  );
}
