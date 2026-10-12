export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json } from '@/lib/server/http'
import { operationalBackup } from '@/lib/server/exports'
export async function GET(request: Request) {
  return handle(request,{ auth: 'admin',limit: 10 },async ({ db,user }) => json(await operationalBackup(db,user!),200,{ 'Content-Disposition': 'attachment; filename="rozana-operational-export.json"' }))
}
