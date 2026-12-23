import { useEffect, useState } from 'react';
import { getJson } from '../services/apiClient';
import type { AppNotification, DataResponse } from '../types/api';

const CHANGED = 'notifications-changed';
const POLL_MS = 60_000;

export const announceNotificationsChanged = () => window.dispatchEvent(new Event(CHANGED));

// Where a notification leads. The page and the API check access again.
export function notificationPath(n: Pick<AppNotification, 'entityType' | 'entityId' | 'communityId'>): string {
  if (n.entityType === 'match') return `/matches/${n.entityId}`;
  return `/moderation/${n.communityId}/${n.entityType === 'offer' ? 'offers' : 'requests'}/${n.entityId}`;
}

// Asks once a minute, on each page change and after reading, and not while the tab is hidden.
export function useUnreadCount(enabled: boolean, page: string): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setCount(0);
      return;
    }
    const controller = new AbortController();
    const load = () => {
      if (document.hidden) return;
      // A failed check keeps the last number; the next one tries again.
      getJson<DataResponse<{ count: number }>>('/notifications/unread-count', controller.signal)
        .then(({ data }) => setCount(data.count))
        .catch(() => undefined);
    };
    load();
    const timer = window.setInterval(load, POLL_MS);
    window.addEventListener(CHANGED, load);
    document.addEventListener('visibilitychange', load);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener(CHANGED, load);
      document.removeEventListener('visibilitychange', load);
    };
  }, [enabled, page]);

  return count;
}
