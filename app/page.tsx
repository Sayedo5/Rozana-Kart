import { CategoryTiles } from '@/components/home/category-tiles'
import { CustomerReviews } from '@/components/home/customer-reviews'
import { Hero } from '@/components/home/hero'
import { WhyShop } from '@/components/home/why-shop'
import { ProductRail } from '@/components/product/product-rail'
import { getCategories } from '@/lib/services/categories'
import { getProducts } from '@/lib/services/products'
import { getFeaturedReviews } from '@/lib/services/reviews'

export default async function HomePage() {
  const [newArrivals, men, women, kids, trending, offers, reviews, categories] = await Promise.all([
    getProducts({ sort: 'newest', limit: 8 }),
    getProducts({ category: 'men', limit: 4 }),
    getProducts({ category: 'women', limit: 4 }),
    getProducts({ category: 'kids', limit: 4 }),
    getProducts({ trending: true, sort: 'rating', limit: 8 }),
    getProducts({ discounted: true, sort: 'newest', limit: 8 }),
    getFeaturedReviews(4),
    getCategories(),
  ])

  return (
    <>
      <Hero />

      <CategoryTiles categories={categories} />

      <ProductRail
        title="New Arrivals"
        subtitle="Fresh in this week."
        products={newArrivals}
        seeAllHref="/search?q=&sort=newest"
        priorityCount={4}
      />

      <ProductRail
        title="Men's Collection"
        subtitle="Shirts for workdays, weekends and everything between."
        products={men}
        seeAllHref="/men"
      />

      <ProductRail
        title="Women's Collection"
        subtitle="Dresses, knitwear, denim and considered essentials."
        products={women}
        seeAllHref="/women"
      />

      <ProductRail
        title="Kids Collection"
        subtitle="Little essentials for everyday adventures."
        products={kids}
        seeAllHref="/kids"
      />

      <div className="bg-white">
        <ProductRail
          title="Trending Now"
          subtitle="A few favourites from the collection."
          products={trending}
          seeAllHref="/search?q=&sort=rating"
        />
      </div>

      <ProductRail
        id="offers"
        title="Offers & Deals"
        subtitle="Shop reduced prices, while stock lasts."
        products={offers}
        seeAllLabel="See all offers"
        seeAllHref="/search?q=&discounted=1"
      />

      <WhyShop />
      {reviews.length > 0 && <CustomerReviews reviews={reviews} />}
    </>
  )
}
