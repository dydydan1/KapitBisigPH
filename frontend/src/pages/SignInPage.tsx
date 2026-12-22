import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/authContext';
import { Form } from '../components/Form';
import { FormField } from '../components/FormField';
import { postJson } from '../services/apiClient';

export function SignInPage() {
  const { state, refresh } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (state.phase === 'signedIn') {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? '/account'} replace />;
  }

  return (
    <section className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold text-brand-900">Sign in</h1>
      <Form
        submitLabel="Sign in"
        onSubmit={async () => {
          await postJson('/auth/sign-in', { email, password });
          await refresh();
        }}
      >
        <FormField
          label="Email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Form>
      <p className="text-ink-muted">
        Invited by a coordinator?{' '}
        <Link to="/register" className="font-medium text-brand-700 underline">
          Create your account
        </Link>
        . Password reset is not available yet.
      </p>
    </section>
  );
}
