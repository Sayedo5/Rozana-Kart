import type { Metadata } from 'next'
import { AccountDashboard } from '@/components/account/account-dashboard'

export const metadata: Metadata = { title: 'My orders', robots: { index: false, follow: false } }
export default function OrdersPage() {
  return <AccountDashboard ordersOnly />
}
