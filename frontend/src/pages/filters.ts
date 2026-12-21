import type { ApiCategory, ApiCommunity } from '../types/api';
import type { AsyncState } from '../hooks/useApiResource';

// What the visitor has chosen on a discovery page. 'all' means "do not filter".
// `kind` is the request status on the requests page and the offer type on the offers page.
export interface DiscoveryFilters {
  query: string;
  categoryId: string;
  communityId: string;
  kind: string;
}

export const DEFAULT_FILTERS: DiscoveryFilters = {
  query: '',
  categoryId: 'all',
  communityId: 'all',
  kind: 'all'
};

export function categoryOptions(state: AsyncState<ApiCategory[]>): { id: string; label: string }[] {
  return state.phase === 'ready'
    ? state.data.map((category) => ({ id: category.id, label: category.label }))
    : [];
}

export function communityOptions(state: AsyncState<ApiCommunity[]>): { id: string; label: string }[] {
  return state.phase === 'ready'
    ? state.data.map((community) => ({ id: community.id, label: community.name }))
    : [];
}
