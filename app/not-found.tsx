import Link from 'next/link'

import { RozanaMark } from '@/components/brand/rozana-mark'

export default function NotFound() {
  return (
    <div className="shell py-20 sm:py-28">
      <div className="mx-auto max-w-md text-center">
        <RozanaMark size={72} className="mx-auto opacity-90" decorative />
        <h1 className="mt-6 font-display text-display font-bold text-primary">Page not found</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          That link does not lead anywhere. It may have been moved, or the product may no longer be
          in the catalogue.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link href="/" className="btn-primary">
            Go to homepage
          </Link>
          <Link href="/women" className="btn-ghost">
            Browse the shop
          </Link>
        </div>
      </div>
    </div>
  )
}
