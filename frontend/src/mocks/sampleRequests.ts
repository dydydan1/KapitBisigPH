// SAMPLE DATA FOR DEVELOPMENT AND DEMONSTRATION ONLY.
// These requests are invented. They contain no real people, contact details
// or street addresses. Do not replace them with real records; real data will
// come from the backend once it exists.

import type { AssistanceRequest } from '../types/listings';

export const SAMPLE_REQUESTS: readonly AssistanceRequest[] = [
  {
    id: 'req-001',
    title: 'Rice and canned goods for a family of five',
    description:
      'A family in our community is short on food this week after a reduction in work hours. Rice, canned goods and cooking oil would help.',
    categoryId: 'food-essentials',
    quantity: 'About 10 kg of rice and 10 cans',
    communityId: 'sample-barangay-a',
    status: 'published',
    details: ['Packaged, unexpired items only', 'Household of five, including two children']
  },
  {
    id: 'req-002',
    title: 'School supplies for two grade-school students',
    description:
      'Two students need notebooks, pencils and a school bag before the next school term.',
    categoryId: 'education',
    quantity: '2 sets',
    communityId: 'sample-barangay-b',
    status: 'matched',
    details: ['Used items in good condition are welcome', 'Grade 3 and Grade 5 level']
  },
  {
    id: 'req-003',
    title: 'Help repairing a leaking roof section',
    description:
      'A senior resident needs help patching a small leak before the rainy season. Materials are available; skilled hands are needed.',
    categoryId: 'skills-services',
    communityId: 'sample-barangay-a',
    status: 'in-progress',
    details: ['About half a day of work', 'Basic roofing or carpentry experience helps']
  },
  {
    id: 'req-004',
    title: 'Blankets and clothes after minor flooding',
    description:
      'Several households lost bedding and clothes to minor flooding. Clean blankets and basic clothing for adults and children are needed.',
    categoryId: 'disaster-recovery',
    quantity: 'About 12 blankets',
    communityId: 'sample-barangay-c',
    status: 'published',
    details: [
      'Clean items only',
      'This is a non-emergency request. It is not a rescue or dispatch request.'
    ]
  },
  {
    id: 'req-005',
    title: 'Volunteers to pack relief goods',
    description:
      'The barangay is packing food packs for distribution this weekend and needs extra hands for sorting and packing.',
    categoryId: 'volunteer-time',
    quantity: '6 volunteers',
    communityId: 'sample-barangay-b',
    status: 'published',
    details: ['About three hours', 'Group activity, coordinated by the community']
  },
  {
    id: 'req-006',
    title: 'Household items for a new home',
    description:
      'A family moving into a small rental needs basic household items such as pots, plates and a sleeping mat.',
    categoryId: 'clothing-household',
    communityId: 'sample-barangay-c',
    status: 'completed',
    details: ['Condition should be described by the giver', 'Request is closed. Shown for reference.']
  }
];
