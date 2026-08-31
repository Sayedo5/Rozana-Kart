import { Quote } from 'lucide-react'

import { RatingStars } from '@/components/ui/rating-stars'
import type { Review } from '@/lib/types'

export function CustomerReviews({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return null

  return (
    <section className="py-10 sm:py-12">
      <div className="shell">
        <h2 className="font-display text-heading font-bold text-primary">What our customers say</h2>
        <p className="mt-1 text-sm text-ink-muted">Verified buyers from across Pakistan.</p>

        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="flex h-full flex-col rounded-card border border-line bg-card p-4 shadow-card sm:p-5"
            >
              <Quote className="h-5 w-5 text-accent" aria-hidden="true" />
              <h3 className="mt-3 font-display text-subheading font-semibold text-ink">
                {review.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{review.body}</p>
              <div className="mt-4 border-t border-line pt-3">
                <RatingStars rating={review.rating} />
                <p className="mt-1.5 text-sm font-semibold text-ink">{review.author}</p>
                <p className="text-xs text-ink-faint">{review.city}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
