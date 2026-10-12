import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto'
import type { SQL, Database, Row } from './db'
import type { User } from '../commerce/types'
import { HttpError, isUniqueViolation } from './errors'
import { registerSchema, loginSchema } from './validation'

export const SESSION_SECONDS = 60 * 60 * 24 * 30
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')
const derive = (password: string, salt: string): Promise<Buffer> => new Promise((resolve, reject) => {
  scryptCallback(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 }, (error, key) => error ? reject(error) : resolve(key))
})
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex')
  return `scrypt$16384$8$1$${salt}$${(await derive(password, salt)).toString('hex')}`
}
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const parts = hash.split('$')
  if (parts.length !== 6 || parts.slice(0,4).join('$') !== 'scrypt$16384$8$1' || !/^[a-f0-9]{32}$/.test(parts[4]) || !/^[a-f0-9]{128}$/.test(parts[5])) return false
  return timingSafeEqual(await derive(password, parts[4]), Buffer.from(parts[5], 'hex'))
}
export const publicUser = (row: Row): User => ({ id: String(row.id), name: String(row.name), email: String(row.email), role: row.role as User['role'] })
export async function sessionUser(db: SQL, token?: string | null): Promise<User | null> {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null
  const [row] = await db.rows('SELECT u.id,u.name,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?', [sha256(token), new Date().toISOString()])
  return row ? publicUser(row) : null
}
export async function issueSession(db: SQL, userId: string): Promise<string> {
  const token = randomBytes(32).toString('hex'), now = new Date()
  await db.execute('DELETE FROM sessions WHERE expires_at<=?', [now.toISOString()])
  await db.execute('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)', [sha256(token),userId,new Date(now.getTime()+SESSION_SECONDS*1000).toISOString(),now.toISOString()])
  return token
}
export async function register(db: Database, input: unknown): Promise<{ user: User; token: string }> {
  const data = registerSchema.parse(input), hash = await hashPassword(data.password)
  const user: User = { id: randomUUID(), name: data.name, email: data.email, role: 'customer' }
  try {
    return await db.transaction(async tx => {
      await tx.execute('INSERT INTO users(id,name,email,password_hash,role,created_at) VALUES (?,?,?,?,?,?)', [user.id,user.name,user.email,hash,user.role,new Date().toISOString()])
      return { user, token: await issueSession(tx,user.id) }
    })
  } catch (error) { if (isUniqueViolation(error)) throw new HttpError(409,'An account with this email already exists'); throw error }
}
// A fixed dummy hash performs the same work for unknown accounts without making a new account.
const DUMMY_HASH = `scrypt$16384$8$1$${'0'.repeat(32)}$${'0'.repeat(128)}`
export async function login(db: Database, input: unknown): Promise<{ user: User; token: string }> {
  const data = loginSchema.parse(input)
  const [row] = await db.rows('SELECT * FROM users WHERE email=?', [data.email])
  const valid = await verifyPassword(data.password, row ? String(row.password_hash) : DUMMY_HASH)
  if (!row || !valid) throw new HttpError(401,'Invalid email or password')
  return { user: publicUser(row), token: await db.transaction(tx => issueSession(tx,String(row.id))) }
}
export async function logout(db: SQL, token: string | null): Promise<void> {
  if (token) await db.execute('DELETE FROM sessions WHERE token_hash=?',[sha256(token)])
}
export async function rateGuard(db: Database, key: string, limit: number, windowSeconds: number): Promise<void> {
  const now = Math.floor(Date.now()/1000), keyHash = sha256(key), cutoff = now-windowSeconds
  const allowed = await db.transaction(async tx => {
    await tx.execute(`INSERT INTO rate_guards(key_hash,window_start,hits) VALUES (?,?,1)
      ON CONFLICT(key_hash) DO UPDATE SET
      hits=CASE WHEN rate_guards.window_start<=? THEN 1 ELSE rate_guards.hits+1 END,
      window_start=CASE WHEN rate_guards.window_start<=? THEN ? ELSE rate_guards.window_start END`,[keyHash,now,cutoff,cutoff,now])
    const [row] = await tx.rows('SELECT hits FROM rate_guards WHERE key_hash=?',[keyHash])
    await tx.execute('DELETE FROM rate_guards WHERE window_start<?',[now-86400])
    return Number(row.hits) <= limit
  })
  if (!allowed) throw new HttpError(429,'Too many requests. Please try again later.')
}
