import { randomUUID } from 'node:crypto'
import type { Database, SQL, Row } from './db'
import type { User, Order, OrderItem, ReturnRequest, CreateOrderInput } from '../commerce/types'
import { orderSchema } from './validation'
import { sha256 } from './auth'
import { requireCondition } from './errors'
import { normalizeItems, priceBasket } from './pricing'

export async function audit(tx: SQL, actorId: string | null, action: string, entityType: string, entityId: string | null, details: Record<string, unknown> = {}): Promise<void> {
  await tx.execute('INSERT INTO audit(id,actor_id,action,entity_type,entity_id,details,created_at) VALUES (?,?,?,?,?,?,?)',[randomUUID(),actorId,action,entityType,entityId,JSON.stringify(details),new Date().toISOString()])
}
const mapItem = (row: Row): OrderItem => ({ id: String(row.id), productId: String(row.product_id), variantId: String(row.variant_id), slug: String(row.slug), name: String(row.name), image: String(row.image), size: String(row.size), color: String(row.color), quantity: Number(row.quantity), unitPrice: Number(row.unit_price), lineTotal: Number(row.line_total) })
export async function projectOrders(sql: SQL, rows: Row[]): Promise<Order[]> {
  if (!rows.length) return []
  const items = await sql.rows(`SELECT * FROM order_items WHERE order_id IN (${rows.map(() => '?').join(',')}) ORDER BY id`,rows.map(row => String(row.id)))
  return rows.map(r => ({ id: String(r.id), userId: String(r.user_id), items: items.filter(i => i.order_id === r.id).map(mapItem),
    customer: { name: String(r.customer_name), phone: String(r.customer_phone), city: String(r.customer_city), address: String(r.customer_address) },
    subtotal: Number(r.subtotal),discount: Number(r.discount),deliveryFee: Number(r.delivery_fee),total: Number(r.total),currency: 'PKR',coupon: r.coupon_code == null ? null : String(r.coupon_code),
    status: r.status as Order['status'],paymentMethod: r.payment_method as Order['paymentMethod'],paymentStatus: r.payment_status as Order['paymentStatus'],tracking: r.tracking == null ? null : String(r.tracking),
    placedAt: String(r.placed_at),updatedAt: String(r.updated_at),estimatedDelivery: { from: String(r.estimated_from),to: String(r.estimated_to) } }))
}
export async function orderFrom(sql: SQL, id: string, user?: User): Promise<Order> {
  const [row] = await sql.rows('SELECT * FROM orders WHERE id=?',[id])
  requireCondition(row && (!user || user.role === 'admin' || row.user_id === user.id),404,'Order not found')
  return (await projectOrders(sql,[row]))[0]
}
export async function listOrders(sql: SQL, userId?: string): Promise<Order[]> {
  return projectOrders(sql,await sql.rows(userId ? 'SELECT * FROM orders WHERE user_id=? ORDER BY placed_at DESC LIMIT 500' : 'SELECT * FROM orders ORDER BY placed_at DESC LIMIT 1000',userId ? [userId] : []))
}
const addDays = (now: Date, days: number) => new Date(now.getTime()+days*86400000).toISOString().slice(0,10)
export async function createOrder(db: Database, user: User, input: unknown): Promise<Order> {
  requireCondition(user && ['customer','admin'].includes(user.role),401,'Sign in to continue')
  const data: CreateOrderInput = orderSchema.parse(input)
  const items = normalizeItems(data.items)
  const requestHash = sha256(JSON.stringify({ items,customer: data.customer,coupon: data.coupon || null,paymentMethod: data.paymentMethod }))
  return db.transaction(async tx => {
    // Serializes repeat keys on PostgreSQL before reading; SQLite BEGIN IMMEDIATE already does so.
    if (db.driver === 'postgres') await tx.rows('SELECT pg_advisory_xact_lock(hashtext(?))',[`${user.id}:${data.idempotencyKey}`])
    const [existing] = await tx.rows('SELECT id,request_hash FROM orders WHERE user_id=? AND idempotency_key=?',[user.id,data.idempotencyKey])
    if (existing) {
      requireCondition(existing.request_hash === requestHash,409,'Idempotency key was already used for a different order')
      return orderFrom(tx,String(existing.id))
    }
    if (data.paymentMethod === 'bank_transfer') {
      const [settings] = await tx.rows("SELECT bank_instructions FROM settings WHERE id='store'")
      requireCondition(String(settings?.bank_instructions ?? '').trim(),400,'Bank transfer is not configured; choose cash on delivery')
    }
    const priced = await priceBasket(tx,user,{ items,coupon: data.coupon })
    const { subtotal,discount,deliveryFee,total,couponId,minDays,maxDays } = priced
    const snapshots = priced.items.map(item => ({ ...item,id: randomUUID() }))
    for (const item of snapshots) {
      const reserved = await tx.execute('UPDATE variants SET stock=stock-? WHERE id=? AND enabled=1 AND stock>=?',[item.quantity,item.variantId,item.quantity])
      requireCondition(reserved,409,`Insufficient stock for ${item.name} (${item.size}, ${item.color})`)
    }
    if (couponId) {
      const consumed = await tx.execute('UPDATE coupons SET used_count=used_count+1 WHERE id=? AND active=1 AND (usage_limit IS NULL OR used_count<usage_limit)',[couponId])
      requireCondition(consumed,409,'Coupon usage limit reached')
    }
    const now = new Date(), nowISO = now.toISOString(), id = randomUUID()
    await tx.execute(`INSERT INTO orders(id,user_id,idempotency_key,request_hash,customer_name,customer_phone,customer_city,customer_address,
      subtotal,discount,delivery_fee,total,coupon_code,status,payment_method,estimated_from,estimated_to,placed_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'confirmed',?,?,?,?,?)`,[id,user.id,data.idempotencyKey,requestHash,data.customer.name,data.customer.phone,data.customer.city,data.customer.address,
      subtotal,discount,deliveryFee,total,data.coupon || null,data.paymentMethod,addDays(now,minDays),addDays(now,maxDays),nowISO,nowISO])
    for (const item of snapshots) await tx.execute(`INSERT INTO order_items(id,order_id,product_id,variant_id,slug,name,image,size,color,quantity,unit_price,line_total) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [item.id,id,item.productId,item.variantId,item.slug,item.name,item.image,item.size,item.color,item.quantity,item.unitPrice,item.lineTotal])
    if (couponId) await tx.execute('INSERT INTO coupon_redemptions(coupon_id,user_id,order_id) VALUES (?,?,?)',[couponId,user.id,id])
    await audit(tx,user.id,'order.created','order',id,{ total,quantity: snapshots.reduce((sum,i) => sum+i.quantity,0) })
    return orderFrom(tx,id)
  })
}
export async function restockOrder(tx: SQL, orderId: string): Promise<void> {
  for (const item of await tx.rows('SELECT variant_id,quantity FROM order_items WHERE order_id=?',[orderId])) await tx.execute('UPDATE variants SET stock=stock+? WHERE id=?',[Number(item.quantity),String(item.variant_id)])
}
export async function cancelInTransaction(tx: SQL, order: Order, actorId: string): Promise<Order> {
  if (order.status === 'cancelled') return order
  requireCondition(['confirmed','packed'].includes(order.status),409,'Only orders awaiting shipment can be cancelled')
  // Paid orders must be handled by an administrator's explicit financial workflow, never silently lose a payment.
  const changed = await tx.execute("UPDATE orders SET status='cancelled',updated_at=? WHERE id=? AND status IN ('confirmed','packed')",[new Date().toISOString(),order.id])
  requireCondition(changed,409,'Order status has changed')
  await restockOrder(tx,order.id)
  await audit(tx,actorId,'order.cancelled','order',order.id,{ paymentStatus: order.paymentStatus })
  return orderFrom(tx,order.id)
}
export async function cancelOrder(db: Database, user: User, id: string): Promise<Order> {
  return db.transaction(async tx => cancelInTransaction(tx,await orderFrom(tx,id,user),user.id))
}
export const mapReturn = (r: Row): ReturnRequest => ({ id: String(r.id),orderId: String(r.order_id),userId: String(r.user_id),reason: String(r.reason),status: r.status as ReturnRequest['status'],restocked: Boolean(r.restocked),refundAmount: Number(r.refund_amount),decisionNote: r.decision_note == null ? null : String(r.decision_note),createdAt: String(r.created_at),updatedAt: String(r.updated_at) })
export async function requestReturn(db: Database, user: User, id: string, reason: string): Promise<ReturnRequest> {
  requireCondition(reason.trim().length > 0 && reason.length <= 2000,400,'Provide a return reason')
  return db.transaction(async tx => {
    const order = await orderFrom(tx,id,user)
    requireCondition(order.status === 'delivered',409,'Returns are available only after delivery')
    const [existing] = await tx.rows('SELECT * FROM returns WHERE order_id=?',[id])
    if (existing) return mapReturn(existing)
    const returnId = randomUUID(), now = new Date().toISOString()
    await tx.execute("INSERT INTO returns(id,order_id,user_id,reason,status,created_at,updated_at) VALUES (?,?,?,?,'requested',?,?)",[returnId,id,order.userId,reason.trim(),now,now])
    await audit(tx,user.id,'return.requested','return',returnId,{ orderId: id })
    return mapReturn((await tx.rows('SELECT * FROM returns WHERE id=?',[returnId]))[0])
  })
}
