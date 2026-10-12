'use client'

import Image from 'next/image'
import { useState } from 'react'

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0)
  const current = images[active] ?? images[0]

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-card border border-line bg-white">
        <Image
          unoptimized={current.startsWith('https://')}
          src={current}
          alt={`${name} — view ${active + 1} of ${images.length}`}
          fill
          sizes="(min-width: 1024px) 45vw, 100vw"
          priority
          className="object-contain"
        />
      </div>

      {images.length > 1 && (
        <div role="group" aria-label="Product images" className="rail sm:gap-3">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Show image ${index + 1}`}
              aria-pressed={index === active}
              className={`relative h-20 w-16 shrink-0 snap-start overflow-hidden rounded-lg border-2 bg-white
                          transition-colors sm:h-24 sm:w-20 ${
                            index === active
                              ? 'border-primary'
                              : 'border-line hover:border-primary/50'
                          }`}
            >
              <Image unoptimized={image.startsWith('https://')} src={image} alt="" fill sizes="80px" className="object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
