import { Truck } from 'lucide-react'

import { DELIVERY } from '@/lib/constants'
import { formatPKR } from '@/lib/format'

interface CartSummaryProps {
  subtotal: number
  deliveryFee: number
  total: number
  discount?: number
  children?: React.ReactNode
}

export function CartSummary({ subtotal, deliveryFee, total, discount = 0, children }: CartSummaryProps) {
  const remaining = Math.max(0, DELIVERY.freeAbove - subtotal)
  const progress = Math.min(100, (subtotal / DELIVERY.freeAbove) * 100)

  return (
    <div className="rounded-card border border-line bg-white p-4 sm:p-5">
      <h2 className="font-display text-subheading font-semibold text-ink">Order summary</h2>

      <dl className="mt-4 space-y-2.5 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-ink-muted">Subtotal</dt>
          <dd className="font-semibold tabular-nums text-ink">{formatPKR(subtotal)}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-ink-muted">Delivery</dt>
          <dd className="font-semibold tabular-nums text-ink">
            {deliveryFee === 0 ? (
              <span className="text-accent-dark">Free</span>
            ) : (
              formatPKR(deliveryFee)
            )}
          </dd>
        </div>
        {discount > 0 && <div className="flex justify-between text-accent-dark"><dt>Discount</dt><dd>− {formatPKR(discount)}</dd></div>}
        <div className="flex items-baseline justify-between border-t border-line pt-3">
          <dt className="font-display text-base font-bold text-ink">Total</dt>
          <dd className="font-display text-lg font-bold tabular-nums text-primary">
            {formatPKR(total)}
          </dd>
        </div>
      </dl>

      {subtotal > 0 && (
        <div className="mt-4 rounded-lg bg-surface p-3">
          <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
            <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
            {remaining > 0 ? (
              <span>
                Add <strong className="font-semibold text-ink">{formatPKR(remaining)}</strong> more
                for free delivery.
              </span>
            ) : (
              <span className="font-semibold text-accent-dark">
                You have qualified for free delivery.
              </span>
            )}
          </p>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress towards free delivery"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {children && <div className="mt-4">{children}</div>}
    </div>
  )
}
