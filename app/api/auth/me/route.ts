export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json } from '@/lib/server/http'
export async function GET(request: Request) { return handle(request,{},async ({ user }) => json({ user })) }
