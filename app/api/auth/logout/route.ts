export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json, sessionCookie } from '@/lib/server/http'
import { logout } from '@/lib/server/auth'
export async function POST(request: Request) {
  return handle(request,{ write: true },async ({ db,token }) => {
    await logout(db,token)
    return json({ ok: true },200,{ 'Set-Cookie': sessionCookie(request,'',true) })
  })
}
