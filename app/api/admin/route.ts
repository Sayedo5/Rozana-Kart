export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json, readBody } from '@/lib/server/http'
import { adminData, adminMutation } from '@/lib/server/admin'
import { adminSchema } from '@/lib/server/validation'
import { z } from 'zod'
const sectionSchema = z.enum(['overview','products','orders','customers','coupons','returns','audit','settings'])
export async function GET(request: Request) {
  return handle(request,{ auth: 'admin' },async ({ db,user }) => json(await adminData(db,user!,sectionSchema.parse(new URL(request.url).searchParams.get('section') ?? 'overview'))))
}
export async function POST(request: Request) {
  return handle(request,{ auth: 'admin',write: true },async ({ db,user }) => json(await adminMutation(db,user!,await readBody(request,adminSchema))))
}
