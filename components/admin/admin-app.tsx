'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Download,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Tag,
  Users,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AdminSection, MeResponse, User } from '@/lib/commerce/types'
import { useAuth } from '@/lib/auth-context'
import { RozanaMark } from '@/components/brand/rozana-mark'
import { AdminContext, useAdminActions } from './admin-context'
import { AdminApiError, downloadFile, request } from './api'
import { CustomersPanel, AuditPanel } from './records'
import { CouponsPanel, ReturnsPanel } from './operations'
import { OverviewPanel } from './overview'
import { OrdersPanel } from './orders'
import { ProductsPanel } from './products'
import { SettingsPanel } from './settings'
import { LoadingState, Modal } from './ui'
import styles from './admin.module.css'

const navigation = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'coupons', label: 'Coupons', icon: Tag },
  { id: 'returns', label: 'Returns', icon: RotateCcw },
  { id: 'audit', label: 'Activity log', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings2 },
] satisfies { id: AdminSection; label: string; icon: typeof Package }[]

function isSection(value: string | null): value is AdminSection {
  return navigation.some((item) => item.id === value)
}
function Sidebar({
  section,
  select,
}: {
  section: AdminSection
  select: (value: AdminSection) => void
}) {
  return (
    <aside className={styles.sidebar} aria-label="Store workspace">
      <Link href="/" className={styles.brand}>
        <RozanaMark size={36} color="#ffffff" decorative />
        <div>
          <strong>Rozana Kart</strong>
          <small>Store workspace</small>
        </div>
      </Link>
      <p className={styles.navLabel}>Manage your store</p>
      <nav className={styles.nav} aria-label="Admin sections">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`${styles.navButton} ${section === id ? styles.navActive : ''}`}
            onClick={() => select(id)}
            aria-current={section === id ? 'page' : undefined}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
            {section === id && <ChevronRight size={14} />}
          </button>
        ))}
      </nav>
      <div className={styles.sidebarFoot}>
        <Link href="/" className={styles.storeLink}>
          View storefront <ArrowUpRight size={15} />
        </Link>
        <p>
          Everyday finds. Thoughtfully managed.
          <br />
          All prices in PKR (Rs.)
        </p>
      </div>
    </aside>
  )
}

export function AdminApp() {
  const router = useRouter()
  const { logout: signOut } = useAuth()
  const reducedMotion = useReducedMotion()
  const [user, setUser] = useState<User | null>(null)
  const [auth, setAuth] = useState<'loading' | 'ready' | 'denied' | 'error'>('loading')
  const [authError, setAuthError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [section, setSection] = useState<AdminSection>('overview')
  const [drawer, setDrawer] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const headingArea = useRef<HTMLDivElement>(null)
  const accessLost = useCallback(
    (status: number) => {
      setDrawer(false)
      setUser(null)
      if (status === 401) {
        setAuth('loading')
        router.replace('/account/login?next=/admin')
      } else setAuth('denied')
    },
    [router],
  )
  const { value, notices, dismiss } = useAdminActions(accessLost)
  useEffect(() => {
    const controller = new AbortController()
    request<MeResponse>('/api/auth/me', { signal: controller.signal })
      .then(({ user: current }) => {
        if (controller.signal.aborted) return
        if (!current) {
          accessLost(401)
          return
        }
        if (current.role !== 'admin') {
          setUser(current)
          setAuth('denied')
          return
        }
        setUser(current)
        setAuth('ready')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof AdminApiError && (error.status === 401 || error.status === 403)) {
          accessLost(error.status)
          return
        }
        setAuthError(
          error instanceof Error ? error.message : 'The server could not verify your session.',
        )
        setAuth('error')
      })
    return () => controller.abort()
  }, [attempt, accessLost])
  useEffect(() => {
    const sync = () => {
      const next = new URLSearchParams(window.location.search).get('section')
      setSection(isSection(next) ? next : 'overview')
    }
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  const select = useCallback((next: AdminSection) => {
    setSection(next)
    setDrawer(false)
    const url = new URL(window.location.href)
    if (next === 'overview') url.searchParams.delete('section')
    else url.searchParams.set('section', next)
    window.history.pushState(null, '', url.pathname + url.search)
    window.scrollTo({ top: 0, behavior: 'instant' })
    requestAnimationFrame(() => headingArea.current?.focus({ preventScroll: true }))
  }, [])
  async function exportSection() {
    setDownloading(true)
    try {
      await downloadFile(
        `/api/admin/export?type=${section}`,
        `rozana-${section}-${new Date().toISOString().slice(0, 10)}.csv`,
      )
      value.notify('CSV downloaded.')
    } catch (error) {
      value.handleError(error)
    } finally {
      setDownloading(false)
    }
  }
  async function logout() {
    setSigningOut(true)
    try {
      await signOut()
      accessLost(401)
      router.refresh()
    } catch (error) {
      value.handleError(error)
    } finally {
      setSigningOut(false)
    }
  }
  if (auth === 'loading')
    return (
      <div className={styles.accessPage}>
        <LoadingState text="Verifying your store access…" />
      </div>
    )
  if (auth !== 'ready' || !user)
    return (
      <div className={styles.accessPage}>
        <div className={styles.accessCard}>
          <ShieldCheck size={40} color="#16307a" style={{ margin: 'auto' }} />
          <h1>
            {auth === 'denied'
              ? 'This workspace is for store admins'
              : 'We couldn’t verify your session'}
          </h1>
          <p>
            {auth === 'denied'
              ? 'Your customer account can access orders and saved products. An administrator account is required to manage the store.'
              : authError}
          </p>
          <div className={styles.actions}>
            {auth === 'error' && (
              <button
                className={styles.primaryButton}
                onClick={() => {
                  setAuth('loading')
                  setAttempt((value) => value + 1)
                }}
              >
                Try again
              </button>
            )}
            <Link className={styles.secondaryButton} href="/account">
              My account
            </Link>
            <Link className={styles.primaryButton} href="/account/login?next=/admin">
              Sign in as admin
            </Link>
          </div>
        </div>
      </div>
    )
  const title = navigation.find((item) => item.id === section)?.label
  const canExport = ['products', 'orders', 'customers', 'audit'].includes(section)
  return (
    <AdminContext.Provider value={value}>
      <div className={styles.app}>
        <div className={styles.desktopSidebar}>
          <Sidebar section={section} select={select} />
        </div>
        <div className={styles.workspace}>
          <header className={styles.topbar}>
            <div className={styles.topbarStart}>
              <button
                className={`${styles.iconButton} ${styles.mobileMenu}`}
                onClick={() => setDrawer(true)}
                aria-label="Open admin navigation"
                aria-expanded={drawer}
              >
                <Menu size={21} />
              </button>
              <div className={styles.breadcrumb}>
                <span>Workspace</span>
                <ChevronRight size={13} />
                <strong>{title}</strong>
              </div>
            </div>
            <div className={styles.topbarEnd}>
              <span className={styles.role}>Admin</span>
              <div className={styles.identity}>
                <span className={styles.avatar} aria-hidden="true">
                  {user.name
                    .split(' ')
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join('')
                    .toUpperCase()}
                </span>
                <div className={styles.identityText}>
                  <strong>{user.name}</strong>
                  <small>Store administrator</small>
                </div>
              </div>
              <button
                className={styles.iconButton}
                onClick={logout}
                disabled={signingOut}
                aria-label={signingOut ? 'Signing out' : 'Sign out'}
                title="Sign out"
              >
                <LogOut size={18} />
              </button>
            </div>
          </header>
          <div
            className={styles.content}
            ref={headingArea}
            tabIndex={-1}
            aria-label={`${title} workspace`}
          >
            {canExport && (
              <div
                className={styles.actions}
                style={{ justifyContent: 'flex-end', marginBottom: 16 }}
              >
                <button
                  className={styles.secondaryButton}
                  onClick={exportSection}
                  disabled={downloading}
                >
                  {downloading ? (
                    <RefreshCw size={15} className={styles.spin} />
                  ) : (
                    <Download size={15} />
                  )}
                  {downloading ? 'Preparing CSV…' : 'Export CSV'}
                </button>
              </div>
            )}
            <motion.div
              key={section}
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.18 }}
            >
              {section === 'overview' && <OverviewPanel name={user.name} select={select} />}
              {section === 'products' && <ProductsPanel />}
              {section === 'orders' && <OrdersPanel />}
              {section === 'customers' && <CustomersPanel />}
              {section === 'coupons' && <CouponsPanel />}
              {section === 'returns' && <ReturnsPanel />}
              {section === 'audit' && <AuditPanel />}
              {section === 'settings' && <SettingsPanel />}
            </motion.div>
          </div>
        </div>
      </div>
      {drawer && (
        <Modal title="Store navigation" onClose={() => setDrawer(false)} drawer>
          <Sidebar section={section} select={select} />
        </Modal>
      )}
      <div className={styles.toastStack} aria-live="polite" aria-atomic="false">
        {notices.map((notice) => (
          <div
            key={notice.id}
            className={`${styles.toast} ${notice.kind === 'error' ? styles.toastError : ''}`}
            role={notice.kind === 'error' ? 'alert' : 'status'}
          >
            {notice.kind === 'error' ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
            <p>{notice.message}</p>
            <button
              className={styles.iconButton}
              onClick={() => dismiss(notice.id)}
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </AdminContext.Provider>
  )
}
