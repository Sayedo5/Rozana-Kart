// Separate OS process, real route handler and shared disposable SQLite file.
import { POST } from '../app/api/orders/route'
import { getDatabase } from '../lib/server/db'
async function main() {
  const { input,token } = JSON.parse(Buffer.from(process.argv[2],'base64url').toString('utf8'))
  const request = new Request('http://localhost/api/orders',{ method: 'POST',headers: { 'Origin':'http://localhost','Content-Type':'application/json','Cookie':`rk_session=${token}` },body: JSON.stringify(input) })
  try {
    const response = await POST(request)
    console.log(JSON.stringify({ status: response.status,body: await response.json() }))
  } finally { await (await getDatabase()).close() }
}
main().catch(() => { console.error('Worker failed'); process.exitCode = 1 })
