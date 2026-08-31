'use client'

import { Minus, Plus } from 'lucide-react'

import { CART } from '@/lib/constants'

interface QuantityStepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  label?: string
  size?: 'sm' | 'md'
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = CART.maxQuantityPerLine,
  label = 'Quantity',
  size = 'md',
}: QuantityStepperProps) {
  const button = size === 'sm' ? 'h-11 w-11' : 'h-12 w-12'
  const icon = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'

  return (
    <div
      className="inline-flex items-center rounded-lg border border-line bg-white"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Decrease quantity"
        className={`${button} flex items-center justify-center rounded-l-lg text-ink transition-colors
                    hover:bg-surface disabled:opacity-35 disabled:hover:bg-transparent`}
      >
        <Minus className={icon} strokeWidth={2.5} />
      </button>
      <span
        className="min-w-[2.5rem] text-center text-sm font-semibold tabular-nums"
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Increase quantity"
        className={`${button} flex items-center justify-center rounded-r-lg text-ink transition-colors
                    hover:bg-surface disabled:opacity-35 disabled:hover:bg-transparent`}
      >
        <Plus className={icon} strokeWidth={2.5} />
      </button>
    </div>
  )
}
