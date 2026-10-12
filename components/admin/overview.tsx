'use client'

import {
  ArrowRight,
  ArrowUpRight,
  ClipboardList,
  Package,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react'
import type { AdminSection, Order } from '@/lib/commerce/types'
import { useSection } from './admin-context'
import { date, money } from './api'
import { Badge, EmptyState, ErrorState, LoadingState, PanelHeading, TableWrap } from './ui'
import styles from './admin.module.css'

function OrderValueChart({ orders }: { orders: Order[] }) {
  const buckets = new Map<string, { label: string; total: number }>()
  orders
    .filter((order) => order.status !== 'cancelled')
    .forEach((order) => {
      const key = order.placedAt.slice(0, 10)
      const current = buckets.get(key)
      buckets.set(key, {
        label: new Date(order.placedAt).toLocaleDateString('en-PK', {
          month: 'short',
          day: 'numeric',
        }),
        total: (current?.total ?? 0) + order.total,
      })
    })
  const points = Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([, value]) => value)
  if (points.length === 0)
    return <div className={styles.chartEmpty}>Order values will appear when orders are placed.</div>
  const max = Math.max(...points.map((point) => point.total), 1)
  const step = 510 / points.length
  return (
    <>
      <svg
        viewBox="0 0 600 205"
        role="img"
        aria-label={`Non-cancelled recent order value by day: ${points.map((point) => `${point.label}, ${money(point.total)}`).join('; ')}`}
        className={styles.chart}
      >
        {[0, 0.5, 1].map((level) => (
          <g key={level}>
            <line
              x1="73"
              x2="590"
              y1={155 - level * 120}
              y2={155 - level * 120}
              stroke="#edf0f5"
              strokeDasharray="4 4"
            />
            <text x="63" y={159 - level * 120} textAnchor="end" fill="#8490a2" fontSize="10">
              {Math.round(max * level).toLocaleString('en-PK')}
            </text>
          </g>
        ))}
        {points.map((point, index) => (
          <g key={point.label}>
            <rect
              x={80 + step * index + step * 0.18}
              y={155 - (point.total / max) * 120}
              width={step * 0.5}
              height={Math.max((point.total / max) * 120, 2)}
              rx="5"
              fill={index === points.length - 1 ? '#3ab0a2' : '#16307a'}
            >
              <title>
                {point.label}: {money(point.total)}
              </title>
            </rect>
            <text
              x={80 + step * index + step * 0.43}
              y="182"
              textAnchor="middle"
              fill="#8490a2"
              fontSize="10"
            >
              {point.label}
            </text>
          </g>
        ))}
      </svg>
      <p className={styles.chartCaption}>
        PKR (Rs.) · Based on {orders.length} recent orders returned by the server. Cancelled orders
        excluded; this is order value, not collected payments.
      </p>
    </>
  )
}

export function OverviewPanel({
  name,
  select,
}: {
  name: string
  select: (section: AdminSection) => void
}) {
  const query = useSection('overview')
  return (
    <>
      <PanelHeading
        eyebrow="Your store, at a glance"
        title="Store overview"
        description="A clear view of your sales, customers and the work that needs attention."
        actions={
          <button
            className={styles.secondaryButton}
            onClick={query.refresh}
            disabled={query.loading}
          >
            <RefreshCw size={15} className={query.loading ? styles.spin : ''} />
            Refresh
          </button>
        }
      />
      {query.error ? (
        <ErrorState message={query.error} retry={query.refresh} />
      ) : query.loading || !query.data ? (
        <LoadingState />
      ) : (
        <>
          <div className={styles.hero}>
            <div>
              <p className={styles.eyebrow}>Welcome to your workspace</p>
              <h2>Hello, {name.split(' ')[0]}. Let’s keep things moving.</h2>
              <p>
                {query.data.overview.pendingOrders}{' '}
                {query.data.overview.pendingOrders === 1 ? 'order' : 'orders'} awaiting fulfilment ·{' '}
                {query.data.overview.pendingReturns}{' '}
                {query.data.overview.pendingReturns === 1 ? 'return request' : 'return requests'} to
                review
              </p>
            </div>
            <button className={styles.secondaryButton} onClick={() => select('orders')}>
              Manage orders <ArrowUpRight size={16} />
            </button>
          </div>
          <div className={styles.metrics}>
            {[
              {
                name: 'Revenue',
                value: money(query.data.overview.revenue),
                note: 'Paid, non-cancelled orders · PKR',
                icon: Wallet,
              },
              {
                name: 'Total orders',
                value: query.data.overview.orderCount.toLocaleString(),
                note: 'All orders in your store',
                icon: ShoppingBag,
              },
              {
                name: 'Customers',
                value: query.data.overview.customerCount.toLocaleString(),
                note: 'Registered customer accounts',
                icon: Users,
              },
              {
                name: 'Products',
                value: query.data.overview.productCount.toLocaleString(),
                note: 'Catalog products',
                icon: Package,
              },
            ].map(({ name: metricName, value, note, icon: Icon }) => (
              <div className={styles.metric} key={metricName}>
                <div className={styles.metricTop}>
                  <span>{metricName}</span>
                  <span className={styles.metricIcon}>
                    <Icon size={18} />
                  </span>
                </div>
                <strong>{value}</strong>
                <small>{note}</small>
              </div>
            ))}
          </div>
          <div className={styles.dashboardGrid}>
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h2>Recent order value</h2>
                  <p>Daily totals within the recent order sample</p>
                </div>
                <span className={styles.badge}>PKR</span>
              </div>
              <div className={styles.cardBody}>
                <OrderValueChart orders={query.data.overview.recentOrders} />
              </div>
            </section>
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h2>Needs your attention</h2>
                  <p>Keep the everyday running smoothly</p>
                </div>
              </div>
              <div className={styles.cardBody}>
                {[
                  {
                    name: 'Orders to fulfil',
                    detail: 'Review packing and dispatch',
                    value: query.data.overview.pendingOrders,
                    icon: ClipboardList,
                    section: 'orders',
                  },
                  {
                    name: 'Low-stock variants',
                    detail: 'Check size and colour inventory',
                    value: query.data.overview.lowStockVariants,
                    icon: Package,
                    section: 'products',
                  },
                  {
                    name: 'Return requests',
                    detail: 'Review customer requests',
                    value: query.data.overview.pendingReturns,
                    icon: RotateCcw,
                    section: 'returns',
                  },
                ].map((item) => (
                  <div className={styles.attentionItem} key={item.name}>
                    <item.icon size={20} />
                    <div>
                      <strong>{item.name}</strong>
                      <small>{item.detail}</small>
                    </div>
                    <b>{item.value}</b>
                    <button
                      className={styles.iconButton}
                      onClick={() => select(item.section as AdminSection)}
                      aria-label={`View ${item.name.toLowerCase()}`}
                    >
                      <ArrowRight size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h2>Latest orders</h2>
                <p>Customer orders from your store</p>
              </div>
              <button className={styles.textButton} onClick={() => select('orders')}>
                View all <ArrowRight size={15} />
              </button>
            </div>
            {query.data.overview.recentOrders.length === 0 ? (
              <EmptyState
                title="Your first order starts here"
                description="New customer orders will appear here automatically."
              />
            ) : (
              <TableWrap label="Latest orders">
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">Order</th>
                      <th scope="col">Customer</th>
                      <th scope="col">Placed</th>
                      <th scope="col">Total · PKR</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.overview.recentOrders.slice(0, 5).map((order) => (
                      <tr key={order.id}>
                        <td>
                          <button className={styles.textButton} onClick={() => select('orders')}>
                            {order.id}
                          </button>
                        </td>
                        <td>
                          <strong>{order.customer.name}</strong>
                          <small>{order.customer.city}</small>
                        </td>
                        <td>{date(order.placedAt)}</td>
                        <td>
                          <strong>{money(order.total)}</strong>
                        </td>
                        <td>
                          <Badge value={order.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </section>
        </>
      )}
    </>
  )
}
