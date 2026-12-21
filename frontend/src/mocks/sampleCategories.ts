// SAMPLE DATA FOR TESTS AND DEMONSTRATION ONLY.
// Everything here is invented and shaped like the API's responses, so tests can
// show the pages without a server. None of it is shown to visitors: the pages read
// real data from the API. Ids here are made up and are not database ids.

import type { ApiCategory } from '../types/api';

export const SAMPLE_CATEGORIES: readonly ApiCategory[] = [
  { id: '1', code: 'food-essentials', label: 'Food and Essentials' },
  { id: '2', code: 'clothing-household', label: 'Clothing and Household Items' },
  { id: '3', code: 'education', label: 'Education' },
  { id: '4', code: 'skills-services', label: 'Skills and Services' },
  { id: '5', code: 'volunteer-time', label: 'Volunteer Time' },
  { id: '6', code: 'disaster-recovery', label: 'Disaster Recovery Support' }
];
