'use client'

import { ChevronDown } from 'lucide-react'
import { useState } from 'react'

import { DELIVERY } from '@/lib/constants'
import { formatDeliveryWindow, formatPKR } from '@/lib/format'
import type { Product } from '@/lib/types'

export function ProductDetailsAccordion({ product }: { product: Product }) {
  const sections = [
    { id: 'description', title: 'Description', body: <p>{product.description}</p> },
    {
      id: 'material',
      title: 'Material & Care',
      body: (
        <>
          <p>
            <strong className="font-semibold text-ink">Fabric:</strong> {product.material}
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Wash separately for the first two washes.</li>
            <li>Machine wash cold on a gentle cycle; do not bleach.</li>
            <li>Dry in shade to keep the colour from fading.</li>
            <li>Warm iron on the reverse where the fabric is printed or embroidered.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'delivery',
      title: 'Delivery & Exchange Policy',
      body: (
        <>
          <p>
            Dispatched within 24 hours and delivered in{' '}
            <strong className="font-semibold text-ink">
              {formatDeliveryWindow(product.deliveryEstimateDays)}
            </strong>{' '}
            once your order is confirmed by phone.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              Flat {formatPKR(DELIVERY.fee)} delivery nationwide — free on orders over{' '}
              {formatPKR(DELIVERY.freeAbove)}.
            </li>
            <li>Cash on Delivery: pay the rider when the parcel reaches you.</li>
            <li>
              Exchange within 7 days if the size is wrong, provided tags are attached and the item
              is unworn.
            </li>
            <li>Stitched-to-order and unstitched fabric cannot be exchanged once cut.</li>
          </ul>
        </>
      ),
    },
  ]

  const [open, setOpen] = useState<string | null>('description')

  return (
    <div className="divide-y divide-line rounded-card border border-line bg-white">
      {sections.map((section) => {
        const expanded = open === section.id
        return (
          <div key={section.id}>
            <h3>
              <button
                type="button"
                onClick={() => setOpen(expanded ? null : section.id)}
                aria-expanded={expanded}
                aria-controls={`panel-${section.id}`}
                className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 text-left
                           font-display text-subheading font-semibold text-ink sm:px-5"
              >
                {section.title}
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-ink-muted transition-transform duration-200 ${
                    expanded ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </h3>
            {expanded && (
              <div
                id={`panel-${section.id}`}
                className="px-4 pb-5 text-sm leading-relaxed text-ink-muted sm:px-5"
              >
                {section.body}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
