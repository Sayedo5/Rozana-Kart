export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}
export function requireCondition(condition: unknown, status: number, message: string): asserts condition {
  if (!condition) throw new HttpError(status, message)
}
export function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; message?: string }
  return e.code === '23505' || /UNIQUE constraint failed/i.test(e.message ?? '')
}
