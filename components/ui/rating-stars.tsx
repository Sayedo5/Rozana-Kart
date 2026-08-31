import { Star } from 'lucide-react'

interface RatingStarsProps {
  rating: number
  reviewCount?: number
  size?: 'sm' | 'md'
  className?: string
}

export function RatingStars({ rating, reviewCount, size = 'sm', className }: RatingStarsProps) {
  const dimension = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
  const rounded = Math.round(rating)

  return (
    <span className={`inline-flex items-center gap-1.5 ${className ?? ''}`}>
      <span className="flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${dimension} ${star <= rounded ? 'fill-amber-400 text-amber-400' : 'fill-line text-line'}`}
          />
        ))}
      </span>
      <span className={`${size === 'sm' ? 'text-xs' : 'text-sm'} font-medium text-ink-muted`}>
        {rating.toFixed(1)}
        {reviewCount != null && <span className="text-ink-faint"> ({reviewCount})</span>}
      </span>
      <span className="sr-only">
        Rated {rating.toFixed(1)} out of 5
        {reviewCount != null ? ` from ${reviewCount} reviews` : ''}
      </span>
    </span>
  )
}
