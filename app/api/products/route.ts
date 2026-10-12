export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json } from '@/lib/server/http'
import { listProducts } from '@/lib/server/catalogue'
import { z } from 'zod'
const querySchema = z.object({ category: z.enum(['men','women','kids','shoes','bags','accessories']).optional(),subcategory: z.string().max(80).optional(),search: z.string().max(200).optional(),sort: z.enum(['newest','price-asc','price-desc','rating']).optional(),limit: z.coerce.number().int().min(1).max(100).optional(),excludeId: z.string().max(100).optional(),featured: z.enum(['true','false']).transform(v => v === 'true').optional(),trending: z.enum(['true','false']).transform(v => v === 'true').optional(),discounted: z.enum(['true','false']).transform(v => v === 'true').optional() }).strict()
export async function GET(request: Request) {
  return handle(request,{},async ({ db }) => {
    const query = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams))
    return json({ products: await listProducts(db,query) })
  })
}
