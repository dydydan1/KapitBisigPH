// Shapes returned by the backend. Keep these in sync with the API.
import type { OfferType, RequestStatus } from './listings';

export interface HealthResponse {
  status: 'ok';
  service: string;
  uptimeSeconds: number;
  timestamp: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

// Ids are whole numbers sent as text. The category id is the database id and can
// differ between databases, so it is only ever read from the API, never hard-coded.
export interface ApiCategory {
  id: string;
  code: string;
  label: string;
}

export interface ApiCommunity {
  id: string;
  name: string;
  city: string;
  province: string;
}

interface ListingBase {
  id: string;
  title: string;
  description: string;
  details: string | null;
  createdAt: string;
  category: ApiCategory;
  community: ApiCommunity;
}

export interface RequestListing extends ListingBase {
  quantity: string | null;
  status: RequestStatus;
}

export interface OfferListing extends ListingBase {
  type: OfferType;
  availability: string;
  quantityLimit: string | null;
}

export interface PageInfo {
  page: number;
  pageSize: number;
  total: number;
}

export interface DataResponse<T> {
  data: T;
}

export interface ListResponse<T> {
  data: T[];
  page: PageInfo;
}

export interface Membership {
  communityId: string;
  communityName: string;
  role: 'member' | 'coordinator';
}

export interface SessionInfo {
  user: { email: string; displayName: string };
  memberships: Membership[];
  csrfToken: string;
}

export interface Invitation {
  id: string;
  email: string;
  status: 'pending' | 'used' | 'revoked' | 'expired';
  createdAt: string;
  expiresAt: string;
  usedAt: string | null;
  revokedAt: string | null;
}

export interface NewInvitation {
  id: string;
  email: string;
  code: string;
  expiresAt: string;
}

export type ListingKind = 'requests' | 'offers';
export type ReviewState = 'pending_review' | 'approved' | 'rejected';

// A request or offer as its owner or a coordinator sees it.
export interface MemberListing {
  id: string;
  communityId: string;
  communityName: string;
  categoryId: string;
  categoryName: string;
  title: string;
  description: string;
  details: string | null;
  quantity: string | null;
  status: string | null;
  offerType: string | null;
  availability: string | null;
  quantityLimit: string | null;
  reviewState: ReviewState;
  withdrawn: boolean;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewListing extends MemberListing {
  submittedBy: string | null;
  isOwn: boolean;
}

export type MatchStatus =
  | 'pending'
  | 'declined'
  | 'withdrawn'
  | 'matched'
  | 'in_progress'
  | 'awaiting_confirmation'
  | 'completed'
  | 'cancelled';

// An offer of help on a request, as either of the two people involved sees it.
export interface Match {
  id: string;
  side: 'requester' | 'helper';
  status: MatchStatus;
  available: boolean;
  communityName: string;
  requesterId: string;
  helperId: string;
  requesterName: string;
  helperName: string;
  request: { id: string; title: string; description: string; quantity: string | null };
  offer: { id: string; title: string; description: string; availability: string; quantityLimit: string | null };
  createdAt: string;
  decidedAt: string | null;
  startedAt: string | null;
  requesterConfirmedAt: string | null;
  helperConfirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelledBy: 'requester' | 'helper' | null;
}

export interface AppNotification {
  id: string;
  communityId: string;
  type: string;
  title: string;
  message: string;
  entityType: 'match' | 'request' | 'offer';
  entityId: string;
  createdAt: string;
  readAt: string | null;
}

export interface Dashboard {
  community: { id: string; name: string; city: string; province: string };
  counts: {
    members: number;
    coordinators: number;
    pendingRequests: number;
    pendingOffers: number;
    approvedRequests: number;
    approvedOffers: number;
    activeMatches: number;
    completedHandovers: number;
  };
  activity: { type: string; title: string | null; at: string }[];
}

export interface CommunityMember {
  id: string;
  displayName: string;
  role: 'member' | 'coordinator';
  status: 'active' | 'revoked';
  joinedAt: string;
  statusChangedAt: string | null;
}
