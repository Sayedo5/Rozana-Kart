export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json, readBody } from '@/lib/server/http'
import { accountFrom, updateAccount } from '@/lib/server/account'
import { accountSchema } from '@/lib/server/validation'
export async function GET(request: Request) {
  return handle(request,{ auth: 'user' },async ({ db,user }) => json(await db.transaction(tx => accountFrom(tx,user!))))
}
export async function POST(request: Request) {
  return handle(request,{ auth: 'user',write: true },async ({ db,user }) => json(await updateAccount(db,user!,await readBody(request,accountSchema))))
}
