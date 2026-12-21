import type {
  ApiCategory,
  ApiCommunity,
  DataResponse,
  ListResponse,
  OfferListing,
  RequestListing
} from '../types/api';
import { getJson } from './apiClient';

// What a discovery page asks for. 'all' or an empty string means "do not filter".
export interface ListQuery {
  query?: string;
  categoryId?: string;
  communityId?: string;
  // Request status, or offer type.
  kind?: string;
  page: number;
  pageSize?: number;
}

function toSearch(listQuery: ListQuery, kindParam: 'status' | 'type'): string {
  const params = new URLSearchParams();
  const set = (name: string, value: string | undefined) => {
    if (value && value !== 'all') {
      params.set(name, value);
    }
  };
  set('q', listQuery.query?.trim());
  set('category', listQuery.categoryId);
  set('community', listQuery.communityId);
  set(kindParam, listQuery.kind);
  params.set('page', String(listQuery.page));
  if (listQuery.pageSize) {
    params.set('pageSize', String(listQuery.pageSize));
  }
  return params.toString();
}

export async function fetchCategories(signal?: AbortSignal): Promise<ApiCategory[]> {
  return (await getJson<DataResponse<ApiCategory[]>>('/categories', signal)).data;
}

export async function fetchCommunities(signal?: AbortSignal): Promise<ApiCommunity[]> {
  return (await getJson<DataResponse<ApiCommunity[]>>('/communities', signal)).data;
}

export function fetchRequests(listQuery: ListQuery, signal?: AbortSignal) {
  return getJson<ListResponse<RequestListing>>(`/requests?${toSearch(listQuery, 'status')}`, signal);
}

export async function fetchRequest(id: string, signal?: AbortSignal): Promise<RequestListing> {
  return (await getJson<DataResponse<RequestListing>>(`/requests/${encodeURIComponent(id)}`, signal)).data;
}

export function fetchOffers(listQuery: ListQuery, signal?: AbortSignal) {
  return getJson<ListResponse<OfferListing>>(`/offers?${toSearch(listQuery, 'type')}`, signal);
}

export async function fetchOffer(id: string, signal?: AbortSignal): Promise<OfferListing> {
  return (await getJson<DataResponse<OfferListing>>(`/offers/${encodeURIComponent(id)}`, signal)).data;
}
