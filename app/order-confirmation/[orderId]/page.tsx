'use client'

import { CheckCircle2, MapPin, MessageCircle, Package, Truck } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { WHATSAPP_DISPLAY, WHATSAPP_NUMBER } from '@/lib/constants'
import { formatDate, formatPKR, pluralise } from '@/lib/format'
import { loadOrder } from '@/lib/services/orders'
import type { Order } from '@/lib/types'

export default function OrderConfirmationPage({ params }: { params: { orderId: string } }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  // Phase 1 orders live in sessionStorage, so this can only run on the client.
  useEffect(() => {
    setOrder(loadOrder(params.orderId))
    setLoading(false)
  }, [params.orderId])

  if (loading) {
    return (
      <div className="shell py-16">
        <p className="text-sm text-ink-muted">Loading your order…</p>
      </div>
    )
  }

  const itemCount = order?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0

  return (
    <div className="shell pb-14 pt-8">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-card border border-line bg-white p-6 text-center sm:p-8">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent-light">
            <CheckCircle2 className="h-7 w-7 text-accent-dark" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-display font-bold text-primary">
            Shukriya! Order received
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            We will call you on your mobile number to confirm the order before it is dispatched.
          </p>
          <p className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 rounded-lg bg-surface px-4 py-2.5">
            <span className="text-sm text-ink-muted">Order number</span>
            <span className="font-display text-base font-bold tracking-wide text-primary">
              {params.orderId}
            </span>
          </p>
        </div>

        {order ? (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <section className="rounded-card border border-line bg-white p-4 sm:p-5">
                <h2 className="flex items-center gap-2 font-display text-subheading font-semibold text-ink">
                  <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
                  Delivering to
                </h2>
                <address className="mt-2.5 text-sm not-italic leading-relaxed text-ink-muted">
                  <span className="block font-semibold text-ink">{order.customer.name}</span>
                  {order.customer.address}
                  <span className="block">{order.customer.city}</span>
                  <span className="mt-1 block">{order.customer.phone}</span>
                </address>
              </section>

              <section className="rounded-card border border-line bg-white p-4 sm:p-5">
                <h2 className="flex items-center gap-2 font-display text-subheading font-semibold text-ink">
                  <Truck className="h-4 w-4 text-accent" aria-hidden="true" />
                  Estimated delivery
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                  Between{' '}
                  <strong className="font-semibold text-ink">
                    {formatDate(order.estimatedDelivery.from)}
                  </strong>{' '}
                  and{' '}
                  <strong className="font-semibold text-ink">
                    {formatDate(order.estimatedDelivery.to)}
                  </strong>
                  .
                </p>
                <p className="mt-2 text-xs text-ink-faint">
                  Placed on {formatDate(order.placedAt)} · Cash on Delivery
                </p>
              </section>
            </div>

            <section className="mt-4 rounded-card border border-line bg-white p-4 sm:p-5">
              <h2 className="flex items-center gap-2 font-display text-subheading font-semibold text-ink">
                <Package className="h-4 w-4 text-accent" aria-hidden="true" />
                {itemCount} {pluralise(itemCount, 'item')} ordered
              </h2>

              <ul className="mt-3 divide-y divide-line">
                {order.items.map((item) => (
                  <li key={item.key} className="flex items-center gap-3 py-3">
                    <div className="relative h-16 w-[3.25rem] shrink-0 overflow-hidden rounded bg-surface">
                      <Image src={item.image} alt="" fill sizes="52px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">
                        <Link href={`/product/${item.slug}`} className="hover:text-primary">
                          {item.name}
                        </Link>
                      </p>
                      <p className="mt-0.5 text-xs text-ink-faint">
                        Size {item.size} · {item.color} · Qty {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-semibold tabular-nums text-ink">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>

              <dl className="mt-3 space-y-2 border-t border-line pt-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd className="font-semibold tabular-nums">{formatPKR(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Delivery</dt>
                  <dd className="font-semibold tabular-nums">
                    {order.deliveryFee === 0 ? (
                      <span className="text-accent-dark">Free</span>
                    ) : (
                      formatPKR(order.deliveryFee)
                    )}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between border-t border-line pt-2">
                  <dt className="font-display text-base font-bold text-ink">
                    Amount due on delivery
                  </dt>
                  <dd className="font-display text-lg font-bold tabular-nums text-primary">
                    {formatPKR(order.total)}
                  </dd>
                </div>
              </dl>
            </section>
          </>
        ) : (
          <div className="mt-4 rounded-card border border-line bg-white p-5 text-center">
            <p className="text-sm leading-relaxed text-ink-muted">
              We could not load the details for this order in this browser — it may have been opened
              in a new tab or window. Your order number above is still valid. Message us on WhatsApp
              at {WHATSAPP_DISPLAY} and we will confirm it for you.
            </p>
          </div>
        )}

        {process.env.NODE_ENV !== 'production' && (
          <p className="mt-4 rounded-lg border border-dashed border-line bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted">
            <strong className="font-semibold text-ink">Dev note:</strong> Phase 1 has no backend.
            This order is held in sessionStorage only — nothing was persisted, and no email or SMS
            was sent. Wire up the Phase 2 order API to make this real.
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Link href="/" className="btn-primary flex-1">
            Continue Shopping
          </Link>
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
              `Hello! I have just placed order ${params.orderId} on Rozana Kart.`,
            )}`}
            target="_blank"
            rel="noreferrer noopener"
            className="btn-ghost flex-1"
          >
            <MessageCircle className="h-4 w-4" />
            Message us about this order
          </a>
        </div>
      </div>
    </div>
  )
}
