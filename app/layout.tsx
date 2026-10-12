import type { Metadata, Viewport } from 'next'
import { Inter, Poppins } from 'next/font/google'

import { StoreFrame } from '@/components/layout/store-frame'
import { Footer } from '@/components/layout/footer'
import { Header } from '@/components/layout/header'
import { ToastProvider } from '@/components/ui/toast'
import { CartProvider } from '@/lib/cart/cart-context'
import { STORE } from '@/lib/constants'
import { getCategories } from '@/lib/services/categories'

import './globals.css'
import { AuthProvider } from '@/lib/auth-context'

export const dynamic = 'force-dynamic'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

// Matches the geometric sans of the supplied wordmark.
const poppins = Poppins({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: `${STORE.name} — ${STORE.tagline.lead} ${STORE.tagline.accent}`,
    template: `%s · ${STORE.name}`,
  },
  description: STORE.description,
  icons: {
    icon: [
      { url: '/brand/rozana-mark-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/rozana-mark.svg', type: 'image/svg+xml' },
    ],
    apple: '/brand/rozana-mark-180.png',
  },
  manifest: '/site.webmanifest',
}

export const viewport: Viewport = {
  themeColor: '#16307A',
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const categories = await getCategories()

  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable}`}>
      <body className="flex min-h-screen flex-col">
        <AuthProvider>
          <CartProvider>
            <ToastProvider>
              <a
                href="#main"
                className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70]
                         focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-white"
              >
                Skip to content
              </a>
              <StoreFrame header={<Header categories={categories} />} footer={<Footer categories={categories} />}>{children}</StoreFrame>
            </ToastProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
