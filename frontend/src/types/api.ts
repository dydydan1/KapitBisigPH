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
