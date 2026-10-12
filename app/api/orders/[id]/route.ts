export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json, readBody } from '@/lib/server/http'
import { orderFrom, cancelOrder, requestReturn } from '@/lib/server/orders'
import { orderActionSchema } from '@/lib/server/validation'
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(request,{ auth: 'user' },async ({ db,user }) => {
    const { id } = await context.params
    return json({ order: await db.transaction(tx => orderFrom(tx,id,user!)) })
  })
}
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(request,{ auth: 'user',write: true },async ({ db,user }) => {
    const input = await readBody(request,orderActionSchema)
    const { id } = await context.params
    if (input.action === 'cancel') return json({ order: await cancelOrder(db,user!,id) })
    const returned = await requestReturn(db,user!,id,input.reason)
    return json({ order: await db.transaction(tx => orderFrom(tx,id,user!)),return: returned })
  })
}
