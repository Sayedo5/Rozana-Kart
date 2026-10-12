import { z } from 'zod'
import type { Database } from './db'
import type { RatesResponse, User } from '../commerce/types'
import { assertAdmin } from './admin'
import { HttpError } from './errors'

export const RATES_SOURCE = 'https://open.er-api.com/v6/latest/USD'
export const RATES_ATTRIBUTION = 'Rates By Exchange Rate API'
export const RATES_ATTRIBUTION_URL = 'https://www.exchangerate-api.com'
const CACHE_MS = 24*60*60*1000
const payloadSchema = z.object({ result: z.literal('success'),base_code: z.literal('USD'),time_last_update_unix: z.number().int().positive(),rates: z.object({ PKR: z.number().positive().max(100000) }) })
export async function getRates(db: Database, user: User, fetcher: typeof fetch = fetch): Promise<RatesResponse> {
  assertAdmin(user)
  const [existing] = await db.rows("SELECT * FROM integration_rates WHERE base='USD' AND quote='PKR'")
  const result = (rate: number, updatedAt: string, fetchedAt: string, cached: boolean): RatesResponse => ({ base: 'USD',quote: 'PKR',rate,updatedAt,fetchedAt,cached,attribution: RATES_ATTRIBUTION,source: RATES_ATTRIBUTION_URL })
  if (existing && Date.now()-Date.parse(String(existing.fetched_at)) < CACHE_MS && Number(existing.rate) > 0) return result(Number(existing.rate),String(existing.updated_at),String(existing.fetched_at),true)
  try {
    const response = await fetcher(RATES_SOURCE,{ signal: AbortSignal.timeout(10000),cache: 'no-store',redirect: 'error' })
    if (!response.ok) throw new Error('Provider unavailable')
    const reader = response.body?.getReader()
    if (!reader) throw new Error('Missing provider response')
    let text = '', size = 0
    const decoder = new TextDecoder()
    try {
      for (;;) {
        const chunk = await reader.read()
        if (chunk.done) break
        size += chunk.value.byteLength
        if (size > 131072) { await reader.cancel(); throw new Error('Provider response too large') }
        text += decoder.decode(chunk.value,{ stream: true })
      }
      text += decoder.decode()
    } finally { reader.releaseLock() }
    const data = payloadSchema.parse(JSON.parse(text)), fetchedAt = new Date().toISOString(), updatedAt = new Date(data.time_last_update_unix*1000).toISOString()
    if (Date.parse(updatedAt) > Date.now()+300000 || Date.now()-Date.parse(updatedAt) > 7*86400000) throw new Error('Stale provider response')
    await db.execute(`INSERT INTO integration_rates(base,quote,rate,updated_at,fetched_at) VALUES ('USD','PKR',?,?,?)
      ON CONFLICT(base) DO UPDATE SET quote=excluded.quote,rate=excluded.rate,updated_at=excluded.updated_at,fetched_at=excluded.fetched_at`,[data.rates.PKR,updatedAt,fetchedAt])
    return result(data.rates.PKR,updatedAt,fetchedAt,false)
  } catch { throw new HttpError(502,'Exchange rates are temporarily unavailable. Store prices remain in PKR.') }
}
