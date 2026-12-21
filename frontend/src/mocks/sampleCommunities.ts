// SAMPLE DATA FOR DEVELOPMENT AND DEMONSTRATION ONLY.
// Every community here is invented. None is a real barangay. The pilot barangay
// has not been selected (plan section 16, item 2).

import type { Community } from '../types/listings';

export const SAMPLE_COMMUNITIES: readonly Community[] = [
  { id: 'sample-barangay-a', name: 'Sample Barangay A', city: 'Sample City' },
  { id: 'sample-barangay-b', name: 'Sample Barangay B', city: 'Sample City' },
  { id: 'sample-barangay-c', name: 'Sample Barangay C', city: 'Sample City' }
];

// The same communities in the { id, label } shape the filter dropdowns expect.
export const SAMPLE_COMMUNITY_OPTIONS = SAMPLE_COMMUNITIES.map((community) => ({
  id: community.id,
  label: community.name
}));
