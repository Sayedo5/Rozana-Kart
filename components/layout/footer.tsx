import { Facebook, Instagram, Mail, MessageCircle } from 'lucide-react'
import Link from 'next/link'

import { RozanaLockup } from '@/components/brand/rozana-lockup'
import { STORE, WHATSAPP_DISPLAY, WHATSAPP_NUMBER } from '@/lib/constants'
import type { Category } from '@/lib/types'

const HELP_LINKS = [
  { label: 'Delivery & Exchange', href: '/help/delivery' },
  { label: 'Size Guide', href: '/help/sizes' },
  { label: 'Track Your Order', href: '/help/tracking' },
  { label: 'Contact Us', href: '/help/contact' },
]

export function Footer({ categories }: { categories: Category[] }) {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-12 bg-primary text-white">
      <div className="shell py-10 sm:py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          <div className="lg:col-span-1">
            <RozanaLockup size={38} tone="light" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">
              {STORE.description}
            </p>
            <div className="mt-5 flex items-center gap-2">
              <a
                href={STORE.instagramUrl}
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Rozana Kart on Instagram"
                className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/10 transition-colors hover:bg-white/20"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href={STORE.facebookUrl}
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Rozana Kart on Facebook"
                className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/10 transition-colors hover:bg-white/20"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Order on WhatsApp"
                className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/10 transition-colors hover:bg-white/20"
              >
                <MessageCircle className="h-5 w-5" />
              </a>
            </div>
          </div>

          <nav aria-labelledby="footer-shop">
            <h2 id="footer-shop" className="font-display text-sm font-bold uppercase tracking-wide">
              Shop
            </h2>
            <ul className="mt-4 space-y-1">
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/${category.slug}`}
                    className="inline-flex min-h-[36px] items-center text-sm text-white/70 transition-colors hover:text-white"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-help">
            <h2 id="footer-help" className="font-display text-sm font-bold uppercase tracking-wide">
              Help
            </h2>
            <ul className="mt-4 space-y-1">
              {HELP_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-[36px] items-center text-sm text-white/70 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="font-display text-sm font-bold uppercase tracking-wide">Contact</h2>
            <ul className="mt-4 space-y-3 text-sm text-white/70">
              <li>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex min-h-[36px] items-center gap-2 transition-colors hover:text-white"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  {WHATSAPP_DISPLAY}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${STORE.email}`}
                  className="inline-flex min-h-[36px] items-center gap-2 transition-colors hover:text-white"
                >
                  <Mail className="h-4 w-4 shrink-0" />
                  {STORE.email}
                </a>
              </li>
              <li className="pt-1 leading-relaxed">
                Cash on Delivery available across Pakistan.
                <br />
                Orders confirmed by phone before dispatch.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-6 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {STORE.name}. All rights reserved.
          </p>
          <p>Made in Pakistan · Prices in PKR</p>
        </div>
      </div>
    </footer>
  )
}
