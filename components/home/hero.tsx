import { ArrowRight, ShieldCheck, Truck } from 'lucide-react'
import Link from 'next/link'

import { RozanaMark } from '@/components/brand/rozana-mark'
import { DELIVERY, STORE } from '@/lib/constants'
import { formatPKR } from '@/lib/format'

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-white to-surface">
      {/* Oversized monogram as a background texture, never as content. */}
      <RozanaMark
        size={620}
        color="#16307A"
        accentColor="#3AB0A2"
        decorative
        className="pointer-events-none absolute -right-32 -top-24 hidden opacity-[0.05] lg:block"
      />

      <div className="shell relative py-10 sm:py-14 lg:py-20">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            Delivering nationwide · Cash on Delivery
          </p>

          <h1 className="mt-5 font-display text-display-lg font-bold">
            <span className="text-primary">{STORE.tagline.lead}</span>{' '}
            <span className="text-accent">{STORE.tagline.accent}</span>
          </h1>

          <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg">
            Everyday fashion for men, women and kids — kurtas, lawn suits, khussa, bags and more,
            picked for daily wear and priced for it too.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/women" className="btn-primary group w-full sm:w-auto">
              Shop Now
              <ArrowRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
            </Link>
            <Link href="/#offers" className="btn-ghost w-full sm:w-auto">
              View today&apos;s deals
            </Link>
          </div>

          <dl className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-ink-muted">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-accent" aria-hidden="true" />
              <dt className="sr-only">Delivery</dt>
              <dd>Free over {formatPKR(DELIVERY.freeAbove)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
              <dt className="sr-only">Exchanges</dt>
              <dd>7-day easy exchange</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}
