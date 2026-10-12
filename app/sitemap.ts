import type { MetadataRoute } from 'next'
import { getProducts } from '@/lib/services/products'
export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!process.env.SITE_URL) return []
  const base = process.env.SITE_URL
  const products = await getProducts()
  return [
    '/',
    '/men',
    '/women',
    '/kids',
    '/shoes',
    '/bags',
    '/accessories',
    ...products.map((p) => '/product/' + p.slug),
  ].map((path) => ({ url: new URL(path, base).href }))
}
