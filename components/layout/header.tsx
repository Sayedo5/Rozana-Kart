'use client'

import { Menu, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'

import { RozanaLockup } from '@/components/brand/rozana-lockup'
import { RozanaMark } from '@/components/brand/rozana-mark'
import { CartButton } from '@/components/layout/cart-button'
import { SearchBar } from '@/components/layout/search-bar'
import { WHATSAPP_DISPLAY } from '@/lib/constants'
import type { Category } from '@/lib/types'

export function Header({ categories }: { categories: Category[] }) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  // Route changes should always leave the drawer closed.
  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  // Don't let the page behind the drawer scroll away underneath it.
  useEffect(() => {
    if (!menuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [menuOpen])

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
        <div className="hidden bg-primary py-1.5 text-center text-xs text-white/90 sm:block">
          Free delivery on orders over Rs. 3,000 · Cash on Delivery nationwide · WhatsApp{' '}
          {WHATSAPP_DISPLAY}
        </div>

        <div className="shell">
          <div className="flex h-16 items-center gap-3 lg:h-[72px] lg:gap-6">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-primary
                       transition-colors hover:bg-white lg:hidden"
            >
              <Menu className="h-6 w-6" strokeWidth={1.9} />
            </button>

            <Link href="/" className="shrink-0" aria-label="Rozana Kart — go to homepage">
              {/* Wordmark where there's room, monogram alone where there isn't. */}
              <RozanaLockup size={36} className="hidden sm:inline-flex" />
              <RozanaMark size={36} className="sm:hidden" decorative />
            </Link>

            <Suspense fallback={<div className="hidden flex-1 lg:block" />}>
              <SearchBar className="hidden flex-1 lg:block" />
            </Suspense>

            <div className="ml-auto flex items-center gap-1">
              <CartButton />
            </div>
          </div>

          <Suspense fallback={null}>
            <SearchBar className="pb-3 lg:hidden" />
          </Suspense>

          <nav aria-label="Categories" className="hidden lg:block">
            <ul className="flex items-center gap-1 pb-1">
              {categories.map((category) => {
                const href = `/${category.slug}`
                const active = pathname === href
                return (
                  <li key={category.slug}>
                    <Link
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      className={`inline-flex h-11 items-center rounded-lg px-3.5 text-sm font-semibold
                                transition-colors ${
                                  active
                                    ? 'bg-primary text-white'
                                    : 'text-ink hover:bg-white hover:text-primary'
                                }`}
                    >
                      {category.name}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        </div>
      </header>

      {/*
        The drawer is a sibling of <header>, not a child. The header's
        backdrop-blur makes it a containing block for fixed descendants, which
        would size `inset-0` to the header's box instead of the viewport.
      */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-ink/40"
          />
          <div className="absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col bg-surface shadow-lift">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <RozanaLockup size={32} />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="flex h-11 w-11 items-center justify-center rounded-lg text-ink transition-colors hover:bg-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav aria-label="Categories" className="flex-1 overflow-y-auto px-2 py-3">
              <ul className="space-y-0.5">
                {categories.map((category) => (
                  <li key={category.slug}>
                    <Link
                      href={`/${category.slug}`}
                      className="flex min-h-[48px] items-center justify-between rounded-lg px-3 text-[15px]
                                 font-semibold text-ink transition-colors hover:bg-white hover:text-primary"
                    >
                      {category.name}
                      <span className="text-xs font-normal text-ink-faint">
                        {category.subcategories.length} types
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="border-t border-line px-4 py-4 text-sm text-ink-muted">
              <p className="font-semibold text-ink">Need help ordering?</p>
              <p className="mt-1">WhatsApp {WHATSAPP_DISPLAY}</p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
