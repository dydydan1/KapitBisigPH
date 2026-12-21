import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchCategories,
  fetchOffer,
  fetchOffers,
  fetchRequest,
  fetchRequests
} from './listingsService';

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch(body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => body });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('listings service', () => {
  it('asks for requests with only the filters that are set', async () => {
    const fetchMock = stubFetch({ data: [], page: { page: 2, pageSize: 12, total: 0 } });
    await fetchRequests({ query: ' rice ', categoryId: '4', communityId: 'all', kind: 'matched', page: 2 });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v1/requests?q=rice&category=4&status=matched&page=2');
  });

  it('uses "type" for offers and leaves out empty values', async () => {
    const fetchMock = stubFetch({ data: [], page: { page: 1, pageSize: 12, total: 0 } });
    await fetchOffers({ query: '', categoryId: 'all', kind: 'goods', page: 1, pageSize: 6 });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v1/offers?type=goods&page=1&pageSize=6');
  });

  it('encodes special characters in the search text', async () => {
    const fetchMock = stubFetch({ data: [], page: { page: 1, pageSize: 12, total: 0 } });
    await fetchRequests({ query: '50% & more', page: 1 });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v1/requests?q=50%25+%26+more&page=1');
  });

  it('unwraps single items and the category list', async () => {
    stubFetch({ data: { id: '5' } });
    await expect(fetchRequest('5')).resolves.toEqual({ id: '5' });
    stubFetch({ data: { id: '6' } });
    await expect(fetchOffer('6')).resolves.toEqual({ id: '6' });
    stubFetch({ data: [{ id: '1', code: 'education', label: 'Education' }] });
    await expect(fetchCategories()).resolves.toEqual([{ id: '1', code: 'education', label: 'Education' }]);
  });

  it('encodes an id taken from the address bar', async () => {
    const fetchMock = stubFetch({ data: {} });
    await fetchRequest('../health');
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v1/requests/..%2Fhealth');
  });
});
