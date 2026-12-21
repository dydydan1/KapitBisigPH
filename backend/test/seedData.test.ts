import { describe, expect, it } from 'vitest';
import { OFFER_TYPE_VALUES, REQUEST_STATUS_VALUES } from '../src/models/listingValues';
import { SAMPLE_COMMUNITIES, SAMPLE_OFFERS, SAMPLE_REQUESTS } from '../scripts/seedData';

const CATEGORY_CODES = [
  'food-essentials',
  'clothing-household',
  'education',
  'skills-services',
  'volunteer-time',
  'disaster-recovery'
];

describe('development seed data', () => {
  it('uses known category codes, communities, statuses and types', () => {
    for (const request of SAMPLE_REQUESTS) {
      expect(CATEGORY_CODES).toContain(request.category);
      expect(request.community).toBeLessThan(SAMPLE_COMMUNITIES.length);
      expect(REQUEST_STATUS_VALUES).toContain(request.status);
    }
    for (const offer of SAMPLE_OFFERS) {
      expect(CATEGORY_CODES).toContain(offer.category);
      expect(offer.community).toBeLessThan(SAMPLE_COMMUNITIES.length);
      expect(OFFER_TYPE_VALUES).toContain(offer.type);
    }
  });

  it('fits the approved field lengths', () => {
    for (const row of [...SAMPLE_REQUESTS, ...SAMPLE_OFFERS]) {
      expect(row.title.length).toBeLessThanOrEqual(120);
      expect(row.description.length).toBeLessThanOrEqual(1000);
      expect(row.details.length).toBeLessThanOrEqual(500);
    }
    for (const request of SAMPLE_REQUESTS) {
      expect((request.quantity ?? '').length).toBeLessThanOrEqual(80);
    }
    for (const offer of SAMPLE_OFFERS) {
      expect(offer.availability.length).toBeLessThanOrEqual(120);
      expect((offer.quantityLimit ?? '').length).toBeLessThanOrEqual(80);
    }
    for (const community of SAMPLE_COMMUNITIES) {
      for (const value of Object.values(community)) {
        expect(value.length).toBeLessThanOrEqual(100);
      }
    }
  });

  it('contains no emails, phone numbers, links or street addresses', () => {
    const text = JSON.stringify([SAMPLE_COMMUNITIES, SAMPLE_REQUESTS, SAMPLE_OFFERS]);
    expect(text).not.toMatch(/@/);
    expect(text).not.toMatch(/\d{7,}/);
    expect(text).not.toMatch(/https?:|www\./i);
    expect(text).not.toMatch(/\b(street|st\.|avenue|ave\.|road|rd\.|blk|block|lot)\b/i);
  });
});
