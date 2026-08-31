'use client'

import { ShoppingCart } from 'lucide-react'
import Link from 'next/link'

import { useCart } from '@/lib/cart/cart-context'
import { pluralise } from '@/lib/format'

export function CartButton({ className }: { className?: string }) {
  const { itemCount, hydrated } = useCart()

  return (
    <Link
      href="/cart"
      className={`relative flex h-11 w-11 items-center justify-center rounded-lg text-primary
                  transition-colors hover:bg-surface ${className ?? ''}`}
      aria-label={
        hydrated && itemCount > 0
          ? `Cart, ${itemCount} ${pluralise(itemCount, 'item')}`
          : 'Cart, empty'
      }
    >
      <ShoppingCart className="h-[22px] w-[22px]" strokeWidth={1.9} />
      {hydrated && itemCount > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center
                     rounded-full bg-accent px-1 text-[11px] font-bold leading-none text-white"
        >
          {itemCount > 99 ? '99+' : itemCount}
        </span>
      )}
    </Link>
  )
}
