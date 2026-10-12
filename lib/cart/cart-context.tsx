'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react'

import { z } from 'zod'
import { CART } from '@/lib/constants'
import { calculateDeliveryFee } from '@/lib/services/orders'
import type { CartItem, Product } from '@/lib/types'

export interface AddToCartInput {
  product: Product
  size: string
  color: string
  quantity: number
}

type CartAction =
  | { type: 'hydrate'; items: CartItem[] }
  | { type: 'add'; item: CartItem }
  | { type: 'setQuantity'; key: string; quantity: number }
  | { type: 'remove'; key: string }
  | { type: 'clear' }

function lineKey(productId: string, size: string, color: string): string {
  return `${productId}::${size}::${color}`
}

function reducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case 'hydrate': {
      // Normally the cart is still empty when stored items arrive. If the
      // customer managed to add something first, merge rather than replace so
      // their click isn't silently thrown away.
      if (state.length === 0) return action.items
      const merged = [...action.items]
      for (const item of state) {
        const index = merged.findIndex((i) => i.key === item.key)
        if (index === -1) merged.push(item)
        else {
          merged[index] = {
            ...merged[index],
            quantity: Math.min(CART.maxQuantityPerLine, merged[index].quantity + item.quantity),
          }
        }
      }
      return merged
    }
    case 'add': {
      const existing = state.find((i) => i.key === action.item.key)
      if (!existing) return [...state, action.item]
      return state.map((i) =>
        i.key === action.item.key
          ? { ...i, quantity: Math.min(CART.maxQuantityPerLine, i.quantity + action.item.quantity) }
          : i,
      )
    }
    case 'setQuantity': {
      const quantity = Math.max(0, Math.min(CART.maxQuantityPerLine, action.quantity))
      if (quantity === 0) return state.filter((i) => i.key !== action.key)
      return state.map((i) => (i.key === action.key ? { ...i, quantity } : i))
    }
    case 'remove':
      return state.filter((i) => i.key !== action.key)
    case 'clear':
      return []
    default:
      return state
  }
}

interface CartValue {
  items: CartItem[]
  /** False until localStorage has been read, so the badge never flashes a stale count. */
  hydrated: boolean
  itemCount: number
  subtotal: number
  deliveryFee: number
  total: number
  addItem: (input: AddToCartInput) => CartItem
  setQuantity: (key: string, quantity: number) => void
  removeItem: (key: string) => void
  clear: () => void
}

const storedLine = z.object({
  key: z.string().max(250),
  productId: z.string().max(100),
  slug: z.string().max(140),
  name: z.string().max(200),
  image: z
    .string()
    .max(2000)
    .regex(/^\/(?!\/)/),
  size: z.string().max(60),
  color: z.string().max(60),
  unitPrice: z.number().int().min(0).max(1000000),
  compareAtPrice: z.number().int().min(0).optional(),
  quantity: z.number().int().min(1).max(10),
  maxDeliveryDays: z.number().int().min(1).max(60),
})
const CartContext = createContext<CartValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [{ items, hydrated }, dispatch] = useReducer(
    (state: { items: CartItem[]; hydrated: boolean }, action: CartAction) => ({
      items: reducer(state.items, action),
      hydrated: state.hydrated || action.type === 'hydrate',
    }),
    { items: [], hydrated: false },
  )

  // Read once on mount. Rendering an empty cart on the server and filling it in
  // here keeps SSR output stable and avoids a hydration mismatch.
  useEffect(() => {
    let stored: CartItem[] = []
    try {
      const raw = window.localStorage.getItem(CART.storageKey)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        const safe = z.array(storedLine).max(50).safeParse(parsed)
        if (safe.success)
          stored = safe.data.filter((i) => i.key === lineKey(i.productId, i.size, i.color))
      }
    } catch {
      // Corrupt or unavailable storage — start from an empty cart.
    }
    dispatch({ type: 'hydrate', items: stored })
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(CART.storageKey, JSON.stringify(items))
    } catch {
      // Quota or private mode: the cart still works for this session.
    }
  }, [items, hydrated])

  const addItem = useCallback(
    (input: AddToCartInput) => {
      const { product, size, color, quantity } = input
      const key = lineKey(product.id, size, color)
      const existing = items.find((i) => i.key === key)?.quantity ?? 0
      const stock = product.variants?.find((v) => v.size === size && v.color === color)?.stock ?? 0
      if (!hydrated) throw new Error('Your cart is loading. Please try again.')
      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        existing + quantity > Math.min(CART.maxQuantityPerLine, stock)
      )
        throw new Error('The selected quantity exceeds available stock or the 10-item limit.')
      const item: CartItem = {
        key: lineKey(product.id, size, color),
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.images[0],
        size,
        color,
        unitPrice: product.sellingPrice,
        compareAtPrice: product.compareAtPrice,
        quantity: Math.max(1, Math.min(CART.maxQuantityPerLine, quantity)),
        maxDeliveryDays: product.deliveryEstimateDays[1],
      }
      dispatch({ type: 'add', item })
      return item
    },
    [items, hydrated],
  )

  const value = useMemo<CartValue>(() => {
    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
    const deliveryFee = calculateDeliveryFee(subtotal)
    return {
      items,
      hydrated,
      itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      addItem,
      setQuantity: (key, quantity) => dispatch({ type: 'setQuantity', key, quantity }),
      removeItem: (key) => dispatch({ type: 'remove', key }),
      clear: () => dispatch({ type: 'clear' }),
    }
  }, [items, hydrated, addItem])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartValue {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside <CartProvider>')
  return context
}
