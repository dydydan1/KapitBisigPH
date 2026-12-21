// Shapes used by the discovery pages.
//
// These types describe what the pages need to DISPLAY. They are not an API
// contract and not a database schema: the real shapes are still undecided
// (plan section 16, "Finalize the database ERD, API contract, and UI wireframes").

// Plan Appendix A, "Example Assistance Categories". The plan lists these as
// examples; which categories are allowed in the first release is still an open
// owner decision (plan section 16, item 4).
export const CATEGORIES = [
  { id: 'food-essentials', label: 'Food and Essentials' },
  { id: 'clothing-household', label: 'Clothing and Household Items' },
  { id: 'education', label: 'Education' },
  { id: 'skills-services', label: 'Skills and Services' },
  { id: 'volunteer-time', label: 'Volunteer Time' },
  { id: 'disaster-recovery', label: 'Disaster Recovery Support' }
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

// Plan Appendix B, "Example Request Status Lifecycle", limited to the statuses
// that make sense on a public browsing page. Draft, Pending Review, Cancelled
// and Rejected are not shown here. The lifecycle itself is not yet approved
// (plan section 16, item 7), so treat this list as provisional.
export const REQUEST_STATUSES = [
  { id: 'published', label: 'Published' },
  { id: 'matched', label: 'Matched' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'completed', label: 'Completed' }
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number]['id'];

// Plan section 7, "Assistance Offers": goods, skills, services, or volunteer time.
export const OFFER_TYPES = [
  { id: 'goods', label: 'Goods' },
  { id: 'skills', label: 'Skills' },
  { id: 'services', label: 'Services' },
  { id: 'volunteer-time', label: 'Volunteer time' }
] as const;

export type OfferType = (typeof OFFER_TYPES)[number]['id'];

export interface Community {
  id: string;
  name: string;
  city: string;
}

export interface AssistanceRequest {
  id: string;
  title: string;
  description: string;
  categoryId: CategoryId;
  quantity?: string;
  communityId: string;
  status: RequestStatus;
  details: readonly string[];
}

export interface AssistanceOffer {
  id: string;
  title: string;
  description: string;
  type: OfferType;
  categoryId: CategoryId;
  communityId: string;
  availability: string;
  quantityLimit?: string;
  details: readonly string[];
}

export function labelFor<T extends { id: string; label: string }>(
  items: readonly T[],
  id: string
): string {
  return items.find((item) => item.id === id)?.label ?? id;
}
