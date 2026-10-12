import { categoryPhotos } from '@/lib/photography'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { ProductGrid } from '@/components/product/product-grid'
import { pluralise } from '@/lib/format'
import { getCategoryBySlug, getCategorySlugs } from '@/lib/services/categories'
import { getProducts } from '@/lib/services/products'
import type { ProductQuery } from '@/lib/services/products'

interface CategoryPageProps {
  params: Promise<{ category: string }>
  searchParams: Promise<{ sub?: string; sort?: string }>
}

const SORT_OPTIONS: { value: NonNullable<ProductQuery['sort']>; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
]

export async function generateStaticParams() {
  const slugs = await getCategorySlugs()
  return slugs.map((category) => ({ category }))
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const category = await getCategoryBySlug((await params).category)
  if (!category) return { title: 'Not found' }
  return { title: category.name, description: category.blurb }
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const category = await getCategoryBySlug((await params).category)
  if (!category) notFound()

  const filters = await searchParams
  const sort = SORT_OPTIONS.find((o) => o.value === filters.sort)?.value ?? 'newest'
  const activeSub = category.subcategories.find((s) => s.slug === filters.sub)?.slug

  const products = await getProducts({
    category: category.slug,
    subcategory: activeSub,
    sort,
  })

  const buildHref = (patch: { sub?: string | null; sort?: string }) => {
    const query = new URLSearchParams()
    const nextSub = patch.sub === null ? undefined : (patch.sub ?? activeSub)
    const nextSort = patch.sort ?? sort
    if (nextSub) query.set('sub', nextSub)
    if (nextSort !== 'newest') query.set('sort', nextSort)
    const qs = query.toString()
    return `/${category.slug}${qs ? `?${qs}` : ''}`
  }

  return (
    <div className="shell pb-10">
      <Breadcrumbs items={[{ label: category.name }]} />

      <header className="overflow-hidden rounded-card border border-line bg-white">
        <div className="relative aspect-[16/7] sm:aspect-[16/5]">
          <Image
            src={`/photography/${categoryPhotos[category.slug]}.webp`}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </div>
        <div className="p-4 sm:p-6">
          <h1 className="font-display text-display font-bold text-primary">{category.name}</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-muted sm:text-base">{category.blurb}</p>
        </div>
      </header>

      {/* Subcategory chips: a horizontal scroller on small screens rather than a wrap-heavy pile. */}
      <nav aria-label="Subcategories" className="-mx-4 mt-5 px-4 sm:mx-0 sm:px-0">
        <ul className="rail sm:flex-wrap sm:overflow-visible">
          <li>
            <Link
              href={buildHref({ sub: null })}
              aria-current={!activeSub ? 'true' : undefined}
              className={`inline-flex min-h-[40px] shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition-colors ${
                !activeSub
                  ? 'border-primary bg-primary text-white'
                  : 'border-line bg-white text-ink hover:border-primary hover:text-primary'
              }`}
            >
              All {category.name}
            </Link>
          </li>
          {category.subcategories.map((sub) => (
            <li key={sub.slug}>
              <Link
                href={buildHref({ sub: sub.slug })}
                aria-current={activeSub === sub.slug ? 'true' : undefined}
                className={`inline-flex min-h-[40px] shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition-colors ${
                  activeSub === sub.slug
                    ? 'border-primary bg-primary text-white'
                    : 'border-line bg-white text-ink hover:border-primary hover:text-primary'
                }`}
              >
                {sub.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">
          {products.length} {pluralise(products.length, 'product')}
        </p>
        <nav aria-label="Sort products" className="flex flex-wrap items-center gap-1.5">
          {SORT_OPTIONS.map((option) => (
            <Link
              key={option.value}
              href={buildHref({ sort: option.value })}
              aria-current={sort === option.value ? 'true' : undefined}
              className={`inline-flex min-h-[36px] items-center rounded-lg px-3 text-xs font-semibold transition-colors ${
                sort === option.value
                  ? 'bg-primary text-white'
                  : 'bg-white text-ink-muted hover:text-primary'
              }`}
            >
              {option.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mt-5">
        {products.length > 0 ? (
          <ProductGrid products={products} priorityCount={4} />
        ) : (
          <div className="rounded-card border border-dashed border-line bg-white p-10 text-center">
            <p className="font-display text-subheading font-semibold text-ink">
              Nothing here just yet
            </p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-ink-muted">
              We are still adding stock to this section. Try another subcategory in the meantime.
            </p>
            <Link href={`/${category.slug}`} className="btn-primary mt-5">
              View all {category.name}
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
