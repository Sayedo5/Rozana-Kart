export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { handle, json } from '@/lib/server/http'
import { projectProducts, reviewsFrom } from '@/lib/server/catalogue'
import { requireCondition } from '@/lib/server/errors'
export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  return handle(request,{},async ({ db }) => {
    const { slug } = await context.params
    const product = (await projectProducts(db,await db.rows("SELECT * FROM products WHERE slug=? AND status='active'",[slug])))[0]
    requireCondition(product,404,'Product not found')
    return json({ product,reviews: await reviewsFrom(db,product.id,100) })
  })
}
