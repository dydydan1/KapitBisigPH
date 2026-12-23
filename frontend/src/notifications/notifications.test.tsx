import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, it } from 'vitest';
import { AuthContext } from '../auth/authContext';
import type { AuthState } from '../auth/authContext';
import { AppRoutes } from '../routes/AppRoutes';
import type { AppNotification } from '../types/api';
import { NotificationItem } from './NotificationItem';
import { notificationPath } from './notifications';

const item: AppNotification = {
  id: '1',
  communityId: '2',
  type: 'offer_received',
  title: 'New offer of help',
  message: 'Someone offered to help with your request.',
  entityType: 'match',
  entityId: '7',
  createdAt: '2026-01-01T00:00:00.000Z',
  readAt: null
};

const signedIn: AuthState = {
  phase: 'signedIn',
  session: { user: { email: 'a@example.test', displayName: 'Ana' }, memberships: [], csrfToken: 'token' }
};

const render = (node: JSX.Element, state: AuthState, path = '/') =>
  renderToString(
    <AuthContext.Provider value={{ state, refresh: async () => undefined, signOut: async () => undefined }}>
      <StaticRouter location={path}>{node}</StaticRouter>
    </AuthContext.Provider>
  );

describe('notifications', () => {
  it('link to the page for the record', () => {
    expect(notificationPath(item)).toBe('/matches/7');
    expect(notificationPath({ ...item, entityType: 'offer' })).toBe('/moderation/2/offers/7');
    expect(notificationPath({ ...item, entityType: 'request' })).toBe('/moderation/2/requests/7');
  });

  it('say in words that one is unread', () => {
    expect(render(<NotificationItem item={item} />, signedIn)).toContain('Unread:');
    expect(render(<NotificationItem item={{ ...item, readAt: item.createdAt }} />, signedIn)).not.toContain('Unread:');
  });

  it('show the bell and page to signed-in people only', () => {
    const html = render(<AppRoutes />, signedIn, '/notifications');
    expect(html).toContain('aria-label="Notifications"');
    expect(html).toContain('Mark all as read');
    const visitor = render(<AppRoutes />, { phase: 'signedOut' }, '/notifications');
    expect(visitor).not.toContain('aria-label="Notifications"');
    expect(visitor).not.toContain('Mark all as read');
  });
});
