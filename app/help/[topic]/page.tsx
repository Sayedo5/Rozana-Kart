import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import {
  DELIVERY,
  PAKISTAN_CITIES,
  STORE,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from '@/lib/constants'
import { formatPKR } from '@/lib/format'

interface HelpPageProps {
  params: { topic: string }
}

const TOPICS: Record<string, { title: string; intro: string; points: string[] }> = {
  delivery: {
    title: 'Delivery & Exchange',
    intro: 'How long your parcel takes, what it costs, and what to do if the size is wrong.',
    points: [
      `Flat ${formatPKR(DELIVERY.fee)} delivery anywhere in Pakistan — free on orders of ${formatPKR(DELIVERY.freeAbove)} or more.`,
      'Orders are dispatched within 24 hours of your confirmation call, Monday to Saturday.',
      'Delivery takes 3–7 working days depending on the item and your city. Each product page shows its own estimate.',
      'Cash on Delivery only for now. Pay the rider when your parcel arrives; count your change before they leave.',
      'Exchange within 7 days if the size or colour is wrong, provided the item is unworn with tags attached.',
      'Unstitched fabric cannot be exchanged once it has been cut or stitched.',
      'To start an exchange, message us on WhatsApp with your order number and a photo of the item.',
    ],
  },
  sizes: {
    title: 'Size Guide',
    intro: 'Measurements are taken flat across the garment, so allow a little ease.',
    points: [
      'Menswear: S fits 38" chest, M 40", L 42", XL 44", XXL 46".',
      'Womenswear: XS fits 32" bust, S 34", M 36", L 38", XL 40".',
      'Kidswear is listed by age, but check the chest measurement — children vary a lot at the same age.',
      'Footwear runs in EU sizes. If you are between sizes in khussa or Peshawari chappal, take the larger one — leather relaxes with wear.',
      'Abayas are sized by length in inches (52", 54", 56", 58") measured shoulder to hem.',
      'Not sure? Send us your usual size on WhatsApp and we will tell you what fits.',
    ],
  },
  tracking: {
    title: 'Track Your Order',
    intro: 'Order tracking is handled over WhatsApp while we finish building the tracking page.',
    points: [
      'Keep the order number from your confirmation page — it starts with RK-.',
      `Message that number to ${WHATSAPP_DISPLAY} and we will tell you exactly where your parcel is.`,
      'You will also get a call from our team before dispatch to confirm your address.',
      'If nobody answers, the courier tries again the next working day before returning the parcel.',
      'Self-service tracking with live courier updates is coming with the next release.',
    ],
  },
  contact: {
    title: 'Contact Us',
    intro: 'A small team, so you get a person rather than a ticket queue.',
    points: [
      `WhatsApp: ${WHATSAPP_DISPLAY} — fastest, usually within the hour, 10am to 9pm.`,
      `Email: ${STORE.email} — for anything that needs a paper trail.`,
      `Instagram: ${STORE.instagramHandle} — new arrivals and styling ideas.`,
      `We currently deliver to ${PAKISTAN_CITIES.length}+ cities including Karachi, Lahore, Islamabad, Peshawar and Quetta.`,
      'For bulk or wholesale enquiries, message us on WhatsApp with the quantity you need.',
    ],
  },
}

export function generateStaticParams() {
  return Object.keys(TOPICS).map((topic) => ({ topic }))
}

export function generateMetadata({ params }: HelpPageProps): Metadata {
  const topic = TOPICS[params.topic]
  if (!topic) return { title: 'Not found' }
  return { title: topic.title, description: topic.intro }
}

export default function HelpPage({ params }: HelpPageProps) {
  const topic = TOPICS[params.topic]
  if (!topic) notFound()

  return (
    <div className="shell pb-14">
      <Breadcrumbs items={[{ label: 'Help' }, { label: topic.title }]} />

      <div className="max-w-2xl">
        <h1 className="font-display text-display font-bold text-primary">{topic.title}</h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">{topic.intro}</p>

        <ul className="mt-6 space-y-3">
          {topic.points.map((point) => (
            <li
              key={point}
              className="flex gap-3 rounded-card border border-line bg-white p-4 text-sm leading-relaxed text-ink-muted"
            >
              <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                aria-hidden="true"
              />
              {point}
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noreferrer noopener"
            className="btn-accent"
          >
            Message us on WhatsApp
          </a>
          <Link href="/" className="btn-ghost">
            Back to shopping
          </Link>
        </div>
      </div>
    </div>
  )
}
