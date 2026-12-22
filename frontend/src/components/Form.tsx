import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { describeFormError } from '../services/formErrors';
import { buttonClasses } from './buttonStyles';

interface FormProps {
  submitLabel: string;
  // Runs on submit. A thrown error is shown under the fields.
  onSubmit: () => Promise<void>;
  children: ReactNode;
}

export function Form({ submitLabel, onSubmit, children }: FormProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await onSubmit();
    } catch (failure) {
      setError(describeFormError(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4">
      {children}
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={busy} className={`${buttonClasses('primary')} disabled:opacity-50`}>
        {busy ? 'Please wait…' : submitLabel}
      </button>
    </form>
  );
}
