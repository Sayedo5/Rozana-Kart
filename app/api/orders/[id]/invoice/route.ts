export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json } from '@/lib/server/http'
import { orderFrom } from '@/lib/server/orders'
import { settingsFrom } from '@/lib/server/admin'
import { invoiceHTML } from '@/lib/server/exports'
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return handle(request,{ auth: 'user' },async ({ db,user }) => {
    const { id } = await context.params
    const data = await db.transaction(async tx => ({ order: await orderFrom(tx,id,user!),settings: await settingsFrom(tx) }))
    if (new URL(request.url).searchParams.get('format') === 'json') return json({ order: data.order })
    return new Response(invoiceHTML(data.order,data.settings.storeName),{ headers: { 'Content-Type': 'text/html; charset=utf-8','Cache-Control': 'no-store','X-Content-Type-Options': 'nosniff','Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'" } })
  })
}
