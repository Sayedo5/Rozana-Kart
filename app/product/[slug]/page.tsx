import { Truck, Wallet } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { AvailabilityBadge } from '@/components/product/availability-badge'
import { PriceTag } from '@/components/product/price-tag'
import { WishlistButton } from '@/components/product/wishlist-button'
import { ProductActions } from '@/components/product/product-actions'
import { ProductDetailsAccordion } from '@/components/product/product-details-accordion'
import { ProductGallery } from '@/components/product/product-gallery'
import { ProductRail } from '@/components/product/product-rail'
import { RatingStars } from '@/components/ui/rating-stars'
import { DELIVERY } from '@/lib/constants'
import { formatDeliveryWindow, formatPKR } from '@/lib/format'
import { getCategoryBySlug } from '@/lib/services/categories'
import { getProductBySlug, getRelatedProducts } from '@/lib/services/products'
import { getReviewsForProduct } from '@/lib/services/reviews'

interface ProductPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug)
  if (!product) return { title: 'Product not found' }
  return {
    title: product.name,
    description: product.description.slice(0, 155),
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const product = await getProductBySlug((await params).slug)
  if (!product) notFound()

  const [category, related, productReviews] = await Promise.all([
    getCategoryBySlug(product.category),
    getRelatedProducts(product, 4),
    getReviewsForProduct(product.id),
  ])

  const subcategoryName =
    category?.subcategories.find((s) => s.slug === product.subcategory)?.name ?? product.subcategory

  return (
    <>
      <div className="shell pb-10">
        <Breadcrumbs
          items={[
            { label: category?.name ?? product.category, href: `/${product.category}` },
            { label: product.name },
          ]}
        />

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <ProductGallery images={product.images} name={product.name} />

          <div className="flex flex-col gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">
                {subcategoryName}
              </p>
              <h1 className="mt-1.5 font-display text-display font-bold text-ink">
                {product.name}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {product.reviewCount > 0 ? (
                  <RatingStars
                    rating={product.rating}
                    reviewCount={product.reviewCount}
                    size="md"
                  />
                ) : (
                  <span className="text-sm text-ink-muted">No reviews yet</span>
                )}
                <AvailabilityBadge availability={product.availability} />
              </div>
            </div>

            <PriceTag
              sellingPrice={product.sellingPrice}
              compareAtPrice={product.compareAtPrice}
              size="lg"
            />

            <div className="grid gap-2 rounded-card border border-line bg-white p-4 text-sm sm:grid-cols-2">
              <p className="flex items-center gap-2 text-ink-muted">
                <Truck className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                Delivered in {formatDeliveryWindow(product.deliveryEstimateDays)}
              </p>
              <p className="flex items-center gap-2 text-ink-muted">
                <Wallet className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                Cash on Delivery · free over {formatPKR(DELIVERY.freeAbove)}
              </p>
            </div>

            <ProductActions product={product} />
            <WishlistButton productId={product.id} />

            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="font-semibold text-ink">Material</dt>
              <dd className="text-ink-muted">{product.material}</dd>
              <dt className="font-semibold text-ink">Product code</dt>
              <dd className="text-ink-muted">{product.id.toUpperCase()}</dd>
            </dl>

            <ProductDetailsAccordion product={product} />

            {productReviews.length > 0 && (
              <section aria-labelledby="product-reviews" className="pt-1">
                <h2
                  id="product-reviews"
                  className="font-display text-subheading font-semibold text-ink"
                >
                  Customer reviews
                </h2>
                <ul className="mt-3 space-y-3">
                  {productReviews.map((review) => (
                    <li key={review.id} className="rounded-card border border-line bg-white p-4">
                      <RatingStars rating={review.rating} />
                      <h3 className="mt-2 text-[15px] font-semibold text-ink">{review.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{review.body}</p>
                      <p className="mt-2.5 text-xs text-ink-faint">
                        {review.author} · {review.city}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-line bg-white">
        <ProductRail
          title="You may also like"
          products={related}
          seeAllHref={`/${product.category}`}
          seeAllLabel={`More in ${category?.name ?? product.category}`}
        />
      </div>
    </>
  )
}
