// SAMPLE DATA FOR TESTS AND DEMONSTRATION ONLY.
// Everything here is invented and shaped like the API's responses, so tests can
// show the pages without a server. None of it is shown to visitors: the pages read
// real data from the API. Ids here are made up and are not database ids.

import type { OfferListing } from '../types/api';
import { SAMPLE_CATEGORIES } from './sampleCategories';
import { SAMPLE_COMMUNITIES } from './sampleCommunities';

export const SAMPLE_OFFERS: readonly OfferListing[] = [
  {
    id: '1',
    title: 'Groceries from a community pantry drive',
    description:
      'A neighborhood group has extra rice, noodles and canned goods collected from a recent drive.',
    details: 'Packaged, unexpired items only.',
    createdAt: '2026-01-06T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[0]!,
    community: SAMPLE_COMMUNITIES[0]!,
    type: 'goods',
    availability: 'Available this month',
    quantityLimit: 'Up to 8 household packs'
  },
  {
    id: '2',
    title: 'Free tutoring in math and reading',
    description:
      'A retired teacher offers weekly tutoring for grade-school students, in small groups.',
    details: 'Group sessions in a public community space.',
    createdAt: '2026-01-05T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[2]!,
    community: SAMPLE_COMMUNITIES[1]!,
    type: 'skills',
    availability: 'Weekday afternoons',
    quantityLimit: 'Up to 6 students'
  },
  {
    id: '3',
    title: 'Basic home repairs',
    description:
      'A volunteer with carpentry experience can help with small repairs such as doors, shelves and minor roof patches.',
    details: 'Materials are not included. Scope is agreed before any work starts.',
    createdAt: '2026-01-04T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[3]!,
    community: SAMPLE_COMMUNITIES[0]!,
    type: 'services',
    availability: 'Weekends',
    quantityLimit: null
  },
  {
    id: '4',
    title: 'Weekend help with packing and sorting',
    description:
      'A youth group can give a few hours on weekends to pack goods or help with community clean-ups.',
    details: 'Group activity.',
    createdAt: '2026-01-03T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[4]!,
    community: SAMPLE_COMMUNITIES[2]!,
    type: 'volunteer-time',
    availability: 'Saturday mornings',
    quantityLimit: 'Up to 10 volunteers'
  },
  {
    id: '5',
    title: 'Clean blankets and children\'s clothes',
    description:
      'A household is giving away clean blankets and clothes for children aged 4 to 10.',
    details: 'Items are washed and in good condition.',
    createdAt: '2026-01-02T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[1]!,
    community: SAMPLE_COMMUNITIES[2]!,
    type: 'goods',
    availability: 'Available this week',
    quantityLimit: 'About 10 blankets'
  },
  {
    id: '6',
    title: 'Design help for flyers and posters',
    description:
      'A volunteer designer can prepare simple flyers or posters for community events and drives.',
    details: 'Digital files only.',
    createdAt: '2026-01-01T08:00:00.000Z',
    category: SAMPLE_CATEGORIES[3]!,
    community: SAMPLE_COMMUNITIES[1]!,
    type: 'skills',
    availability: 'Evenings, by arrangement',
    quantityLimit: null
  }
];
