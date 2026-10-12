export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json, readBody, sessionCookie } from '@/lib/server/http'
import { login, rateGuard } from '@/lib/server/auth'
import { loginSchema } from '@/lib/server/validation'
export async function POST(request: Request) {
  return handle(request,{ write: true,limit: 100 },async ({ db,token }) => {
    const input = await readBody(request,loginSchema)
    await rateGuard(db,`login:${input.email}`,10,900)
    const result = await login(db,input)
    // Revoke the previous browser session after successful login to prevent session fixation.
    if (token) { const { logout } = await import('@/lib/server/auth'); await logout(db,token) }
    return json({ user: result.user },200,{ 'Set-Cookie': sessionCookie(request,result.token) })
  })
}
