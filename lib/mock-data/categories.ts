import type { Category } from '@/lib/types'

export const categories: Category[] = [
  {
    slug: 'men',
    name: 'Men',
    blurb: 'Kurtas, shalwar kameez, waistcoats and everyday shirts.',
    subcategories: [
      { slug: 'kurta', name: 'Kurta' },
      { slug: 'shalwar-kameez', name: 'Shalwar Kameez' },
      { slug: 'waistcoat', name: 'Waistcoat' },
      { slug: 'shirts', name: 'Casual Shirts' },
      { slug: 'shawl', name: 'Shawls' },
    ],
  },
  {
    slug: 'women',
    name: 'Women',
    blurb: 'Lawn suits, abayas, kurtis and dupattas for every day.',
    subcategories: [
      { slug: 'lawn-suit', name: 'Lawn Suits' },
      { slug: 'kurti', name: 'Kurti' },
      { slug: 'abaya', name: 'Abaya' },
      { slug: 'dupatta', name: 'Dupatta' },
      { slug: 'shalwar-kameez', name: 'Shalwar Kameez' },
    ],
  },
  {
    slug: 'kids',
    name: 'Kids',
    blurb: 'Comfortable everyday wear and eid outfits for little ones.',
    subcategories: [
      { slug: 'boys-kurta', name: 'Boys Kurta' },
      { slug: 'girls-frock', name: 'Girls Frock' },
      { slug: 'boys-shalwar-kameez', name: 'Boys Shalwar Kameez' },
      { slug: 'kids-casual', name: 'Casual Wear' },
    ],
  },
  {
    slug: 'shoes',
    name: 'Shoes',
    blurb: 'Peshawari chappal, khussa, sandals and sneakers.',
    subcategories: [
      { slug: 'peshawari-chappal', name: 'Peshawari Chappal' },
      { slug: 'khussa', name: 'Khussa' },
      { slug: 'sandals', name: 'Sandals' },
      { slug: 'sneakers', name: 'Sneakers' },
    ],
  },
  {
    slug: 'bags',
    name: 'Bags',
    blurb: 'Handbags, clutches, backpacks and totes.',
    subcategories: [
      { slug: 'handbag', name: 'Handbags' },
      { slug: 'clutch', name: 'Clutches' },
      { slug: 'backpack', name: 'Backpacks' },
      { slug: 'tote', name: 'Totes' },
    ],
  },
  {
    slug: 'accessories',
    name: 'Accessories',
    blurb: 'Stoles, jewellery, caps and wallets to finish the look.',
    subcategories: [
      { slug: 'jewellery', name: 'Jewellery' },
      { slug: 'stole', name: 'Stoles' },
      { slug: 'cap', name: 'Caps' },
      { slug: 'wallet', name: 'Wallets' },
    ],
  },
]
