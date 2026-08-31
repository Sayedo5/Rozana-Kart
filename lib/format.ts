import type { Availability } from '@/lib/types'

const pkr = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
  currencyDisplay: 'code',
  maximumFractionDigits: 0,
})

/** "Rs. 2,450" — the format Pakistani shoppers actually read. */
export function formatPKR(amount: number): string {
  return pkr.format(amount).replace('PKR', 'Rs.').replace(/\s+/g, ' ').trim()
}

export function discountPercent(sellingPrice: number, compareAtPrice?: number): number | null {
  if (!compareAtPrice || compareAtPrice <= sellingPrice) return null
  return Math.round(((compareAtPrice - sellingPrice) / compareAtPrice) * 100)
}

export function formatDeliveryWindow([from, to]: [number, number]): string {
  return from === to ? `${from} working days` : `${from}–${to} working days`
}

/** Adds working days (skipping Sundays, the usual courier off-day) to a date. */
export function addWorkingDays(start: Date, days: number): Date {
  const date = new Date(start)
  let added = 0
  while (added < days) {
    date.setDate(date.getDate() + 1)
    if (date.getDay() !== 0) added += 1
  }
  return date
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  in_stock: 'In stock',
  low_stock: 'Only a few left',
  out_of_stock: 'Out of stock',
}

export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
  return count === 1 ? singular : plural
}
