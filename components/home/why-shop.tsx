import { MessageCircle, RefreshCw, Truck, Wallet } from 'lucide-react'

import { DELIVERY } from '@/lib/constants'
import { formatPKR } from '@/lib/format'

const REASONS = [
  {
    icon: Truck,
    title: 'Nationwide delivery',
    body: `Karachi to Gilgit in 3–7 working days. Free over ${formatPKR(DELIVERY.freeAbove)}.`,
  },
  {
    icon: Wallet,
    title: 'Cash on Delivery',
    body: 'Pay the rider when your parcel arrives. No card, no advance payment.',
  },
  {
    icon: RefreshCw,
    title: 'Easy exchange',
    body: 'Wrong size? Exchange within 7 days, as long as tags are still attached.',
  },
  {
    icon: MessageCircle,
    title: 'Order on WhatsApp',
    body: 'Prefer to message? Send us the product and we will place the order for you.',
  },
]

export function WhyShop() {
  return (
    <section className="border-y border-line bg-white py-10 sm:py-12">
      <div className="shell">
        <h2 className="font-display text-heading font-bold text-primary">Why shop with us?</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {REASONS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-card border border-line bg-surface p-4 sm:p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-light text-accent-dark">
                <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </span>
              <h3 className="mt-3 font-display text-subheading font-semibold text-ink">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
