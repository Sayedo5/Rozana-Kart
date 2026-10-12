import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { getDatabase } from '@/lib/server/db'
import { settingsFrom } from '@/lib/server/admin'
import { DELIVERY, WHATSAPP_NUMBER, WHATSAPP_DISPLAY } from '@/lib/constants'
import { formatPKR } from '@/lib/format'
type Props = { params: Promise<{ topic: string }> }
const topics: Record<string, { title: string; intro: string; points: string[] }> = {
  delivery: {
    title: 'Delivery & returns',
    intro: 'Clear order details, from checkout to delivery.',
    points: [
      `Flat ${formatPKR(DELIVERY.fee)} delivery, free from ${formatPKR(DELIVERY.freeAbove)} before discounts. Your final fee is confirmed at checkout.`,
      'Delivery windows are estimates, not guaranteed courier appointments. Follow your order’s status in My account.',
      'Pay by cash on delivery, or by bank transfer when the store has supplied instructions. Bank payments require manual confirmation.',
      'You may cancel a confirmed order before it is packed. Delivered orders can have a return requested from the order page.',
      'The store reviews returns before accepting them. Refunds and courier dispatch are managed manually by staff.',
    ],
  },
  sizes: {
    title: 'Size guide',
    intro: 'Choose the size listed on the product, then check its details.',
    points: [
      'Garment sizes vary between products. Sample catalog sizes are placeholders until the merchant supplies measured specifications.',
      'Footwear options use the sizes shown in each listing. Check the merchant’s size chart before purchasing.',
      'Select a size and colour before adding an item to your cart. Stock is checked again when you order.',
    ],
  },
  tracking: {
    title: 'Track your order',
    intro: 'All your orders are saved in your account.',
    points: [
      'Sign in to My account and open an order to see its current status, payment record and invoice.',
      'Orders move through confirmed, packed, shipped and delivered. A shipment reference is shown when staff add one.',
      'Dispatch status comes from the store. This application does not claim a live courier API connection.',
      'If you cannot find an order, confirm you are signed in with the email used at checkout.',
    ],
  },
  contact: {
    title: 'Contact the store',
    intro: 'Get help with a product, order or return.',
    points: [
      'For an existing order, keep its order reference ready. You can find it in My account.',
      'For a return, open your delivered order and submit a reason. The store’s decision will appear in your account.',
    ],
  },
  privacy: {
    title: 'Privacy & store terms',
    intro: 'Information used to process your orders.',
    points: [
      'Your account contains your name, email, password hash and login sessions. The store retains delivery details and order records to fulfil purchases.',
      'Passwords are hashed and are never returned through the admin or backup API. Payment card details are not collected.',
      'Staff can access order, customer and address records needed for fulfilment. Account pages are restricted to their owner.',
      'This is a sample store pending a merchant launch. Product photography, catalog stock, prices and policies must be reviewed by the merchant before real trading.',
      'A production merchant must provide their identity, privacy contact, retention policy and applicable terms before accepting real customers.',
    ],
  },
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = topics[(await params).topic]
  return { title: t?.title ?? 'Not found' }
}
export default async function HelpPage({ params }: Props) {
  const key = (await params).topic,
    t = topics[key]
  if (!t) notFound()
  const settings = key === 'contact' ? await settingsFrom(await getDatabase()) : null
  return (
    <div className="shell pb-14">
      <Breadcrumbs items={[{ label: 'Help' }, { label: t.title }]} />
      <div className="max-w-3xl">
        <h1 className="font-display text-display font-bold text-primary">{t.title}</h1>
        <p className="mt-4 text-ink-muted">{t.intro}</p>
        <ul className="mt-7 space-y-3">
          {t.points.map((p) => (
            <li
              key={p}
              className="rounded-card border border-line bg-white p-5 text-sm leading-7 text-ink-muted"
            >
              {p}
            </li>
          ))}
        </ul>
        {settings?.supportEmail && (
          <a href={'mailto:' + settings.supportEmail} className="btn-outline mt-6">
            Email {settings.supportEmail}
          </a>
        )}
        {WHATSAPP_NUMBER && (
          <a href={'https://wa.me/' + WHATSAPP_NUMBER} className="btn-outline ml-2 mt-6">
            WhatsApp {WHATSAPP_DISPLAY}
          </a>
        )}
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/account" className="btn-primary">
            My account & orders
          </Link>
          <Link href="/search" className="btn-ghost">
            Back to shopping
          </Link>
        </div>
      </div>
    </div>
  )
}
