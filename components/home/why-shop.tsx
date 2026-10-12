import { PackageCheck, RefreshCw, Truck, Wallet } from 'lucide-react'
import { DELIVERY } from '@/lib/constants'
import { formatPKR } from '@/lib/format'
const reasons = [
  {
    icon: Truck,
    title: 'Clear delivery pricing',
    body: `Rs. ${DELIVERY.fee} flat delivery. Free over ${formatPKR(DELIVERY.freeAbove)}.`,
  },
  {
    icon: Wallet,
    title: 'Cash on delivery',
    body: 'Order online and pay when the parcel arrives.',
  },
  {
    icon: RefreshCw,
    title: 'Returns in your account',
    body: 'Request a return and follow the store’s decision without losing your order details.',
  },
  {
    icon: PackageCheck,
    title: 'Follow every order',
    body: 'Check order status, dispatch references and invoices from your account.',
  },
]
export function WhyShop() {
  return (
    <section className="border-y border-line bg-white py-10">
      <div className="shell">
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-accent-dark">
          The little things matter
        </p>
        <h2 className="mt-2 font-display text-heading font-bold text-primary">
          A simpler way to shop.
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-card border border-line bg-surface p-5">
              <Icon className="mb-3 text-accent-dark" size={25} />
              <h3 className="font-semibold text-primary">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-muted">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
