import Image from 'next/image'
import Link from 'next/link'

import { AvailabilityBadge } from '@/components/product/availability-badge'
import { PriceTag } from '@/components/product/price-tag'
import { RatingStars } from '@/components/ui/rating-stars'
import { discountPercent } from '@/lib/format'
import type { Product } from '@/lib/types'

interface ProductCardProps {
  product: Product
  /** Set on the handful of cards above the fold so they aren't lazy-loaded. */
  priority?: boolean
  className?: string
}

export function ProductCard({ product, priority = false, className }: ProductCardProps) {
  const discount = discountPercent(product.sellingPrice, product.compareAtPrice)

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-card
                  shadow-card transition-shadow duration-200 hover:shadow-lift
                  motion-safe:hover:-translate-y-0.5 motion-safe:transition-[transform,box-shadow] ${className ?? ''}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-surface">
        <Image
          unoptimized={product.images[0].startsWith('https://')}
          src={product.images[0]}
          alt={product.name}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          priority={priority}
          className="object-cover"
        />
        {discount !== null && (
          <span className="absolute left-2.5 top-2.5 rounded bg-accent px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
            {discount}% off
          </span>
        )}
        {product.availability === 'out_of_stock' && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/75 py-1.5 text-center text-xs font-semibold text-white">
            Out of stock
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <h3 className="text-[15px] font-semibold leading-snug text-ink">
          {/* Stretched link: the whole card is the tap target, no nested anchors. */}
          <Link href={`/product/${product.slug}`} className="after:absolute after:inset-0">
            {product.name}
          </Link>
        </h3>

        {product.reviewCount > 0 ? <RatingStars rating={product.rating} reviewCount={product.reviewCount} /> : <p className="text-xs text-ink-muted">New in the collection</p>}

        <div className="mt-auto flex flex-col gap-2 pt-1">
          <PriceTag
            sellingPrice={product.sellingPrice}
            compareAtPrice={product.compareAtPrice}
            showBadge={false}
          />
          {product.availability === 'low_stock' && (
            <AvailabilityBadge availability="low_stock" className="self-start" />
          )}
        </div>
      </div>
    </article>
  )
}
