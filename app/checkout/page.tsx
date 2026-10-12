'use client'

import { AlertCircle, ArrowLeft, Lock, Wallet } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { request } from '@/lib/client-api'
import type {
  OrderResponse,
  AccountResponse,
  StoreSettings,
  QuoteResponse,
} from '@/lib/commerce/types'

import { CartSummary } from '@/components/cart/cart-summary'
import { useCart } from '@/lib/cart/cart-context'
import { PAKISTAN_CITIES, PHONE_PATTERN } from '@/lib/constants'
import { formatPKR, pluralise } from '@/lib/format'
import type { OrderCustomer } from '@/lib/types'

type Field = keyof OrderCustomer
type Errors = Partial<Record<Field, string>>

const EMPTY: OrderCustomer = { name: '', phone: '', city: '', address: '' }

function validate(values: OrderCustomer): Errors {
  const errors: Errors = {}

  if (values.name.trim().length < 3) {
    errors.name = 'Please enter your full name (at least 3 characters).'
  }

  const phone = values.phone.replace(/[\s-]/g, '')
  if (!phone) errors.phone = 'We need a phone number to confirm your order.'
  else if (!PHONE_PATTERN.test(phone)) {
    errors.phone = 'Enter a valid Pakistani mobile number, e.g. 03001234567.'
  }

  if (!values.city) errors.city = 'Please choose your city.'

  if (values.address.trim().length < 12) {
    errors.address = 'Please give a complete address — house/flat, street and area.'
  }

  return errors
}

export default function CheckoutPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const attempt = useRef<{ signature: string; id: string } | null>(null)
  const [submitError, setSubmitError] = useState('')
  const [coupon, setCoupon] = useState('')
  const [payment, setPayment] = useState<'cod' | 'bank_transfer'>('cod')
  const [settings, setSettings] = useState<StoreSettings | null>(null)
  const [quoteState, setQuoteState] = useState<{ key: string; data: QuoteResponse } | null>(null)
  const [quoteBusy, setQuoteBusy] = useState(false)
  const [quoteError, setQuoteError] = useState('')
  const { items, hydrated, itemCount, subtotal, deliveryFee, total, clear } = useCart()

  const basketKey = JSON.stringify(
    items.map(({ productId, size, color, quantity }) => ({ productId, size, color, quantity })),
  )
  const quote = quoteState?.key === basketKey ? quoteState.data : null
  const [values, setValues] = useState<OrderCustomer>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    request<{ settings: StoreSettings }>('/api/store')
      .then((r) => setSettings(r.settings))
      .catch(() => {})
  }, [])
  useEffect(() => {
    if (user)
      request<AccountResponse>('/api/account')
        .then((r) => {
          if (r.addresses[0]) {
            const { name, phone, city, address } = r.addresses[0]
            setValues({ name, phone, city, address })
          } else setValues((v) => ({ ...v, name: user.name }))
        })
        .catch(() => {})
  }, [user])
  useEffect(() => {
    if (!hydrated || !items.length) return
    let active = true
    request<QuoteResponse>('/api/checkout/quote', { items: JSON.parse(basketKey), coupon: '' })
      .then((data) => {
        if (active) setQuoteState({ key: basketKey, data })
      })
      .catch((e) => {
        if (active) setQuoteError(e instanceof Error ? e.message : 'Unable to verify the cart')
      })
    return () => {
      active = false
    }
  }, [basketKey, hydrated, items.length])
  const applyCoupon = async () => {
    setQuoteBusy(true)
    setQuoteError('')
    try {
      setQuoteState({
        key: basketKey,
        data: await request<QuoteResponse>('/api/checkout/quote', {
          items: JSON.parse(basketKey),
          coupon,
        }),
      })
    } catch (e) {
      setQuoteState(null)
      setQuoteError(e instanceof Error ? e.message : 'Unable to validate coupon')
    } finally {
      setQuoteBusy(false)
    }
  }
  const update = (field: Field, value: string) => {
    const next = { ...values, [field]: value }
    setValues(next)
    // Only re-validate a field the user has already left, so errors don't
    // appear while they are still mid-typing.
    if (touched[field]) setErrors(validate(next))
  }

  const blur = (field: Field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    setErrors(validate(values))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    setTouched({ name: true, phone: true, city: true, address: true })

    if (Object.keys(found).length > 0) {
      const first = document.getElementById(`field-${Object.keys(found)[0]}`)
      first?.focus()
      first?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }

    if (!user || submitting) return
    if (!quote || (quote.coupon ?? '') !== coupon.trim().toUpperCase()) {
      setSubmitError(
        'Please check the current prices and apply your coupon before placing the order.',
      )
      return
    }
    setSubmitting(true)
    setSubmitError('')
    const payload = {
      items: items.map(({ productId, size, color, quantity }) => ({
        productId,
        size,
        color,
        quantity,
      })),
      customer: {
        ...values,
        name: values.name.trim(),
        phone: values.phone.replace(/[\s-]/g, ''),
        address: values.address.trim(),
      },
      coupon,
      paymentMethod: payment,
    }
    const signature = JSON.stringify(payload)
    if (attempt.current?.signature !== signature)
      attempt.current = { signature, id: crypto.randomUUID() }
    try {
      const result = await request<OrderResponse>('/api/orders', {
        ...payload,
        idempotencyKey: attempt.current!.id,
      })
      clear()
      router.push('/order-confirmation/' + result.order.id)
    } catch (e) {
      setSubmitError(
        e instanceof Error ? e.message : 'Order could not be saved. Your cart is unchanged.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!hydrated || authLoading) {
    return (
      <div className="shell py-16">
        <p className="text-sm text-ink-muted">Loading checkout…</p>
      </div>
    )
  }

  if (!user)
    return (
      <div className="shell py-16">
        <div className="mx-auto max-w-lg rounded-card border border-line bg-white p-8">
          <h1 className="font-display text-3xl font-bold text-primary">
            Your order, in one place.
          </h1>
          <p className="my-4 text-ink-muted">
            Sign in to save your order, track its progress and manage returns. Your cart will stay
            here.
          </p>
          <Link className="btn-primary" href="/account/login?next=/checkout">
            Sign in to checkout
          </Link>
          <Link className="btn-ghost ml-2 mt-2" href="/account/register?next=/checkout">
            Create account
          </Link>
        </div>
      </div>
    )
  if (items.length === 0) {
    return (
      <div className="shell py-16 sm:py-24">
        <div className="mx-auto max-w-md text-center">
          <h1 className="font-display text-display font-bold text-primary">Nothing to check out</h1>
          <p className="mt-3 text-sm text-ink-muted">
            Your cart is empty, so there is nothing to order just yet.
          </p>
          <Link href="/" className="btn-primary mt-6">
            Start Shopping
          </Link>
        </div>
      </div>
    )
  }

  const errorClass = (field: Field) => (touched[field] && errors[field] ? 'field-error' : '')
  const describedBy = (field: Field) =>
    touched[field] && errors[field] ? `error-${field}` : undefined

  return (
    <div className="shell pb-28 pt-6 lg:pb-14">
      <Link
        href="/cart"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to cart
      </Link>

      <h1 className="mt-3 font-display text-display font-bold text-primary">Checkout</h1>
      <p className="mt-1.5 text-sm text-ink-muted">
        {itemCount} {pluralise(itemCount, 'item')} · Cash on Delivery
      </p>

      {submitError && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {submitError}
        </p>
      )}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start lg:gap-8"
      >
        <div className="min-w-0 space-y-4">
          <fieldset className="rounded-card border border-line bg-white p-4 sm:p-5">
            <legend className="px-1 font-display text-subheading font-semibold text-ink">
              Delivery details
            </legend>

            <div className="mt-3 space-y-4">
              <div>
                <label htmlFor="field-name" className="mb-1.5 block text-sm font-semibold text-ink">
                  Full name <span className="text-red-600">*</span>
                </label>
                <input
                  id="field-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={values.name}
                  onChange={(e) => update('name', e.target.value)}
                  onBlur={() => blur('name')}
                  aria-invalid={Boolean(touched.name && errors.name)}
                  aria-describedby={describedBy('name')}
                  placeholder="e.g. Ahmed Raza"
                  className={`field ${errorClass('name')}`}
                />
                <FieldError id="error-name" message={touched.name ? errors.name : undefined} />
              </div>

              <div>
                <label
                  htmlFor="field-phone"
                  className="mb-1.5 block text-sm font-semibold text-ink"
                >
                  Mobile number <span className="text-red-600">*</span>
                </label>
                <input
                  id="field-phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={13}
                  value={values.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  onBlur={() => blur('phone')}
                  aria-invalid={Boolean(touched.phone && errors.phone)}
                  aria-describedby={describedBy('phone') ?? 'phone-hint'}
                  placeholder="03001234567"
                  className={`field ${errorClass('phone')}`}
                />
                {!(touched.phone && errors.phone) && (
                  <p id="phone-hint" className="mt-1.5 text-xs text-ink-faint">
                    We call this number to confirm your order before dispatch.
                  </p>
                )}
                <FieldError id="error-phone" message={touched.phone ? errors.phone : undefined} />
              </div>

              <div>
                <label htmlFor="field-city" className="mb-1.5 block text-sm font-semibold text-ink">
                  City <span className="text-red-600">*</span>
                </label>
                <select
                  id="field-city"
                  name="city"
                  autoComplete="address-level2"
                  value={values.city}
                  onChange={(e) => update('city', e.target.value)}
                  onBlur={() => blur('city')}
                  aria-invalid={Boolean(touched.city && errors.city)}
                  aria-describedby={describedBy('city')}
                  className={`field ${errorClass('city')}`}
                >
                  <option value="">Select your city…</option>
                  {PAKISTAN_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                <FieldError id="error-city" message={touched.city ? errors.city : undefined} />
              </div>

              <div>
                <label
                  htmlFor="field-address"
                  className="mb-1.5 block text-sm font-semibold text-ink"
                >
                  Complete address <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="field-address"
                  name="address"
                  rows={4}
                  autoComplete="street-address"
                  value={values.address}
                  onChange={(e) => update('address', e.target.value)}
                  onBlur={() => blur('address')}
                  aria-invalid={Boolean(touched.address && errors.address)}
                  aria-describedby={describedBy('address')}
                  placeholder="House / flat number, street, block, area and any landmark"
                  className={`field resize-y ${errorClass('address')}`}
                />
                <FieldError
                  id="error-address"
                  message={touched.address ? errors.address : undefined}
                />
              </div>
            </div>
          </fieldset>

          <div className="rounded-card border border-line bg-white p-4 sm:p-5">
            <h2 className="font-display text-subheading font-semibold text-ink">Payment method</h2>
            <label className="mt-3 flex gap-2 text-sm">
              <input
                type="radio"
                name="payment"
                value="cod"
                checked={payment === 'cod'}
                onChange={() => setPayment('cod')}
              />
              Cash on delivery
            </label>
            {settings?.bankInstructions && (
              <label className="mt-3 flex gap-2 text-sm">
                <input
                  type="radio"
                  name="payment"
                  value="bank_transfer"
                  checked={payment === 'bank_transfer'}
                  onChange={() => setPayment('bank_transfer')}
                />
                Bank transfer · verified manually by the store
              </label>
            )}
            {payment === 'bank_transfer' && (
              <p className="mt-3 whitespace-pre-wrap rounded-lg bg-surface p-4 text-sm">
                {settings?.bankInstructions}
              </p>
            )}
            <div className="mt-3 flex items-start gap-3 rounded-lg border-2 border-primary bg-primary/5 p-3.5">
              <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-ink">Cash on Delivery</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Pay the confirmed order total when your parcel arrives, or follow the bank
                  instructions above. Card payment is not available yet.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:sticky lg:top-40">
          <div className="mb-3 rounded-card border border-line bg-white p-4">
            <label htmlFor="coupon" className="block text-sm font-semibold">
              Have a coupon?
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="coupon"
                className="field min-w-0"
                value={coupon}
                maxLength={40}
                onChange={(e) => {
                  setCoupon(e.target.value.toUpperCase())
                  setQuoteState(null)
                }}
                placeholder="Coupon code"
              />
              <button
                type="button"
                className="btn-outline"
                disabled={quoteBusy}
                onClick={applyCoupon}
              >
                {quoteBusy ? 'Checking…' : 'Apply'}
              </button>
            </div>
            {quoteError && (
              <p role="alert" className="mt-2 text-xs text-red-700">
                {quoteError}
              </p>
            )}
            {quote && (
              <p role="status" className="mt-2 text-xs text-accent-dark">
                {quote.discount > 0
                  ? 'Discount: ' + formatPKR(quote.discount)
                  : 'Current prices checked'}
              </p>
            )}
          </div>
          <CartSummary
            subtotal={quote?.subtotal ?? subtotal}
            deliveryFee={quote?.deliveryFee ?? deliveryFee}
            total={quote?.total ?? total}
            discount={quote?.discount ?? 0}
          >
            <div className="space-y-3">
              <ul className="space-y-2.5 border-t border-line pt-3">
                {items.map((item) => (
                  <li key={item.key} className="flex items-center gap-2.5">
                    <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded bg-surface">
                      <Image src={item.image} alt="" fill sizes="40px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink">{item.name}</p>
                      <p className="text-[11px] text-ink-faint">
                        {item.size} · {item.color} · ×{item.quantity}
                      </p>
                    </div>
                    <p className="text-xs font-semibold tabular-nums text-ink">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>

              <button
                type="submit"
                disabled={submitting || !quote || quoteBusy}
                className="btn-primary w-full"
              >
                <Lock className="h-4 w-4" />
                {submitting ? 'Placing order…' : 'Place Order'}
              </button>
              <p className="text-center text-xs text-ink-faint">
                Stock, prices and coupons are verified before your order is saved.
              </p>
            </div>
          </CartSummary>
        </div>

        {/* Mobile submit bar — the desktop button sits in a sidebar that is off-screen here. */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-ink-muted">
                {payment === 'cod' ? 'Pay on delivery' : 'Bank transfer'}
              </p>
              <p className="font-display text-lg font-bold tabular-nums text-primary">
                {formatPKR(quote?.total ?? total)}
              </p>
            </div>
            <button type="submit" disabled={submitting} className="btn-primary flex-1">
              {submitting ? 'Placing…' : 'Place Order'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-600"
    >
      <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  )
}
