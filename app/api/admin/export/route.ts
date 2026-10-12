export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle } from '@/lib/server/http'
import { exportCSV } from '@/lib/server/exports'
export async function GET(request: Request) {
  return handle(request,{ auth: 'admin',limit: 30 },async ({ db,user }) => {
    const type = new URL(request.url).searchParams.get('type') ?? 'orders'
    const body = await exportCSV(db,user!,type)
    return new Response(body,{ headers: { 'Content-Type': 'text/csv; charset=utf-8','Content-Disposition': `attachment; filename="rozana-${type}.csv"`,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff' } })
  })
}
