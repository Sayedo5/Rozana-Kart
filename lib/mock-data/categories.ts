import type { Category } from '@/lib/types'
export const categories: Category[] = [
  {
    slug: 'men',
    name: 'Men',
    blurb: 'Everyday shirts and considered wardrobe essentials.',
    subcategories: [
      { slug: 'shirts', name: 'Shirts' },
      { slug: 'knitwear', name: 'Knitwear' },
      { slug: 'denim', name: 'Denim' },
    ],
  },
  {
    slug: 'women',
    name: 'Women',
    blurb: 'Modern dresses, knitwear, denim and matching sets.',
    subcategories: [
      { slug: 'dresses', name: 'Dresses' },
      { slug: 'knitwear', name: 'Knitwear' },
      { slug: 'denim', name: 'Denim' },
      { slug: 'sets', name: 'Matching Sets' },
    ],
  },
  {
    slug: 'kids',
    name: 'Kids',
    blurb: 'Small wardrobes, everyday possibilities.',
    subcategories: [
      { slug: 'shirts', name: 'Shirts' },
      { slug: 'sets', name: 'Sets' },
    ],
  },
  {
    slug: 'shoes',
    name: 'Shoes',
    blurb: 'Fresh sneakers and everyday footwear.',
    subcategories: [
      { slug: 'sneakers', name: 'Sneakers' },
      { slug: 'sandals', name: 'Sandals' },
    ],
  },
  {
    slug: 'bags',
    name: 'Bags',
    blurb: 'Carry the day with handbags and backpacks.',
    subcategories: [
      { slug: 'handbag', name: 'Handbags' },
      { slug: 'backpack', name: 'Backpacks' },
      { slug: 'tote', name: 'Totes' },
    ],
  },
  {
    slug: 'accessories',
    name: 'Accessories',
    blurb: 'The finishing touches: eyewear and timepieces.',
    subcategories: [
      { slug: 'eyewear', name: 'Eyewear' },
      { slug: 'watches', name: 'Watches' },
    ],
  },
]
