// Fixed lists the pages use for labels and filters. Categories and communities are
// not here: they come from the API at run time, so no database id is hard-coded.

// Plan Appendix B, "Example Request Status Lifecycle", limited to the statuses
// that make sense on a public browsing page. The lifecycle itself is not yet approved
// (plan section 16, item 7), so treat this list as provisional. The ids match the
// values the API accepts and returns.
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

export function labelFor<T extends { id: string; label: string }>(
  items: readonly T[],
  id: string
): string {
  return items.find((item) => item.id === id)?.label ?? id;
}
