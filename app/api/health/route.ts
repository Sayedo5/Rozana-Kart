export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json } from '@/lib/server/http'
import { SCHEMA_VERSION } from '@/lib/server/schema'
export async function GET(request: Request) {
  return handle(request,{},async ({ db }) => { await db.rows('SELECT 1'); return json({ status: 'ok',driver: db.driver,schemaVersion: SCHEMA_VERSION }) })
}
