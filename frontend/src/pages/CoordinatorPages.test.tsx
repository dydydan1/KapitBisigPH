import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, it } from 'vitest';
import { AuthContext } from '../auth/authContext';
import type { AuthState } from '../auth/authContext';
import { Activity, Metrics } from '../components/DashboardParts';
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

describe('coordinator pages', () => {
  it('share one set of section links', () => {
    for (const path of ['/coordinator', '/coordinator/members', '/coordinator/community']) {
      const html = renderAs(signedIn('coordinator'), path);
      for (const href of ['/coordinator', '/moderation', '/coordinator/members', '/invitations']) {
        expect(html).toContain(`href="${href}"`);
      }
      expect(renderAs(signedIn('member'), path)).toContain('For coordinators only');
    }
    expect(renderAs(signedIn('member'), '/account')).not.toContain('href="/coordinator"');
  });

  it('show zeros and an empty activity list plainly', () => {
    expect(renderToString(<Metrics items={[{ label: 'Active matches', value: 0 }]} />)).toContain('>0<');
    expect(renderToString(<Activity events={[]} />)).toContain('Nothing has happened yet.');
  });
});
