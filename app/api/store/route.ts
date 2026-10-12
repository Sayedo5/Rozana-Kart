export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json } from '@/lib/server/http'
import { settingsFrom } from '@/lib/server/admin'
export async function GET(request: Request) {
  return handle(request,{},async ({ db }) => json({ settings: await settingsFrom(db) }))
}
