import { describe, expect, it } from 'vitest';
import { SAMPLE_OFFERS } from '../mocks/sampleOffers';
import { SAMPLE_REQUESTS } from '../mocks/sampleRequests';
import {
  DEFAULT_OFFER_FILTERS,
  DEFAULT_REQUEST_FILTERS,
  filterOffers,
  filterRequests
} from './filterListings';

describe('filterRequests', () => {
  it('returns everything with the default filters', () => {
    expect(filterRequests(SAMPLE_REQUESTS, DEFAULT_REQUEST_FILTERS)).toHaveLength(
      SAMPLE_REQUESTS.length
    );
  });

  it('searches title and description without regard to case', () => {
    const result = filterRequests(SAMPLE_REQUESTS, { ...DEFAULT_REQUEST_FILTERS, query: '  RICE ' });
    expect(result.map((request) => request.id)).toEqual(['req-001']);
  });

  it('combines category, community and status filters', () => {
    const result = filterRequests(SAMPLE_REQUESTS, {
      ...DEFAULT_REQUEST_FILTERS,
      categoryId: 'skills-services',
      communityId: 'sample-barangay-a',
      status: 'in-progress'
    });
    expect(result.map((request) => request.id)).toEqual(['req-003']);
  });

  it('returns an empty list when nothing matches', () => {
    expect(
      filterRequests(SAMPLE_REQUESTS, { ...DEFAULT_REQUEST_FILTERS, query: 'no such thing' })
    ).toEqual([]);
  });
});

describe('filterOffers', () => {
  it('filters by offer type', () => {
    const result = filterOffers(SAMPLE_OFFERS, { ...DEFAULT_OFFER_FILTERS, type: 'goods' });
    expect(result.every((offer) => offer.type === 'goods')).toBe(true);
    expect(result).toHaveLength(2);
  });

  it('filters by community and search text together', () => {
    const result = filterOffers(SAMPLE_OFFERS, {
      ...DEFAULT_OFFER_FILTERS,
      communityId: 'sample-barangay-b',
      query: 'tutoring'
    });
    expect(result.map((offer) => offer.id)).toEqual(['off-002']);
  });
});
