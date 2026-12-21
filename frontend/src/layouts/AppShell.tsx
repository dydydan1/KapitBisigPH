import { Link, Outlet } from 'react-router-dom';

// Shared page frame: skip link, header, main content area and footer.
export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded focus:bg-surface focus:px-4 focus:py-2"
      >
        Skip to main content
      </a>

      <header className="border-b border-brand-100 bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-lg font-semibold text-brand-700">
            Kapit-Bisig PH
          </Link>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-brand-100 bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-4 text-sm text-ink-muted">
          For non-emergency community assistance only. In an emergency, contact official
          emergency services.
        </div>
      </footer>
    </div>
  );
}
