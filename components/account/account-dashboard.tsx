'use client'

import {
  ArrowRight,
  Heart,
  LoaderCircle,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { OrderStatusBadge, ReturnStatusBadge } from '@/components/account/order-detail'
import { publishWishlist } from '@/components/product/wishlist-button'
import { useAuth } from '@/lib/auth-context'
import { request } from '@/lib/client-api'
import type {
  AccountAction,
  AccountMutationResponse,
  AccountResponse,
  OrderItem,
  OrderStatus,
  User,
} from '@/lib/commerce/types'
import { formatDate, formatPKR, pluralise } from '@/lib/format'

export function AccountDashboard({ ordersOnly = false }: { ordersOnly?: boolean }) {
  const { user, loading, logout } = useAuth()
  const next = ordersOnly ? '/account/orders' : '/account'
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
        <section className="mx-auto max-w-xl rounded-card border border-line bg-white p-6 text-center sm:p-10">
          <ShieldCheck size={36} className="mx-auto text-accent-dark" aria-hidden="true" />
          <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-accent-dark">
            YOUR ROZANA KART ACCOUNT
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold text-primary">
            Make yourself at home.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-ink-muted">
            Your orders, favourite finds and saved addresses. Sign in to keep everything together.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link className="btn-primary" href={`/account/login?next=${encodeURIComponent(next)}`}>
              Sign in
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link
              className="btn-outline"
              href={`/account/register?next=${encodeURIComponent(next)}`}
            >
              Create account
            </Link>
          </div>
        </section>
      </div>
    )
  return <AccountContent key={user.id} user={user} logout={logout} ordersOnly={ordersOnly} />
}

function AccountContent({
  user,
  logout,
  ordersOnly,
}: {
  user: User
  logout: () => Promise<void>
  ordersOnly: boolean
}) {
  const router = useRouter()
  const [data, setData] = useState<AccountResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState('')
  const [filter, setFilter] = useState<'all' | OrderStatus>('all')
  const mutation = useRef(false)

  useEffect(() => {
    let active = true
    void request<AccountResponse>('/api/account')
      .then((account) => {
        if (account.user.id !== user.id)
          throw new Error('Please sign in again to view your account.')
        if (active) setData(account)
      })
      .catch((cause: unknown) => {
        if (active)
          setLoadError(cause instanceof Error ? cause.message : 'Could not load your account.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user.id, attempt])

  function reload() {
    setLoading(true)
    setLoadError('')
    setError('')
    setNotice('')
    setAttempt((value) => value + 1)
  }

  useEffect(() => {
    const update = (event: Event) => {
      const detail = (
        event as CustomEvent<{ userId: string; wishlist: AccountResponse['wishlist'] }>
      ).detail
      if (detail?.userId === user.id)
        setData((current) => (current ? { ...current, wishlist: detail.wishlist } : current))
    }
    window.addEventListener('rozana-kart:wishlist', update)
    return () => window.removeEventListener('rozana-kart:wishlist', update)
  }, [user.id])

  async function updateAccount(
    action: AccountAction,
    key: string,
  ): Promise<AccountMutationResponse | null> {
    if (mutation.current || loading) return null
    mutation.current = true
    setBusy(key)
    setError('')
    setNotice('')
    try {
      const response = await request<AccountMutationResponse>('/api/account', action)
      if ('user' in response) {
        if (response.user.id !== user.id)
          throw new Error('Please sign in again to update your account.')
        setData(response)
        if (action.action === 'wishlist') publishWishlist(response)
      }
      return response
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update your account.')
      return null
    } finally {
      mutation.current = false
      setBusy('')
    }
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const action: AccountAction = {
      action: 'address',
      name: String(values.get('name') ?? '').trim(),
      phone: String(values.get('phone') ?? '').trim(),
      city: String(values.get('city') ?? '').trim(),
      address: String(values.get('address') ?? '').trim(),
    }
    if (
      !action.name ||
      !action.city ||
      !action.address ||
      !/^[+\d()\s-]{7,30}$/.test(action.phone)
    ) {
      setError('Enter a name, a valid phone number, a city and a complete address.')
      return
    }
    const response = await updateAccount(action, 'address')
    if (response && 'addresses' in response) {
      form.reset()
      setNotice('Your delivery address has been saved.')
    }
  }

  const delivered = new Map<string, OrderItem>()
  for (const order of data?.orders ?? [])
    if (order.status === 'delivered')
      for (const item of order.items) delivered.set(item.productId, item)
  async function saveReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const action: AccountAction = {
      action: 'review',
      productId: String(values.get('productId') ?? ''),
      rating: Number(values.get('rating')),
      title: String(values.get('title') ?? '').trim(),
      body: String(values.get('body') ?? '').trim(),
    }
    if (
      !delivered.has(action.productId) ||
      !Number.isInteger(action.rating) ||
      action.rating < 1 ||
      action.rating > 5 ||
      !action.title ||
      !action.body
    ) {
      setError('Choose a delivered product and complete your rating, title and review.')
      return
    }
    const response = await updateAccount(action, 'review')
    if (response && 'review' in response && response.review.verifiedPurchase) {
      form.reset()
      setNotice('Thank you. Your verified purchase review has been published.')
    }
  }
  async function signOut() {
    if (mutation.current) return
    mutation.current = true
    setBusy('logout')
    setError('')
    try {
      await logout()
      router.replace('/account/login')
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign out. Please try again.')
    } finally {
      mutation.current = false
      setBusy('')
    }
  }

  if (!data)
    return (
      <div className="shell py-16">
        {loading ? (
          <p role="status" className="flex items-center gap-2 text-sm text-ink-muted">
            <LoaderCircle size={18} className="motion-safe:animate-spin" aria-hidden="true" />{' '}
            Loading your account…
          </p>
        ) : (
          <section className="mx-auto max-w-lg rounded-card border border-line bg-white p-6 text-center">
            <h1 className="font-display text-2xl font-bold text-primary">
              Your account could not load
            </h1>
            <p role="alert" className="mt-3 text-sm text-red-700">
              {loadError}
            </p>
            <button type="button" onClick={reload} className="btn-primary mt-6">
              Try again
            </button>
            <Link
              href="/account/login"
              className="mt-5 block text-sm font-semibold text-primary underline"
            >
              Sign in again
            </Link>
          </section>
        )}
      </div>
    )

  const visibleOrders = data.orders.filter((order) => filter === 'all' || order.status === filter)
  const activeTotal = data.orders
    .filter((order) => order.status !== 'cancelled')
    .reduce((sum, order) => sum + order.total, 0)
  const disabled = Boolean(busy) || loading
  const nav = [
    { id: 'orders', label: 'My orders', icon: Package },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'addresses', label: 'Saved addresses', icon: MapPin },
    { id: 'returns', label: 'Returns', icon: RotateCcw },
    { id: 'reviews', label: 'Verified reviews', icon: Star },
  ]
  return (
    <div className="shell py-8 sm:py-12">
      <header className="rounded-card bg-primary p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
              YOUR EVERYDAY, ALL IN ONE PLACE
            </p>
            <h1 className="mt-3 break-words font-display text-2xl font-bold sm:text-3xl">
              {ordersOnly ? 'Your orders' : `Hello, ${data.user.name}.`}
            </h1>
            <p className="mt-3 break-all text-sm text-white/80">{data.user.email}</p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => void signOut()}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/30 px-4 text-sm font-semibold transition-colors hover:bg-white/10 disabled:opacity-50"
          >
            <LogOut size={17} aria-hidden="true" />
            {busy === 'logout' ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </header>
      <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Orders placed', String(data.orders.length)],
          ['Order value · excluding cancelled', formatPKR(activeTotal)],
          ['Saved favourites', String(data.wishlist.length)],
          ['Return requests', String(data.returns.length)],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-card border border-line bg-white p-4 sm:p-5">
            <dt className="text-xs leading-relaxed text-ink-muted">{label}</dt>
            <dd className="mt-2 break-words font-display text-xl font-bold tabular-nums text-primary sm:text-2xl">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={ordersOnly ? '/account' : '/'}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"
        >
          {ordersOnly ? 'Back to my account' : 'Continue shopping'}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <button type="button" disabled={disabled} onClick={reload} className="btn-ghost">
          <RefreshCw
            size={16}
            className={loading ? 'motion-safe:animate-spin' : ''}
            aria-hidden="true"
          />
          {loading ? 'Refreshing…' : 'Refresh account'}
        </button>
      </div>
      {(error || loadError) && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error || loadError}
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
      <div
        className={`mt-6 grid items-start gap-6 ${ordersOnly ? '' : 'lg:grid-cols-[13rem_minmax(0,1fr)]'}`}
      >
        {!ordersOnly && (
          <nav
            aria-label="Account sections"
            className="flex flex-wrap gap-2 lg:sticky lg:top-40 lg:flex-col"
          >
            {nav.map(({ id, label, icon: Icon }) => (
              <a
                key={id}
                href={`#${id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-primary transition-colors hover:border-accent hover:bg-accent/5"
              >
                <Icon size={17} aria-hidden="true" />
                {label}
              </a>
            ))}
          </nav>
        )}
        <div className="min-w-0 space-y-6">
          <Section
            id="orders"
            title="My orders"
            description="Follow each order from confirmation to your doorstep."
          >
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-muted">
                {visibleOrders.length} {pluralise(visibleOrders.length, 'order')}
              </p>
              <label
                className="flex items-center gap-2 text-sm font-semibold"
                htmlFor="order-status-filter"
              >
                Status
                <select
                  id="order-status-filter"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value as typeof filter)}
                  className="field w-auto"
                >
                  <option value="all">All orders</option>
                  {(['confirmed', 'packed', 'shipped', 'delivered', 'cancelled'] as const).map(
                    (status) => (
                      <option key={status} value={status}>
                        {status[0].toUpperCase() + status.slice(1)}
                      </option>
                    ),
                  )}
                </select>
              </label>
            </div>
            {visibleOrders.length === 0 ? (
              <Empty>
                Your{' '}
                {filter === 'all'
                  ? 'orders will appear here after checkout'
                  : `${filter} orders will appear here`}
                .{' '}
                <Link href="/" className="font-semibold text-primary underline underline-offset-4">
                  Find your next favourite
                </Link>
                .
              </Empty>
            ) : (
              <ul className="mt-4 space-y-3">
                {visibleOrders.map((order) => (
                  <li key={order.id} className="rounded-lg border border-line p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Link
                        href={`/account/orders/${encodeURIComponent(order.id)}`}
                        className="min-w-0 break-all text-sm font-bold text-primary underline-offset-4 hover:underline"
                      >
                        Order {order.id}
                      </Link>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="mt-2 text-xs text-ink-muted">
                      {formatDate(order.placedAt)} ·{' '}
                      {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
                    </p>
                    <p className="mt-3 break-words text-sm text-ink-muted">
                      {order.items.map((item) => item.name).join(', ')}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="font-display text-lg font-bold tabular-nums text-primary">
                        {formatPKR(order.total)}
                      </p>
                      <Link
                        href={`/account/orders/${encodeURIComponent(order.id)}`}
                        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"
                      >
                        View order<span className="sr-only"> {order.id}</span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          {!ordersOnly && (
            <>
              <Section
                id="wishlist"
                title="Your wishlist"
                description="Good finds, saved for another day."
              >
                {data.wishlist.length === 0 ? (
                  <Empty>
                    No favourites saved yet.{' '}
                    <Link
                      href="/"
                      className="font-semibold text-primary underline underline-offset-4"
                    >
                      Explore the collection
                    </Link>
                    .
                  </Empty>
                ) : (
                  <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {data.wishlist.map((product) => (
                      <li key={product.id} className="min-w-0 rounded-lg border border-line p-3">
                        <Link href={`/product/${product.slug}`} className="block">
                          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-surface">
                            {product.images[0] ? (
                              <Image
                                src={product.images[0]}
                                alt={product.name}
                                fill
                                sizes="(min-width: 1280px) 25vw, (min-width: 640px) 40vw, 90vw"
                                unoptimized={!product.images[0].startsWith('/')}
                                className="object-cover"
                              />
                            ) : (
                              <Package
                                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-ink-muted"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <h3 className="mt-3 break-words text-sm font-semibold text-ink">
                            {product.name}
                          </h3>
                        </Link>
                        <p className="mt-2 font-bold text-primary">
                          {formatPKR(product.sellingPrice)}
                        </p>
                        {product.availability === 'out_of_stock' && (
                          <p className="mt-1 text-xs text-ink-muted">Out of stock</p>
                        )}
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={async () => {
                            const result = await updateAccount(
                              { action: 'wishlist', productId: product.id },
                              `wishlist:${product.id}`,
                            )
                            if (result) setNotice('Your wishlist has been updated.')
                          }}
                          className="btn-ghost mt-3 w-full"
                          aria-label={`Remove ${product.name} from wishlist`}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                          {busy === `wishlist:${product.id}` ? 'Removing…' : 'Remove'}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
              <Section
                id="addresses"
                title="Saved addresses"
                description="Keep your delivery details ready for next time."
              >
                {data.addresses.length === 0 ? (
                  <Empty>You have no saved addresses yet.</Empty>
                ) : (
                  <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                    {data.addresses.map((address) => (
                      <li
                        key={address.id}
                        className="rounded-lg border border-line bg-surface/50 p-4"
                      >
                        <address className="break-words text-sm not-italic leading-relaxed text-ink-muted">
                          <p className="font-semibold text-ink">{address.name}</p>
                          <p className="mt-2 whitespace-pre-line">{address.address}</p>
                          <p>{address.city}</p>
                          <p className="mt-2">{address.phone}</p>
                        </address>
                      </li>
                    ))}
                  </ul>
                )}
                {data.addresses.length >= 20 ? (
                  <p className="mt-5 text-sm text-ink-muted">
                    You have reached the limit of 20 saved addresses.
                  </p>
                ) : (
                  <form onSubmit={saveAddress} className="mt-6 border-t border-line pt-5">
                    <h3 className="font-display text-base font-bold text-primary">
                      Add a delivery address
                    </h3>
                    <fieldset disabled={disabled} className="mt-4 grid gap-4 sm:grid-cols-2">
                      <legend className="sr-only">New address details</legend>
                      <label className="text-sm font-semibold">
                        Full name
                        <input
                          name="name"
                          required
                          maxLength={100}
                          defaultValue={data.user.name}
                          autoComplete="name"
                          className="field mt-2"
                        />
                      </label>
                      <label className="text-sm font-semibold">
                        Phone number
                        <input
                          name="phone"
                          type="tel"
                          required
                          minLength={7}
                          maxLength={30}
                          autoComplete="tel"
                          className="field mt-2"
                          placeholder="03XX XXXXXXX"
                        />
                      </label>
                      <label className="text-sm font-semibold">
                        City
                        <input
                          name="city"
                          required
                          maxLength={100}
                          autoComplete="address-level2"
                          className="field mt-2"
                        />
                      </label>
                      <label className="text-sm font-semibold sm:col-span-2">
                        Complete address
                        <textarea
                          name="address"
                          required
                          maxLength={500}
                          rows={3}
                          autoComplete="street-address"
                          className="field mt-2 resize-y"
                          placeholder="House, street, area and any useful landmark"
                        />
                      </label>
                      <button className="btn-primary sm:justify-self-start">
                        {busy === 'address' ? 'Saving…' : 'Save address'}
                      </button>
                    </fieldset>
                  </form>
                )}
              </Section>
              <Section
                id="returns"
                title="Returns"
                description="Updates on your return requests, straight from the store."
              >
                {data.returns.length === 0 ? (
                  <Empty>
                    No return requests. If you need help with a delivered order, open its details to
                    request a return.
                  </Empty>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {data.returns.map((returned) => (
                      <li key={returned.id} className="rounded-lg border border-line p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <Link
                            href={`/account/orders/${encodeURIComponent(returned.orderId)}`}
                            className="break-all text-sm font-semibold text-primary underline underline-offset-4"
                          >
                            Order {returned.orderId}
                          </Link>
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
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
              <Section
                id="reviews"
                title="Verified purchase reviews"
                description="Share your experience with products you have received."
              >
                {delivered.size === 0 ? (
                  <Empty>
                    Once an order is delivered, its products will be available here to review.
                  </Empty>
                ) : (
                  <form onSubmit={saveReview} className="mt-5">
                    <fieldset disabled={disabled} className="grid gap-4 sm:grid-cols-2">
                      <legend className="sr-only">Review a delivered product</legend>
                      <label className="text-sm font-semibold sm:col-span-2">
                        Delivered product
                        <select name="productId" required defaultValue="" className="field mt-2">
                          <option value="" disabled>
                            Choose a product you received
                          </option>
                          {Array.from(delivered.values()).map((item) => (
                            <option key={item.productId} value={item.productId}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-sm font-semibold">
                        Your rating
                        <select name="rating" required defaultValue="" className="field mt-2">
                          <option value="" disabled>
                            Choose a rating
                          </option>
                          {[5, 4, 3, 2, 1].map((rating) => (
                            <option key={rating} value={rating}>
                              {rating} {pluralise(rating, 'star')}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-sm font-semibold sm:col-span-2">
                        Review title
                        <input
                          name="title"
                          required
                          maxLength={160}
                          className="field mt-2"
                          placeholder="What stood out?"
                        />
                      </label>
                      <label className="text-sm font-semibold sm:col-span-2">
                        Your review
                        <textarea
                          name="body"
                          required
                          maxLength={2000}
                          rows={4}
                          className="field mt-2 resize-y"
                          placeholder="Tell other shoppers about your purchase"
                        />
                      </label>
                      <p className="text-xs leading-relaxed text-ink-muted sm:col-span-2">
                        One review per product. Your review will be marked as a verified purchase.
                      </p>
                      <button className="btn-primary sm:justify-self-start">
                        <ShieldCheck size={17} aria-hidden="true" />
                        {busy === 'review' ? 'Publishing…' : 'Publish review'}
                      </button>
                    </fieldset>
                  </form>
                )}
              </Section>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-44 rounded-card border border-line bg-white p-4 sm:p-6"
    >
      <h2 id={`${id}-heading`} className="font-display text-xl font-bold text-primary">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>
      {children}
    </section>
  )
}
function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 rounded-lg border border-dashed border-line bg-surface/50 p-5 text-sm leading-relaxed text-ink-muted">
      {children}
    </p>
  )
}
