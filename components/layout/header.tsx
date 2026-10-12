'use client'
import { Menu, X, UserRound } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { RozanaLockup } from '@/components/brand/rozana-lockup'
import { RozanaMark } from '@/components/brand/rozana-mark'
import { CartButton } from './cart-button'
import { SearchBar } from './search-bar'
import { useAuth } from '@/lib/auth-context'
import type { Category } from '@/lib/types'
export function Header({ categories }: { categories: Category[] }) {
  const pathname = usePathname(),
    { user } = useAuth(),
    [open, setOpen] = useState(false)
  const drawer = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const opener = trigger.current
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const elements = () =>
      Array.from(drawer.current?.querySelectorAll<HTMLElement>('a[href],button') ?? [])
    elements()[0]?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key === 'Tab') {
        const list = elements(),
          first = list[0],
          last = list.at(-1)
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last?.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first?.focus()
        }
      }
    }
    const resized = () => {
      if (window.innerWidth >= 1024) setOpen(false)
    }
    document.addEventListener('keydown', key)
    window.addEventListener('resize', resized)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', key)
      window.removeEventListener('resize', resized)
      opener?.focus()
    }
  }, [open])
  const account = (
    <Link
      href="/account"
      onClick={() => setOpen(false)}
      className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-primary"
    >
      <UserRound size={19} />
      <span className="hidden sm:inline">{user ? 'My account' : 'Sign in'}</span>
    </Link>
  )
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur">
        <div className="bg-primary py-1.5 text-center text-[11px] text-white/90">
          Designed for your everyday · Prices in PKR · Cash on delivery
        </div>
        <div className="shell">
          <div className="flex h-16 items-center gap-3 lg:h-[72px] lg:gap-6">
            <button
              ref={trigger}
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-expanded={open}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-primary lg:hidden"
            >
              <Menu />
            </button>
            <Link href="/" aria-label="Rozana Kart homepage">
              <span className="hidden sm:inline-flex">
                <RozanaLockup size={36} />
              </span>
              <span className="sm:hidden">
                <RozanaMark size={36} decorative />
              </span>
            </Link>
            <Suspense fallback={null}>
              <SearchBar className="hidden flex-1 lg:block" />
            </Suspense>
            <div className="ml-auto flex items-center gap-1">
              {account}
              <CartButton />
            </div>
          </div>
          <Suspense fallback={null}>
            <SearchBar className="pb-3 lg:hidden" />
          </Suspense>
          <nav aria-label="Categories" className="hidden lg:block">
            <ul className="flex gap-1 pb-1">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={'/' + c.slug}
                    aria-current={pathname === '/' + c.slug ? 'page' : undefined}
                    className={
                      'inline-flex h-11 items-center rounded-lg px-3.5 text-sm font-semibold transition-colors ' +
                      (pathname === '/' + c.slug
                        ? 'bg-primary text-white'
                        : 'text-ink hover:bg-white hover:text-primary')
                    }
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
              <li className="ml-auto">
                <Link
                  href="/account"
                  className="inline-flex h-11 items-center px-3 text-sm text-primary"
                >
                  Track my order
                </Link>
              </li>
              {user?.role === 'admin' && (
                <li>
                  <Link
                    href="/admin"
                    className="inline-flex h-11 items-center px-3 text-sm font-semibold text-primary"
                  >
                    Store admin
                  </Link>
                </li>
              )}
            </ul>
          </nav>
        </div>
      </header>
      {open && (
        <div className="fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div
            ref={drawer}
            role="dialog"
            aria-modal="true"
            aria-label="Shop navigation"
            className="absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-surface shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-line p-4">
              <RozanaLockup size={32} />
              <button
                type="button"
                className="flex h-11 w-11 items-center justify-center"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
              >
                <X />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-4">
              <ul>
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link
                      onClick={() => setOpen(false)}
                      href={'/' + c.slug}
                      aria-current={pathname === '/' + c.slug ? 'page' : undefined}
                      className="flex min-h-12 items-center rounded-lg px-3 font-semibold text-primary hover:bg-white"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    onClick={() => setOpen(false)}
                    className="flex min-h-12 items-center px-3"
                    href="/account"
                  >
                    My account & orders
                  </Link>
                </li>
                {user?.role === 'admin' && (
                  <li>
                    <Link
                      onClick={() => setOpen(false)}
                      className="flex min-h-12 items-center px-3"
                      href="/admin"
                    >
                      Store admin
                    </Link>
                  </li>
                )}
              </ul>
            </nav>
            <Link
              onClick={() => setOpen(false)}
              href="/help/contact"
              className="border-t border-line p-5 text-sm text-primary"
            >
              Need a hand? Visit our help centre.
            </Link>
          </div>
        </div>
      )}
    </>
  )
}
