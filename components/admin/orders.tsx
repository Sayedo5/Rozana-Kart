'use client'

import { ArrowRight, CheckCircle2, RefreshCw, Truck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Order, OrderStatus } from '@/lib/commerce/types'
import { useAdmin, useSection } from './admin-context'
import { date, label, money } from './api'
import {
  Badge,
  Confirm,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PanelHeading,
  SearchField,
  TableWrap,
} from './ui'
import styles from './admin.module.css'

const stages: OrderStatus[] = ['confirmed', 'packed', 'shipped', 'delivered']
const transitions: Record<OrderStatus, OrderStatus[]> = {
  confirmed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
}

function OrderDetail({ order, close }: { order: Order; close: () => void }) {
  const { busy, perform } = useAdmin()
  const [preferredStatus, setPreferredStatus] = useState<OrderStatus | null>(null)
  const nextStatus =
    preferredStatus && transitions[order.status].includes(preferredStatus)
      ? preferredStatus
      : (transitions[order.status][0] ?? order.status)
  const [confirmation, setConfirmation] = useState<{
    status: OrderStatus
    tracking: string
  } | null>(null)
  const [paymentReference, setPaymentReference] = useState('')
  const [paymentConfirm, setPaymentConfirm] = useState(false)
  const [refundReference, setRefundReference] = useState('')
  const [refundConfirm, setRefundConfirm] = useState(false)
  const currentStage = stages.indexOf(order.status)
  const allowed = transitions[order.status]
  function reviewStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setConfirmation({ status: nextStatus, tracking: String(data.get('tracking') ?? '').trim() })
  }
  async function updateStatus() {
    if (!confirmation) return
    if (
      await perform(
        {
          action: 'orderStatus',
          id: order.id,
          status: confirmation.status,
          ...(confirmation.tracking ? { tracking: confirmation.tracking } : {}),
        },
        'Order fulfilment updated.',
      )
    )
      setConfirmation(null)
  }
  async function recordPayment() {
    if (
      await perform(
        { action: 'recordPayment', id: order.id, reference: paymentReference.trim() },
        'Manual payment recorded.',
      )
    ) {
      setPaymentConfirm(false)
      setPaymentReference('')
    }
  }
  async function recordRefund() {
    if (
      await perform(
        { action: 'refundManual', id: order.id, reference: refundReference.trim() },
        'Manual refund recorded.',
      )
    ) {
      setRefundConfirm(false)
      setRefundReference('')
    }
  }
  return (
    <Modal
      title={`Order ${order.id}`}
      description={`Placed ${date(order.placedAt)} · Updated ${date(order.updatedAt)}`}
      onClose={close}
      wide
    >
      <div className={styles.actions} style={{ marginBottom: 18 }}>
        <Badge value={order.status} />
        <Badge value={order.paymentStatus} />
        <span className={styles.count}>
          {order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Manual bank transfer'}
        </span>
      </div>
      {order.status !== 'cancelled' && (
        <>
          <ol className={styles.timeline} aria-label="Fulfilment progress">
            {stages.map((stage, index) => (
              <li
                key={stage}
                className={index <= currentStage ? styles.stageComplete : undefined}
                aria-current={stage === order.status ? 'step' : undefined}
              >
                {label(stage)}
              </li>
            ))}
          </ol>
          <p className={styles.caption}>
            Progress reflects the current order status. Individual stage timestamps are not
            supplied.
          </p>
        </>
      )}
      <div className={styles.detailGrid}>
        <div className={styles.detailBlock}>
          <h3>Customer & delivery</h3>
          <p>
            <strong>{order.customer.name}</strong>
          </p>
          <p>{order.customer.phone}</p>
          <p>{order.customer.address}</p>
          <p>{order.customer.city}</p>
        </div>
        <div className={styles.detailBlock}>
          <h3>Payment & tracking</h3>
          <p>
            {order.paymentMethod === 'cod'
              ? 'Cash is collected on delivery.'
              : 'Bank transfer is checked and recorded manually.'}
          </p>
          <p>
            Payment status: <strong>{label(order.paymentStatus)}</strong>
          </p>
          <p>
            Tracking: <strong>{order.tracking ?? 'Not recorded'}</strong>
          </p>
          <p>
            Estimated delivery: {date(order.estimatedDelivery.from)} –{' '}
            {date(order.estimatedDelivery.to)}
          </p>
        </div>
      </div>
      <div className={styles.formSection}>
        <h3>Order items</h3>
        <TableWrap label="Order items">
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Variant</th>
                <th scope="col">Quantity</th>
                <th scope="col">Unit price · PKR</th>
                <th scope="col">Total · PKR</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                    <small>{item.productId}</small>
                  </td>
                  <td>
                    {item.size} / {item.color}
                  </td>
                  <td>{item.quantity}</td>
                  <td>{money(item.unitPrice)}</td>
                  <td>{money(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
        <dl className={styles.summaryList}>
          <div>
            <dt>Subtotal</dt>
            <dd>{money(order.subtotal)}</dd>
          </div>
          <div>
            <dt>Discount {order.coupon ? `(${order.coupon})` : ''}</dt>
            <dd>− {money(order.discount)}</dd>
          </div>
          <div>
            <dt>Delivery</dt>
            <dd>{money(order.deliveryFee)}</dd>
          </div>
          <div className={styles.total}>
            <dt>Total · PKR</dt>
            <dd>{money(order.total)}</dd>
          </div>
        </dl>
      </div>
      {!!allowed.length && (
        <div className={styles.formSection}>
          <h3>Update fulfilment</h3>
          <form onSubmit={reviewStatus}>
            <div className={styles.formGrid}>
              <Field label="Next status">
                <select
                  value={nextStatus}
                  onChange={(event) => setPreferredStatus(event.target.value as OrderStatus)}
                >
                  {allowed.map((status) => (
                    <option key={status} value={status}>
                      {label(status)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Courier tracking reference" hint="Required when dispatching an order.">
                <input
                  name="tracking"
                  key={order.tracking ?? 'empty'}
                  defaultValue={order.tracking ?? ''}
                  required={nextStatus === 'shipped'}
                  maxLength={200}
                  placeholder="Courier / tracking number"
                />
              </Field>
            </div>
            <div className={styles.actions} style={{ marginTop: 16 }}>
              <button
                className={nextStatus === 'cancelled' ? styles.dangerButton : styles.primaryButton}
                disabled={
                  busy ||
                  (nextStatus === 'shipped' &&
                    order.paymentMethod === 'bank_transfer' &&
                    order.paymentStatus !== 'paid')
                }
              >
                <Truck size={16} />
                Review status update
              </button>
            </div>
            {nextStatus === 'shipped' &&
              order.paymentMethod === 'bank_transfer' &&
              order.paymentStatus !== 'paid' && (
                <p className={`${styles.info} ${styles.warning}`} style={{ marginTop: 16 }}>
                  Record the received bank transfer below before shipping this order.
                </p>
              )}
          </form>
        </div>
      )}
      {order.paymentStatus === 'pending' && order.status !== 'cancelled' && (
        <div className={styles.formSection}>
          <h3>Record a received payment</h3>
          <p className={styles.info}>
            Record only money you have verified as received. This records a manual payment; it does
            not charge a card or connect to a live payment gateway.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setPaymentConfirm(true)
            }}
          >
            <Field
              label={
                order.paymentMethod === 'cod'
                  ? 'Cash collection reference'
                  : 'Bank transfer reference'
              }
              hint="Use your deposit, transfer or courier reconciliation reference."
            >
              <input
                required
                minLength={3}
                maxLength={200}
                value={paymentReference}
                onChange={(event) => setPaymentReference(event.target.value)}
              />
            </Field>
            <div className={styles.actions} style={{ marginTop: 16 }}>
              <button className={styles.primaryButton} disabled={busy}>
                <CheckCircle2 size={16} />
                Review payment record
              </button>
            </div>
          </form>
        </div>
      )}
      <div className={styles.dialogActions}>
        <button className={styles.secondaryButton} onClick={close}>
          Close order
        </button>
      </div>
      {confirmation && (
        <Confirm
          title={confirmation.status === 'cancelled' ? 'Cancel this order?' : 'Update fulfilment?'}
          description={
            confirmation.status === 'cancelled'
              ? 'Cancellation restores reserved stock. This action does not process a payment refund.'
              : `Move ${order.id} from ${label(order.status)} to ${label(confirmation.status)}.`
          }
          onClose={() => setConfirmation(null)}
          onConfirm={updateStatus}
          busy={busy}
          confirmLabel={confirmation.status === 'cancelled' ? 'Cancel order' : 'Update status'}
          destructive={confirmation.status === 'cancelled'}
        >
          {confirmation.tracking && (
            <p className={styles.info}>Tracking: {confirmation.tracking}</p>
          )}
        </Confirm>
      )}
      {order.status === 'cancelled' && order.paymentStatus === 'paid' && (
        <div className={styles.formSection}>
          <h3>Refund a cancelled order</h3>
          <p className={`${styles.info} ${styles.warning}`}>
            Return {money(order.total)} to the customer through your bank or cash process, then
            record the completed refund here. This action does not transfer money.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setRefundConfirm(true)
            }}
          >
            <Field label="Completed refund reference">
              <input
                value={refundReference}
                onChange={(event) => setRefundReference(event.target.value)}
                required
                minLength={3}
                maxLength={200}
              />
            </Field>
            <div className={styles.actions} style={{ marginTop: 16 }}>
              <button className={styles.primaryButton} disabled={busy}>
                Review refund record
              </button>
            </div>
          </form>
        </div>
      )}
      {paymentConfirm && (
        <Confirm
          title="Confirm received payment"
          description={`Record ${money(order.total)} as paid for ${order.id}. Verify the money has been received before continuing.`}
          onClose={() => setPaymentConfirm(false)}
          onConfirm={recordPayment}
          busy={busy}
          confirmLabel="Record manual payment"
        >
          <dl className={styles.summaryList}>
            <div>
              <dt>Method</dt>
              <dd>{order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Manual bank transfer'}</dd>
            </div>
            <div>
              <dt>Reference</dt>
              <dd>{paymentReference}</dd>
            </div>
          </dl>
        </Confirm>
      )}
      {refundConfirm && (
        <Confirm
          title="Record completed refund?"
          description={`Record a full manual refund of ${money(order.total)} for this cancelled order. Continue only after the money has been returned.`}
          onClose={() => setRefundConfirm(false)}
          onConfirm={recordRefund}
          busy={busy}
          confirmLabel="Record manual refund"
        >
          <p className={styles.info}>Reference: {refundReference}</p>
        </Confirm>
      )}
    </Modal>
  )
}

export function OrdersPanel() {
  const query = useSection('orders')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = query.data?.orders.find((order) => order.id === selectedId)
  const filtered =
    query.data?.orders.filter(
      (order) =>
        (status === 'all' || order.status === status) &&
        `${order.id} ${order.customer.name} ${order.customer.phone} ${order.customer.city} ${order.tracking ?? ''}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    ) ?? []
  return (
    <>
      <PanelHeading
        eyebrow="Sales & fulfilment"
        title="Orders"
        description="Follow each order from confirmation to delivery and record verified payments."
        actions={
          <button
            className={styles.secondaryButton}
            onClick={query.refresh}
            disabled={query.loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        }
      />
      <section className={styles.card}>
        <div className={styles.toolbar}>
          <div className={styles.toolbarFilters}>
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Search orders, customers or tracking"
              label="Search orders"
            />
            <label>
              <span className={styles.srOnly}>Order status</span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className={styles.select}
              >
                <option value="all">All statuses</option>
                {[...stages, 'cancelled'].map((stage) => (
                  <option key={stage} value={stage}>
                    {label(stage)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <span className={styles.count}>{filtered.length} orders</span>
        </div>
        {query.error ? (
          <ErrorState message={query.error} retry={query.refresh} />
        ) : query.loading ? (
          <LoadingState />
        ) : !filtered.length ? (
          <EmptyState
            title={search || status !== 'all' ? 'No matching orders' : 'No orders yet'}
            description={
              search || status !== 'all'
                ? 'Try another search or status filter.'
                : 'Orders will appear here when customers complete checkout.'
            }
          />
        ) : (
          <TableWrap label="Orders">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Placed</th>
                  <th scope="col">Amount · PKR</th>
                  <th scope="col">Fulfilment</th>
                  <th scope="col">Payment</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.id}</strong>
                      <small>
                        {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
                      </small>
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
                    <td>
                      <Badge value={order.paymentStatus} />
                      <small>
                        {order.paymentMethod === 'cod'
                          ? 'Cash on delivery'
                          : 'Manual bank transfer'}
                      </small>
                    </td>
                    <td>
                      <button
                        className={styles.textButton}
                        onClick={() => setSelectedId(order.id)}
                        aria-label={`View order ${order.id}`}
                      >
                        View <ArrowRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </section>
      {selected && <OrderDetail order={selected} close={() => setSelectedId(null)} />}
    </>
  )
}
