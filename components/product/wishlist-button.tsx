'use client'

import { Heart, LoaderCircle } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useId, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { request } from '@/lib/client-api'
import type { AccountResponse } from '@/lib/commerce/types'

const EVENT = 'rozana-kart:wishlist'
const reads = new Map<string, Promise<AccountResponse>>()
const toggles = new Set<string>()
const revisions = new Map<string, number>()

// One in-flight read per account, shared by all visible product buttons.
function readWishlist(userId: string) {
  const existing = reads.get(userId)
  if (existing) return existing
  const pending = request<AccountResponse>('/api/account').then((account) => {
    if (account.user.id !== userId) throw new Error('Please sign in again to view your favourites.')
    return account
  })
  reads.set(userId, pending)
  void pending
    .finally(() => {
      if (reads.get(userId) === pending) reads.delete(userId)
    })
    .catch(() => undefined)
  return pending
}

export function publishWishlist(account: AccountResponse) {
  revisions.set(account.user.id, (revisions.get(account.user.id) ?? 0) + 1)
  window.dispatchEvent(
    new CustomEvent(EVENT, { detail: { userId: account.user.id, wishlist: account.wishlist } }),
  )
}

export function WishlistButton({
  productId,
  productName = 'this product',
  className = '',
}: {
  productId: string
  productName?: string
  className?: string
}) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  if (!user)
    return (
      <button
        type="button"
        disabled={loading}
        aria-label={`Save ${productName} to wishlist`}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          router.push(`/account/login?next=${encodeURIComponent(pathname)}`)
        }}
        className={`relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-primary transition-colors hover:bg-surface disabled:opacity-50 ${className}`}
      >
        <Heart size={19} aria-hidden="true" />
      </button>
    )
  return (
    <WishlistControl
      key={`${user.id}:${productId}`}
      userId={user.id}
      productId={productId}
      productName={productName}
      className={className}
    />
  )
}

function WishlistControl({
  userId,
  productId,
  productName,
  className,
}: {
  userId: string
  productId: string
  productName: string
  className: string
}) {
  const [saved, setSaved] = useState(false)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const errorId = useId()
  useEffect(() => {
    let active = true
    const startedAt = revisions.get(userId) ?? 0
    const update = (event: Event) => {
      const detail = (
        event as CustomEvent<{ userId: string; wishlist: AccountResponse['wishlist'] }>
      ).detail
      if (detail?.userId !== userId) return
      setSaved(detail.wishlist.some((product) => product.id === productId))
      setReady(true)
      setError('')
    }
    window.addEventListener(EVENT, update)
    void readWishlist(userId)
      .then((account) => {
        if (active && (revisions.get(userId) ?? 0) === startedAt) {
          setSaved(account.wishlist.some((product) => product.id === productId))
          setReady(true)
        }
      })
      .catch((cause: unknown) => {
        if (active && (revisions.get(userId) ?? 0) === startedAt) {
          setError(cause instanceof Error ? cause.message : 'Could not load your wishlist.')
          setReady(true)
        }
      })
    return () => {
      active = false
      window.removeEventListener(EVENT, update)
    }
  }, [userId, productId])

  async function toggle() {
    const key = `${userId}:${productId}`
    if (toggles.has(key)) return
    toggles.add(key)
    setBusy(true)
    setError('')
    try {
      const account = await request<AccountResponse>('/api/account', {
        action: 'wishlist',
        productId,
      })
      if (account.user.id !== userId)
        throw new Error('Please sign in again to update your wishlist.')
      publishWishlist(account)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update your wishlist.')
    } finally {
      toggles.delete(key)
      setBusy(false)
    }
  }

  return (
    <span className={`relative z-10 inline-flex ${className}`}>
      <button
        type="button"
        disabled={!ready || busy}
        aria-pressed={ready ? saved : undefined}
        aria-label={`${saved ? 'Remove' : 'Save'} ${productName} ${saved ? 'from' : 'to'} wishlist`}
        aria-describedby={error ? errorId : undefined}
        aria-busy={busy || !ready}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          void toggle()
        }}
        className={`inline-flex h-11 w-11 items-center justify-center rounded-full border bg-white transition-colors disabled:opacity-50 ${saved ? 'border-accent text-accent-dark' : 'border-line text-primary hover:bg-surface'}`}
      >
        {busy || !ready ? (
          <LoaderCircle size={19} className="motion-safe:animate-spin" aria-hidden="true" />
        ) : (
          <Heart size={19} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        )}
      </button>
      {error && (
        <span
          id={errorId}
          role="alert"
          className="absolute right-0 top-full z-20 mt-2 w-56 rounded-lg border border-red-200 bg-white p-3 text-xs text-red-700 shadow-card"
        >
          {error}
        </span>
      )}
    </span>
  )
}
