import { MARK_ACCENT_PATH, MARK_BODY_PATH, MARK_VIEWBOX } from './mark-path'

interface RozanaMarkProps {
  /** Rendered width and height in pixels. */
  size?: number
  /** Colour of the ring and the R. Pass "currentColor" to inherit. */
  color?: string
  /** Colour of the return-arrow accent. */
  accentColor?: string
  className?: string
  /** Set when the mark sits next to the wordmark, so it isn't announced twice. */
  decorative?: boolean
  title?: string
}

/**
 * The Rozana Kart monogram, vectorised from the supplied brand artwork
 * (see scripts/trace-logo.mjs). Pure SVG, so it stays sharp from a 16px favicon
 * up to a full-bleed hero.
 */
export function RozanaMark({
  size = 40,
  color = '#16307A',
  accentColor = '#3AB0A2',
  className,
  decorative = false,
  title = 'Rozana Kart',
}: RozanaMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${MARK_VIEWBOX} ${MARK_VIEWBOX}`}
      className={className}
      role={decorative ? 'presentation' : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : title}
      focusable="false"
    >
      {!decorative && <title>{title}</title>}
      <path fill={accentColor} fillRule="evenodd" d={MARK_ACCENT_PATH} />
      <path fill={color} fillRule="evenodd" d={MARK_BODY_PATH} />
    </svg>
  )
}
