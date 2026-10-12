/**
 * Single place for the commercial knobs. Anything a shop owner would want to
 * change without touching a component lives here.
 */

export const STORE = {
  name: 'Rozana Kart',
  demo: process.env.NEXT_PUBLIC_STORE_MODE !== 'live',
  tagline: { lead: 'Ab Rozana', accent: 'Shopping' },
  description:
    'Everyday fashion for men, women and kids — delivered across Pakistan with Cash on Delivery.',
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? '',
  instagramHandle: '',
  instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '',
  facebookUrl: process.env.NEXT_PUBLIC_FACEBOOK_URL ?? '',
} as const

/** Delivery pricing. */
export const DELIVERY = {
  /** Flat nationwide rate in PKR. */
  fee: 199,
  /** Orders at or above this subtotal ship free. */
  freeAbove: 3000,
} as const

/** Cart guard rails. */
export const CART = {
  maxQuantityPerLine: 10,
  storageKey: 'rozana-kart:cart:v1',
} as const

/**
 * WhatsApp ordering number. Read from the environment so the real number never
 * lands in the repo. Digits only, with country code, e.g. 923001234567.
 */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? ''

export const WHATSAPP_DISPLAY = process.env.NEXT_PUBLIC_WHATSAPP_DISPLAY ?? ''

/** Cities we deliver to, used by the checkout dropdown. */
export const PAKISTAN_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Gujranwala',
  'Sialkot',
  'Hyderabad',
  'Bahawalpur',
  'Sargodha',
  'Sukkur',
  'Abbottabad',
  'Mardan',
  'Sahiwal',
  'Okara',
  'Gujrat',
  'Mirpur (AJK)',
] as const

/** Pakistani mobile numbers: 03XXXXXXXXX (11 digits). */
export const PHONE_PATTERN = /^03\d{9}$/
