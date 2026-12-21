import { REQUEST_STATUSES, labelFor } from '../types/listings';
import type { RequestStatus } from '../types/listings';
import { Badge } from './Badge';
import type { BadgeTone } from './Badge';

const STATUS_TONES: Record<RequestStatus, BadgeTone> = {
  published: 'brand',
  matched: 'success',
  'in-progress': 'accent',
  completed: 'neutral'
};

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{labelFor(REQUEST_STATUSES, status)}</Badge>;
}
