import { CategoryTiles } from '@/components/home/category-tiles'
import { CustomerReviews } from '@/components/home/customer-reviews'
import { Hero } from '@/components/home/hero'
import { InstagramStrip } from '@/components/home/instagram-strip'
import { WhyShop } from '@/components/home/why-shop'
import { ProductRail } from '@/components/product/product-rail'
import { getCategories } from '@/lib/services/categories'
import { getProducts } from '@/lib/services/products'
import { getFeaturedReviews } from '@/lib/services/reviews'

export default async function HomePage() {
  const [newArrivals, men, women, kids, trending, offers, reviews, instagram, categories] =
    await Promise.all([
      getProducts({ sort: 'newest', limit: 8 }),
      getProducts({ category: 'men', limit: 4 }),
      getProducts({ category: 'women', limit: 4 }),
      getProducts({ category: 'kids', limit: 4 }),
      getProducts({ trending: true, sort: 'rating', limit: 8 }),
      getProducts({ discounted: true, sort: 'newest', limit: 8 }),
      getFeaturedReviews(4),
      getProducts({ featured: true, sort: 'rating', limit: 6 }),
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
        subtitle="Kurtas, shalwar kameez and everyday shirts."
        products={men}
        seeAllHref="/men"
      />

      <ProductRail
        title="Women's Collection"
        subtitle="Lawn suits, kurtis, abayas and dupattas."
        products={women}
        seeAllHref="/women"
      />

      <ProductRail
        title="Kids Collection"
        subtitle="Comfortable daily wear and Eid outfits."
        products={kids}
        seeAllHref="/kids"
      />

      <div className="bg-white">
        <ProductRail
          title="Trending Now"
          subtitle="What everyone is ordering this month."
          products={trending}
          seeAllHref="/search?q=&sort=rating"
        />
      </div>

      <ProductRail
        id="offers"
        title="Offers & Deals"
        subtitle="Reduced this week, while stock lasts."
        products={offers}
        seeAllLabel="See all offers"
        seeAllHref="/search?q=&discounted=1"
      />

      <WhyShop />
      <CustomerReviews reviews={reviews} />
      <InstagramStrip products={instagram} />
    </>
  )
}
