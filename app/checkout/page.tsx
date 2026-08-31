'use client'

import { AlertCircle, ArrowLeft, Lock, Wallet } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { CartSummary } from '@/components/cart/cart-summary'
import { useCart } from '@/lib/cart/cart-context'
import { PAKISTAN_CITIES, PHONE_PATTERN } from '@/lib/constants'
import { formatPKR, pluralise } from '@/lib/format'
import { createOrder, saveOrder } from '@/lib/services/orders'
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
  const { items, hydrated, itemCount, subtotal, deliveryFee, total, clear } = useCart()

  const [values, setValues] = useState<OrderCustomer>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({})
  const [submitting, setSubmitting] = useState(false)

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

  const handleSubmit = (event: React.FormEvent) => {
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

    setSubmitting(true)
    const order = createOrder(items, {
      ...values,
      name: values.name.trim(),
      phone: values.phone.replace(/[\s-]/g, ''),
      address: values.address.trim(),
    })
    saveOrder(order)
    clear()
    router.push(`/order-confirmation/${order.id}`)
  }

  if (!hydrated) {
    return (
      <div className="shell py-16">
        <p className="text-sm text-ink-muted">Loading checkout…</p>
      </div>
    )
  }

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
            <div className="mt-3 flex items-start gap-3 rounded-lg border-2 border-primary bg-primary/5 p-3.5">
              <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-ink">Cash on Delivery</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Pay {formatPKR(total)} in cash when the rider hands over your parcel. Online
                  payment is not available yet.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:sticky lg:top-40">
          <CartSummary subtotal={subtotal} deliveryFee={deliveryFee} total={total}>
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

              <button type="submit" disabled={submitting} className="btn-primary w-full">
                <Lock className="h-4 w-4" />
                {submitting ? 'Placing order…' : 'Place Order'}
              </button>
              <p className="text-center text-xs text-ink-faint">
                By placing this order you agree to pay on delivery.
              </p>
            </div>
          </CartSummary>
        </div>

        {/* Mobile submit bar — the desktop button sits in a sidebar that is off-screen here. */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-ink-muted">Pay on delivery</p>
              <p className="font-display text-lg font-bold tabular-nums text-primary">
                {formatPKR(total)}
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
