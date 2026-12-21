import type {
  AssistanceOffer,
  AssistanceRequest,
  CategoryId,
  OfferType,
  RequestStatus
} from '../types/listings';

// 'all' means "do not filter on this field".
export interface RequestFilters {
  query: string;
  categoryId: CategoryId | 'all';
  communityId: string | 'all';
  status: RequestStatus | 'all';
}

export interface OfferFilters {
  query: string;
  categoryId: CategoryId | 'all';
  communityId: string | 'all';
  type: OfferType | 'all';
}

export const DEFAULT_REQUEST_FILTERS: RequestFilters = {
  query: '',
  categoryId: 'all',
  communityId: 'all',
  status: 'all'
};

export const DEFAULT_OFFER_FILTERS: OfferFilters = {
  query: '',
  categoryId: 'all',
  communityId: 'all',
  type: 'all'
};

// Case-insensitive text match against the title and description.
function matchesQuery(query: string, ...texts: string[]): boolean {
  const needle = query.trim().toLowerCase();
  return needle === '' || texts.some((text) => text.toLowerCase().includes(needle));
}

export function filterRequests(
  requests: readonly AssistanceRequest[],
  filters: RequestFilters
): AssistanceRequest[] {
  return requests.filter(
    (request) =>
      matchesQuery(filters.query, request.title, request.description) &&
      (filters.categoryId === 'all' || request.categoryId === filters.categoryId) &&
      (filters.communityId === 'all' || request.communityId === filters.communityId) &&
      (filters.status === 'all' || request.status === filters.status)
  );
}

export function filterOffers(
  offers: readonly AssistanceOffer[],
  filters: OfferFilters
): AssistanceOffer[] {
  return offers.filter(
    (offer) =>
      matchesQuery(filters.query, offer.title, offer.description) &&
      (filters.categoryId === 'all' || offer.categoryId === filters.categoryId) &&
      (filters.communityId === 'all' || offer.communityId === filters.communityId) &&
      (filters.type === 'all' || offer.type === filters.type)
  );
}
