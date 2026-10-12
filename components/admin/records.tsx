'use client'

import { ArrowRight, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { AdminCustomer, AuditEntry } from '@/lib/commerce/types'
import { useSection } from './admin-context'
import { date, money } from './api'
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PanelHeading,
  SearchField,
  TableWrap,
} from './ui'
import styles from './admin.module.css'

export function CustomersPanel() {
  const query = useSection('customers')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<AdminCustomer | null>(null)
  const filtered =
    query.data?.customers.filter((customer) =>
      `${customer.name} ${customer.email} ${customer.id}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ) ?? []
  return (
    <>
      <PanelHeading
        eyebrow="People behind every order"
        title="Customers"
        description="A read-only directory of your customer accounts and recorded spending."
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
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search by name, email or ID"
            label="Search customers"
          />
          <span className={styles.count}>{filtered.length} customers</span>
        </div>
        {query.error ? (
          <ErrorState message={query.error} retry={query.refresh} />
        ) : query.loading ? (
          <LoadingState />
        ) : !filtered.length ? (
          <EmptyState
            title={search ? 'No matching customers' : 'No customers yet'}
            description={
              search
                ? 'Try a different name, email or customer ID.'
                : 'Registered customer accounts will appear here.'
            }
          />
        ) : (
          <TableWrap label="Customers">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Email</th>
                  <th scope="col">Joined</th>
                  <th scope="col">Orders</th>
                  <th scope="col">Recorded spending · PKR</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <strong>{customer.name}</strong>
                      <small>{customer.id}</small>
                    </td>
                    <td>{customer.email}</td>
                    <td>{date(customer.createdAt)}</td>
                    <td>{customer.orderCount}</td>
                    <td>
                      <strong>{money(customer.totalSpent)}</strong>
                    </td>
                    <td>
                      <button
                        className={styles.textButton}
                        onClick={() => setSelected(customer)}
                        aria-label={`View customer ${customer.name}`}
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
        <Modal
          title={selected.name}
          description="Customer account · read-only"
          onClose={() => setSelected(null)}
        >
          <dl className={styles.summaryList}>
            <div>
              <dt>Customer ID</dt>
              <dd>{selected.id}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{selected.email}</dd>
            </div>
            <div>
              <dt>Joined</dt>
              <dd>{date(selected.createdAt)}</dd>
            </div>
            <div>
              <dt>Orders</dt>
              <dd>{selected.orderCount}</dd>
            </div>
            <div>
              <dt>Recorded spending · PKR</dt>
              <dd>{money(selected.totalSpent)}</dd>
            </div>
          </dl>
          <p className={styles.caption}>
            Spending is supplied by the server and includes paid, non-cancelled orders.
          </p>
          <div className={styles.dialogActions}>
            <button className={styles.secondaryButton} onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

function actionLabel(value: string) {
  return value.replace(/[._]/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase())
}
export function AuditPanel() {
  const query = useSection('audit')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<AuditEntry | null>(null)
  const filtered =
    query.data?.audit.filter((entry) =>
      `${entry.action} ${entry.entityType} ${entry.entityId ?? ''} ${entry.actorId ?? ''}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ) ?? []
  return (
    <>
      <PanelHeading
        eyebrow="Accountability built in"
        title="Activity log"
        description="Review the recorded changes to your catalog, orders, inventory and settings."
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
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search action, record or actor ID"
            label="Search activity log"
          />
          <span className={styles.count}>{filtered.length} events returned</span>
        </div>
        {query.error ? (
          <ErrorState message={query.error} retry={query.refresh} />
        ) : query.loading ? (
          <LoadingState />
        ) : !filtered.length ? (
          <EmptyState
            title={search ? 'No matching activity' : 'No activity recorded yet'}
            description={
              search
                ? 'Try another action or record ID.'
                : 'Store changes recorded by the server will appear here.'
            }
          />
        ) : (
          <TableWrap label="Activity log">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Action</th>
                  <th scope="col">Record</th>
                  <th scope="col">Actor</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      {date(entry.createdAt)}
                      <small>
                        {new Date(entry.createdAt).toLocaleTimeString('en-PK', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </small>
                    </td>
                    <td>
                      <strong>{actionLabel(entry.action)}</strong>
                    </td>
                    <td>
                      {entry.entityType}
                      <small>{entry.entityId ?? '—'}</small>
                    </td>
                    <td>{entry.actorId ?? 'System'}</td>
                    <td>
                      <button
                        className={styles.textButton}
                        onClick={() => setSelected(entry)}
                        aria-label={`View ${actionLabel(entry.action)} event`}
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
        <Modal
          title={actionLabel(selected.action)}
          description={`${date(selected.createdAt)} · ${selected.entityType}`}
          onClose={() => setSelected(null)}
        >
          <dl className={styles.summaryList}>
            <div>
              <dt>Event ID</dt>
              <dd>{selected.id}</dd>
            </div>
            <div>
              <dt>Record ID</dt>
              <dd>{selected.entityId ?? '—'}</dd>
            </div>
            <div>
              <dt>Actor ID</dt>
              <dd>{selected.actorId ?? 'System'}</dd>
            </div>
          </dl>
          <div className={styles.formSection}>
            <h3>Recorded details</h3>
            <pre className={styles.auditDetails}>
              {Object.keys(selected.details).length
                ? JSON.stringify(selected.details, null, 2)
                : 'No additional details were recorded.'}
            </pre>
          </div>
          <div className={styles.dialogActions}>
            <button className={styles.secondaryButton} onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
