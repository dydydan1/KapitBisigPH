import type { MatchStatus } from '../types/api';
import { Badge } from './Badge';
import type { BadgeTone } from './Badge';

const STATUS: Record<MatchStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Waiting for an answer', tone: 'accent' },
  declined: { label: 'Declined', tone: 'neutral' },
  withdrawn: { label: 'Taken back', tone: 'neutral' },
  matched: { label: 'Matched', tone: 'success' },
  in_progress: { label: 'In progress', tone: 'brand' },
  awaiting_confirmation: { label: 'Awaiting confirmation', tone: 'accent' },
  completed: { label: 'Completed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'neutral' }
};

export function MatchBadge({ status }: { status: MatchStatus }) {
  return <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>;
}
