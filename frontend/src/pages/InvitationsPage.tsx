import { useState } from 'react';
import { useSend } from '../auth/useSend';
import { AsyncContent } from '../components/AsyncContent';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { CoordinatorPage } from '../components/CoordinatorPage';
import { FilterSelect } from '../components/FilterSelect';
import { Form } from '../components/Form';
import { FormField } from '../components/FormField';
import { Pagination } from '../components/Pagination';
import { SearchField } from '../components/SearchField';
import { useApiResource } from '../hooks/useApiResource';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { getJson } from '../services/apiClient';
import { describeFormError } from '../services/formErrors';
import type { DataResponse, Invitation, ListResponse, NewInvitation } from '../types/api';

export function InvitationsPage() {
  return (
    <CoordinatorPage title="Invitations">
      {(community) => <Invitations key={community.communityId} communityId={community.communityId} />}
    </CoordinatorPage>
  );
}

const STATUS = {
  pending: { label: 'Waiting', tone: 'accent' },
  used: { label: 'Used', tone: 'success' },
  revoked: { label: 'Revoked', tone: 'neutral' },
  expired: { label: 'Expired', tone: 'neutral' }
} as const;
const formatDate = (value: string) => new Date(value).toLocaleDateString('en-PH', { dateStyle: 'medium' });

function Invitations({ communityId }: { communityId: string }) {
  const [email, setEmail] = useState('');
  const [created, setCreated] = useState<NewInvitation>();
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState<string>();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(search.trim());
  const query = new URLSearchParams({ page: String(page), ...(q && { q }), ...(status !== 'all' && { status }) });
  const list = useApiResource(
    (signal) => getJson<ListResponse<Invitation>>(`/communities/${communityId}/invitations?${query}`, signal),
    query.toString()
  );

  const send = useSend();

  const revoke = async (id: string) => {
    setError(undefined);
    try {
      await send(`/invitations/${id}/revoke`, {});
      if (created?.id === id) setCreated(undefined);
      setConfirming(undefined);
    } catch (failure) {
      setError(describeFormError(failure));
    }
    list.reload();
  };

  return (
    <>
      <div className="max-w-md space-y-4">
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
      <div className="grid gap-3 sm:grid-cols-2">
        <SearchField
          label="Search by email"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
        <FilterSelect
          label="Status"
          value={status}
          allLabel="All statuses"
          options={Object.entries(STATUS).map(([id, { label }]) => ({ id, label }))}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      <AsyncContent state={list.state} onRetry={list.reload} loadingLabel="Loading invitations">
        {({ data, page: pageInfo }) =>
          data.length === 0 ? (
            <p className="text-ink-muted">{q || status !== 'all' ? 'No invitations match.' : 'No invitations yet.'}</p>
          ) : (
            <>
              <ul className="divide-y divide-brand-100 rounded-lg border border-brand-100 bg-surface">
                {data.map((invitation) => (
                  <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="break-all font-medium">{invitation.email}</p>
                      <Badge tone={STATUS[invitation.status].tone}>{STATUS[invitation.status].label}</Badge>
                      <p className="text-sm text-ink-muted">
                        Created {formatDate(invitation.createdAt)}.{' '}
                        {invitation.usedAt
                          ? `Used ${formatDate(invitation.usedAt)}.`
                          : invitation.revokedAt
                            ? `Revoked ${formatDate(invitation.revokedAt)}.`
                            : `${invitation.status === 'expired' ? 'Expired' : 'Expires'} ${formatDate(invitation.expiresAt)}.`}
                      </p>
                    </div>
                    {invitation.status !== 'pending' ? null : confirming === invitation.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm">Revoke this invitation?</span>
                        <Button variant="primary" onClick={() => void revoke(invitation.id)}>
                          Yes, revoke
                        </Button>
                        <Button onClick={() => setConfirming(undefined)}>Keep it</Button>
                      </div>
                    ) : (
                      <Button onClick={() => setConfirming(invitation.id)}>Revoke</Button>
                    )}
                  </li>
                ))}
              </ul>
              <Pagination pageInfo={pageInfo} onPageChange={setPage} />
            </>
          )
        }
      </AsyncContent>
    </>
  );
}
