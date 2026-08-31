import { RozanaMark } from './rozana-mark'

interface RozanaLockupProps {
  /** Size of the monogram; the wordmark scales with it. */
  size?: number
  /** "dark" for light backgrounds, "light" for the footer and other dark panels. */
  tone?: 'dark' | 'light'
  className?: string
}

/**
 * Monogram + wordmark, matching the supplied brand artwork. Use this wherever
 * the logo needs to be read as a name; use <RozanaMark /> alone where the space
 * is square or too small for text (favicon, app icon, tight mobile headers).
 */
export function RozanaLockup({ size = 38, tone = 'dark', className }: RozanaLockupProps) {
  const isLight = tone === 'light'
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ''}`}>
      <RozanaMark
        size={size}
        color={isLight ? '#FFFFFF' : '#16307A'}
        accentColor="#3AB0A2"
        decorative
      />
      <span
        className={`font-display font-bold uppercase leading-none tracking-[0.01em] ${
          isLight ? 'text-white' : 'text-primary'
        }`}
        style={{ fontSize: size * 0.5 }}
      >
        Rozana Kart
      </span>
    </span>
  )
}
