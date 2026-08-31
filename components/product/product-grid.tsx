import { ProductCard } from '@/components/product/product-card'
import type { Product } from '@/lib/types'

/** 2 columns on mobile, 3 on tablet, 4 on desktop — per the responsive brief. */
export function ProductGrid({
  products,
  priorityCount = 0,
}: {
  products: Product[]
  priorityCount?: number
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} priority={index < priorityCount} />
      ))}
    </div>
  )
}
