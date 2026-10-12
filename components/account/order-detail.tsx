'use client'

import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  LoaderCircle,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  Truck,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useAuth } from '@/lib/auth-context'
import { request } from '@/lib/client-api'
import type {
  AccountResponse,
  Order,
  OrderMutationResponse,
  OrderResponse,
  OrderStatus,
  ReturnRequest,
  ReturnStatus,
} from '@/lib/commerce/types'
import { formatDate, formatPKR, pluralise } from '@/lib/format'

const ORDER_LABEL: Record<OrderStatus, string> = {
  confirmed: 'Confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}
const RETURN_LABEL: Record<ReturnStatus, string> = {
  requested: 'Requested',
  approved: 'Approved',
  rejected: 'Rejected',
  refunded: 'Refunded',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const color =
    status === 'cancelled'
      ? 'bg-red-50 text-red-700'
      : status === 'delivered'
        ? 'bg-accent/10 text-accent-dark'
        : 'bg-primary/10 text-primary'
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${color}`}>
      {ORDER_LABEL[status]}
    </span>
  )
}
export function ReturnStatusBadge({ status }: { status: ReturnStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-accent/10 text-accent-dark'}`}
    >
      {RETURN_LABEL[status]}
    </span>
  )
}

export function OrderDetail({
  orderId,
  confirmation = false,
}: {
  orderId: string
  confirmation?: boolean
}) {
  const { user, loading } = useAuth()
  const path = `${confirmation ? '/order-confirmation' : '/account/orders'}/${encodeURIComponent(orderId)}`
  if (loading)
    return (
      <div className="shell py-16">
        <p role="status" className="text-sm text-ink-muted">
          Checking your account…
        </p>
      </div>
    )
  if (!user)
    return (
      <div className="shell py-12 sm:py-20">
        <section className="mx-auto max-w-lg rounded-card border border-line bg-white p-6 text-center sm:p-8">
          <Package className="mx-auto text-accent-dark" size={32} aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-bold text-primary">
            Sign in to view your order
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Your order details are private. Sign in with the account used at checkout.
          </p>
          <Link
            href={`/account/login?next=${encodeURIComponent(path)}`}
            className="btn-primary mt-6"
          >
            Sign in
          </Link>
          <Link href="/" className="mt-4 block text-sm font-semibold text-primary">
            Back to shopping
          </Link>
        </section>
      </div>
    )
  return (
    <OrderContent
      key={`${user.id}:${orderId}`}
      userId={user.id}
      orderId={orderId}
      confirmation={confirmation}
    />
  )
}

function OrderContent({
  userId,
  orderId,
  confirmation,
}: {
  userId: string
  orderId: string
  confirmation: boolean
}) {
  const [order, setOrder] = useState<Order | null>(null)
  const [returned, setReturned] = useState<ReturnRequest | null>(null)
  const [returnLoaded, setReturnLoaded] = useState(false)
  const [returnError, setReturnError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [returnOpen, setReturnOpen] = useState(false)
  const mutation = useRef(false)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const returnReason = useRef<HTMLTextAreaElement>(null)
  const url = `/api/orders/${encodeURIComponent(orderId)}`

  useEffect(() => {
    let active = true
    void request<OrderResponse>(url)
      .then((response) => {
        if (!response.order || response.order.id !== orderId) throw new Error('Order not found.')
        if (active) setOrder(response.order)
      })
      .catch((cause: unknown) => {
        if (active) {
          setOrder(null)
          setError(cause instanceof Error ? cause.message : 'Could not load your order.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    void request<AccountResponse>('/api/account')
      .then((account) => {
        if (account.user.id !== userId) throw new Error('Please sign in again.')
        if (active) {
          setReturned(account.returns.find((item) => item.orderId === orderId) ?? null)
          setReturnLoaded(true)
        }
      })
      .catch((cause: unknown) => {
        if (active)
          setReturnError(cause instanceof Error ? cause.message : 'Could not load return details.')
      })
    return () => {
      active = false
    }
  }, [url, userId, orderId, attempt])
  useEffect(() => {
    if (cancelOpen) cancelButton.current?.focus()
  }, [cancelOpen])
  useEffect(() => {
    if (returnOpen) returnReason.current?.focus()
  }, [returnOpen])

  function reload() {
    setLoading(true)
    setError('')
    setNotice('')
    setReturnLoaded(false)
    setReturnError('')
    setCancelOpen(false)
    setReturnOpen(false)
    setAttempt((value) => value + 1)
  }

  async function changeOrder(action: 'cancel' | 'return', reason?: string) {
    if (
      mutation.current ||
      !order ||
      (action === 'cancel' ? order.status !== 'confirmed' : order.status !== 'delivered')
    )
      return
    mutation.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await request<OrderMutationResponse>(
        url,
        action === 'cancel' ? { action } : { action, reason },
      )
      if (!response.order || response.order.id !== orderId)
        throw new Error('Could not verify the updated order. Refresh to check its status.')
      setOrder(response.order)
      if ('return' in response) {
        setReturned(response.return)
        setReturnLoaded(true)
      }
      setCancelOpen(false)
      setReturnOpen(false)
      setNotice(
        action === 'cancel'
          ? 'Your order has been cancelled.'
          : 'Your return request is saved. You can follow its status here.',
      )
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update your order.')
    } finally {
      mutation.current = false
      setBusy(false)
    }
  }
  function submitReturn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim()
    if (!reason || reason.length > 2000) {
      setError('Please provide a return reason of up to 2,000 characters.')
      return
    }
    void changeOrder('return', reason)
  }

  if (loading)
    return (
      <div className="shell py-16">
        <p role="status" className="flex items-center gap-2 text-sm text-ink-muted">
          <LoaderCircle size={18} className="motion-safe:animate-spin" aria-hidden="true" /> Loading
          your order…
        </p>
      </div>
    )
  if (!order)
    return (
      <div className="shell py-12">
        <section className="mx-auto max-w-lg rounded-card border border-line bg-white p-6 text-center sm:p-8">
          <Package className="mx-auto text-ink-muted" size={32} aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-bold text-primary">Order unavailable</h1>
          <p role="alert" className="mt-3 text-sm text-ink-muted">
            {error || 'We could not find an order available to this account.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={reload} className="btn-outline">
              Try again
            </button>
            <Link href="/account/orders" className="btn-primary">
              My orders
            </Link>
          </div>
          <Link
            href={`/account/login?next=${encodeURIComponent(`/account/orders/${encodeURIComponent(orderId)}`)}`}
            className="mt-5 block text-sm font-semibold text-primary underline underline-offset-4"
          >
            Sign in with another account
          </Link>
        </section>
      </div>
    )

  const count = order.items.reduce((sum, item) => sum + item.quantity, 0)
  const steps: OrderStatus[] = ['confirmed', 'packed', 'shipped', 'delivered']
  const current = steps.indexOf(order.status)
  const title =
    confirmation && order.status === 'confirmed'
      ? 'Shukriya! Your order is confirmed.'
      : order.status === 'cancelled'
        ? 'Your order was cancelled.'
        : 'Your order details'
  return (
    <div className="shell py-8 sm:py-12">
      <Link
        href="/account/orders"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"
      >
        <ArrowLeft size={17} aria-hidden="true" /> My orders
      </Link>
      <header className="mt-4 rounded-card bg-primary p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
              ROZANA KART · {confirmation ? 'ORDER CONFIRMATION' : 'MY ACCOUNT'}
            </p>
            <h1 className="mt-3 font-display text-2xl font-bold sm:text-3xl">{title}</h1>
            <p className="mt-3 break-all text-sm text-white/80">Order {order.id}</p>
            <p className="mt-2 text-sm text-white/80">
              Placed {formatDate(order.placedAt)} · {count} {pluralise(count, 'item')}
            </p>
          </div>
          {confirmation && order.status === 'confirmed' && (
            <CheckCircle2 size={36} className="shrink-0 text-accent" aria-hidden="true" />
          )}
        </div>
      </header>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <OrderStatusBadge status={order.status} />
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={reload} className="btn-ghost">
            <RefreshCw size={16} aria-hidden="true" /> Refresh
          </button>
          <a
            href={`${url}/invoice`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline"
          >
            <Download size={16} aria-hidden="true" /> View invoice
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-accent/30 bg-accent/10 p-4 text-sm text-accent-dark"
        >
          {notice}
        </p>
      )}
      {order.status !== 'cancelled' && (
        <ol
          aria-label="Order progress"
          className="mt-6 grid grid-cols-2 gap-3 rounded-card border border-line bg-white p-4 sm:grid-cols-4 sm:p-6"
        >
          {steps.map((step, index) => (
            <li
              key={step}
              aria-current={index === current ? 'step' : undefined}
              className="flex items-center gap-3"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${index <= current ? 'bg-accent/10 text-accent-dark' : 'bg-surface text-ink-muted'}`}
              >
                {index < current ? (
                  <Check size={17} aria-hidden="true" />
                ) : (
                  <span aria-hidden="true">{index + 1}</span>
                )}
              </span>
              <span className="text-sm font-semibold text-ink">
                {ORDER_LABEL[step]}
                <span className="sr-only">
                  : {index < current ? 'completed' : index === current ? 'current' : 'upcoming'}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <section
            className="rounded-card border border-line bg-white p-4 sm:p-6"
            aria-labelledby="order-items-heading"
          >
            <h2 id="order-items-heading" className="font-display text-lg font-bold text-primary">
              What you ordered
            </h2>
            <ul className="mt-3 divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start gap-3 py-4 sm:gap-4">
                  <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt=""
                        fill
                        sizes="64px"
                        unoptimized={!item.image.startsWith('/')}
                        className="object-cover"
                      />
                    ) : (
                      <Package className="m-auto mt-6 text-ink-muted" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${item.slug}`}
                      className="break-words text-sm font-semibold text-ink hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 text-xs text-ink-muted">
                      Size {item.size} · {item.color}
                    </p>
                    <p className="mt-2 text-xs text-ink-muted">
                      {formatPKR(item.unitPrice)} each · Qty {item.quantity}
                    </p>
                    <p className="mt-2 text-sm font-bold tabular-nums text-primary">
                      {formatPKR(item.lineTotal)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <div className="grid gap-5 sm:grid-cols-2">
            <section className="rounded-card border border-line bg-white p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-primary">
                <MapPin size={18} className="text-accent-dark" aria-hidden="true" /> Delivery
                address
              </h2>
              <address className="mt-3 break-words text-sm not-italic leading-relaxed text-ink-muted">
                <p className="font-semibold text-ink">{order.customer.name}</p>
                <p className="whitespace-pre-line">{order.customer.address}</p>
                <p>{order.customer.city}</p>
                <p className="mt-2">{order.customer.phone}</p>
              </address>
            </section>
            <section className="rounded-card border border-line bg-white p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-primary">
                <Truck size={18} className="text-accent-dark" aria-hidden="true" /> Delivery updates
              </h2>
              {order.status === 'delivered' ? (
                <p className="mt-3 text-sm text-accent-dark">Your order has been delivered.</p>
              ) : order.status === 'cancelled' ? (
                <p className="mt-3 text-sm text-ink-muted">This order will not be dispatched.</p>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  Estimated {formatDate(order.estimatedDelivery.from)}–
                  {formatDate(order.estimatedDelivery.to)}
                </p>
              )}
              {order.tracking && (
                <p className="mt-3 break-words text-sm">
                  <span className="font-semibold">Tracking reference: </span>
                  {order.tracking}
                </p>
              )}
              <p className="mt-3 text-xs text-ink-muted">
                Last updated {formatDate(order.updatedAt)}
              </p>
            </section>
          </div>
          {returned && (
            <section
              className="rounded-card border border-accent/30 bg-white p-5"
              aria-labelledby="return-heading"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="return-heading" className="font-display text-lg font-bold text-primary">
                  Your return request
                </h2>
                <ReturnStatusBadge status={returned.status} />
              </div>
              <p className="mt-3 whitespace-pre-line break-words text-sm text-ink-muted">
                {returned.reason}
              </p>
              {returned.decisionNote && (
                <p className="mt-3 break-words text-sm">
                  <span className="font-semibold">Store update: </span>
                  {returned.decisionNote}
                </p>
              )}
              {returned.status === 'refunded' && (
                <p className="mt-3 text-sm font-semibold text-accent-dark">
                  Refund recorded: {formatPKR(returned.refundAmount)}
                </p>
              )}
              <p className="mt-3 text-xs text-ink-muted">
                Requested {formatDate(returned.createdAt)}
              </p>
            </section>
          )}
        </div>
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-40">
          <section className="rounded-card border border-line bg-white p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-primary">Order summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt>Subtotal</dt>
                <dd className="font-semibold tabular-nums">{formatPKR(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="break-words">
                    Discount{order.coupon ? ` (${order.coupon})` : ''}
                  </dt>
                  <dd className="shrink-0 font-semibold text-accent-dark">
                    −{formatPKR(order.discount)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt>Delivery</dt>
                <dd className="font-semibold">
                  {order.deliveryFee === 0 ? 'Free' : formatPKR(order.deliveryFee)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-line pt-4">
                <dt className="font-bold">Order total</dt>
                <dd className="font-display text-xl font-bold tabular-nums text-primary">
                  {formatPKR(order.total)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-line pt-3">
                <dt>Payment method</dt>
                <dd className="text-right font-semibold">
                  {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Bank transfer'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>Payment status</dt>
                <dd className="font-semibold">
                  {{ pending: 'Pending', paid: 'Paid', refunded: 'Refunded' }[order.paymentStatus]}
                </dd>
              </div>
            </dl>
          </section>
          {order.status === 'confirmed' && (
            <section className="rounded-card border border-line bg-white p-5">
              <h2 className="font-display text-base font-bold text-primary">Changed your mind?</h2>
              <p className="mt-2 text-sm text-ink-muted">
                You can cancel this confirmed order before it moves to packing.
              </p>
              {!cancelOpen ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setCancelOpen(true)}
                  aria-expanded={false}
                  aria-controls="cancel-confirmation"
                  className="btn-ghost mt-4 w-full text-red-700"
                >
                  Cancel order
                </button>
              ) : (
                <div
                  id="cancel-confirmation"
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3"
                >
                  <p className="text-sm font-semibold text-red-700">Cancel this order?</p>
                  <p className="mt-2 text-xs text-red-700">
                    This cannot be undone. You can place a new order later.
                  </p>
                  <button
                    ref={cancelButton}
                    type="button"
                    disabled={busy}
                    onClick={() => void changeOrder('cancel')}
                    className="btn mt-3 w-full bg-red-700 text-white hover:bg-red-800"
                  >
                    {busy ? 'Cancelling…' : 'Yes, cancel order'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setCancelOpen(false)}
                    className="btn-ghost mt-2 w-full"
                  >
                    Keep my order
                  </button>
                </div>
              )}
            </section>
          )}
          {order.status === 'delivered' && !returned && (
            <section className="rounded-card border border-line bg-white p-5">
              <h2 className="font-display text-base font-bold text-primary">
                Need to return your order?
              </h2>
              {returnError ? (
                <>
                  <p role="alert" className="mt-2 text-sm text-red-700">
                    {returnError}
                  </p>
                  <button type="button" onClick={reload} className="btn-ghost mt-3 w-full">
                    Retry return details
                  </button>
                </>
              ) : !returnLoaded ? (
                <p role="status" className="mt-2 text-sm text-ink-muted">
                  Checking return details…
                </p>
              ) : !returnOpen ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setReturnOpen(true)}
                  aria-expanded={false}
                  aria-controls="return-form"
                  className="btn-outline mt-4 w-full"
                >
                  <RotateCcw size={17} aria-hidden="true" /> Request a return
                </button>
              ) : (
                <form id="return-form" onSubmit={submitReturn} className="mt-4">
                  <label htmlFor="return-reason" className="text-sm font-semibold">
                    Reason for return
                  </label>
                  <textarea
                    ref={returnReason}
                    id="return-reason"
                    name="reason"
                    required
                    maxLength={2000}
                    rows={4}
                    className="field mt-2 resize-y"
                    placeholder="Tell us what went wrong"
                    disabled={busy}
                  />
                  <button disabled={busy} className="btn-primary mt-3 w-full">
                    {busy ? 'Sending…' : 'Submit return request'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setReturnOpen(false)}
                    className="btn-ghost mt-2 w-full"
                  >
                    Keep shopping
                  </button>
                </form>
              )}
            </section>
          )}
          {order.status === 'delivered' && (
            <Link href="/account#reviews" className="btn-ghost w-full">
              Review your delivered products
            </Link>
          )}
          <Link href="/" className="btn-primary w-full">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  )
}
