import { discountPercent, formatPKR } from '@/lib/format'

interface PriceTagProps {
  sellingPrice: number
  compareAtPrice?: number
  size?: 'sm' | 'md' | 'lg'
  showBadge?: boolean
  className?: string
}

const SIZES = {
  sm: { price: 'text-[15px]', compare: 'text-xs', badge: 'text-[10px] px-1.5 py-0.5' },
  md: { price: 'text-lg', compare: 'text-sm', badge: 'text-xs px-2 py-0.5' },
  lg: { price: 'text-2xl sm:text-3xl', compare: 'text-base', badge: 'text-xs px-2 py-1' },
}

export function PriceTag({
  sellingPrice,
  compareAtPrice,
  size = 'sm',
  showBadge = true,
  className,
}: PriceTagProps) {
  const styles = SIZES[size]
  const discount = discountPercent(sellingPrice, compareAtPrice)

  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 gap-y-1 ${className ?? ''}`}>
      <span className={`font-display font-bold text-primary ${styles.price}`}>
        {formatPKR(sellingPrice)}
      </span>
      {discount !== null && (
        <>
          <span className={`text-ink-faint line-through ${styles.compare}`}>
            {formatPKR(compareAtPrice!)}
          </span>
          {showBadge && (
            <span
              className={`rounded font-semibold uppercase tracking-wide text-accent-dark bg-accent-light ${styles.badge}`}
            >
              {discount}% off
            </span>
          )}
        </>
      )}
    </span>
  )
}
