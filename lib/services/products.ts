import { products } from '@/lib/mock-data/products'
import type { CategorySlug, Product } from '@/lib/types'

/**
 * The only module that knows where products come from. Everything above this
 * layer awaits these functions, so replacing the mock array with Mongoose
 * queries in Phase 2 is a change confined to this file.
 */

const active = () => products.filter((p) => p.status === 'active')

const byNewest = (a: Product, b: Product) =>
  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()

export interface ProductQuery {
  category?: CategorySlug
  subcategory?: string
  search?: string
  featured?: boolean
  trending?: boolean
  discounted?: boolean
  sort?: 'newest' | 'price-asc' | 'price-desc' | 'rating'
  limit?: number
  excludeId?: string
}

export async function getProducts(query: ProductQuery = {}): Promise<Product[]> {
  let result = active()

  if (query.category) result = result.filter((p) => p.category === query.category)
  if (query.subcategory) result = result.filter((p) => p.subcategory === query.subcategory)
  if (query.featured) result = result.filter((p) => p.featured)
  if (query.trending) result = result.filter((p) => p.trending)
  if (query.discounted) {
    result = result.filter((p) => p.compareAtPrice != null && p.compareAtPrice > p.sellingPrice)
  }
  if (query.excludeId) result = result.filter((p) => p.id !== query.excludeId)

  if (query.search) {
    const terms = query.search.toLowerCase().split(/\s+/).filter(Boolean)
    result = result.filter((p) => {
      const haystack = [p.name, p.description, p.material, p.category, p.subcategory, ...p.colors]
        .join(' ')
        .toLowerCase()
      return terms.every((t) => haystack.includes(t))
    })
  }

  switch (query.sort) {
    case 'price-asc':
      result = [...result].sort((a, b) => a.sellingPrice - b.sellingPrice)
      break
    case 'price-desc':
      result = [...result].sort((a, b) => b.sellingPrice - a.sellingPrice)
      break
    case 'rating':
      result = [...result].sort((a, b) => b.rating - a.rating)
      break
    case 'newest':
    default:
      result = [...result].sort(byNewest)
  }

  return query.limit ? result.slice(0, query.limit) : result
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  return active().find((p) => p.slug === slug) ?? null
}

export async function getProductById(id: string): Promise<Product | null> {
  return active().find((p) => p.id === id) ?? null
}

export async function getAllProductSlugs(): Promise<string[]> {
  return active().map((p) => p.slug)
}

/** Same category, best rated first — used by the "You may also like" rail. */
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const sameCategory = await getProducts({
    category: product.category,
    excludeId: product.id,
    sort: 'rating',
  })
  if (sameCategory.length >= limit) return sameCategory.slice(0, limit)

  const filler = await getProducts({ excludeId: product.id, sort: 'rating' })
  const seen = new Set(sameCategory.map((p) => p.id))
  for (const candidate of filler) {
    if (sameCategory.length >= limit) break
    if (candidate.category === product.category || seen.has(candidate.id)) continue
    sameCategory.push(candidate)
    seen.add(candidate.id)
  }
  return sameCategory.slice(0, limit)
}
