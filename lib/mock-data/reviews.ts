import type { Review } from '@/lib/types'

export const reviews: Review[] = [
  {
    id: 'r-001',
    productId: 'p-001',
    author: 'Ahmed Raza',
    city: 'Lahore',
    rating: 5,
    title: 'Exactly the fit I wanted',
    body: 'Ordered the navy kurta in L and it fits properly across the shoulders, which is rare for me online. Stitching is neat and the cotton is genuinely breathable in this heat.',
    createdAt: '2026-08-14T00:00:00.000Z',
  },
  {
    id: 'r-002',
    productId: 'p-005',
    author: 'Fatima Sheikh',
    city: 'Karachi',
    rating: 5,
    title: 'Print is even better in person',
    body: 'The lawn quality is proper — not the thin stuff you get at this price elsewhere. Dupatta colour matched the shirt exactly. Delivered to Gulshan in four days.',
    createdAt: '2026-08-10T00:00:00.000Z',
  },
  {
    id: 'r-003',
    productId: 'p-013',
    author: 'Bilal Khan',
    city: 'Peshawar',
    rating: 5,
    title: 'Proper Peshawari, not a copy',
    body: 'You can tell these are hand stitched. Sole is solid and the leather has already started softening after a week. Worth every rupee.',
    createdAt: '2026-08-02T00:00:00.000Z',
  },
  {
    id: 'r-004',
    productId: 'p-014',
    author: 'Ayesha Malik',
    city: 'Islamabad',
    rating: 4,
    title: 'Comfortable through a full mehndi',
    body: 'Wore these all evening and my feet were fine. Zari work is delicate and neat. Took a half size up as suggested on the page and that was the right call.',
    createdAt: '2026-07-27T00:00:00.000Z',
  },
  {
    id: 'r-005',
    productId: 'p-018',
    author: 'Hina Baloch',
    city: 'Multan',
    rating: 5,
    title: 'Cash on delivery made it easy',
    body: 'First time ordering a bag online and paying at the door took the worry out of it. The leather smells and feels real, and it holds my laptop charger and diary without bulging.',
    createdAt: '2026-07-21T00:00:00.000Z',
  },
  {
    id: 'r-006',
    productId: 'p-009',
    author: 'Usman Tariq',
    city: 'Faisalabad',
    rating: 4,
    title: 'Good Eid buy for the kids',
    body: 'Bought two sets for my sons. Cotton is soft and the elastic waist means no last minute alterations. One size ran slightly large so size down if your child is slim.',
    createdAt: '2026-07-15T00:00:00.000Z',
  },
]

/** Reviews shown in the home page testimonial section. */
export const featuredReviewIds = ['r-002', 'r-003', 'r-005', 'r-001']
