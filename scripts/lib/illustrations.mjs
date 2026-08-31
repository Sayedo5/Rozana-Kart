/**
 * Flat vector illustrations for every product type in the catalogue.
 *
 * Each function draws inside a local 0 0 400 460 box and returns SVG markup.
 * Colours come from the product's own colourway, so image 1 of a navy kurta is
 * navy and image 2 of the white one is white.
 */

// --- colour helpers ---------------------------------------------------------
const hexToRgb = (hex) => {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

const rgbToHex = (rgb) =>
  `#${rgb
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`

export const shade = (hex, amount) => rgbToHex(hexToRgb(hex).map((v) => v * amount))

export const tint = (hex, amount) => rgbToHex(hexToRgb(hex).map((v) => v + (255 - v) * amount))

/** Perceived lightness, used to keep outlines visible on very pale garments. */
export const lightness = (hex) => {
  const [r, g, b] = hexToRgb(hex)
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}

/** Named colourways in the catalogue mapped to something drawable. */
export const COLOR_HEX = {
  Navy: '#1F3564',
  White: '#FBFBF9',
  Charcoal: '#3C4148',
  'Steel Grey': '#7C8794',
  Beige: '#D8C7A9',
  Black: '#2A2C30',
  Maroon: '#7A2233',
  Olive: '#6B7448',
  Rust: '#A5502F',
  Sand: '#DCC9A6',
  Rose: '#D98BA0',
  Sky: '#8FB8DC',
  Mint: '#9BCFC0',
  Ivory: '#F3EBDD',
  'Powder Blue': '#AFC8DE',
  Emerald: '#1F7A5E',
  Mustard: '#D2A32E',
  Lemon: '#EBD670',
  Pink: '#E5A8BC',
  Cream: '#EFE3CC',
  Grey: '#9AA1A9',
  Tan: '#C08A4E',
  'Dark Brown': '#5E3C24',
  Brown: '#7A4E2D',
  Gold: '#C9A44C',
  'Antique Gold': '#A98A46',
  Silver: '#B8BEC6',
  Natural: '#CBB68C',
  Indigo: '#374F86',
  Burgundy: '#6B2333',
  Camel: '#C29A6A',
  'Bottle Green': '#2C5344',
  Unstitched: '#D98BA0',
  'One Size': '#3AB0A2',
}

export const colorFor = (name) => COLOR_HEX[name] ?? '#3AB0A2'

/**
 * Builds the palette every illustration draws with, so a pale ivory garment
 * still reads against a pale background.
 */
export function palette(baseHex) {
  const pale = lightness(baseHex) > 0.78
  return {
    main: baseHex,
    dark: shade(baseHex, pale ? 0.9 : 0.78),
    deep: shade(baseHex, pale ? 0.76 : 0.6),
    light: tint(baseHex, 0.28),
    line: pale ? shade(baseHex, 0.62) : shade(baseHex, 0.5),
    accent: '#3AB0A2',
    trim: '#16307A',
  }
}

// Shared drawing attributes — one flat style across the whole set.
const S = (p, width = 5) =>
  `fill="none" stroke="${p.line}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`

// --- garments ---------------------------------------------------------------

function kurta(p, { long = true } = {}) {
  const hem = long ? 442 : 352
  return `
  <g>
    <path d="M150 96 L112 118 L64 156 L96 214 L132 192 L132 ${hem} L268 ${hem} L268 192 L304 214 L336 156 L288 118 L250 96 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M132 192 L132 ${hem} L200 ${hem} L200 150 Z" fill="${p.dark}" opacity="0.28"/>
    <path d="M150 96 Q200 148 250 96" fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M168 92 Q200 128 232 92" ${S(p, 5)}/>
    <path d="M200 128 L200 ${hem - 92}" ${S(p, 4)}/>
    <circle cx="200" cy="164" r="6" fill="${p.trim}"/>
    <circle cx="200" cy="200" r="6" fill="${p.trim}"/>
    <circle cx="200" cy="236" r="6" fill="${p.trim}"/>
    <path d="M132 ${hem - 66} L132 ${hem}" ${S(p, 5)}/>
    <path d="M268 ${hem - 66} L268 ${hem}" ${S(p, 5)}/>
  </g>`
}

function shalwarKameez(p) {
  return `
  <g>
    <path d="M148 74 L110 94 L66 128 L96 180 L130 160 L130 300 L270 300 L270 160 L304 180 L334 128 L290 94 L252 74 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M130 160 L130 300 L200 300 L200 124 Z" fill="${p.dark}" opacity="0.26"/>
    <path d="M148 74 Q200 122 252 74" fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M200 108 L200 236" ${S(p, 4)}/>
    <circle cx="200" cy="142" r="5.5" fill="${p.trim}"/>
    <circle cx="200" cy="176" r="5.5" fill="${p.trim}"/>
    <path d="M134 300 L266 300 L262 478 L212 478 L200 366 L188 478 L138 478 Z"
          fill="${p.light}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M134 300 L138 478 L188 478 L200 366 Z" fill="${p.main}" opacity="0.22"/>
    <path d="M134 300 L266 300" ${S(p, 6)}/>
    <path d="M138 464 L188 464 M212 464 L262 464" ${S(p, 4)}/>
  </g>`
}

function waistcoat(p) {
  return `
  <g>
    <path d="M152 88 L108 116 L118 300 L134 396 L266 396 L282 300 L292 116 L248 88 L200 176 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M152 88 L200 176 L200 396 L134 396 L118 300 L108 116 Z" fill="${p.dark}" opacity="0.24"/>
    <path d="M152 88 L200 176 L248 88" ${S(p, 5)}/>
    <path d="M200 176 L200 396" ${S(p, 4)}/>
    <circle cx="200" cy="222" r="6" fill="${p.trim}"/>
    <circle cx="200" cy="264" r="6" fill="${p.trim}"/>
    <circle cx="200" cy="306" r="6" fill="${p.trim}"/>
    <path d="M136 210 q18 22 0 44 M264 210 q-18 22 0 44" ${S(p, 4)}/>
    <path d="M150 340 l34 0 M250 340 l-34 0" ${S(p, 4)}/>
  </g>`
}

function shirt(p) {
  return `
  <g>
    <path d="M152 96 L104 120 L58 162 L94 218 L128 196 L128 372 L272 372 L272 196 L306 218 L342 162 L296 120 L248 96 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M128 196 L128 372 L200 372 L200 150 Z" fill="${p.dark}" opacity="0.26"/>
    <path d="M152 96 L200 150 L248 96 L226 84 L200 118 L174 84 Z"
          fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M200 150 L200 372" ${S(p, 4)}/>
    <circle cx="200" cy="196" r="5.5" fill="${p.trim}"/>
    <circle cx="200" cy="240" r="5.5" fill="${p.trim}"/>
    <circle cx="200" cy="284" r="5.5" fill="${p.trim}"/>
    <rect x="238" y="196" width="46" height="54" rx="5" ${S(p, 4)}/>
  </g>`
}

function lawnSuit(p) {
  // Three folded pieces: shirt, trouser and dupatta, the way an unstitched
  // suit actually arrives.
  return `
  <g>
    <rect x="78" y="252" width="244" height="118" rx="12" fill="${p.deep}" stroke="${p.line}" stroke-width="5"/>
    <rect x="92" y="152" width="216" height="118" rx="12" fill="${p.light}" stroke="${p.line}" stroke-width="5"/>
    <rect x="106" y="62" width="188" height="112" rx="12" fill="${p.main}" stroke="${p.line}" stroke-width="5"/>
    <path d="M106 118 L294 118" ${S(p, 4)}/>
    <path d="M92 210 L308 210" ${S(p, 4)}/>
    <path d="M78 310 L322 310" ${S(p, 4)}/>
    <g fill="${p.trim}" opacity="0.55">
      <circle cx="150" cy="92" r="7"/><circle cx="200" cy="92" r="7"/><circle cx="250" cy="92" r="7"/>
      <circle cx="175" cy="146" r="7"/><circle cx="225" cy="146" r="7"/>
    </g>
    <g fill="${p.accent}" opacity="0.6">
      <circle cx="140" cy="240" r="6"/><circle cx="200" cy="240" r="6"/><circle cx="260" cy="240" r="6"/>
    </g>
    <path d="M96 396 q52 -30 104 0 t104 0" ${S(p, 6)}/>
  </g>`
}

function kurti(p) {
  return `
  <g>
    <path d="M154 92 L114 112 L70 150 L100 202 L134 180 L120 356 L280 356 L266 180 L300 202 L330 150 L286 112 L246 92 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M134 180 L120 356 L200 356 L200 142 Z" fill="${p.dark}" opacity="0.24"/>
    <path d="M154 92 Q200 168 246 92" fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M170 96 Q200 152 230 96" ${S(p, 4)}/>
    <g stroke="${p.accent}" stroke-width="5" fill="none" stroke-linecap="round">
      <path d="M164 118 Q200 186 236 118"/>
      <path d="M152 138 Q200 216 248 138"/>
    </g>
    <g fill="${p.accent}">
      <circle cx="200" cy="212" r="6"/><circle cx="176" cy="196" r="5"/><circle cx="224" cy="196" r="5"/>
    </g>
    <path d="M120 320 L280 320" ${S(p, 4)}/>
  </g>`
}

function abaya(p) {
  return `
  <g>
    <path d="M156 78 L112 100 L74 148 L108 196 L138 172 L110 412 L290 412 L262 172 L292 196 L326 148 L288 100 L244 78 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M156 78 L200 132 L244 78 L200 96 Z" fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M200 132 L200 412" ${S(p, 5)}/>
    <path d="M176 150 L172 412 M224 150 L228 412" ${S(p, 3.5)}/>
    <g stroke="${p.accent}" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.9">
      <path d="M148 196 L136 396"/>
      <path d="M252 196 L264 396"/>
    </g>
    <path d="M110 412 q90 26 180 0" ${S(p, 5)}/>
  </g>`
}

function dupatta(p) {
  return `
  <g>
    <path d="M76 108 q62 -44 124 0 t124 0 v206 q-62 44 -124 0 t-124 0 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M76 108 q62 -44 124 0 v206 q-62 44 -124 0 Z" fill="${p.dark}" opacity="0.2"/>
    <path d="M76 180 q62 -44 124 0 t124 0 M76 246 q62 -44 124 0 t124 0" ${S(p, 4)}/>
    <g stroke="${p.accent}" stroke-width="5" stroke-linecap="round">
      <path d="M92 336 v42 M126 344 v42 M160 348 v42 M194 348 v42 M228 344 v42 M262 336 v42 M296 328 v42"/>
    </g>
  </g>`
}

function girlsFrock(p) {
  return `
  <g>
    <path d="M158 84 L120 104 L88 142 L120 186 L148 166 L148 214 L252 214 L252 166 L280 186 L312 142 L280 104 L242 84 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M158 84 Q200 128 242 84" fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M148 214 L64 400 q136 44 272 0 L252 214 Z"
          fill="${p.light}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M148 214 L64 400 q68 22 136 11 L200 214 Z" fill="${p.main}" opacity="0.2"/>
    <path d="M148 214 L252 214" ${S(p, 6)}/>
    <g stroke="${p.accent}" stroke-width="5" fill="none" stroke-linecap="round">
      <path d="M96 322 q104 34 208 0"/>
    </g>
    <circle cx="200" cy="196" r="8" fill="${p.accent}"/>
  </g>`
}

function tracksuit(p) {
  return `
  <g>
    <path d="M152 96 L112 116 L74 154 L106 202 L136 182 L136 268 L264 268 L264 182 L294 202 L326 154 L288 116 L248 96 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M152 96 q48 -30 96 0 q-48 40 -96 0 Z" fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M200 132 L200 244" ${S(p, 4)}/>
    <path d="M136 240 L264 240" ${S(p, 4)}/>
    <path d="M142 276 L258 276 L256 472 L212 472 L200 352 L188 472 L144 472 Z"
          fill="${p.light}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M142 276 L144 472 L188 472 L200 352 Z" fill="${p.main}" opacity="0.2"/>
    <g stroke="${p.accent}" stroke-width="6" stroke-linecap="round">
      <path d="M160 286 L150 462 M240 286 L250 462"/>
    </g>
    <path d="M145 458 L188 458 M212 458 L255 458" ${S(p, 5)}/>
  </g>`
}

// --- footwear ---------------------------------------------------------------

function peshawari(p) {
  return `
  <g>
    <path d="M56 300 q28 -46 104 -52 q92 -8 168 8 q34 6 30 32 q-4 30 -42 34 q-118 12 -212 8 q-44 -2 -48 -30 Z"
          fill="${p.light}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M56 306 q120 22 302 6 q6 26 -22 32 q-136 16 -246 4 q-36 -4 -34 -42 Z"
          fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M104 258 q76 -60 148 -26 q22 10 20 32 q-2 20 -30 20 q-72 2 -128 -6 q-22 -4 -10 -20 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M138 232 q72 -34 128 4 q14 8 8 24 q-6 14 -28 12 q-64 -6 -110 -18 q-14 -4 2 -22 Z"
          fill="${p.dark}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M112 246 L268 268 M126 224 L272 250" ${S(p, 3.5)}/>
    <circle cx="292" cy="272" r="10" fill="${p.trim}"/>
  </g>`
}

function khussa(p) {
  return `
  <g>
    <path d="M62 296 q-16 -70 66 -96 q66 -20 118 -6 q66 18 90 68 q16 34 -14 48 q-52 24 -160 22 q-88 -2 -100 -36 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M62 296 q-8 34 62 40 q112 10 178 -14 q28 -10 34 -30 q-52 26 -158 26 q-96 0 -116 -22 Z"
          fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M64 292 q-30 -58 4 -84 q16 -12 26 6 q14 26 4 62 Z"
          fill="${p.dark}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 224 q52 -22 104 6" ${S(p, 4)}/>
    <g fill="${p.accent}">
      <circle cx="152" cy="262" r="7"/><circle cx="192" cy="252" r="7"/>
      <circle cx="232" cy="256" r="7"/><circle cx="270" cy="270" r="7"/>
      <circle cx="172" cy="290" r="5"/><circle cx="212" cy="284" r="5"/><circle cx="252" cy="290" r="5"/>
    </g>
  </g>`
}

function sandal(p) {
  return `
  <g>
    <path d="M60 314 q10 -34 76 -38 q104 -6 178 4 q34 4 32 28 q-2 26 -38 30 q-116 10 -212 4 q-38 -2 -36 -28 Z"
          fill="${p.light}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M60 320 q112 20 286 6 q6 24 -26 30 q-124 14 -226 4 q-36 -4 -34 -40 Z"
          fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M104 300 q64 -66 132 -34" ${S(p, 12)}/>
    <path d="M132 302 q58 -46 108 -18" ${S(p, 6)}/>
    <path d="M96 296 q22 -26 48 -6" ${S(p, 10)}/>
    <circle cx="272" cy="290" r="12" fill="${p.main}" stroke="${p.line}" stroke-width="5"/>
  </g>`
}

function sneaker(p) {
  return `
  <g>
    <path d="M62 306 q-4 -46 40 -58 q34 -10 58 8 l40 30 q46 8 88 26 q34 14 34 40 l-2 12 L64 366 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M58 358 q142 22 268 -4 q10 26 -10 34 q-124 16 -238 4 q-24 -2 -20 -34 Z"
          fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M104 252 q26 -6 44 12 l38 30" ${S(p, 5)}/>
    <g stroke="${p.trim}" stroke-width="5" stroke-linecap="round" fill="none">
      <path d="M138 286 L182 268 M150 306 L196 288 M164 326 L212 308"/>
    </g>
    <path d="M240 300 q30 6 52 22" ${S(p, 5)}/>
    <path d="M64 340 L326 322" ${S(p, 4)}/>
  </g>`
}

// --- bags -------------------------------------------------------------------

function handbag(p) {
  return `
  <g>
    <path d="M148 190 q0 -74 52 -74 q52 0 52 74" ${S(p, 12)}/>
    <path d="M92 186 L308 186 L288 384 q-88 18 -176 0 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M92 186 L112 384 q44 9 88 9 L200 186 Z" fill="${p.dark}" opacity="0.22"/>
    <rect x="92" y="176" width="216" height="26" rx="9" fill="${p.deep}" stroke="${p.line}" stroke-width="5"/>
    <rect x="176" y="238" width="48" height="34" rx="8" fill="${p.trim}"/>
    <path d="M200 238 L200 272" stroke="${p.accent}" stroke-width="5" stroke-linecap="round"/>
  </g>`
}

function clutch(p) {
  return `
  <g>
    <path d="M78 214 L322 214 L322 342 q-122 20 -244 0 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M78 214 L200 152 L322 214 L200 262 Z"
          fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="200" cy="258" r="14" fill="${p.trim}"/>
    <path d="M96 232 q104 -44 208 0" ${S(p, 4)}/>
    <g fill="${p.accent}">
      <circle cx="140" cy="296" r="7"/><circle cx="180" cy="304" r="7"/>
      <circle cx="220" cy="304" r="7"/><circle cx="260" cy="296" r="7"/>
    </g>
    <path d="M92 216 q-42 44 -6 96" ${S(p, 5)}/>
  </g>`
}

function backpack(p) {
  return `
  <g>
    <path d="M120 158 q0 -46 80 -46 q80 0 80 46" ${S(p, 10)}/>
    <path d="M104 176 q0 -34 96 -34 q96 0 96 34 L296 376 q-96 18 -192 0 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M104 176 L112 376 q44 8 88 9 L200 142 Z" fill="${p.dark}" opacity="0.2"/>
    <path d="M104 216 q96 -22 192 0" ${S(p, 5)}/>
    <rect x="140" y="268" width="120" height="72" rx="12" fill="${p.deep}" stroke="${p.line}" stroke-width="5"/>
    <path d="M140 296 L260 296" ${S(p, 4)}/>
    <circle cx="200" cy="318" r="9" fill="${p.accent}"/>
    <path d="M120 190 q-32 60 -6 132 M280 190 q32 60 6 132" ${S(p, 6)}/>
  </g>`
}

function tote(p) {
  return `
  <g>
    <path d="M144 178 q0 -62 56 -62 q56 0 56 62" ${S(p, 11)}/>
    <path d="M88 180 L312 180 L286 384 q-86 16 -172 0 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M88 180 L114 384 q43 8 86 8 L200 180 Z" fill="${p.dark}" opacity="0.18"/>
    <g stroke="${p.line}" stroke-width="3.5" opacity="0.6">
      <path d="M120 200 L120 380 M160 194 L160 386 M240 194 L240 386 M280 200 L280 380"/>
      <path d="M92 234 L308 234 M96 288 L304 288 M100 342 L300 342"/>
    </g>
    <rect x="160" y="252" width="80" height="52" rx="8" fill="${p.deep}" stroke="${p.line}" stroke-width="5"/>
  </g>`
}

// --- accessories ------------------------------------------------------------

function jhumka(p) {
  const ear = (cx) => `
    <g>
      <path d="M${cx} 128 a26 26 0 1 1 0.1 0" ${S(p, 7)}/>
      <circle cx="${cx}" cy="186" r="12" fill="${p.main}" stroke="${p.line}" stroke-width="4"/>
      <path d="M${cx - 56} 268 q56 -72 112 0 Z" fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M${cx - 56} 268 q56 -20 112 0" ${S(p, 4)}/>
      <g fill="${p.light}" stroke="${p.line}" stroke-width="3">
        <circle cx="${cx - 44}" cy="290" r="10"/>
        <circle cx="${cx - 22}" cy="300" r="10"/>
        <circle cx="${cx}" cy="304" r="10"/>
        <circle cx="${cx + 22}" cy="300" r="10"/>
        <circle cx="${cx + 44}" cy="290" r="10"/>
      </g>
      <circle cx="${cx}" cy="228" r="7" fill="${p.accent}"/>
    </g>`
  return `<g>${ear(110)}${ear(290)}</g>`
}

function stole(p) {
  return `
  <g>
    <path d="M112 92 q42 22 42 78 v170 q0 42 -34 62 q-38 -22 -38 -68 V166 q0 -50 30 -74 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M288 92 q-42 22 -42 78 v170 q0 42 34 62 q38 -22 38 -68 V166 q0 -50 -30 -74 Z"
          fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M154 140 q46 26 92 0 v56 q-46 26 -92 0 Z"
          fill="${p.light}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M110 216 h-2 M154 244 q46 26 92 0" ${S(p, 4)}/>
    <g stroke="${p.accent}" stroke-width="5" stroke-linecap="round">
      <path d="M92 388 v36 M120 398 v36 M280 398 v36 M308 388 v36"/>
    </g>
  </g>`
}

function topi(p) {
  return `
  <g>
    <path d="M74 320 q0 -156 126 -156 q126 0 126 156 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M74 320 q0 -156 126 -156 L200 320 Z" fill="${p.dark}" opacity="0.2"/>
    <path d="M148 320 q0 -84 52 -84 q52 0 52 84 Z"
          fill="${p.deep}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <rect x="66" y="314" width="268" height="40" rx="14" fill="${p.deep}" stroke="${p.line}" stroke-width="5"/>
    <g fill="${p.accent}">
      <circle cx="112" cy="272" r="9"/><circle cx="132" cy="228" r="9"/>
      <circle cx="170" cy="198" r="9"/><circle cx="230" cy="198" r="9"/>
      <circle cx="268" cy="228" r="9"/><circle cx="288" cy="272" r="9"/>
    </g>
    <g fill="${p.light}">
      <circle cx="122" cy="334" r="8"/><circle cx="200" cy="334" r="8"/><circle cx="278" cy="334" r="8"/>
    </g>
  </g>`
}

function wallet(p) {
  return `
  <g>
    <path d="M74 196 L200 168 L326 196 L326 344 L200 372 L74 344 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M74 196 L200 168 L200 372 L74 344 Z" fill="${p.dark}" opacity="0.24"/>
    <path d="M200 168 L200 372" ${S(p, 5)}/>
    <rect x="102" y="230" width="76" height="48" rx="7" fill="${p.light}" stroke="${p.line}" stroke-width="4"/>
    <rect x="222" y="230" width="76" height="48" rx="7" fill="${p.light}" stroke="${p.line}" stroke-width="4"/>
    <path d="M102 300 L178 300 M222 300 L298 300" ${S(p, 4)}/>
    <rect x="176" y="252" width="48" height="34" rx="7" fill="${p.trim}"/>
    <path d="M200 252 L200 286" stroke="${p.accent}" stroke-width="4" stroke-linecap="round"/>
  </g>`
}

function shawl(p) {
  return `
  <g>
    <path d="M84 118 q116 -46 232 0 l-24 226 q-92 32 -184 0 Z"
          fill="${p.main}" stroke="${p.line}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M84 118 q58 -23 116 -28 L200 350 q-46 -1 -92 -6 Z" fill="${p.dark}" opacity="0.2"/>
    <path d="M96 196 q104 -34 208 0 M92 268 q108 -34 216 0" ${S(p, 4)}/>
    <g stroke="${p.accent}" stroke-width="5" stroke-linecap="round">
      <path d="M104 350 v40 M144 360 v40 M184 364 v40 M224 364 v40 M264 360 v40 M296 350 v40"/>
    </g>
  </g>`
}

// --- registry ---------------------------------------------------------------

const BY_SUBCATEGORY = {
  kurta: (p) => kurta(p, { long: true }),
  'shalwar-kameez': shalwarKameez,
  waistcoat,
  shirts: shirt,
  shawl,
  'lawn-suit': lawnSuit,
  kurti,
  abaya,
  dupatta,
  'boys-kurta': (p) => kurta(p, { long: false }),
  'boys-shalwar-kameez': shalwarKameez,
  'girls-frock': girlsFrock,
  'kids-casual': tracksuit,
  'peshawari-chappal': peshawari,
  khussa,
  sandals: sandal,
  sneakers: sneaker,
  handbag,
  clutch,
  backpack,
  tote,
  jewellery: jhumka,
  stole,
  cap: topi,
  wallet,
}

const BY_CATEGORY = {
  men: (p) => kurta(p, { long: true }),
  women: kurti,
  kids: girlsFrock,
  shoes: khussa,
  bags: handbag,
  accessories: stole,
}

/** Draws the illustration for a product, falling back to its category. */
export function illustrationFor({ subcategory, category, colorName }) {
  const draw = BY_SUBCATEGORY[subcategory] ?? BY_CATEGORY[category] ?? kurti
  return draw(palette(colorFor(colorName)))
}

export { BY_SUBCATEGORY, BY_CATEGORY }
