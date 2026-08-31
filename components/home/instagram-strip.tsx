import { Instagram } from 'lucide-react'
import Image from 'next/image'

import { STORE } from '@/lib/constants'
import type { Product } from '@/lib/types'

/**
 * A social strip built from catalogue imagery. It links out to the handle; the
 * tiles are shop photos, not scraped Instagram posts.
 */
export function InstagramStrip({ products }: { products: Product[] }) {
  const tiles = products.slice(0, 6)
  if (tiles.length === 0) return null

  return (
    <section className="border-t border-line bg-white py-10 sm:py-12">
      <div className="shell">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-heading font-bold text-primary">
              Follow the everyday
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              New arrivals and styling ideas on Instagram.
            </p>
          </div>
          <a
            href={STORE.instagramUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="btn-ghost"
          >
            <Instagram className="h-4 w-4" aria-hidden="true" />
            {STORE.instagramHandle}
          </a>
        </div>

        <ul className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
          {tiles.map((product) => (
            <li key={product.id}>
              <a
                href={STORE.instagramUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="group relative block aspect-square overflow-hidden rounded-lg bg-surface"
                aria-label={`${product.name} on Instagram`}
              >
                <Image
                  src={product.images[0]}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 16vw, 33vw"
                  className="object-cover"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-primary/0 text-white opacity-0 transition-opacity duration-200 group-hover:bg-primary/45 group-hover:opacity-100">
                  <Instagram className="h-5 w-5" aria-hidden="true" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
