import { randomBytes, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { Database } from './db'
import { hashPassword } from './auth'
import { emailSchema, passwordSchema } from './validation'
import { requireCondition } from './errors'
import { audit } from './orders'

export interface OwnerOptions { email?: string; password?: string; production?: boolean; ownerFile?: string }
export function validateOwnerOptions(options: OwnerOptions): void {
  if (options.email || options.password) {
    requireCondition(options.email && options.password,400,'Supply both ADMIN_EMAIL and ADMIN_PASSWORD')
    emailSchema.parse(options.email); passwordSchema.parse(options.password)
  } else requireCondition(!options.production,400,'Production setup requires explicit ADMIN_EMAIL and ADMIN_PASSWORD; automatic local owners are forbidden')
}
/** Called only by the explicit setup command. Requests and migrations never bootstrap an administrator. */
export async function bootstrapOwner(db: Database, options: OwnerOptions = {}): Promise<{ created: boolean; localCredentialsFile: string | null }> {
  validateOwnerOptions(options)
  const [already] = await db.rows("SELECT id FROM users WHERE role='admin' LIMIT 1")
  if (already) return { created: false,localCredentialsFile: null }
  let email: string, password: string, localCredentialsFile: string | null = null
  if (options.email && options.password) {
    email = emailSchema.parse(options.email); password = passwordSchema.parse(options.password)
  } else {
    const file = options.ownerFile ?? path.join(process.cwd(),'.app-data','local-owner.json')
    await mkdir(path.dirname(file),{ recursive: true })
    await writeFile(path.join(path.dirname(file),'.gitignore'),'*\n',{ flag: 'wx' }).catch((error: NodeJS.ErrnoException) => { if (error.code !== 'EEXIST') throw error })
    try {
      const existing = JSON.parse(await readFile(file,'utf8')) as { email?: string; password?: string }
      email = emailSchema.parse(existing.email); password = passwordSchema.parse(existing.password)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      email = 'owner@rozana.local'; password = randomBytes(24).toString('base64url')
      await writeFile(file,JSON.stringify({ email,password,notice: 'Local development owner only. Keep this ignored file private.' },null,2)+'\n',{ flag: 'wx',mode: 0o600 })
    }
    localCredentialsFile = path.resolve(file)
  }
  const hash = await hashPassword(password), id = randomUUID()
  const created = await db.transaction(async tx => {
    // Recheck under a transaction (and advisory lock for PostgreSQL) for simultaneous explicit setups.
    if (db.driver === 'postgres') await tx.rows('SELECT pg_advisory_xact_lock(74201942)')
    if ((await tx.rows("SELECT id FROM users WHERE role='admin' LIMIT 1")).length) return false
    requireCondition(!(await tx.rows('SELECT id FROM users WHERE email=?',[email])).length,409,'Owner email already belongs to an account; existing customer accounts are never promoted automatically')
    await tx.execute("INSERT INTO users(id,name,email,password_hash,role,created_at) VALUES (?,?,?,?,'admin',?)",[id,'Store Owner',email,hash,new Date().toISOString()])
    await audit(tx,id,'owner.bootstrapped','user',id,{ explicitSetup: true })
    return true
  })
  return { created,localCredentialsFile: created ? localCredentialsFile : null }
}
