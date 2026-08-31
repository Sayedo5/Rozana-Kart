import { DELIVERY } from '@/lib/constants'
import { addWorkingDays } from '@/lib/format'
import type { CartItem, Order, OrderCustomer } from '@/lib/types'

/**
 * Phase 1 orders live in sessionStorage: enough to render a real confirmation
 * page, with no pretence of persistence. Phase 2 replaces the two storage
 * helpers with a POST to a route handler and a lookup by id — `createOrder`
 * and the `Order` shape stay as they are.
 */

const ORDER_KEY = (id: string) => `rozana-kart:order:${id}`

export function calculateDeliveryFee(subtotal: number): number {
  if (subtotal <= 0) return 0
  return subtotal >= DELIVERY.freeAbove ? 0 : DELIVERY.fee
}

function generateOrderId(now: Date): string {
  const stamp = [
    String(now.getFullYear()).slice(2),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('')
  const random = Math.floor(1000 + Math.random() * 9000)
  return `RK-${stamp}-${random}`
}

export function createOrder(items: CartItem[], customer: OrderCustomer): Order {
  const now = new Date()
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  const deliveryFee = calculateDeliveryFee(subtotal)

  // The slowest line item sets the window for the whole parcel.
  const slowest = items.reduce((max, item) => Math.max(max, item.maxDeliveryDays), 3)

  return {
    id: generateOrderId(now),
    items,
    customer,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    paymentMethod: 'cod',
    placedAt: now.toISOString(),
    estimatedDelivery: {
      from: addWorkingDays(now, Math.max(1, slowest - 2)).toISOString(),
      to: addWorkingDays(now, slowest).toISOString(),
    },
  }
}

export function saveOrder(order: Order): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(ORDER_KEY(order.id), JSON.stringify(order))
  } catch {
    // Private browsing or a full quota — the confirmation page falls back to a
    // generic "order received" state rather than breaking checkout.
  }
}

export function loadOrder(id: string): Order | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(ORDER_KEY(id))
    return raw ? (JSON.parse(raw) as Order) : null
  } catch {
    return null
  }
}
