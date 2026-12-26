import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { useSend } from '../auth/useSend';
import { API_BASE_PATH } from '../services/apiClient';
import { describeFormError } from '../services/formErrors';
import { pickedPhotoProblem, PHOTO_TYPES, preparePhoto } from '../services/photo';
import { Avatar } from './Avatar';
import { Button } from './Button';

// The signed-in person's own photo, with controls to change or remove it.
export function ProfilePhoto({ name }: { name: string }) {
  const send = useSend();
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const change = async (path: string, body: object = {}) => {
    setBusy(true);
    setError(undefined);
    try {
      await send(path, body);
      setVersion((count) => count + 1);
    } catch (failure) {
      setError(describeFormError(failure));
    }
    setBusy(false);
  };

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Cleared so that picking the same file again still counts.
    event.target.value = '';
    if (!file) return;
    const problem = pickedPhotoProblem(file);
    if (problem) return setError(problem);
    void preparePhoto(file).then(
      (image) => change('/profile/photo', { image }),
      () => setError('That picture could not be read. Try another one.')
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <Avatar key={version} name={name} src={`${API_BASE_PATH}/profile/photo?v=${version}`} size="large" />
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-brand-600 bg-surface px-4 font-semibold text-brand-700 focus-within:ring-2 focus-within:ring-brand-600 hover:bg-brand-50">
            {busy ? 'Please wait…' : 'Change photo'}
            <input type="file" accept={PHOTO_TYPES.join(',')} disabled={busy} onChange={pick} className="sr-only" />
          </label>
          <Button disabled={busy} onClick={() => void change('/profile/photo/remove')}>
            Remove photo
          </Button>
        </div>
      </div>
      <p className="text-sm text-ink-muted">People in your community can see your photo.</p>
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
