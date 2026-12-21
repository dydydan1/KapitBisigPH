// SAMPLE DATA FOR DEVELOPMENT AND DEMONSTRATION ONLY.
// These offers are invented. They contain no real people, contact details or
// street addresses. Do not replace them with real records.

import type { AssistanceOffer } from '../types/listings';

export const SAMPLE_OFFERS: readonly AssistanceOffer[] = [
  {
    id: 'off-001',
    title: 'Groceries from a community pantry drive',
    description:
      'A neighborhood group has extra rice, noodles and canned goods collected from a recent drive.',
    type: 'goods',
    categoryId: 'food-essentials',
    communityId: 'sample-barangay-a',
    availability: 'Available this month',
    quantityLimit: 'Up to 8 household packs',
    details: ['Packaged, unexpired items only']
  },
  {
    id: 'off-002',
    title: 'Free tutoring in math and reading',
    description:
      'A retired teacher offers weekly tutoring for grade-school students, in small groups.',
    type: 'skills',
    categoryId: 'education',
    communityId: 'sample-barangay-b',
    availability: 'Weekday afternoons',
    quantityLimit: 'Up to 6 students',
    details: ['Group sessions in a public community space']
  },
  {
    id: 'off-003',
    title: 'Basic home repairs',
    description:
      'A volunteer with carpentry experience can help with small repairs such as doors, shelves and minor roof patches.',
    type: 'services',
    categoryId: 'skills-services',
    communityId: 'sample-barangay-a',
    availability: 'Weekends',
    details: ['Materials are not included', 'Scope is agreed before any work starts']
  },
  {
    id: 'off-004',
    title: 'Weekend help with packing and sorting',
    description:
      'A youth group can give a few hours on weekends to pack goods or help with community clean-ups.',
    type: 'volunteer-time',
    categoryId: 'volunteer-time',
    communityId: 'sample-barangay-c',
    availability: 'Saturday mornings',
    quantityLimit: 'Up to 10 volunteers',
    details: ['Group activity']
  },
  {
    id: 'off-005',
    title: 'Clean blankets and children\'s clothes',
    description:
      'A household is giving away clean blankets and clothes for children aged 4 to 10.',
    type: 'goods',
    categoryId: 'clothing-household',
    communityId: 'sample-barangay-c',
    availability: 'Available this week',
    quantityLimit: 'About 10 blankets',
    details: ['Items are washed and in good condition']
  },
  {
    id: 'off-006',
    title: 'Design help for flyers and posters',
    description:
      'A volunteer designer can prepare simple flyers or posters for community events and drives.',
    type: 'skills',
    categoryId: 'skills-services',
    communityId: 'sample-barangay-b',
    availability: 'Evenings, by arrangement',
    details: ['Digital files only']
  }
];
