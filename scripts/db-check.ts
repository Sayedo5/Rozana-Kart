import { createDatabase } from '../lib/server/db'
import { SCHEMA_VERSION } from '../lib/server/schema'
async function main() {
  const db = await createDatabase()
  try {
    if (db.driver === 'sqlite') {
      const [check] = await db.rows('PRAGMA integrity_check')
      if (check.integrity_check !== 'ok') throw new Error('Integrity check failed')
      if ((await db.rows('PRAGMA foreign_key_check')).length) throw new Error('Foreign key check failed')
    } else await db.rows('SELECT 1')
    console.log(JSON.stringify({ status: 'ok',driver: db.driver,schemaVersion: SCHEMA_VERSION }))
  } finally { await db.close() }
}
main().catch(() => { console.error('Database check failed. Inspect the configured database locally.'); process.exitCode = 1 })
