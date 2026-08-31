'use client'

import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { CartSummary } from '@/components/cart/cart-summary'
import { QuantityStepper } from '@/components/ui/quantity-stepper'
import { useCart } from '@/lib/cart/cart-context'
import { formatPKR, pluralise } from '@/lib/format'

export default function CartPage() {
  const { items, hydrated, itemCount, subtotal, deliveryFee, total, setQuantity, removeItem } =
    useCart()

  if (!hydrated) {
    return (
      <div className="shell py-16">
        <p className="text-sm text-ink-muted">Loading your cart…</p>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="shell py-16 sm:py-24">
        <div className="mx-auto max-w-md text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-card">
            <ShoppingBag className="h-7 w-7 text-primary" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-display text-display font-bold text-primary">
            Your cart is empty
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Nothing added yet. Have a look at what is new this week — free delivery on orders over
            Rs. 3,000.
          </p>
          <Link href="/" className="btn-primary mt-6">
            Continue Shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="shell pb-28 pt-6 lg:pb-14">
      <h1 className="font-display text-display font-bold text-primary">Your cart</h1>
      <p className="mt-1.5 text-sm text-ink-muted">
        {itemCount} {pluralise(itemCount, 'item')} ready to order
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start lg:gap-8">
        <ul className="min-w-0 space-y-3">
          {items.map((item) => (
            <li
              key={item.key}
              className="flex gap-3 rounded-card border border-line bg-white p-3 sm:gap-4 sm:p-4"
            >
              <Link
                href={`/product/${item.slug}`}
                className="relative h-28 w-[5.5rem] shrink-0 overflow-hidden rounded-lg bg-surface sm:h-32 sm:w-24"
              >
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-semibold text-ink">
                      <Link href={`/product/${item.slug}`} className="hover:text-primary">
                        {item.name}
                      </Link>
                    </h2>
                    <p className="mt-1 text-xs text-ink-muted">
                      Size {item.size} · {item.color}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    aria-label={`Remove ${item.name} from cart`}
                    className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg
                               text-ink-faint transition-colors hover:bg-surface hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <p className="mt-2 text-sm font-semibold text-primary">
                  {formatPKR(item.unitPrice)}
                  <span className="ml-1 text-xs font-normal text-ink-faint">each</span>
                </p>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                  <QuantityStepper
                    value={item.quantity}
                    onChange={(quantity) => setQuantity(item.key, quantity)}
                    min={1}
                    size="sm"
                    label={`Quantity for ${item.name}`}
                  />
                  <p className="font-display text-base font-bold tabular-nums text-ink">
                    {formatPKR(item.unitPrice * item.quantity)}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="min-w-0 lg:sticky lg:top-40">
          <CartSummary subtotal={subtotal} deliveryFee={deliveryFee} total={total}>
            <div className="space-y-2.5">
              <Link href="/checkout" className="btn-primary w-full">
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/" className="btn-ghost w-full">
                Continue Shopping
              </Link>
            </div>
          </CartSummary>
        </div>
      </div>

      {/* Sticky action bar keeps checkout reachable on a phone without scrolling back. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-ink-muted">Total</p>
            <p className="font-display text-lg font-bold tabular-nums text-primary">
              {formatPKR(total)}
            </p>
          </div>
          <Link href="/checkout" className="btn-primary flex-1">
            Checkout
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}
