import { randomUUID } from 'node:crypto'
import type { SQL, Database } from './db'
import type { User, AccountResponse, AccountMutationResponse } from '../commerce/types'
import { accountSchema } from './validation'
import { findProduct, projectProducts, reviewsFrom } from './catalogue'
import { listOrders, mapReturn, audit } from './orders'
import { requireCondition, isUniqueViolation, HttpError } from './errors'

export async function accountFrom(sql: SQL, user: User): Promise<AccountResponse> {
  const orders = await listOrders(sql,user.id)
  const wishlist = await projectProducts(sql,await sql.rows("SELECT p.* FROM wishlist w JOIN products p ON p.id=w.product_id WHERE w.user_id=? AND p.status='active' ORDER BY w.created_at DESC",[user.id]))
  const addresses = (await sql.rows('SELECT * FROM addresses WHERE user_id=? ORDER BY created_at DESC',[user.id])).map(r => ({ id: String(r.id),name: String(r.name),phone: String(r.phone),city: String(r.city),address: String(r.address),createdAt: String(r.created_at) }))
  const returns = (await sql.rows('SELECT * FROM returns WHERE user_id=? ORDER BY created_at DESC',[user.id])).map(mapReturn)
  return { user,orders,wishlist,addresses,returns }
}
export async function updateAccount(db: Database, user: User, input: unknown): Promise<AccountMutationResponse> {
  const action = accountSchema.parse(input)
  try {
    return await db.transaction(async tx => {
      const now = new Date().toISOString()
      if (action.action === 'wishlist') {
        requireCondition(await findProduct(tx,action.productId),404,'Product not found')
        const removed = await tx.execute('DELETE FROM wishlist WHERE user_id=? AND product_id=?',[user.id,action.productId])
        if (!removed) await tx.execute('INSERT INTO wishlist(user_id,product_id,created_at) VALUES (?,?,?)',[user.id,action.productId,now])
      } else if (action.action === 'address') {
        const [count] = await tx.rows('SELECT COUNT(*) AS n FROM addresses WHERE user_id=?',[user.id])
        requireCondition(Number(count.n)<20,409,'Maximum saved addresses reached')
        await tx.execute('INSERT INTO addresses(id,user_id,name,phone,city,address,created_at) VALUES (?,?,?,?,?,?,?)',[randomUUID(),user.id,action.name,action.phone,action.city,action.address,now])
      } else {
        requireCondition(await findProduct(tx,action.productId),404,'Product not found')
        const [purchase] = await tx.rows(`SELECT o.id,o.customer_city FROM orders o JOIN order_items i ON i.order_id=o.id
          WHERE o.user_id=? AND o.status='delivered' AND i.product_id=? ORDER BY o.placed_at DESC LIMIT 1`,[user.id,action.productId])
        requireCondition(purchase,403,'Reviews require a delivered purchase of this product')
        const reviewId = randomUUID()
        await tx.execute('INSERT INTO reviews(id,user_id,product_id,order_id,rating,title,body,city,created_at) VALUES (?,?,?,?,?,?,?,?,?)',[reviewId,user.id,action.productId,String(purchase.id),action.rating,action.title,action.body,String(purchase.customer_city),now])
        await tx.execute('UPDATE products SET rating=(SELECT AVG(rating) FROM reviews WHERE product_id=?),review_count=(SELECT COUNT(*) FROM reviews WHERE product_id=?) WHERE id=?',[action.productId,action.productId,action.productId])
        await audit(tx,user.id,'review.created','review',reviewId,{ productId: action.productId })
        const review = (await reviewsFrom(tx,action.productId,100)).find(r => r.id === reviewId)!
        return { review }
      }
      return accountFrom(tx,user)
    })
  } catch (error) {
    if (action.action === 'review' && isUniqueViolation(error)) throw new HttpError(409,'You have already reviewed this product')
    throw error
  }
}
