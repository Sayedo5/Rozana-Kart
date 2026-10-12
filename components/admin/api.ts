import type {
  AdminAction,
  AdminMutationResponse,
  AdminResponseMap,
  AdminSection,
} from '@/lib/commerce/types'

export class AdminApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
    this.name = 'AdminApiError'
  }
}

export async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { ...options, credentials: 'same-origin', cache: 'no-store' })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message =
      body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : `Request failed (${response.status}). Please try again.`
    throw new AdminApiError(message, response.status)
  }
  if (body === null)
    throw new AdminApiError(
      'The server returned an empty response. Please try again.',
      response.status,
    )
  // The shared commerce contract is the source of truth for successful API responses.
  return body as T
}

export function getSection<S extends AdminSection>(section: S, signal?: AbortSignal) {
  return request<AdminResponseMap[S]>(`/api/admin?section=${section}`, { signal })
}

export function mutate(action: AdminAction) {
  return request<AdminMutationResponse>('/api/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(action),
  })
}

export async function downloadFile(url: string, filename: string) {
  const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store' })
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null)
    throw new AdminApiError(
      body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : `Download failed (${response.status}).`,
      response.status,
    )
  }
  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

export function money(value: number) {
  return `Rs. ${value.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
}
export function date(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime())
    ? 'Date unavailable'
    : parsed.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })
}
export function label(value: string) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase())
}
export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}
