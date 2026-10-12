import Link from 'next/link'
import { settingsFrom } from '@/lib/server/admin'
import { getDatabase } from '@/lib/server/db'
import { RozanaLockup } from '@/components/brand/rozana-lockup'
import { STORE, WHATSAPP_DISPLAY, WHATSAPP_NUMBER } from '@/lib/constants'
import type { Category } from '@/lib/types'
const help = [
  ['Delivery & returns', 'delivery'],
  ['Size guide', 'sizes'],
  ['Track an order', 'tracking'],
  ['Contact', 'contact'],
  ['Privacy & terms', 'privacy'],
]
export async function Footer({ categories }: { categories: Category[] }) {
  const settings = await settingsFrom(await getDatabase())
  return (
    <footer className="mt-12 bg-primary text-white">
      <div className="shell py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <RozanaLockup size={38} tone="light" />
            <p className="mt-4 max-w-xs text-sm leading-6 text-white/80">
              A little more style in your everyday. Discover fashion, footwear and accessories, all
              priced in PKR.
            </p>
          </div>
          <nav aria-label="Shop">
            <h2 className="font-semibold">Shop the collection</h2>
            <ul className="mt-3">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link
                    className="inline-flex min-h-9 items-center text-sm text-white/80 hover:text-white"
                    href={'/' + c.slug}
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Help">
            <h2 className="font-semibold">A little help</h2>
            <ul className="mt-3">
              {help.map(([name, path]) => (
                <li key={path}>
                  <Link
                    className="inline-flex min-h-9 items-center text-sm text-white/80 hover:text-white"
                    href={'/help/' + path}
                  >
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="font-semibold">Your Rozana</h2>
            <p className="mt-3 text-sm leading-6 text-white/80">
              Save favourites, follow your orders and manage returns from one account.
            </p>
            <Link
              className="mt-4 inline-flex min-h-11 items-center rounded-lg border border-white/30 px-4 text-sm"
              href="/account"
            >
              My account →
            </Link>
            {settings.supportEmail && (
              <a className="mt-4 block break-all text-sm" href={'mailto:' + settings.supportEmail}>
                {settings.supportEmail}
              </a>
            )}
            {WHATSAPP_NUMBER && (
              <a className="mt-4 block text-sm" href={'https://wa.me/' + WHATSAPP_NUMBER}>
                WhatsApp {WHATSAPP_DISPLAY}
              </a>
            )}
          </div>
        </div>
        <div className="mt-9 flex flex-wrap justify-between gap-3 border-t border-white/20 pt-6 text-xs text-white/75">
          <p>
            © {new Date().getFullYear()} {settings.storeName || STORE.name}
          </p>
          <p>
            {STORE.demo ? 'Sample store · Illustrative product photography · ' : ''}Pakistan / PKR
          </p>
        </div>
      </div>
    </footer>
  )
}
