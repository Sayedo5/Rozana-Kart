export type CategorySlug = 'men' | 'women' | 'kids' | 'shoes' | 'bags' | 'accessories'

export type Gender = 'men' | 'women' | 'unisex' | 'kids'

export type Availability = 'in_stock' | 'low_stock' | 'out_of_stock'

export interface Product {
  id: string
  slug: string
  name: string
  category: CategorySlug
  subcategory: string
  gender: Gender
  description: string
  material: string
  images: string[]
  sizes: string[]
  colors: string[]
  /** PKR */
  sellingPrice: number
  /** PKR — when set, shown as a strikethrough original price */
  compareAtPrice?: number
  /** Phase 2 (admin margin reporting). Populated now so the schema doesn't break later. */
  purchasePrice?: number
  /** Phase 2 (supplier management). Populated now so the schema doesn't break later. */
  supplierId?: string
  availability: Availability
  featured: boolean
  trending: boolean
  rating: number
  reviewCount: number
  /** [min, max] business days */
  deliveryEstimateDays: [number, number]
  status: 'active' | 'draft'
  createdAt: string
  variants?: { id: string; size: string; color: string; stock: number }[]
  stockTotal?: number
}

export interface Subcategory {
  slug: string
  name: string
}

export interface Category {
  slug: CategorySlug
  name: string
  /** Short line used on category landing pages. */
  blurb: string
  subcategories: Subcategory[]
}

export interface Review {
  id: string
  productId?: string
  author: string
  city: string
  rating: number
  title: string
  body: string
  createdAt: string
}

/** Phase 2 surfaces this; modelled now so `Product.supplierId` resolves to something real. */
export interface Supplier {
  id: string
  name: string
  city: string
  contact: string
  leadTimeDays: number
}

export interface CartItem {
  /** Stable key for a product + size + colour combination. */
  key: string
  productId: string
  slug: string
  name: string
  image: string
  size: string
  color: string
  unitPrice: number
  compareAtPrice?: number
  quantity: number
  maxDeliveryDays: number
}

export interface OrderCustomer {
  name: string
  phone: string
  city: string
  address: string
}

export interface Order {
  id: string
  items: CartItem[]
  customer: OrderCustomer
  subtotal: number
  deliveryFee: number
  total: number
  paymentMethod: 'cod' | 'bank_transfer'
  placedAt: string
  estimatedDelivery: { from: string; to: string }
}
