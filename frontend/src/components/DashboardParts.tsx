import { Link } from 'react-router-dom';
import { useApiResource } from '../hooks/useApiResource';
import { getJson } from '../services/apiClient';
import type { Dashboard, DataResponse } from '../types/api';

export function useDashboard(communityId: string) {
  return useApiResource(
    async (signal) =>
      (await getJson<DataResponse<Dashboard>>(`/communities/${communityId}/dashboard`, signal)).data,
    communityId
  );
}

export function Metrics({ items }: { items: { label: string; value: number; to?: string }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => {
        const body = (
          <>
            <span className="block text-3xl font-bold text-brand-900">{item.value}</span>
            <span className="block text-sm text-ink-muted">{item.label}</span>
          </>
        );
        const box = 'block h-full rounded-lg border border-brand-100 bg-surface p-4';
        return (
          <li key={item.label}>
            {item.to ? (
              <Link to={item.to} className={`${box} hover:border-brand-500`}>
                {body}
              </Link>
            ) : (
              <div className={box}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const EVENTS: Record<string, string> = {
  request_submitted: 'Request submitted',
  offer_submitted: 'Offer submitted',
  request_approved: 'Request approved',
  request_rejected: 'Request rejected',
  offer_approved: 'Offer approved',
  offer_rejected: 'Offer rejected',
  match_offered: 'Help offered',
  match_accepted: 'New match',
  match_declined: 'Offer of help declined',
  handover_started: 'Handover started',
  match_completed: 'Assistance completed',
  match_cancelled: 'Arrangement cancelled',
  invitation_created: 'Invitation created',
  invitation_used: 'Invitation used',
  invitation_revoked: 'Invitation revoked'
};

export function Activity({ events }: { events: Dashboard['activity'] }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-brand-900">Recent activity</h2>
      {events.length === 0 ? (
        <p className="text-ink-muted">Nothing has happened yet.</p>
      ) : (
        <ul className="divide-y divide-brand-100 rounded-lg border border-brand-100 bg-surface">
          {events.map((event, index) => (
            <li key={index} className="flex flex-wrap justify-between gap-x-4 px-4 py-3">
              <span className="min-w-0 break-words">
                <span className="font-medium">{EVENTS[event.type] ?? event.type}</span>
                {event.title ? `: ${event.title}` : ''}
              </span>
              <time dateTime={event.at} className="text-sm text-ink-muted">
                {new Date(event.at).toLocaleString()}
              </time>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-ink-muted">
        The latest 20 events that current records show. This is not a complete history: editing a listing
        clears its earlier review.
      </p>
    </section>
  );
}
