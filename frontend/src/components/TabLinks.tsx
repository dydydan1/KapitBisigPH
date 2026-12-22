import { Link } from 'react-router-dom';

export function TabLinks({ label, tabs }: { label: string; tabs: { to: string; label: string; active: boolean }[] }) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-1">
        {tabs.map((tab) => (
          <li key={tab.to}>
            <Link
              to={tab.to}
              aria-current={tab.active ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center rounded px-3 font-medium ${
                tab.active ? 'bg-brand-100 text-brand-900' : 'text-ink-muted hover:text-brand-700'
              }`}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
