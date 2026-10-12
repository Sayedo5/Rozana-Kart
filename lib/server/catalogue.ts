import { randomUUID } from 'node:crypto'
import type { Product as SeedProduct, CategorySlug } from '../types'
import type { AdminProduct, Product, ProductInput, Variant, VerifiedReview } from '../commerce/types'
import { getDatabase, type SQL, type Row, type Database } from './db'
import { requireCondition } from './errors'

export interface ProductQuery {
  category?: CategorySlug; subcategory?: string; search?: string; featured?: boolean; trending?: boolean
  discounted?: boolean; sort?: 'newest' | 'price-asc' | 'price-desc' | 'rating'; limit?: number; excludeId?: string
}
export const mapVariant = (v: Row): Variant => ({ id: String(v.id), size: String(v.size), color: String(v.color), stock: Number(v.stock) })
const clothingSizes = ['XXXS','XXS','XS','S','M','L','XL','XXL','XXXL']
const naturalSizeOrder = new Intl.Collator('en',{ numeric: true,sensitivity: 'base' })
function compareSizes(a: string, b: string): number {
  const rank = (size: string): number => {
    const label = size.trim().toUpperCase(), index = clothingSizes.indexOf(label)
    if (index >= 0) return index
    const extended = /^(\d+)XL$/.exec(label)
    return extended && Number(extended[1]) >= 2 ? Number(extended[1])+5 : Infinity
  }
  const left = rank(a), right = rank(b)
  if (left !== right) return left < right ? -1 : 1
  return naturalSizeOrder.compare(a,b)
}
export async function projectProducts(sql: SQL, rows: Row[], admin = false): Promise<AdminProduct[]> {
  if (!rows.length) return []
  const ids = rows.map(row => String(row.id)), marks = ids.map(() => '?').join(',')
  const images = await sql.rows(`SELECT * FROM product_images WHERE product_id IN (${marks}) ORDER BY position`,ids)
  const variants = await sql.rows(`SELECT * FROM variants WHERE product_id IN (${marks}) AND enabled=1 ORDER BY size,color`,ids)
  return rows.map(row => {
    const options = variants.filter(v => v.product_id === row.id).map(mapVariant).sort((a,b) => compareSizes(a.size,b.size))
    const stockTotal = options.reduce((sum,v) => sum+v.stock,0)
    const p: AdminProduct = {
      id: String(row.id), slug: String(row.slug), name: String(row.name), category: row.category as Product['category'],
      subcategory: String(row.subcategory), gender: row.gender as Product['gender'], description: String(row.description), material: String(row.material),
      images: images.filter(i => i.product_id === row.id).map(i => String(i.url)), sizes: Array.from(new Set(options.map(v => v.size))), colors: Array.from(new Set(options.map(v => v.color))),
      sellingPrice: Number(row.selling_price), ...(row.compare_at_price == null ? {} : { compareAtPrice: Number(row.compare_at_price) }),
      featured: Boolean(row.featured), trending: Boolean(row.trending), rating: Number(row.rating), reviewCount: Number(row.review_count),
      deliveryEstimateDays: [Number(row.delivery_min),Number(row.delivery_max)], status: row.status as Product['status'], createdAt: String(row.created_at),
      variants: options, stockTotal, availability: stockTotal === 0 ? 'out_of_stock' : stockTotal <= 5 ? 'low_stock' : 'in_stock',
    }
    if (admin) {
      if (row.purchase_price != null) p.purchasePrice = Number(row.purchase_price)
      if (row.supplier_id != null) p.supplierId = String(row.supplier_id)
    }
    return p
  })
}
export async function listProducts(sql: SQL, query: ProductQuery = {}, admin = false): Promise<AdminProduct[]> {
  const rows = await sql.rows(admin ? 'SELECT * FROM products ORDER BY created_at DESC LIMIT 1000' : "SELECT * FROM products WHERE status='active' ORDER BY created_at DESC LIMIT 1000")
  let result = await projectProducts(sql,rows,admin)
  if (query.category) result = result.filter(p => p.category === query.category)
  if (query.subcategory) result = result.filter(p => p.subcategory === query.subcategory)
  if (query.featured) result = result.filter(p => p.featured)
  if (query.trending) result = result.filter(p => p.trending)
  if (query.discounted) result = result.filter(p => p.compareAtPrice != null && p.compareAtPrice > p.sellingPrice)
  if (query.excludeId) result = result.filter(p => p.id !== query.excludeId)
  if (query.search) {
    const terms = query.search.toLowerCase().split(/\s+/).filter(Boolean)
    result = result.filter(p => terms.every(term => [p.name,p.description,p.material,p.category,p.subcategory,...p.colors].join(' ').toLowerCase().includes(term)))
  }
  if (query.sort === 'price-asc') result.sort((a,b) => a.sellingPrice-b.sellingPrice)
  else if (query.sort === 'price-desc') result.sort((a,b) => b.sellingPrice-a.sellingPrice)
  else if (query.sort === 'rating') result.sort((a,b) => b.rating-a.rating)
  return query.limit ? result.slice(0,Math.max(0,query.limit)) : result
}
export async function findProduct(sql: SQL, id: string, admin = false): Promise<AdminProduct | null> {
  const rows = await sql.rows(admin ? 'SELECT * FROM products WHERE id=?' : "SELECT * FROM products WHERE id=? AND status='active'",[id])
  return (await projectProducts(sql,rows,admin))[0] ?? null
}
export async function getProducts(query: ProductQuery = {}): Promise<Product[]> { return listProducts(await getDatabase(),query) }
export async function getProductById(id: string): Promise<Product | null> { return findProduct(await getDatabase(),id) }
export async function getProductBySlug(slug: string): Promise<Product | null> {
  const db = await getDatabase()
  return (await projectProducts(db,await db.rows("SELECT * FROM products WHERE slug=? AND status='active'",[slug])))[0] ?? null
}
export async function getAllProductSlugs(): Promise<string[]> { return (await getProducts()).map(p => p.slug) }
export async function getRelatedProducts(product: Pick<Product,'id'|'category'>, limit = 4): Promise<Product[]> {
  const candidates = await getProducts({ excludeId: product.id,sort: 'rating' })
  return [...candidates.filter(p => p.category === product.category),...candidates.filter(p => p.category !== product.category)].slice(0,limit)
}

export async function writeProduct(tx: SQL, id: string, input: ProductInput, create: boolean): Promise<void> {
  const p = input, now = new Date().toISOString()
  if (create) {
    requireCondition(p.variants,400,'Initial stock is required for every product variant')
    await tx.execute(`INSERT INTO products(id,slug,name,category,subcategory,gender,description,material,selling_price,compare_at_price,purchase_price,supplier_id,
      featured,trending,delivery_min,delivery_max,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id,p.slug,p.name,p.category,p.subcategory,p.gender,p.description,p.material,p.sellingPrice,p.compareAtPrice ?? null,p.purchasePrice ?? null,p.supplierId ?? null,
      Number(p.featured),Number(p.trending),...p.deliveryEstimateDays,p.status,now,now])
  } else {
    const changes = await tx.execute(`UPDATE products SET slug=?,name=?,category=?,subcategory=?,gender=?,description=?,material=?,selling_price=?,compare_at_price=?,
      purchase_price=?,supplier_id=?,featured=?,trending=?,delivery_min=?,delivery_max=?,status=?,updated_at=? WHERE id=?`,
    [p.slug,p.name,p.category,p.subcategory,p.gender,p.description,p.material,p.sellingPrice,p.compareAtPrice ?? null,p.purchasePrice ?? null,p.supplierId ?? null,
      Number(p.featured),Number(p.trending),...p.deliveryEstimateDays,p.status,now,id])
    requireCondition(changes,404,'Product not found')
  }
  await tx.execute('DELETE FROM product_images WHERE product_id=?',[id])
  for (let i=0;i<p.images.length;i++) await tx.execute('INSERT INTO product_images(product_id,position,url) VALUES (?,?,?)',[id,i,p.images[i]])
  if (p.variants) {
    const keys = new Set(p.variants.map(v => JSON.stringify([v.size,v.color])))
    requireCondition(keys.size === p.variants.length && p.variants.length === p.sizes.length*p.colors.length && p.variants.every(v => p.sizes.includes(v.size) && p.colors.includes(v.color)),400,'Supply exactly one variant for every size and color')
    await tx.execute('UPDATE variants SET enabled=0 WHERE product_id=?',[id])
    for (const v of p.variants) await tx.execute(`INSERT INTO variants(id,product_id,size,color,stock,enabled) VALUES (?,?,?,?,?,1)
      ON CONFLICT(product_id,size,color) DO UPDATE SET stock=excluded.stock,enabled=1`,[randomUUID(),id,v.size,v.color,v.stock])
  } else {
    const existing = await tx.rows('SELECT size,color FROM variants WHERE product_id=? AND enabled=1',[id])
    requireCondition(existing.length === p.sizes.length*p.colors.length && existing.every(v => p.sizes.includes(String(v.size)) && p.colors.includes(String(v.color))),400,'Supply variants when changing sizes or colors')
  }
}
/** Explicit setup only; rerunning never overwrites prices, metadata, or reserved stock. */
export async function seedCatalogue(db: Database, catalogue: SeedProduct[]): Promise<number> {
  return db.transaction(async tx => {
    let count = 0
    for (const seed of catalogue) {
      if ((await tx.rows('SELECT id FROM products WHERE id=?',[seed.id])).length) continue
      const stock = seed.availability === 'out_of_stock' ? 0 : seed.availability === 'low_stock' ? 2 : 12
      await writeProduct(tx,seed.id,{ ...seed, sizes: seed.sizes.length ? seed.sizes : ['One Size'], colors: seed.colors.length ? seed.colors : ['Default'],
        variants: (seed.sizes.length ? seed.sizes : ['One Size']).flatMap(size => (seed.colors.length ? seed.colors : ['Default']).map(color => ({ size,color,stock }))) },true)
      // Only verified persisted reviews contribute to public ratings; seed marketing counts are not reviews.
      count++
    }
    return count
  })
}
export async function reviewsFrom(sql: SQL, productId?: string, limit = 6): Promise<VerifiedReview[]> {
  const rows = await sql.rows(`SELECT r.*,u.name AS author FROM reviews r JOIN users u ON u.id=r.user_id JOIN products p ON p.id=r.product_id
    WHERE p.status='active'${productId ? ' AND r.product_id=?' : ''} ORDER BY r.created_at DESC LIMIT ?`,productId ? [productId,Math.min(100,limit)] : [Math.min(100,limit)])
  return rows.map(r => ({ id: String(r.id), productId: String(r.product_id), author: String(r.author), city: String(r.city), rating: Number(r.rating), title: String(r.title), body: String(r.body), createdAt: String(r.created_at), verifiedPurchase: true }))
}
export async function listProductReviews(productId: string): Promise<VerifiedReview[]> { return reviewsFrom(await getDatabase(),productId,100) }
export async function listFeaturedReviews(limit = 6): Promise<VerifiedReview[]> { return reviewsFrom(await getDatabase(),undefined,limit) }
