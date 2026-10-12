'use client'

import { AlertCircle, ArrowRight, Check, Inbox, Loader2, Search, X } from 'lucide-react'
import { useContext, useEffect, useId, useRef, type ReactNode } from 'react'
import { AdminContext } from './admin-context'
import { label } from './api'
import styles from './admin.module.css'

export function LoadingState({ text = 'Loading store data…' }: { text?: string }) {
  return (
    <div className={styles.loading} role="status">
      <Loader2 size={23} className={styles.spin} />
      <span>{text}</span>
    </div>
  )
}
export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className={styles.state} role="alert">
      <AlertCircle size={30} />
      <h3>We couldn’t load this section</h3>
      <p>{message}</p>
      <button className={styles.primaryButton} onClick={retry}>
        Try again <ArrowRight size={16} />
      </button>
    </div>
  )
}
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className={styles.state}>
      <div className={styles.emptyIcon}>
        <Inbox size={28} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  )
}
export function Badge({ value }: { value: string }) {
  const good = ['active', 'paid', 'delivered', 'approved'].includes(value)
  const bad = ['cancelled', 'rejected', 'out_of_stock'].includes(value)
  return (
    <span
      data-status={value}
      className={`${styles.badge} ${good ? styles.good : bad ? styles.bad : styles.neutral}`}
    >
      <span />
      {label(value)}
    </span>
  )
}
export function SearchField({
  value,
  onChange,
  placeholder = 'Search',
  label: fieldLabel = 'Search records',
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  label?: string
}) {
  return (
    <label className={styles.search}>
      <Search size={17} aria-hidden="true" />
      <span className={styles.srOnly}>{fieldLabel}</span>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  )
}
export function PanelHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <div className={styles.pageHeading}>
      <div>
        {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  )
}
export function TableWrap({ children, label: tableLabel }: { children: ReactNode; label: string }) {
  return (
    <div
      className={styles.tableWrap}
      tabIndex={0}
      role="region"
      aria-label={`${tableLabel}. Scroll horizontally to view all columns.`}
    >
      {children}
    </div>
  )
}
export function Field({
  label: fieldLabel,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className={styles.field}>
      <span>{fieldLabel}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}
export function Modal({
  title,
  description,
  children,
  onClose,
  wide = false,
  drawer = false,
}: {
  title: string
  description?: string
  children: ReactNode
  onClose: () => void
  wide?: boolean
  drawer?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const context = useContext(AdminContext)
  const clearMutationError = context?.clearMutationError
  const id = useId()
  useEffect(() => {
    clearMutationError?.()
    const current = dialog.current
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overflow = document.body.style.overflow
    current?.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      current?.close()
      document.body.style.overflow = overflow
      previousFocus?.focus()
    }
  }, [clearMutationError])
  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      aria-describedby={description ? `${id}-description` : undefined}
      className={`${styles.dialog} ${wide ? styles.wideDialog : ''} ${drawer ? styles.drawer : ''}`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const rect = event.currentTarget.getBoundingClientRect()
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            onClose()
        }
      }}
    >
      <div className={styles.dialogHeader}>
        <div>
          <h2 id={id}>{title}</h2>
          {description && <p id={`${id}-description`}>{description}</p>}
        </div>
        <button className={styles.iconButton} onClick={onClose} aria-label="Close dialog">
          <X size={20} />
        </button>
      </div>
      <div className={styles.dialogBody}>
        {context?.mutationError && (
          <p className={styles.formError} role="alert">
            {context.mutationError}
          </p>
        )}
        {children}
      </div>
    </dialog>
  )
}
export function Confirm({
  title,
  description,
  children,
  onClose,
  onConfirm,
  busy,
  confirmLabel = 'Confirm',
  destructive = false,
}: {
  title: string
  description: string
  children?: ReactNode
  onClose: () => void
  onConfirm: () => void
  busy: boolean
  confirmLabel?: string
  destructive?: boolean
}) {
  return (
    <Modal title={title} description={description} onClose={onClose}>
      {children}
      <div className={styles.dialogActions}>
        <button className={styles.secondaryButton} onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button
          className={destructive ? styles.dangerButton : styles.primaryButton}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? <Loader2 size={17} className={styles.spin} /> : <Check size={17} />}
          {busy ? 'Saving…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
