import { describe, expect, it } from 'vitest';
import { SAMPLE_CATEGORIES } from './sampleCategories';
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

  it('carries no review state, because the API never returns it', () => {
    expect(allText).not.toMatch(/review|pending|rejected/i);
  });
});

describe('sample data integrity', () => {
  it('points every listing at a known community and category', () => {
    for (const listing of [...SAMPLE_REQUESTS, ...SAMPLE_OFFERS]) {
      expect(SAMPLE_COMMUNITIES).toContainEqual(listing.community);
      expect(SAMPLE_CATEGORIES).toContainEqual(listing.category);
    }
  });

  it('uses unique ids within requests and within offers', () => {
    for (const list of [SAMPLE_REQUESTS, SAMPLE_OFFERS]) {
      const ids = list.map((listing) => listing.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
