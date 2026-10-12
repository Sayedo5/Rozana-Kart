import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { Reveal } from '@/components/ui/reveal'
import { ProductCard } from '@/components/product/product-card'
import type { Product } from '@/lib/types'

interface ProductRailProps {
  title: string
  subtitle?: string
  products: Product[]
  seeAllHref?: string
  seeAllLabel?: string
  priorityCount?: number
  id?: string
}

/**
 * Section heading plus products. Swipeable rail below `sm`, plain grid above —
 * horizontal scrolling on a wide screen just hides stock from the customer.
 */
export function ProductRail({
  title,
  subtitle,
  products,
  seeAllHref,
  seeAllLabel = 'See all',
  priorityCount = 0,
  id,
}: ProductRailProps) {
  if (products.length === 0) return null

  return (
    <section id={id} className="py-8 sm:py-10">
      <div className="shell">
        <div className="mb-4 flex items-end justify-between gap-4 sm:mb-5">
          <div>
            <h2 className="font-display text-heading font-bold text-primary">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
          </div>
          {seeAllHref && (
            <Link
              href={seeAllHref}
              className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary
                         underline-offset-4 hover:underline"
            >
              {seeAllLabel}
              <ArrowRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>

        <div className="rail sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible lg:grid-cols-4 lg:gap-5">
          {products.map((product, index) => (
            <Reveal key={product.id} className="w-[62vw] shrink-0 snap-start sm:w-auto sm:shrink">
              <ProductCard product={product} priority={index < priorityCount} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
