import { useState } from 'react';
import { useAuth } from '../auth/authContext';
import { AsyncContent } from '../components/AsyncContent';
import { Button } from '../components/Button';
import { FilterSelect } from '../components/FilterSelect';
import { Form } from '../components/Form';
import { FormField } from '../components/FormField';
import { useApiResource } from '../hooks/useApiResource';
import { ApiError, getJson, postJson } from '../services/apiClient';
import { describeFormError } from '../services/formErrors';
import type { DataResponse, Invitation, NewInvitation, SessionInfo } from '../types/api';

export function InvitationsPage() {
  const { state } = useAuth();
  if (state.phase !== 'signedIn') return null;
  return <Invitations session={state.session} />;
}

const STATUS_LABELS = { pending: 'Waiting', used: 'Used', revoked: 'Revoked', expired: 'Expired' } as const;
const formatDate = (value: string) => new Date(value).toLocaleDateString('en-PH', { dateStyle: 'medium' });

function Invitations({ session }: { session: SessionInfo }) {
  const { refresh } = useAuth();
  const communities = session.memberships.filter((membership) => membership.role === 'coordinator');
  const [chosen, setChosen] = useState(communities[0]?.communityId ?? '');
  const communityId = communities.some((c) => c.communityId === chosen) ? chosen : (communities[0]?.communityId ?? '');
  const [email, setEmail] = useState('');
  const [created, setCreated] = useState<NewInvitation>();
  const [error, setError] = useState<string>();
  const list = useApiResource(
    (signal) => getJson<DataResponse<Invitation[]>>(`/communities/${communityId}/invitations`, signal),
    communityId
  );

  // A lost session or role changes what this screen may show, so ask the server again.
  const send = async <T,>(path: string, body: object): Promise<T> => {
    try {
      return await postJson<T>(path, body, session.csrfToken);
    } catch (failure) {
      if (failure instanceof ApiError && (failure.status === 401 || failure.status === 403)) await refresh();
      throw failure;
    }
  };

  const revoke = async (id: string) => {
    setError(undefined);
    try {
      await send(`/invitations/${id}/revoke`, {});
      if (created?.id === id) setCreated(undefined);
    } catch (failure) {
      setError(describeFormError(failure));
    }
    list.reload();
  };

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold text-brand-900">Invitations</h1>
      <div className="max-w-md space-y-4">
        {communities.length > 1 ? (
          <FilterSelect
            label="Community"
            value={communityId}
            allLabel="Choose a community"
            options={communities.map((c) => ({ id: c.communityId, label: c.communityName }))}
            onChange={(value) => {
              if (value === 'all') return;
              setChosen(value);
              setCreated(undefined);
            }}
          />
        ) : (
          <p className="text-ink-muted">{communities[0]?.communityName}</p>
        )}
        <Form
          submitLabel="Create invitation"
          onSubmit={async () => {
            setCreated(undefined);
            const response = await send<DataResponse<NewInvitation>>(`/communities/${communityId}/invitations`, {
              email
            });
            setCreated(response.data);
            setEmail('');
            list.reload();
          }}
        >
          <FormField
            label="Email of the person to invite"
            type="email"
            autoComplete="off"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Form>
        {created ? (
          <div role="status" className="rounded-lg border border-brand-500/50 bg-brand-50 p-4">
            <p>
              Give this code to {created.email}. The app does not send it, and it is shown only now.
            </p>
            <p className="mt-2 select-all break-all font-mono text-lg font-semibold text-brand-900">{created.code}</p>
            <p className="mt-2 text-sm text-ink-muted">Works once, until {formatDate(created.expiresAt)}.</p>
          </div>
        ) : null}
      </div>

      <h2 className="text-lg font-semibold text-brand-900">Sent so far</h2>
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      <AsyncContent state={list.state} onRetry={list.reload} loadingLabel="Loading invitations">
        {({ data }) =>
          data.length === 0 ? (
            <p className="text-ink-muted">No invitations yet.</p>
          ) : (
            <ul className="divide-y divide-brand-100 rounded-lg border border-brand-100 bg-surface">
              {data.map((invitation) => (
                <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="break-all font-medium">{invitation.email}</p>
                    <p className="text-sm text-ink-muted">
                      {STATUS_LABELS[invitation.status]}. Created {formatDate(invitation.createdAt)}.
                    </p>
                  </div>
                  {invitation.status === 'pending' ? (
                    <Button onClick={() => void revoke(invitation.id)}>Revoke</Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )
        }
      </AsyncContent>
    </section>
  );
}
