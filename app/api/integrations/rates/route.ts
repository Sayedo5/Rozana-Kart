export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json } from '@/lib/server/http'
import { getRates } from '@/lib/server/rates'
export async function GET(request: Request) {
  return handle(request,{ auth: 'admin',limit: 60 },async ({ db,user }) => json(await getRates(db,user!)))
}
