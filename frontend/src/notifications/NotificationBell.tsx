import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AsyncContent } from '../components/AsyncContent';
import { useApiResource } from '../hooks/useApiResource';
import { getJson } from '../services/apiClient';
import type { AppNotification, ListResponse } from '../types/api';
import { NotificationItem } from './NotificationItem';
import { useUnreadCount } from './notifications';

export function NotificationBell() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const count = useUnreadCount(true, pathname);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded px-2 text-ink-muted hover:text-brand-700"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 16V10a6 6 0 0 1 12 0v6l2 2H4l2-2ZM10 21h4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {count ? (
          <span aria-hidden="true" className="rounded-full bg-brand-700 px-1.5 text-xs font-semibold text-surface">
            {count > 99 ? '99+' : count}
          </span>
        ) : null}
      </button>
      {open ? <Recent onOpen={() => setOpen(false)} /> : null}
    </div>
  );
}

// Loaded each time the menu opens.
function Recent({ onOpen }: { onOpen: () => void }) {
  const list = useApiResource(
    (signal) => getJson<ListResponse<AppNotification>>('/notifications?pageSize=5', signal),
    'recent'
  );
  return (
    <div className="fixed inset-x-4 z-20 mt-1 rounded-lg border border-brand-100 bg-surface shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:w-80">
      <AsyncContent state={list.state} onRetry={list.reload} loadingLabel="Loading notifications">
        {({ data }) =>
          data.length === 0 ? (
            <p className="px-4 py-3 text-ink-muted">No notifications yet.</p>
          ) : (
            <ul className="max-h-96 divide-y divide-brand-100 overflow-y-auto">
              {data.map((item) => (
                <li key={item.id}>
                  <NotificationItem item={item} onOpen={onOpen} />
                </li>
              ))}
            </ul>
          )
        }
      </AsyncContent>
      <Link to="/notifications" onClick={onOpen} className="block border-t border-brand-100 px-4 py-3 font-medium text-brand-700 underline">
        See all notifications
      </Link>
    </div>
  );
}
