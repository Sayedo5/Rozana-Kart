import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { schemaSQL, SCHEMA_VERSION } from './schema'

export type SQLValue = string | number | null
export type Row = Record<string, unknown>
export interface SQL {
  rows<T extends Row = Row>(sql: string, params?: SQLValue[]): Promise<T[]>
  execute(sql: string, params?: SQLValue[]): Promise<number>
}
export interface Database extends SQL {
  driver: 'sqlite' | 'postgres'
  transaction<T>(work: (tx: SQL) => Promise<T>): Promise<T>
  close(): Promise<void>
}

export async function createDatabase(options: { driver?: 'sqlite' | 'postgres'; filename?: string; url?: string } = {}): Promise<Database> {
  const driver = options.driver ?? (process.env.DB_DRIVER === 'postgres' ? 'postgres' : 'sqlite')
  let db: Database
  if (driver === 'sqlite') {
    if (process.env.VERCEL) throw new Error('SQLite requires durable storage; configure DB_DRIVER=postgres on Vercel')
    // Runtime-only state is never a bundled asset. Keep these bare argument annotations:
    // Turbopack must not trace dynamic local state into server artifacts.
    const filename = options.filename ?? process.env.SQLITE_PATH ?? path.join(/* turbopackIgnore: true */ process.cwd(), '.app-data', 'commerce.sqlite')
    if (filename !== ':memory:') {
      const resolved = path.resolve(/* turbopackIgnore: true */ filename)
      const directory = path.dirname(resolved)
      await mkdir(/* turbopackIgnore: true */ directory, { recursive: true })
      if (path.basename(directory) === '.app-data') {
        // Generated local state must remain ignored even before the parent updates the root .gitignore.
        const ignoreFile = path.join(/* turbopackIgnore: true */ directory, '.gitignore')
        await writeFile(/* turbopackIgnore: true */ ignoreFile, '*\n', { flag: 'wx' }).catch((error: NodeJS.ErrnoException) => { if (error.code !== 'EEXIST') throw error })
      }
    }
    const { DatabaseSync } = await import('node:sqlite')
    const connection = new DatabaseSync(/* turbopackIgnore: true */ filename, { timeout: 10000 })
    connection.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;')
    const raw: SQL = {
      async rows<T extends Row>(sql: string, params: SQLValue[] = []) { return connection.prepare(sql).all(...params) as T[] },
      async execute(sql: string, params: SQLValue[] = []) { return Number(connection.prepare(sql).run(...params).changes) },
    }
    // Queue ALL access on this connection; awaited work must never interleave with a transaction.
    let tail: Promise<unknown> = Promise.resolve()
    const queue = <T>(work: () => Promise<T>) => { const next = tail.then(work); tail = next.catch(() => undefined); return next }
    db = {
      driver,
      rows: (sql, params) => queue(() => raw.rows(sql, params)),
      execute: (sql, params) => queue(() => raw.execute(sql, params)),
      transaction: work => queue(async () => {
        connection.exec('BEGIN IMMEDIATE')
        try { const result = await work(raw); connection.exec('COMMIT'); return result }
        catch (error) { connection.exec('ROLLBACK'); throw error }
      }),
      close: () => queue(async () => { connection.close() }),
    }
  } else {
    const url = options.url ?? process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL is required for the postgres driver')
    const { Pool } = await import('pg')
    const pool = new Pool({ connectionString: url, max: 8, connectionTimeoutMillis: 10000, statement_timeout: 15000 })
    // SQL text is controlled by this module's callers. Never interpolate user identifiers or SQL fragments.
    const placeholders = (sql: string) => { let index = 0; return sql.replace(/\?/g, () => `$${++index}`) }
    const queryOn = (client: Pick<import('pg').PoolClient, 'query'>): SQL => ({
      async rows<T extends Row>(sql: string, params: SQLValue[] = []) { return (await client.query(placeholders(sql), params)).rows as T[] },
      async execute(sql: string, params: SQLValue[] = []) { return (await client.query(placeholders(sql), params)).rowCount ?? 0 },
    })
    const raw = queryOn(pool)
    db = {
      driver, ...raw,
      async transaction(work) {
        for (let attempt = 0; ; attempt++) {
          const client = await pool.connect()
          try {
            await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE')
            const result = await work(queryOn(client))
            await client.query('COMMIT')
            return result
          } catch (error) {
            await client.query('ROLLBACK')
            if (attempt < 3 && ['40001', '40P01', '23505'].includes(String((error as { code?: string }).code))) continue
            throw error
          } finally { client.release() }
        }
      },
      async close() { await pool.end() },
    }
  }
  try {
    await db.transaction(async tx => {
      if (db.driver === 'postgres') await tx.rows('SELECT pg_advisory_xact_lock(74201941)')
      for (const sql of schemaSQL.split(';').map(statement => statement.trim()).filter(Boolean)) await tx.execute(sql)
      await tx.execute('INSERT INTO schema_versions(version,applied_at) VALUES (?,?) ON CONFLICT(version) DO NOTHING', [SCHEMA_VERSION, new Date().toISOString()])
      await tx.execute('INSERT INTO settings(id,store_name,support_email,bank_instructions) VALUES (?,?,?,?) ON CONFLICT(id) DO NOTHING', ['store', 'Rozana Kart', '', ''])
    })
    return db
  } catch (error) { await db.close(); throw error }
}

const globalDB = globalThis as typeof globalThis & { __rozanaDatabase?: Promise<Database> }
export function getDatabase(): Promise<Database> {
  return globalDB.__rozanaDatabase ??= createDatabase().catch(error => { globalDB.__rozanaDatabase = undefined; throw error })
}
