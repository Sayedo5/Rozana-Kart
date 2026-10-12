export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json, readBody, sessionCookie } from '@/lib/server/http'
import { register, rateGuard, logout } from '@/lib/server/auth'
import { registerSchema } from '@/lib/server/validation'
export async function POST(request: Request) {
  return handle(request,{ write: true,limit: 30 },async ({ db,token }) => {
    const input = await readBody(request,registerSchema)
    await rateGuard(db,`register:${input.email}`,5,3600)
    const result = await register(db,input)
    if (token) await logout(db,token)
    return json({ user: result.user },201,{ 'Set-Cookie': sessionCookie(request,result.token) })
  })
}
