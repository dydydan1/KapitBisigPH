import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, it } from 'vitest';
import { AuthContext } from '../auth/authContext';
import type { AuthState } from '../auth/authContext';
import { AppRoutes } from '../routes/AppRoutes';
import { ApiError } from '../services/apiClient';
import { describeFormError } from '../services/formErrors';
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

describe('account screens', () => {
  it('offer sign-in to visitors and keep browsing open', () => {
    const html = renderAs({ phase: 'signedOut' }, '/requests');
    expect(html).toContain('href="/sign-in"');
    expect(html).not.toContain('href="/invitations"');
    expect(renderAs({ phase: 'signedOut' }, '/sign-in')).toContain('type="password"');
    expect(renderAs({ phase: 'signedOut' }, '/register')).toContain('Invitation code');
  });

  it('hide protected pages from visitors and coordinator pages from members', () => {
    for (const path of ['/account', '/invitations']) {
      expect(renderAs({ phase: 'loading' }, path)).toContain('Checking your sign-in');
      expect(renderAs({ phase: 'signedOut' }, path)).not.toContain('Ana');
    }
    const member = renderAs(signedIn('member'), '/invitations');
    expect(member).toContain('For coordinators only');
    expect(member).not.toContain('href="/invitations"');
  });

  it('show coordinators their tools', () => {
    const html = renderAs(signedIn('coordinator'), '/invitations');
    expect(html).toContain('href="/invitations"');
    expect(html).toContain('Create invitation');
  });

  it('explain errors without showing server details', () => {
    expect(describeFormError(new ApiError(500, 'internal_error', 'stack'))).toBe('Something went wrong. Please try again.');
    expect(describeFormError(new TypeError('fetch'))).toContain('could not be reached');
  });
});
