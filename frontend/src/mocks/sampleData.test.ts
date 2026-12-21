import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../types/listings';
import { SAMPLE_COMMUNITIES } from './sampleCommunities';
import { SAMPLE_OFFERS } from './sampleOffers';
import { SAMPLE_REQUESTS } from './sampleRequests';

const allText = JSON.stringify([SAMPLE_COMMUNITIES, SAMPLE_REQUESTS, SAMPLE_OFFERS]);

describe('sample data safety', () => {
  it('contains no email addresses, phone numbers or links', () => {
    expect(allText).not.toMatch(/@/);
    expect(allText).not.toMatch(/\d{7,}/);
    expect(allText).not.toMatch(/https?:|www\./i);
  });

  it('contains no street addresses', () => {
    expect(allText).not.toMatch(/\b(street|st\.|avenue|ave\.|road|rd\.|blk|block|lot)\b/i);
  });
});

describe('sample data integrity', () => {
  it('points every listing at a known community and category', () => {
    const communityIds = SAMPLE_COMMUNITIES.map((community) => community.id);
    const categoryIds: string[] = CATEGORIES.map((category) => category.id);
    for (const listing of [...SAMPLE_REQUESTS, ...SAMPLE_OFFERS]) {
      expect(communityIds).toContain(listing.communityId);
      expect(categoryIds).toContain(listing.categoryId);
    }
  });

  it('uses unique ids', () => {
    const ids = [...SAMPLE_REQUESTS, ...SAMPLE_OFFERS].map((listing) => listing.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
