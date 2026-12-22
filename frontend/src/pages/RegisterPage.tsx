import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/authContext';
import { Form } from '../components/Form';
import { FormField } from '../components/FormField';
import { postJson } from '../services/apiClient';

const EMPTY = { email: '', code: '', displayName: '', password: '' };

export function RegisterPage() {
  const { state, refresh } = useAuth();
  const [values, setValues] = useState(EMPTY);
  const change = (key: keyof typeof EMPTY) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  if (state.phase === 'signedIn') {
    return <Navigate to="/account" replace />;
  }

  return (
    <section className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold text-brand-900">Create your account</h1>
      <p className="text-ink-muted">
        You need an invitation code from your community coordinator. It works once, for the email it
        was made for, for seven days.
      </p>
      <Form
        submitLabel="Create account"
        onSubmit={async () => {
          await postJson('/auth/register', values);
          await refresh();
        }}
      >
        <FormField label="Email" type="email" autoComplete="username" required value={values.email} onChange={change('email')} />
        <FormField label="Invitation code" autoComplete="off" required value={values.code} onChange={change('code')} />
        <FormField
          label="Your name"
          autoComplete="name"
          required
          maxLength={80}
          hint="Shown to your community."
          value={values.displayName}
          onChange={change('displayName')}
        />
        <FormField
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          hint="At least 12 characters."
          value={values.password}
          onChange={change('password')}
        />
      </Form>
      <p className="text-ink-muted">
        Already have an account?{' '}
        <Link to="/sign-in" className="font-medium text-brand-700 underline">
          Sign in
        </Link>
      </p>
    </section>
  );
}
