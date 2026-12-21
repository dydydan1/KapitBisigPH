// SAMPLE DATA FOR TESTS AND DEMONSTRATION ONLY.
// Everything here is invented and shaped like the API's responses, so tests can
// show the pages without a server. None of it is shown to visitors: the pages read
// real data from the API. Ids here are made up and are not database ids.

import type { ApiCommunity } from '../types/api';

export const SAMPLE_COMMUNITIES: readonly ApiCommunity[] = [
  { id: '1', name: 'Sample Barangay A', city: 'Sample City', province: 'Sample Province' },
  { id: '2', name: 'Sample Barangay B', city: 'Sample City', province: 'Sample Province' },
  { id: '3', name: 'Sample Barangay C', city: 'Sample City', province: 'Sample Province' }
];
