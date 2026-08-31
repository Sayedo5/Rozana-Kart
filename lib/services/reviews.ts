import { featuredReviewIds, reviews } from '@/lib/mock-data/reviews'
import type { Review } from '@/lib/types'

export async function getReviewsForProduct(productId: string): Promise<Review[]> {
  return reviews.filter((r) => r.productId === productId)
}

export async function getFeaturedReviews(limit = 4): Promise<Review[]> {
  const byId = new Map(reviews.map((r) => [r.id, r]))
  return featuredReviewIds
    .map((id) => byId.get(id))
    .filter((r): r is Review => Boolean(r))
    .slice(0, limit)
}
