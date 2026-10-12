export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json, readBody } from '@/lib/server/http'
import { quoteSchema } from '@/lib/server/validation'
import { quoteCheckout } from '@/lib/server/pricing'
export async function POST(request: Request) {
  return handle(request,{ write: true,limit: 120 },async ({ db,user }) => json(await quoteCheckout(db,user,await readBody(request,quoteSchema))))
}
