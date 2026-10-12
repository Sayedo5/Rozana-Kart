import { ZodError, type ZodType } from 'zod'
import { getDatabase, type Database } from './db'
import { HttpError, requireCondition, isUniqueViolation } from './errors'
import { rateGuard, sessionUser, SESSION_SECONDS } from './auth'
import type { User } from '../commerce/types'

export const MAX_BODY_BYTES = 65536
export function assertSameOrigin(request: Request): void {
  const expected = process.env.APP_ORIGIN ? new URL(process.env.APP_ORIGIN).origin : new URL(request.url).origin
  requireCondition(request.headers.get('origin') === expected,403,'Request origin is not allowed')
  requireCondition(request.headers.get('sec-fetch-site') !== 'cross-site',403,'Cross-site request is not allowed')
}
export function cookieToken(request: Request): string | null {
  return request.headers.get('cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith('rk_session='))?.slice('rk_session='.length) ?? null
}
export function sessionCookie(request: Request, token: string, clear = false): string {
  const secure = process.env.NODE_ENV === 'production' || new URL(process.env.APP_ORIGIN ?? request.url).protocol === 'https:'
  return `rk_session=${clear ? '' : token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${clear ? 0 : SESSION_SECONDS}${secure ? '; Secure' : ''}`
}
export function json(data: unknown, status = 200, extra: HeadersInit = {}): Response {
  const headers = new Headers(extra)
  headers.set('Content-Type','application/json; charset=utf-8')
  headers.set('Cache-Control','no-store')
  headers.set('X-Content-Type-Options','nosniff')
  return new Response(JSON.stringify(data),{ status, headers })
}
export async function readBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  requireCondition(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() === 'application/json',415,'Use application/json')
  const length = Number(request.headers.get('content-length') ?? 0)
  requireCondition(Number.isFinite(length) && length >= 0 && length <= MAX_BODY_BYTES,413,'Request body is too large')
  const reader = request.body?.getReader()
  requireCondition(reader,400,'Request body is required')
  let size = 0, value = ''
  const decoder = new TextDecoder('utf-8',{ fatal: true })
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      size += chunk.value.byteLength
      if (size > MAX_BODY_BYTES) { await reader.cancel(); throw new HttpError(413,'Request body is too large') }
      value += decoder.decode(chunk.value,{ stream: true })
    }
    value += decoder.decode()
    return schema.parse(JSON.parse(value))
  } catch (error) {
    if (error instanceof HttpError || error instanceof ZodError) throw error
    throw new HttpError(400,'Invalid JSON body')
  } finally { reader.releaseLock() }
}
export interface Context { db: Database; user: User | null; token: string | null }
export async function handle(request: Request, options: { auth?: 'user' | 'admin'; write?: boolean; limit?: number }, work: (context: Context) => Promise<Response>): Promise<Response> {
  try {
    if (options.write) assertSameOrigin(request)
    const db = await getDatabase(), token = cookieToken(request), user = await sessionUser(db,token)
    if (options.auth) requireCondition(user,401,'Sign in to continue')
    if (options.auth === 'admin') requireCondition(user?.role === 'admin',403,'Administrator access is required')
    if (options.write || options.limit) {
      // Do not trust client-supplied forwarding headers as an IP identity.
      await rateGuard(db,`route:${new URL(request.url).pathname}:${user?.id ?? 'anonymous'}`,options.limit ?? 120,600)
    }
    return await work({ db,user,token })
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message },error.status,error.status === 429 ? { 'Retry-After': '600' } : {})
    if (error instanceof ZodError) return json({ error: 'Invalid request: '+ error.issues.map(issue => `${issue.path.join('.') || 'body'}: ${issue.message}`).slice(0,4).join('; ') },400)
    if (isUniqueViolation(error)) return json({ error: 'This record already exists or conflicts with another record' },409)
    // Never return SQL statements, connection strings, paths, raw exceptions or credentials.
    console.error('[commerce] Request failed', error instanceof Error ? error.name : 'UnknownError')
    return json({ error: 'The service is temporarily unavailable. Please try again.' },503)
  }
}
