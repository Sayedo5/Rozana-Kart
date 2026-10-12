export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json, readBody } from '@/lib/server/http'
import { createOrder, listOrders } from '@/lib/server/orders'
import { orderSchema } from '@/lib/server/validation'
export async function POST(request: Request) {
  return handle(request,{ auth: 'user',write: true,limit: 60 },async ({ db,user }) => json({ order: await createOrder(db,user!,await readBody(request,orderSchema)) },201))
}
export async function GET(request: Request) {
  return handle(request,{ auth: 'user' },async ({ db,user }) => json({ orders: await db.transaction(tx => listOrders(tx,user!.id)) }))
}
