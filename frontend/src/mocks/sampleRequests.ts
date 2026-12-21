// SAMPLE DATA FOR TESTS AND DEMONSTRATION ONLY.
// Everything here is invented and shaped like the API's responses, so tests can
// show the pages without a server. None of it is shown to visitors: the pages read
// real data from the API. Ids here are made up and are not database ids.

import type { RequestListing } from '../types/api';
import { SAMPLE_CATEGORIES } from './sampleCategories';
import { SAMPLE_COMMUNITIES } from './sampleCommunities';

export const SAMPLE_REQUESTS: readonly RequestListing[] = [
  {
    id: '1',
    title: 'Rice and canned goods for a family of five',
    description:
      'A family in our community is short on food this week after a reduction in work hours. Rice, canned goods and cooking oil would help.',
    details: 'Packaged, unexpired items only. Household of five, including two children.',
    createdAt: '2026-01-06T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[0]!,
    community: SAMPLE_COMMUNITIES[0]!,
    quantity: 'About 10 kg of rice and 10 cans',
    status: 'published'
  },
  {
    id: '2',
    title: 'School supplies for two grade-school students',
    description:
      'Two students need notebooks, pencils and a school bag before the next school term.',
    details: 'Used items in good condition are welcome. Grade 3 and Grade 5 level.',
    createdAt: '2026-01-05T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[2]!,
    community: SAMPLE_COMMUNITIES[1]!,
    quantity: '2 sets',
    status: 'matched'
  },
  {
    id: '3',
    title: 'Help repairing a leaking roof section',
    description:
      'A senior resident needs help patching a small leak before the rainy season. Materials are available; skilled hands are needed.',
    details: 'About half a day of work. Basic roofing or carpentry experience helps.',
    createdAt: '2026-01-04T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[3]!,
    community: SAMPLE_COMMUNITIES[0]!,
    quantity: null,
    status: 'in-progress'
  },
  {
    id: '4',
    title: 'Blankets and clothes after minor flooding',
    description:
      'Several households lost bedding and clothes to minor flooding. Clean blankets and basic clothing for adults and children are needed.',
    details: 'Clean items only. This is a non-emergency request. It is not a rescue or dispatch request.',
    createdAt: '2026-01-03T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[5]!,
    community: SAMPLE_COMMUNITIES[2]!,
    quantity: 'About 12 blankets',
    status: 'published'
  },
  {
    id: '5',
    title: 'Volunteers to pack relief goods',
    description:
      'The barangay is packing food packs for distribution this weekend and needs extra hands for sorting and packing.',
    details: 'About three hours. Group activity, coordinated by the community.',
    createdAt: '2026-01-02T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[4]!,
    community: SAMPLE_COMMUNITIES[1]!,
    quantity: '6 volunteers',
    status: 'published'
  },
  {
    id: '6',
    title: 'Household items for a new home',
    description:
      'A family moving into a small rental needs basic household items such as pots, plates and a sleeping mat.',
    details: 'Condition should be described by the giver. Request is closed. Shown for reference.',
    createdAt: '2026-01-01T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[1]!,
    community: SAMPLE_COMMUNITIES[2]!,
    quantity: null,
    status: 'completed'
  }
];
