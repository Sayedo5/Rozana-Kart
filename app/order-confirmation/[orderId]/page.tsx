import type { Metadata } from 'next'
import { OrderDetail } from '@/components/account/order-detail'

export const metadata: Metadata = {
  title: 'Order confirmation',
  robots: { index: false, follow: false },
}
export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderId: string }>
}) {
  const { orderId } = await params
  return <OrderDetail orderId={orderId} confirmation />
}
