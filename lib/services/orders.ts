import { DELIVERY } from '@/lib/constants'
export function calculateDeliveryFee(subtotal: number): number { return subtotal <= 0 || subtotal >= DELIVERY.freeAbove ? 0 : DELIVERY.fee }
