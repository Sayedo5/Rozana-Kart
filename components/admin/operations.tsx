'use client'

import { ArrowRight, CheckCircle2, Edit3, Loader2, Plus, RefreshCw, XCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Coupon, CouponInput, Order, ReturnRequest } from '@/lib/commerce/types'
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

function localDateTime(value: string | null | undefined) {
  if (!value) return ''
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return ''
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
function toIso(value: FormDataEntryValue | null) {
  return value ? new Date(String(value)).toISOString() : null
}
function nullableNumber(value: FormDataEntryValue | null) {
  return value === null || value === '' ? null : Number(value)
}

function CouponEditor({ coupon, close }: { coupon: Coupon | null; close: () => void }) {
  const { busy, perform } = useAdmin()
  const [type, setType] = useState<CouponInput['type']>(coupon?.type ?? 'percent')
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const data = new FormData(event.currentTarget)
    const input: CouponInput = {
      code: String(data.get('code')).trim().toUpperCase(),
      type,
      value: Number(data.get('value')),
      minSubtotal: Number(data.get('minSubtotal')),
      maxDiscount: nullableNumber(data.get('maxDiscount')),
      usageLimit: nullableNumber(data.get('usageLimit')),
      perUserLimit: Number(data.get('perUserLimit')),
      active: data.get('active') === 'on',
      startsAt: toIso(data.get('startsAt')),
      expiresAt: toIso(data.get('expiresAt')),
    }
    if (input.startsAt && input.expiresAt && input.startsAt >= input.expiresAt) {
      setError('The expiry date must be later than the start date.')
      return
    }
    if (
      coupon &&
      input.usageLimit !== null &&
      input.usageLimit !== undefined &&
      input.usageLimit < coupon.usedCount
    ) {
      setError('The total usage limit cannot be lower than recorded redemptions.')
      return
    }
    if (
      await perform(
        coupon
          ? { action: 'updateCoupon', id: coupon.id, coupon: input }
          : { action: 'createCoupon', coupon: input },
        coupon ? 'Coupon updated.' : 'Coupon created.',
      )
    )
      close()
  }
  return (
    <Modal
      title={coupon ? 'Edit coupon' : 'Create a coupon'}
      description="Set a discount, redemption limits and an optional validity window."
      onClose={close}
      wide
    >
      <form onSubmit={submit}>
        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}
        <div className={styles.formGrid}>
          <Field
            label="Coupon code"
            hint={
              coupon?.usedCount
                ? 'Redeemed codes cannot be renamed.'
                : 'Letters, numbers, underscores or hyphens.'
            }
          >
            <input
              name="code"
              required
              maxLength={40}
              pattern="[A-Za-z0-9_-]+"
              defaultValue={coupon?.code}
              readOnly={!!coupon?.usedCount}
              placeholder="ROZANA10"
            />
          </Field>
          <Field label="Discount type">
            <select
              value={type}
              onChange={(event) => setType(event.target.value as CouponInput['type'])}
            >
              <option value="percent">Percentage</option>
              <option value="fixed">Fixed amount · PKR (Rs.)</option>
            </select>
          </Field>
          <Field label={type === 'percent' ? 'Discount percentage' : 'Discount · PKR (Rs.)'}>
            <input
              type="number"
              name="value"
              min={1}
              max={type === 'percent' ? 100 : 1000000}
              step={1}
              required
              defaultValue={coupon?.value}
            />
          </Field>
          <Field label="Minimum subtotal · PKR (Rs.)">
            <input
              type="number"
              name="minSubtotal"
              min={0}
              max={1000000}
              step={1}
              required
              defaultValue={coupon?.minSubtotal ?? 0}
            />
          </Field>
          <Field label="Maximum discount · PKR (Rs.)" hint="Optional cap for each redemption.">
            <input
              type="number"
              name="maxDiscount"
              min={0}
              max={1000000}
              step={1}
              defaultValue={coupon?.maxDiscount ?? ''}
            />
          </Field>
          <Field label="Total usage limit" hint="Leave blank for no total limit.">
            <input
              type="number"
              name="usageLimit"
              min={Math.max(coupon?.usedCount ?? 0, 1)}
              max={1000000}
              step={1}
              defaultValue={coupon?.usageLimit ?? ''}
            />
          </Field>
          <Field label="Uses per customer">
            <input
              type="number"
              name="perUserLimit"
              min={1}
              max={1000}
              step={1}
              required
              defaultValue={coupon?.perUserLimit ?? 1}
            />
          </Field>
          <Field label="Starts at" hint="Optional · your browser’s local timezone.">
            <input
              name="startsAt"
              type="datetime-local"
              defaultValue={localDateTime(coupon?.startsAt)}
            />
          </Field>
          <Field label="Expires at" hint="Optional · your browser’s local timezone.">
            <input
              name="expiresAt"
              type="datetime-local"
              defaultValue={localDateTime(coupon?.expiresAt)}
            />
          </Field>
          <label className={styles.checkField}>
            <input type="checkbox" name="active" defaultChecked={coupon?.active ?? true} />
            Active at checkout
          </label>
        </div>
        <div className={styles.dialogActions}>
          <button type="button" className={styles.secondaryButton} onClick={close} disabled={busy}>
            Cancel
          </button>
          <button className={styles.primaryButton} disabled={busy}>
            {busy ? <Loader2 size={16} className={styles.spin} /> : <CheckCircle2 size={16} />}
            {coupon ? 'Save coupon' : 'Create coupon'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function CouponsPanel() {
  const query = useSection('coupons')
  const { busy, perform } = useAdmin()
  const [search, setSearch] = useState('')
  const [editor, setEditor] = useState<Coupon | 'new' | null>(null)
  const [deactivate, setDeactivate] = useState<Coupon | null>(null)
  const filtered =
    query.data?.coupons.filter((coupon) =>
      coupon.code.toLowerCase().includes(search.toLowerCase()),
    ) ?? []
  async function archive() {
    if (
      deactivate &&
      (await perform(
        { action: 'deleteCoupon', id: deactivate.id },
        'Coupon deactivated. Redemption history preserved.',
      ))
    )
      setDeactivate(null)
  }
  return (
    <>
      <PanelHeading
        eyebrow="Offers that add up"
        title="Coupons"
        description="Create percentage or PKR discounts with clear dates and redemption limits."
        actions={
          <>
            <button
              className={styles.secondaryButton}
              onClick={query.refresh}
              disabled={query.loading}
              aria-label="Refresh coupons"
            >
              <RefreshCw size={15} />
            </button>
            <button className={styles.primaryButton} onClick={() => setEditor('new')}>
              <Plus size={16} />
              Add coupon
            </button>
          </>
        }
      />
      <section className={styles.card}>
        <div className={styles.toolbar}>
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search coupon codes"
            label="Search coupons"
          />
          <span className={styles.count}>{filtered.length} coupons</span>
        </div>
        {query.error ? (
          <ErrorState message={query.error} retry={query.refresh} />
        ) : query.loading ? (
          <LoadingState />
        ) : !filtered.length ? (
          <EmptyState
            title={search ? 'No matching coupons' : 'Your next offer starts here'}
            description={
              search
                ? 'Try a different coupon code.'
                : 'Create a coupon to offer customers a discount at checkout.'
            }
            action={
              !search ? (
                <button className={styles.primaryButton} onClick={() => setEditor('new')}>
                  <Plus size={16} />
                  Create coupon
                </button>
              ) : undefined
            }
          />
        ) : (
          <TableWrap label="Coupons">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">Discount</th>
                  <th scope="col">Minimum · PKR</th>
                  <th scope="col">Redemptions</th>
                  <th scope="col">Validity</th>
                  <th scope="col">Status</th>
                  <th scope="col">Manage</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((coupon) => (
                  <tr key={coupon.id}>
                    <td>
                      <strong>{coupon.code}</strong>
                    </td>
                    <td>
                      {coupon.type === 'percent' ? `${coupon.value}%` : money(coupon.value)}
                      {coupon.maxDiscount !== null && (
                        <small>Cap {money(coupon.maxDiscount)}</small>
                      )}
                    </td>
                    <td>{money(coupon.minSubtotal)}</td>
                    <td>
                      {coupon.usedCount} / {coupon.usageLimit ?? 'Unlimited'}
                      <small>{coupon.perUserLimit} per customer</small>
                    </td>
                    <td>
                      {coupon.expiresAt ? `Until ${date(coupon.expiresAt)}` : 'No expiry'}
                      {coupon.startsAt && <small>From {date(coupon.startsAt)}</small>}
                    </td>
                    <td>
                      <Badge value={coupon.active ? 'active' : 'inactive'} />
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        <button
                          className={styles.textButton}
                          onClick={() => setEditor(coupon)}
                          aria-label={`Edit coupon ${coupon.code}`}
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>
                        {coupon.active && (
                          <button
                            className={styles.textButton}
                            onClick={() => setDeactivate(coupon)}
                            aria-label={`Deactivate coupon ${coupon.code}`}
                          >
                            <XCircle size={14} />
                            Deactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </section>
      {editor && (
        <CouponEditor coupon={editor === 'new' ? null : editor} close={() => setEditor(null)} />
      )}
      {deactivate && (
        <Confirm
          title={`Deactivate ${deactivate.code}?`}
          description="Customers will no longer be able to redeem this coupon. Existing orders and redemption history are preserved."
          busy={busy}
          onClose={() => setDeactivate(null)}
          onConfirm={archive}
          confirmLabel="Deactivate coupon"
          destructive
        />
      )}
    </>
  )
}

function ReturnDetail({
  item,
  order,
  ordersError,
  close,
}: {
  item: ReturnRequest
  order: Order | undefined
  ordersError: string | null
  close: () => void
}) {
  const { busy, perform } = useAdmin()
  const [decision, setDecision] = useState<'approved' | 'rejected'>('approved')
  const [restock, setRestock] = useState(false)
  const [note, setNote] = useState('')
  const [reference, setReference] = useState('')
  const [confirm, setConfirm] = useState<'decision' | 'refund' | null>(null)
  async function decide() {
    if (
      await perform(
        {
          action: 'returnDecision',
          id: item.id,
          decision,
          restock: decision === 'approved' && restock,
          note: note.trim(),
        },
        `Return ${decision}.`,
      )
    )
      setConfirm(null)
  }
  async function refund() {
    if (
      await perform(
        { action: 'refundManual', id: item.id, reference: reference.trim() },
        'Manual refund recorded.',
      )
    )
      setConfirm(null)
  }
  return (
    <Modal
      title="Return request"
      description={`${item.id} · Requested ${date(item.createdAt)}`}
      onClose={close}
    >
      <div className={styles.actions} style={{ marginBottom: 18 }}>
        <Badge value={item.status} />
        <span className={styles.count}>Order {item.orderId}</span>
      </div>
      <div className={styles.detailBlock}>
        <h3>Customer’s reason</h3>
        <p style={{ whiteSpace: 'pre-wrap' }}>{item.reason}</p>
      </div>
      <dl className={styles.summaryList}>
        {order && (
          <>
            <div>
              <dt>Customer</dt>
              <dd>{order.customer.name}</dd>
            </div>
            <div>
              <dt>Order total · PKR</dt>
              <dd>{money(order.total)}</dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd>{label(order.paymentStatus)}</dd>
            </div>
          </>
        )}
        <div>
          <dt>Restocked</dt>
          <dd>{item.restocked ? 'Yes' : 'No'}</dd>
        </div>
        <div>
          <dt>Refund recorded · PKR</dt>
          <dd>{money(item.refundAmount)}</dd>
        </div>
        {item.decisionNote && (
          <div>
            <dt>Decision note</dt>
            <dd>{item.decisionNote}</dd>
          </div>
        )}
      </dl>
      {item.status === 'requested' && (
        <form
          className={styles.formSection}
          onSubmit={(event) => {
            event.preventDefault()
            setConfirm('decision')
          }}
        >
          <h3>Review this request</h3>
          <div className={styles.settingsFields}>
            <Field label="Decision">
              <select
                value={decision}
                onChange={(event) => setDecision(event.target.value as 'approved' | 'rejected')}
              >
                <option value="approved">Approve return</option>
                <option value="rejected">Reject return</option>
              </select>
            </Field>
            <Field label="Decision note">
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={1000}
                placeholder="Add your decision or inspection notes"
              />
            </Field>
            {decision === 'approved' && (
              <>
                <label className={styles.checkField}>
                  <input
                    type="checkbox"
                    checked={restock}
                    onChange={(event) => setRestock(event.target.checked)}
                  />
                  Restock all returned order items
                </label>
                <p className={styles.caption}>
                  Enable only after the goods have been physically received and inspected.
                  Restocking happens once when approving.
                </p>
              </>
            )}
          </div>
          <div className={styles.actions} style={{ marginTop: 16 }}>
            <button className={styles.primaryButton} disabled={busy}>
              Review decision <ArrowRight size={16} />
            </button>
          </div>
        </form>
      )}
      {item.status === 'approved' && (
        <div className={styles.formSection}>
          <h3>Manual refund</h3>
          {ordersError ? (
            <p className={styles.formError} role="alert">
              Payment status could not be verified: {ordersError}. Close this request and refresh
              before recording a refund.
            </p>
          ) : !order ? (
            <p className={styles.caption}>
              Loading the associated order to verify payment eligibility…
            </p>
          ) : order.paymentStatus === 'paid' ? (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                setConfirm('refund')
              }}
            >
              <p className={`${styles.info} ${styles.warning}`}>
                Refund {money(order.total)} through your bank or cash process first. This action
                records a completed refund and does not transfer money.
              </p>
              <Field label="Completed refund reference">
                <input
                  required
                  minLength={3}
                  maxLength={200}
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                />
              </Field>
              <div className={styles.actions} style={{ marginTop: 16 }}>
                <button className={styles.primaryButton} disabled={busy}>
                  Review refund record
                </button>
              </div>
            </form>
          ) : (
            <p className={styles.info}>
              {order.paymentStatus === 'refunded'
                ? 'A refund has already been recorded for this order.'
                : 'A received payment must be recorded before this order can be refunded.'}
            </p>
          )}
        </div>
      )}
      <div className={styles.dialogActions}>
        <button className={styles.secondaryButton} onClick={close}>
          Close request
        </button>
      </div>
      {confirm === 'decision' && (
        <Confirm
          title={`${decision === 'approved' ? 'Approve' : 'Reject'} this return?`}
          description={
            decision === 'approved'
              ? 'Approve the request for review and refund handling. Approval does not transfer money.'
              : 'Reject this request with the supplied note.'
          }
          busy={busy}
          onClose={() => setConfirm(null)}
          onConfirm={decide}
          confirmLabel={decision === 'approved' ? 'Approve return' : 'Reject return'}
          destructive={decision === 'rejected'}
        >
          <p className={styles.info}>
            {decision === 'approved' && restock
              ? 'All order items will be added back to stock once.'
              : 'Inventory will remain unchanged.'}
          </p>
        </Confirm>
      )}
      {confirm === 'refund' && (
        <Confirm
          title="Record completed refund?"
          description={`Record a full manual refund of ${money(order?.total ?? 0)}. Continue only after the money has been returned to the customer.`}
          busy={busy}
          onClose={() => setConfirm(null)}
          onConfirm={refund}
          confirmLabel="Record manual refund"
        >
          <p className={styles.info}>Reference: {reference}</p>
        </Confirm>
      )}
    </Modal>
  )
}

export function ReturnsPanel() {
  const query = useSection('returns')
  const orders = useSection('orders')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = query.data?.returns.find((item) => item.id === selectedId)
  const filtered =
    query.data?.returns.filter(
      (item) =>
        (status === 'all' || status === item.status) &&
        `${item.id} ${item.orderId} ${item.reason}`.toLowerCase().includes(search.toLowerCase()),
    ) ?? []
  return (
    <>
      <PanelHeading
        eyebrow="Thoughtful aftercare"
        title="Returns"
        description="Review requests, inspect returned goods and record completed manual refunds."
        actions={
          <button
            className={styles.secondaryButton}
            onClick={() => {
              query.refresh()
              orders.refresh()
            }}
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
              placeholder="Search return or order ID"
              label="Search returns"
            />
            <label>
              <span className={styles.srOnly}>Return status</span>
              <select
                className={styles.select}
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="all">All statuses</option>
                {['requested', 'approved', 'rejected', 'refunded'].map((value) => (
                  <option key={value} value={value}>
                    {label(value)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <span className={styles.count}>{filtered.length} requests</span>
        </div>
        {query.error ? (
          <ErrorState message={query.error} retry={query.refresh} />
        ) : query.loading ? (
          <LoadingState />
        ) : !filtered.length ? (
          <EmptyState
            title={search || status !== 'all' ? 'No matching returns' : 'No return requests'}
            description={
              search || status !== 'all'
                ? 'Try another search or status filter.'
                : 'Customer return requests will appear here for review.'
            }
          />
        ) : (
          <TableWrap label="Returns">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Request</th>
                  <th scope="col">Order</th>
                  <th scope="col">Requested</th>
                  <th scope="col">Status</th>
                  <th scope="col">Restocked</th>
                  <th scope="col">Refund · PKR</th>
                  <th scope="col">Review</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.id}</strong>
                    </td>
                    <td>{item.orderId}</td>
                    <td>{date(item.createdAt)}</td>
                    <td>
                      <Badge value={item.status} />
                    </td>
                    <td>{item.restocked ? 'Yes' : 'No'}</td>
                    <td>{money(item.refundAmount)}</td>
                    <td>
                      <button
                        className={styles.textButton}
                        onClick={() => setSelectedId(item.id)}
                        aria-label={`Review return ${item.id}`}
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
      {selected && (
        <ReturnDetail
          item={selected}
          order={orders.data?.orders.find((order) => order.id === selected.orderId)}
          ordersError={orders.error}
          close={() => setSelectedId(null)}
        />
      )}
    </>
  )
}
