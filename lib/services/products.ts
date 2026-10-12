import 'server-only'
export { getProducts, getProductById, getProductBySlug, getAllProductSlugs, getRelatedProducts } from '@/lib/server/catalogue'
export type { ProductQuery } from '@/lib/server/catalogue'
