import { SearchX } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { ProductGrid } from '@/components/product/product-grid'
import { pluralise } from '@/lib/format'
import { getCategories } from '@/lib/services/categories'
import { getProducts, type ProductQuery } from '@/lib/services/products'

interface SearchPageProps {
  searchParams: Promise<{ q?: string; sort?: string; discounted?: string }>
}

const SORTS: NonNullable<ProductQuery['sort']>[] = ['newest', 'price-asc', 'price-desc', 'rating']

const SORT_LABEL: Record<NonNullable<ProductQuery['sort']>, string> = {
  newest: 'Newest',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
  rating: 'Top rated',
}

export const metadata: Metadata = {
  title: 'Search',
  robots: { index: false },
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const filters = await searchParams
  const query = (filters.q ?? '').trim()
  const sort = SORTS.find((s) => s === filters.sort) ?? 'newest'
  const discounted = filters.discounted === '1'

  const [products, categories] = await Promise.all([
    getProducts({ search: query || undefined, sort, discounted: discounted || undefined }),
    getCategories(),
  ])

  const heading = query ? `Results for “${query}”` : discounted ? 'All offers' : 'Browse everything'

  const buildHref = (patch: { sort?: string }) => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (discounted) params.set('discounted', '1')
    const nextSort = patch.sort ?? sort
    if (nextSort !== 'newest') params.set('sort', nextSort)
    const qs = params.toString()
    return `/search${qs ? `?${qs}` : ''}`
  }

  return (
    <div className="shell pb-10">
      <Breadcrumbs items={[{ label: 'Search' }]} />

      <header className="border-b border-line pb-6">
        <h1 className="font-display text-display font-bold text-primary">{heading}</h1>
        <p className="mt-2 text-sm text-ink-muted">
          {products.length} {pluralise(products.length, 'product')} found
        </p>
      </header>

      {products.length > 0 ? (
        <>
          <nav aria-label="Sort results" className="mt-5 flex flex-wrap items-center gap-1.5">
            {SORTS.map((option) => (
              <Link
                key={option}
                href={buildHref({ sort: option })}
                aria-current={sort === option ? 'true' : undefined}
                className={`inline-flex min-h-[36px] items-center rounded-lg px-3 text-xs font-semibold transition-colors ${
                  sort === option
                    ? 'bg-primary text-white'
                    : 'bg-white text-ink-muted hover:text-primary'
                }`}
              >
                {SORT_LABEL[option]}
              </Link>
            ))}
          </nav>

          <div className="mt-5">
            <ProductGrid products={products} priorityCount={4} />
          </div>
        </>
      ) : (
        <div className="mt-8 rounded-card border border-dashed border-line bg-white p-10 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface">
            <SearchX className="h-6 w-6 text-ink-faint" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-subheading font-semibold text-ink">
            No products matched that search
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
            Try a shorter phrase — “shirt”, “dress”, “sneakers” — or browse a category below.
          </p>
          <ul className="mt-5 flex flex-wrap justify-center gap-2">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link
                  href={`/${category.slug}`}
                  className="inline-flex min-h-[40px] items-center rounded-full border border-line bg-white px-4
                             text-sm font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
