import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSend } from '../auth/useSend';
import { AsyncContent } from '../components/AsyncContent';
import { Avatar, memberPhoto } from '../components/Avatar';
import { Button } from '../components/Button';
import { DetailList } from '../components/DetailList';
import { MatchBadge } from '../components/MatchBadge';
import { useApiResource } from '../hooks/useApiResource';
import { getJson } from '../services/apiClient';
import { describeFormError } from '../services/formErrors';
import type { DataResponse, Match } from '../types/api';

interface Action {
  name: 'accept' | 'decline' | 'withdraw' | 'start' | 'confirm' | 'cancel';
  label: string;
  // Asked before the steps that cannot be undone.
  ask?: string;
}

// What this person can do now. The server checks every step again.
export function matchActions(match: Match): Action[] {
  const requester = match.side === 'requester';
  const cancel: Action = { name: 'cancel', label: 'Cancel arrangement', ask: 'Cancel this arrangement for good?' };
  const confirm: Action = requester
    ? { name: 'confirm', label: 'Confirm I received it', ask: 'Confirm you received the help? This cannot be undone.' }
    : { name: 'confirm', label: 'Confirm I delivered', ask: 'Confirm you delivered? This cannot be undone.' };
  const confirmed = requester ? match.requesterConfirmedAt : match.helperConfirmedAt;

  switch (match.status) {
    case 'pending':
      if (!requester) return [{ name: 'withdraw', label: 'Take back offer', ask: 'Take back your offer?' }];
      return [
        ...(match.available ? [{ name: 'accept', label: 'Accept offer' } as const] : []),
        { name: 'decline', label: 'Decline offer', ask: 'Decline this offer?' }
      ];
    case 'matched':
      return [{ name: 'start', label: 'Start handover' }, cancel];
    case 'in_progress':
    case 'awaiting_confirmation':
      return confirmed ? [cancel] : [confirm, cancel];
    default:
      return [];
  }
}

const when = (value: string) => new Date(value).toLocaleString();

const Person = ({ name, id }: { name: string; id: string }) => (
  <span className="flex items-center gap-2">
    <Avatar name={name} src={memberPhoto(id)} />
    {name}
  </span>
);

export function MatchPage() {
  const { matchId = '' } = useParams();
  const path = `/matches/${encodeURIComponent(matchId)}`;
  const loaded = useApiResource((signal) => getJson<DataResponse<Match>>(path, signal), path);
  const [asking, setAsking] = useState<Action['name']>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const send = useSend();

  const run = async (action: Action['name']) => {
    setError(undefined);
    setBusy(true);
    try {
      await send(`${path}/${action}`);
    } catch (failure) {
      setError(describeFormError(failure));
    }
    setAsking(undefined);
    setBusy(false);
    loaded.reload();
  };

  return (
    <section className="space-y-5">
      <Link to="/matches" className="text-sm font-medium text-brand-700 underline">
        Back to arrangements
      </Link>
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      <AsyncContent state={loaded.state} onRetry={loaded.reload} loadingLabel="Loading arrangement">
        {({ data: match }) => {
          const asked = matchActions(match).find((action) => action.name === asking);
          const moments: [string, string | null][] = [
            ['Offer sent', match.createdAt],
            [match.status === 'declined' ? 'Declined' : 'Accepted', match.decidedAt],
            ['Handover started', match.startedAt],
            [`${match.requesterName} confirmed receipt`, match.requesterConfirmedAt],
            [`${match.helperName} confirmed delivery`, match.helperConfirmedAt],
            ['Completed', match.completedAt],
            [`Cancelled by ${match.cancelledBy === 'helper' ? match.helperName : match.requesterName}`, match.cancelledAt]
          ];
          return (
            <article className="space-y-4">
              <MatchBadge status={match.status} />
              <h1 className="break-words text-2xl font-bold text-brand-900">{match.request.title}</h1>
              <p className="max-w-prose whitespace-pre-line break-words">{match.request.description}</p>
              {match.status === 'pending' && !match.available ? (
                <p role="note" className="text-danger">
                  The request or offer is no longer available, so this cannot be accepted.
                </p>
              ) : null}
              {match.status === 'awaiting_confirmation' ? (
                <p role="note">
                  Waiting for {match.requesterConfirmedAt ? match.helperName : match.requesterName} to confirm.
                </p>
              ) : null}
              <div className="rounded-lg border border-brand-100 bg-surface p-4">
                <DetailList
                  items={[
                    { label: 'Asking for help', value: <Person name={match.requesterName} id={match.requesterId} /> },
                    { label: 'Offering help', value: <Person name={match.helperName} id={match.helperId} /> },
                    { label: 'Community', value: match.communityName },
                    ...(match.request.quantity ? [{ label: 'Quantity', value: match.request.quantity }] : []),
                    { label: 'Offer', value: match.offer.title },
                    { label: 'Offer description', value: match.offer.description },
                    { label: 'Availability', value: match.offer.availability },
                    ...(match.offer.quantityLimit ? [{ label: 'Limit', value: match.offer.quantityLimit }] : []),
                    ...moments.flatMap(([label, value]) => (value ? [{ label, value: when(value) }] : []))
                  ]}
                />
              </div>
              {asked ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p>{asked.ask}</p>
                  <Button variant="primary" disabled={busy} onClick={() => void run(asked.name)}>
                    Yes
                  </Button>
                  <Button onClick={() => setAsking(undefined)}>Go back</Button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {matchActions(match).map((action, index) => (
                    <Button
                      key={action.name}
                      variant={index === 0 && action.name !== 'cancel' ? 'primary' : 'secondary'}
                      disabled={busy}
                      onClick={() => (action.ask ? setAsking(action.name) : void run(action.name))}
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              )}
              <p className="text-sm text-ink-muted">The app does not share contact details or send messages.</p>
            </article>
          );
        }}
      </AsyncContent>
    </section>
  );
}
