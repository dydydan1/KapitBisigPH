import type { MemberListing } from '../types/api';
import { Badge } from './Badge';

// The review state in words. A withdrawn listing says only that.
export function ReviewBadge({ listing }: { listing: Pick<MemberListing, 'reviewState' | 'withdrawn'> }) {
  if (listing.withdrawn) return <Badge tone="neutral">Withdrawn</Badge>;
  if (listing.reviewState === 'approved') return <Badge tone="success">Approved and public</Badge>;
  if (listing.reviewState === 'rejected') return <Badge tone="neutral">Rejected</Badge>;
  return <Badge tone="accent">Waiting for review</Badge>;
}
