import type { Database, SQL } from './db'
import type { User, QuoteInput, QuoteResponse, OrderItem } from '../commerce/types'
import { quoteSchema } from './validation'
import { requireCondition } from './errors'

export function normalizeItems(input: QuoteInput['items']): QuoteInput['items'] {
  const merged = new Map<string,QuoteInput['items'][number]>()
  for (const item of input) {
    const key = JSON.stringify([item.productId,item.size,item.color]), old = merged.get(key)
    merged.set(key,{ ...item,quantity: item.quantity+(old?.quantity ?? 0) })
  }
  const items = Array.from(merged.entries()).sort(([a],[b]) => a.localeCompare(b)).map(([,item]) => item)
  requireCondition(items.every(item => item.quantity <= 50),400,'Maximum quantity per variant is 50')
  return items
}
export interface PricedBasket extends QuoteResponse {
  items: Omit<OrderItem,'id'>[]; couponId: string | null; minDays: number; maxDays: number
}
/** The sole authoritative pricing/eligibility path, shared by quote and transactional checkout. */
export async function priceBasket(tx: SQL, user: User | null, input: QuoteInput): Promise<PricedBasket> {
  const snapshots: PricedBasket['items'] = []
  let subtotal = 0, minDays = 1, maxDays = 1
  for (const item of normalizeItems(input.items)) {
    const [row] = await tx.rows(`SELECT p.*,v.id AS variant_id,v.stock,
      (SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1) AS image
      FROM products p JOIN variants v ON v.product_id=p.id
      WHERE p.id=? AND p.status='active' AND v.size=? AND v.color=? AND v.enabled=1`,[item.productId,item.size,item.color])
    requireCondition(row,400,'A selected product variant is unavailable')
    requireCondition(Number(row.stock) >= item.quantity,409,`Insufficient stock for ${String(row.name)} (${item.size}, ${item.color})`)
    const unitPrice = Number(row.selling_price), lineTotal = unitPrice*item.quantity
    subtotal += lineTotal; minDays = Math.max(minDays,Number(row.delivery_min)); maxDays = Math.max(maxDays,Number(row.delivery_max))
    snapshots.push({ productId: item.productId,variantId: String(row.variant_id),slug: String(row.slug),name: String(row.name),image: String(row.image ?? ''),size: item.size,color: item.color,quantity: item.quantity,unitPrice,lineTotal })
  }
  requireCondition(subtotal <= 1000000000,400,'Order total exceeds the supported limit')
  const now = new Date().toISOString()
  let discount = 0, couponId: string | null = null
  if (input.coupon) {
    const [c] = await tx.rows('SELECT * FROM coupons WHERE code=?',[input.coupon])
    requireCondition(c && c.active && (!c.starts_at || String(c.starts_at) <= now) && (!c.expires_at || String(c.expires_at) > now) && subtotal >= Number(c.min_subtotal),400,'Coupon is invalid, expired, or below its minimum order amount')
    requireCondition(c.usage_limit == null || Number(c.used_count) < Number(c.usage_limit),409,'Coupon usage limit reached')
    if (user) {
      const [usage] = await tx.rows('SELECT COUNT(*) AS n FROM coupon_redemptions WHERE coupon_id=? AND user_id=?',[String(c.id),user.id])
      requireCondition(Number(usage.n) < Number(c.per_user_limit),409,'Coupon usage limit reached')
    }
    discount = c.type === 'percent' ? Math.floor(subtotal*Number(c.value)/100) : Number(c.value)
    if (c.max_discount != null) discount = Math.min(discount,Number(c.max_discount))
    discount = Math.min(subtotal,discount); couponId = String(c.id)
  }
  const deliveryFee = subtotal >= 3000 ? 0 : 199
  return { items: snapshots,subtotal,discount,deliveryFee,total: subtotal-discount+deliveryFee,coupon: input.coupon || null,couponId,minDays,maxDays }
}
export async function quoteCheckout(db: Database, user: User | null, input: unknown): Promise<QuoteResponse> {
  const data = quoteSchema.parse(input)
  return db.transaction(async tx => {
    const { subtotal,discount,deliveryFee,total,coupon } = await priceBasket(tx,user,data)
    return { subtotal,discount,deliveryFee,total,coupon }
  })
}
