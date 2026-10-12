import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { categoryPhotos } from '@/lib/photography'
import type { Category } from '@/lib/types'

export function CategoryTiles({ categories }: { categories: Category[] }) {
  return (
    <section className="py-8 sm:py-10">
      <div className="shell">
        <div className="mb-4 sm:mb-5">
          <h2 className="font-display text-heading font-bold text-primary">Shop by category</h2>
          <p className="mt-1 text-sm text-ink-muted">Six departments, everything for daily wear.</p>
        </div>

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6 lg:gap-4">
          {categories.map((category) => (
            <li key={category.slug}>
              <Link
                href={`/${category.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-card
                           shadow-card transition-shadow duration-200 hover:shadow-lift
                           motion-safe:hover:-translate-y-0.5 motion-safe:transition-[transform,box-shadow]"
              >
                <span className="relative block aspect-square overflow-hidden bg-surface">
                  <Image
                    src={`/photography/${categoryPhotos[category.slug]}.webp`}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 16vw, (min-width: 640px) 33vw, 50vw"
                    className="object-cover"
                  />
                </span>
                <span className="flex items-center justify-between gap-1 px-3 py-2.5">
                  <span className="text-sm font-semibold text-ink group-hover:text-primary">
                    {category.name}
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-ink-faint transition-transform motion-safe:group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
