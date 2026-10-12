import { randomUUID } from 'node:crypto'
import type { SQL, Database, Row } from './db'
import type { User, Coupon, StoreSettings, AdminSection, AdminResponse, AdminMutationResponse, CouponInput } from '../commerce/types'
import { adminSchema } from './validation'
import { requireCondition } from './errors'
import { listProducts, findProduct, writeProduct, mapVariant } from './catalogue'
import { listOrders, orderFrom, audit, cancelInTransaction, mapReturn, restockOrder } from './orders'
import { publicUser } from './auth'

export const assertAdmin = (user: User) => requireCondition(user?.role === 'admin',403,'Administrator access is required')
const mapCoupon = (r: Row): Coupon => ({ id: String(r.id),code: String(r.code),type: r.type as Coupon['type'],value: Number(r.value),minSubtotal: Number(r.min_subtotal),maxDiscount: r.max_discount == null ? null : Number(r.max_discount),usageLimit: r.usage_limit == null ? null : Number(r.usage_limit),perUserLimit: Number(r.per_user_limit),usedCount: Number(r.used_count),active: Boolean(r.active),startsAt: r.starts_at == null ? null : String(r.starts_at),expiresAt: r.expires_at == null ? null : String(r.expires_at),createdAt: String(r.created_at) })
export async function settingsFrom(sql: SQL): Promise<StoreSettings> {
  const [r] = await sql.rows("SELECT * FROM settings WHERE id='store'")
  return { storeName: String(r.store_name),supportEmail: String(r.support_email),bankInstructions: String(r.bank_instructions) }
}
export async function adminData(db: Database, user: User, section: AdminSection): Promise<AdminResponse> {
  assertAdmin(user)
  return db.transaction(async tx => {
    switch (section) {
      case 'products': return { products: await listProducts(tx,{},true) }
      case 'orders': return { orders: await listOrders(tx) }
      case 'customers': {
        const rows = await tx.rows(`SELECT u.id,u.name,u.email,u.role,u.created_at,COUNT(o.id) AS order_count,
          COALESCE(SUM(CASE WHEN o.payment_status='paid' AND o.status!='cancelled' THEN o.total ELSE 0 END),0) AS total_spent
          FROM users u LEFT JOIN orders o ON o.user_id=u.id WHERE u.role='customer' GROUP BY u.id,u.name,u.email,u.role,u.created_at ORDER BY u.created_at DESC LIMIT 1000`)
        return { customers: rows.map(r => ({ ...publicUser(r),createdAt: String(r.created_at),orderCount: Number(r.order_count),totalSpent: Number(r.total_spent) })) }
      }
      case 'coupons': return { coupons: (await tx.rows('SELECT * FROM coupons ORDER BY created_at DESC')).map(mapCoupon) }
      case 'returns': return { returns: (await tx.rows('SELECT * FROM returns ORDER BY created_at DESC LIMIT 1000')).map(mapReturn) }
      case 'audit': return { audit: (await tx.rows('SELECT * FROM audit ORDER BY created_at DESC LIMIT 1000')).map(r => ({ id: String(r.id),actorId: r.actor_id == null ? null : String(r.actor_id),action: String(r.action),entityType: String(r.entity_type),entityId: r.entity_id == null ? null : String(r.entity_id),details: JSON.parse(String(r.details)) as Record<string,unknown>,createdAt: String(r.created_at) })) }
      case 'settings': return { settings: await settingsFrom(tx) }
      case 'overview': {
        const [o] = await tx.rows(`SELECT COUNT(*) AS count,COALESCE(SUM(CASE WHEN payment_status='paid' AND status!='cancelled' THEN total ELSE 0 END),0) AS revenue,
          COALESCE(SUM(CASE WHEN status IN ('confirmed','packed') THEN 1 ELSE 0 END),0) AS pending FROM orders`)
        const [u] = await tx.rows("SELECT COUNT(*) AS n FROM users WHERE role='customer'"), [p] = await tx.rows('SELECT COUNT(*) AS n FROM products'),
          [r] = await tx.rows("SELECT COUNT(*) AS n FROM returns WHERE status='requested'"), [v] = await tx.rows('SELECT COUNT(*) AS n FROM variants WHERE enabled=1 AND stock<=5')
        return { overview: { orderCount: Number(o.count),revenue: Number(o.revenue),customerCount: Number(u.n),productCount: Number(p.n),pendingOrders: Number(o.pending),pendingReturns: Number(r.n),lowStockVariants: Number(v.n),recentOrders: (await listOrders(tx)).slice(0,8) } }
      }
      default: throw new Error('Unknown admin section')
    }
  })
}
async function writeCoupon(tx: SQL, id: string, c: CouponInput, create: boolean): Promise<Coupon> {
  const params = [c.code,c.type,c.value,c.minSubtotal,c.maxDiscount ?? null,c.usageLimit ?? null,c.perUserLimit,Number(c.active),c.startsAt ?? null,c.expiresAt ?? null]
  if (create) await tx.execute('INSERT INTO coupons(code,type,value,min_subtotal,max_discount,usage_limit,per_user_limit,active,starts_at,expires_at,id,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',[...params,id,new Date().toISOString()])
  else {
    const [old] = await tx.rows('SELECT * FROM coupons WHERE id=?',[id])
    requireCondition(old,404,'Coupon not found')
    requireCondition(Number(old.used_count) === 0 || old.code === c.code,409,'A redeemed coupon code cannot be renamed')
    requireCondition(c.usageLimit == null || c.usageLimit >= Number(old.used_count),400,'Usage limit cannot be below recorded usage')
    await tx.execute('UPDATE coupons SET code=?,type=?,value=?,min_subtotal=?,max_discount=?,usage_limit=?,per_user_limit=?,active=?,starts_at=?,expires_at=? WHERE id=?',[...params,id])
  }
  return mapCoupon((await tx.rows('SELECT * FROM coupons WHERE id=?',[id]))[0])
}
export async function adminMutation(db: Database, user: User, input: unknown): Promise<AdminMutationResponse> {
  assertAdmin(user)
  const action = adminSchema.parse(input)
  return db.transaction(async tx => {
    const now = new Date().toISOString()
    switch (action.action) {
      case 'createProduct': case 'updateProduct': {
        const create = action.action === 'createProduct', id = action.action === 'updateProduct' ? action.id : randomUUID()
        await writeProduct(tx,id,action.product,create)
        await audit(tx,user.id,create ? 'product.created' : 'product.updated','product',id,{ slug: action.product.slug })
        return { product: (await findProduct(tx,id,true))! }
      }
      case 'publishProduct': case 'draftProduct': {
        const changed = await tx.execute('UPDATE products SET status=?,updated_at=? WHERE id=?',[action.action === 'publishProduct' ? 'active' : 'draft',now,action.id])
        requireCondition(changed,404,'Product not found')
        await audit(tx,user.id,action.action,'product',action.id)
        return { product: (await findProduct(tx,action.id,true))! }
      }
      case 'adjustStock': {
        const changed = await tx.execute('UPDATE variants SET stock=stock+? WHERE id=? AND enabled=1 AND stock+? BETWEEN 0 AND 1000000',[action.delta,action.variantId,action.delta])
        requireCondition(changed,409,'Stock adjustment is invalid or variant is unavailable')
        await audit(tx,user.id,'stock.adjusted','variant',action.variantId,{ delta: action.delta,reason: action.reason })
        return { variant: mapVariant((await tx.rows('SELECT * FROM variants WHERE id=?',[action.variantId]))[0]) }
      }
      case 'orderStatus': {
        const order = await orderFrom(tx,action.id)
        if (action.status === 'cancelled') return { order: await cancelInTransaction(tx,order,user.id) }
        if (order.status === action.status) return { order }
        const next = { confirmed: 'packed',packed: 'shipped',shipped: 'delivered',delivered: null,cancelled: null }
        requireCondition(next[order.status] === action.status,409,'Invalid order status transition')
        if (action.status === 'shipped') requireCondition(action.tracking || order.tracking,400,'Tracking is required before shipping')
        if (action.status === 'shipped' && order.paymentMethod === 'bank_transfer') requireCondition(order.paymentStatus === 'paid',409,'Record the bank transfer before shipping')
        const changed = await tx.execute('UPDATE orders SET status=?,tracking=?,updated_at=? WHERE id=? AND status=?',[action.status,action.tracking ?? order.tracking,now,order.id,order.status])
        requireCondition(changed,409,'Order status has changed')
        await audit(tx,user.id,'order.status','order',order.id,{ from: order.status,to: action.status,tracking: action.tracking ?? order.tracking })
        return { order: await orderFrom(tx,order.id) }
      }
      case 'recordPayment': {
        const order = await orderFrom(tx,action.id)
        requireCondition(order.status !== 'cancelled' && order.paymentStatus === 'pending',409,'Payment is already recorded or order is cancelled')
        const changed = await tx.execute("UPDATE orders SET payment_status='paid',updated_at=? WHERE id=? AND payment_status='pending' AND status!='cancelled'",[now,order.id])
        requireCondition(changed,409,'Payment status has changed')
        await tx.execute("INSERT INTO payment_records(id,order_id,actor_id,kind,amount,reference,created_at) VALUES (?,?,?,'payment',?,?,?)",[randomUUID(),order.id,user.id,order.total,action.reference,now])
        await audit(tx,user.id,'payment.recorded','order',order.id,{ amount: order.total,reference: action.reference })
        return { order: await orderFrom(tx,order.id) }
      }
      case 'createCoupon': case 'updateCoupon': {
        const id = action.action === 'updateCoupon' ? action.id : randomUUID()
        const coupon = await writeCoupon(tx,id,action.coupon,action.action === 'createCoupon')
        await audit(tx,user.id,action.action,'coupon',id,{ code: coupon.code })
        return { coupon }
      }
      case 'deleteCoupon': {
        const [coupon] = await tx.rows('SELECT * FROM coupons WHERE id=?',[action.id])
        requireCondition(coupon,404,'Coupon not found')
        // Preserve redemption history; delete means archive/deactivate.
        await tx.execute('UPDATE coupons SET active=0 WHERE id=?',[action.id])
        await audit(tx,user.id,'coupon.archived','coupon',action.id)
        return { ok: true }
      }
      case 'returnDecision': {
        const [r] = await tx.rows('SELECT * FROM returns WHERE id=?',[action.id])
        requireCondition(r,404,'Return not found')
        requireCondition(r.status === 'requested',409,'Return has already been decided')
        requireCondition(action.decision === 'approved' || !action.restock,400,'Rejected returns cannot restock inventory')
        const changed = await tx.execute("UPDATE returns SET status=?,restocked=?,decision_note=?,updated_at=? WHERE id=? AND status='requested'",[action.decision,Number(action.decision === 'approved' && !!action.restock),action.note ?? null,now,action.id])
        requireCondition(changed,409,'Return has already been decided')
        if (action.decision === 'approved' && action.restock) await restockOrder(tx,String(r.order_id))
        await audit(tx,user.id,'return.decided','return',action.id,{ decision: action.decision,restock: !!action.restock,note: action.note ?? '' })
        return { return: mapReturn((await tx.rows('SELECT * FROM returns WHERE id=?',[action.id]))[0]) }
      }
      case 'refundManual': {
        const [r] = await tx.rows('SELECT * FROM returns WHERE id=?',[action.id])
        const order = await orderFrom(tx,r ? String(r.order_id) : action.id)
        requireCondition(r ? r.status === 'approved' : order.status === 'cancelled',409,'Approve the return or cancel the order before recording a refund')
        requireCondition(order.paymentStatus === 'paid',409,'Only a recorded payment can be refunded')
        const changed = await tx.execute("UPDATE orders SET payment_status='refunded',updated_at=? WHERE id=? AND payment_status='paid'",[now,order.id])
        requireCondition(changed,409,'Refund has already been recorded')
        await tx.execute("INSERT INTO payment_records(id,order_id,actor_id,kind,amount,reference,created_at) VALUES (?,?,?,'refund',?,?,?)",[randomUUID(),order.id,user.id,order.total,action.reference,now])
        if (r) await tx.execute("UPDATE returns SET status='refunded',refund_amount=?,updated_at=? WHERE id=?",[order.total,now,action.id])
        await audit(tx,user.id,'refund.recorded','order',order.id,{ amount: order.total,reference: action.reference })
        return r ? { return: mapReturn((await tx.rows('SELECT * FROM returns WHERE id=?',[action.id]))[0]) } : { order: await orderFrom(tx,order.id) }
      }
      case 'settingsUpdate': {
        const s = action.settings
        await tx.execute("UPDATE settings SET store_name=?,support_email=?,bank_instructions=? WHERE id='store'",[s.storeName,s.supportEmail,s.bankInstructions])
        await audit(tx,user.id,'settings.updated','settings','store')
        return { settings: await settingsFrom(tx) }
      }
    }
  })
}
