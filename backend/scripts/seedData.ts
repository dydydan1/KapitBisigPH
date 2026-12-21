// SAMPLE DATA FOR DEVELOPMENT ONLY. Everything here is invented: no real people,
// contact details or street addresses. The seed refuses to run anywhere except the
// local kapitbisigph_dev database, because every row below is set to approved.
// Categories come from a migration and are referred to by their stable code.

export const SAMPLE_COMMUNITIES = [
  { name: 'Sample Barangay A', city: 'Sample City', province: 'Sample Province' },
  { name: 'Sample Barangay B', city: 'Sample City', province: 'Sample Province' },
  { name: 'Sample Barangay C', city: 'Sample City', province: 'Sample Province' }
] as const;

// community is the position in SAMPLE_COMMUNITIES.
export const SAMPLE_REQUESTS = [
  {
    title: 'Rice and canned goods for a family of five',
    description:
      'A family in our community is short on food this week after a reduction in work hours. Rice, canned goods and cooking oil would help.',
    category: 'food-essentials',
    quantity: 'About 10 kg of rice and 10 cans',
    community: 0,
    status: 'published',
    details: 'Packaged, unexpired items only. Household of five, including two children.'
  },
  {
    title: 'School supplies for two grade-school students',
    description: 'Two students need notebooks, pencils and a school bag before the next school term.',
    category: 'education',
    quantity: '2 sets',
    community: 1,
    status: 'matched',
    details: 'Used items in good condition are welcome. Grade 3 and Grade 5 level.'
  },
  {
    title: 'Help repairing a leaking roof section',
    description:
      'A senior resident needs help patching a small leak before the rainy season. Materials are available; skilled hands are needed.',
    category: 'skills-services',
    quantity: null,
    community: 0,
    status: 'in-progress',
    details: 'About half a day of work. Basic roofing or carpentry experience helps.'
  },
  {
    title: 'Blankets and clothes after minor flooding',
    description:
      'Several households lost bedding and clothes to minor flooding. Clean blankets and basic clothing for adults and children are needed.',
    category: 'disaster-recovery',
    quantity: 'About 12 blankets',
    community: 2,
    status: 'published',
    details: 'Clean items only. This is a non-emergency request. It is not a rescue or dispatch request.'
  },
  {
    title: 'Volunteers to pack relief goods',
    description:
      'The barangay is packing food packs for distribution this weekend and needs extra hands for sorting and packing.',
    category: 'volunteer-time',
    quantity: '6 volunteers',
    community: 1,
    status: 'published',
    details: 'About three hours. Group activity, coordinated by the community.'
  },
  {
    title: 'Household items for a new home',
    description:
      'A family moving into a small rental needs basic household items such as pots, plates and a sleeping mat.',
    category: 'clothing-household',
    quantity: null,
    community: 2,
    status: 'completed',
    details: 'Condition should be described by the giver. Request is closed. Shown for reference.'
  }
] as const;

export const SAMPLE_OFFERS = [
  {
    title: 'Groceries from a community pantry drive',
    description:
      'A neighborhood group has extra rice, noodles and canned goods collected from a recent drive.',
    type: 'goods',
    category: 'food-essentials',
    community: 0,
    availability: 'Available this month',
    quantityLimit: 'Up to 8 household packs',
    details: 'Packaged, unexpired items only.'
  },
  {
    title: 'Free tutoring in math and reading',
    description: 'A retired teacher offers weekly tutoring for grade-school students, in small groups.',
    type: 'skills',
    category: 'education',
    community: 1,
    availability: 'Weekday afternoons',
    quantityLimit: 'Up to 6 students',
    details: 'Group sessions in a public community space.'
  },
  {
    title: 'Basic home repairs',
    description:
      'A volunteer with carpentry experience can help with small repairs such as doors, shelves and minor roof patches.',
    type: 'services',
    category: 'skills-services',
    community: 0,
    availability: 'Weekends',
    quantityLimit: null,
    details: 'Materials are not included. Scope is agreed before any work starts.'
  },
  {
    title: 'Weekend help with packing and sorting',
    description:
      'A youth group can give a few hours on weekends to pack goods or help with community clean-ups.',
    type: 'volunteer-time',
    category: 'volunteer-time',
    community: 2,
    availability: 'Saturday mornings',
    quantityLimit: 'Up to 10 volunteers',
    details: 'Group activity.'
  },
  {
    title: "Clean blankets and children's clothes",
    description: 'A household is giving away clean blankets and clothes for children aged 4 to 10.',
    type: 'goods',
    category: 'clothing-household',
    community: 2,
    availability: 'Available this week',
    quantityLimit: 'About 10 blankets',
    details: 'Items are washed and in good condition.'
  },
  {
    title: 'Design help for flyers and posters',
    description:
      'A volunteer designer can prepare simple flyers or posters for community events and drives.',
    type: 'skills',
    category: 'skills-services',
    community: 1,
    availability: 'Evenings, by arrangement',
    quantityLimit: null,
    details: 'Digital files only.'
  }
] as const;
