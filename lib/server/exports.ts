import type { Database, Row } from './db'
import type { User, Order } from '../commerce/types'
import { assertAdmin } from './admin'
import { SCHEMA_VERSION } from './schema'
import { HttpError } from './errors'

export function csvCell(value: unknown): string {
  let s = value == null ? '' : String(value)
  // Protect spreadsheet formula execution, including leading whitespace/control characters.
  if (/^[\s\u0000-\u001f]*[=+@-]/.test(s) || /^[\t\r\n]/.test(s)) s = "'"+s
  return '"'+s.replace(/"/g,'""')+'"'
}
const csv = (rows: Row[], fields: string[]) => '\uFEFF'+[fields.map(csvCell).join(','),...rows.map(row => fields.map(f => csvCell(row[f])).join(','))].join('\r\n')
export async function exportCSV(db: Database, user: User, type: string): Promise<string> {
  assertAdmin(user)
  const queries: Record<string,{ sql: string; fields: string[] }> = {
    orders: { sql: 'SELECT id,user_id,customer_name,customer_phone,customer_city,subtotal,discount,delivery_fee,total,status,payment_method,payment_status,tracking,placed_at FROM orders ORDER BY placed_at DESC',fields: ['id','user_id','customer_name','customer_phone','customer_city','subtotal','discount','delivery_fee','total','status','payment_method','payment_status','tracking','placed_at'] },
    products: { sql: 'SELECT p.id,p.slug,p.name,p.status,p.selling_price,p.purchase_price,v.id AS variant_id,v.size,v.color,v.stock FROM products p JOIN variants v ON v.product_id=p.id WHERE v.enabled=1 ORDER BY p.name,v.size,v.color',fields: ['id','slug','name','status','selling_price','purchase_price','variant_id','size','color','stock'] },
    customers: { sql: "SELECT id,name,email,created_at FROM users WHERE role='customer' ORDER BY created_at DESC",fields: ['id','name','email','created_at'] },
    audit: { sql: 'SELECT id,actor_id,action,entity_type,entity_id,details,created_at FROM audit ORDER BY created_at DESC',fields: ['id','actor_id','action','entity_type','entity_id','details','created_at'] },
  }
  if (!Object.prototype.hasOwnProperty.call(queries,type)) throw new HttpError(400,'Unknown export type')
  const q = queries[type]
  return db.transaction(async tx => csv(await tx.rows(q.sql),q.fields))
}
/** Operational snapshot, not a restorable auth backup. No password hashes, session tokens, or rate-guard keys. */
export async function operationalBackup(db: Database, user: User): Promise<Record<string,unknown>> {
  assertAdmin(user)
  return db.transaction(async tx => {
    const snapshot: Record<string,unknown> = { format: 'rozana-kart-operational-export',schemaVersion: SCHEMA_VERSION,exportedAt: new Date().toISOString(),driver: db.driver }
    snapshot.users = await tx.rows('SELECT id,name,email,role,created_at FROM users')
    snapshot.orders = await tx.rows('SELECT id,user_id,customer_name,customer_phone,customer_city,customer_address,subtotal,discount,delivery_fee,total,coupon_code,status,payment_method,payment_status,tracking,estimated_from,estimated_to,placed_at,updated_at FROM orders')
    for (const table of ['products','product_images','variants','order_items','coupons','coupon_redemptions','wishlist','addresses','returns','payment_records','reviews','audit','settings']) {
      // Identifiers come exclusively from this fixed list; all user values are bound parameters.
      snapshot[table] = await tx.rows(`SELECT * FROM ${table}`)
    }
    return snapshot
  })
}
const html = (value: unknown) => String(value ?? '').replace(/[&<>"']/g,c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]!)
export function invoiceHTML(order: Order, storeName: string): string {
  const money = (n: number) => `PKR ${n.toLocaleString('en-PK')}`
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Invoice ${html(order.id)}</title><style>body{font:16px system-ui;max-width:850px;margin:40px auto;padding:20px;color:#111}table{border-collapse:collapse;width:100%}td,th{padding:12px;text-align:left;border-bottom:1px solid #ddd}h1{font-size:28px}.totals{text-align:right}@media print{body{margin:0}}</style></head><body><h1>${html(storeName)}</h1><h2>Order invoice</h2><p>${html(order.id)} · ${html(order.placedAt)}<br>Status: ${html(order.status)} · Payment: ${html(order.paymentMethod)} (${html(order.paymentStatus)})</p><p>${html(order.customer.name)}<br>${html(order.customer.address)}<br>${html(order.customer.city)}<br>${html(order.customer.phone)}</p><table><thead><tr><th>Item</th><th>Variant</th><th>Qty</th><th>Unit price</th><th>Total</th></tr></thead><tbody>${order.items.map(i => `<tr><td>${html(i.name)}</td><td>${html(i.size)} / ${html(i.color)}</td><td>${i.quantity}</td><td>${money(i.unitPrice)}</td><td>${money(i.lineTotal)}</td></tr>`).join('')}</tbody></table><p class="totals">Subtotal: ${money(order.subtotal)}<br>Discount: ${money(order.discount)}<br>Delivery: ${money(order.deliveryFee)}<br><strong>Total: ${money(order.total)}</strong></p><p>This invoice records an order. Payment status reflects manually recorded payment; online payment processing is unavailable.</p></body></html>`
}
