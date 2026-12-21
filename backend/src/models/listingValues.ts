// Allowed values for the provisional request statuses and the offer types.
// A new status is added by a migration plus a change here.

export const REQUEST_STATUS_VALUES = ['published', 'matched', 'in-progress', 'completed'] as const;
export type RequestStatus = (typeof REQUEST_STATUS_VALUES)[number];

export const OFFER_TYPE_VALUES = ['goods', 'skills', 'services', 'volunteer-time'] as const;
export type OfferType = (typeof OFFER_TYPE_VALUES)[number];
