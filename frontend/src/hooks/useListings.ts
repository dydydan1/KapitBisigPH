import {
  fetchCategories,
  fetchCommunities,
  fetchOffer,
  fetchOffers,
  fetchRequest,
  fetchRequests
} from '../services/listingsService';
import type { ListQuery } from '../services/listingsService';
import { useApiResource } from './useApiResource';

export const useCategories = () => useApiResource(fetchCategories, 'categories');

export const useCommunities = () => useApiResource(fetchCommunities, 'communities');

export const useRequests = (query: ListQuery) =>
  useApiResource((signal) => fetchRequests(query, signal), `requests:${JSON.stringify(query)}`);

export const useRequest = (id: string) =>
  useApiResource((signal) => fetchRequest(id, signal), `request:${id}`);

export const useOffers = (query: ListQuery) =>
  useApiResource((signal) => fetchOffers(query, signal), `offers:${JSON.stringify(query)}`);

export const useOffer = (id: string) =>
  useApiResource((signal) => fetchOffer(id, signal), `offer:${id}`);
