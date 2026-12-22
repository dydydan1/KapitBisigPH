import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, it } from 'vitest';
import { AuthContext } from '../auth/authContext';
import type { AuthState } from '../auth/authContext';
import { ReviewBadge } from '../components/ReviewBadge';
import { AppRoutes } from '../routes/AppRoutes';
import type { Membership } from '../types/api';

const renderAs = (state: AuthState, path: string) =>
  renderToString(
    <AuthContext.Provider value={{ state, refresh: async () => undefined, signOut: async () => undefined }}>
      <StaticRouter location={path}>
        <AppRoutes />
      </StaticRouter>
    </AuthContext.Provider>
  );

const signedIn = (role: Membership['role']): AuthState => ({
  phase: 'signedIn',
  session: {
    user: { email: 'a@example.test', displayName: 'Ana' },
    memberships: [{ communityId: '1', communityName: 'Sample Barangay', role }],
    csrfToken: 'token'
  }
});

describe('member and coordinator listing screens', () => {
  it('give members their own pages but not the review screens', () => {
    const html = renderAs(signedIn('member'), '/my/requests');
    expect(html).toContain('href="/my/requests/new"');
    expect(html).toContain('href="/my/offers"');
    expect(html).not.toContain('href="/moderation"');
    expect(renderAs(signedIn('member'), '/moderation')).toContain('For coordinators only');
  });

  it('give coordinators the four review queues', () => {
    const html = renderAs(signedIn('coordinator'), '/moderation');
    for (const label of ['Pending requests', 'Pending offers', 'Reviewed requests', 'Reviewed offers']) {
      expect(html).toContain(label);
    }
  });

  it('keep the pages away from signed-out visitors', () => {
    for (const path of ['/my/requests', '/my/offers/new', '/moderation']) {
      expect(renderAs({ phase: 'signedOut' }, path)).not.toContain('<h1');
    }
  });

  it('say the review state in words, and withdrawn over approved', () => {
    expect(renderToString(<ReviewBadge listing={{ reviewState: 'pending_review', withdrawn: false }} />)).toContain('Waiting for review');
    expect(renderToString(<ReviewBadge listing={{ reviewState: 'approved', withdrawn: true }} />)).toContain('Withdrawn');
  });
});
