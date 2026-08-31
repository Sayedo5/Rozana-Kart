import { AVAILABILITY_LABEL } from '@/lib/format'
import type { Availability } from '@/lib/types'

const TONE: Record<Availability, string> = {
  in_stock: 'bg-accent-light text-accent-dark',
  low_stock: 'bg-amber-50 text-amber-700',
  out_of_stock: 'bg-red-50 text-red-700',
}

export function AvailabilityBadge({
  availability,
  className,
}: {
  availability: Availability
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold
                  ${TONE[availability]} ${className ?? ''}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {AVAILABILITY_LABEL[availability]}
    </span>
  )
}
