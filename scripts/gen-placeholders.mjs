/**
 * Generates the product and category artwork referenced by lib/mock-data.
 *
 * Phase 1 has no photography, and inventing external image URLs would just
 * produce dead links. Instead every product gets a flat vector illustration of
 * the actual garment — a kurta looks like a kurta, a khussa like a khussa —
 * drawn in the colourway it is sold in.
 *
 *   public/products/<slug>-<n>.svg   one per catalogue image
 *   public/categories/<slug>.svg     wide banner for each category page
 *   public/categories/<slug>-tile.svg square tile for the home page grid
 *
 * Run with: npm run brand:placeholders
 */
import fs from 'node:fs'
import path from 'node:path'

import { BY_SUBCATEGORY, colorFor, illustrationFor, palette, tint } from './lib/illustrations.mjs'

const ROOT = path.resolve(import.meta.dirname, '..')
const PRODUCT_DIR = path.join(ROOT, 'public', 'products')
const CATEGORY_DIR = path.join(ROOT, 'public', 'categories')

// Background tints per category, kept muted so a grid still reads as one shop.
const BACKDROP = {
  men: ['#E7ECF6', '#DDE5F3', '#EEF1F8'],
  women: ['#F7E7EC', '#F2DEE6', '#FAEFF1'],
  kids: ['#E9F2E3', '#F6EFD9', '#E2F0EC'],
  shoes: ['#F3E9DB', '#EADCC7', '#F7F0E6'],
  bags: ['#E8EDE2', '#DEE6D6', '#F1F3EC'],
  accessories: ['#F5EDDD', '#EFE4CD', '#F9F3E9'],
}

const escapeXml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const W = 800
const H = 1000

function productPanel({ name, category, subcategory, variant, colorName }) {
  const tints = BACKDROP[category] ?? BACKDROP.men
  const bg = tints[variant % tints.length]
  const bg2 = tints[(variant + 1) % tints.length]
  const art = illustrationFor({ subcategory, category, colorName })
  // A soft disc behind the garment lifts pale colourways off a pale backdrop.
  const disc = tint(colorFor(colorName), 0.82)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeXml(name)} in ${escapeXml(colorName)} — illustration">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="${bg}"/>
      <stop offset="1" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="${W / 2}" cy="500" r="372" fill="${disc}" opacity="0.5"/>
  <g transform="translate(56 87) scale(1.72)">
    ${art}
  </g>
</svg>
`
}

// --- category artwork -------------------------------------------------------

/** Three representative product types per category, drawn side by side. */
const CATEGORY_CAST = {
  men: [
    ['kurta', 'Navy'],
    ['waistcoat', 'Maroon'],
    ['shalwar-kameez', 'Beige'],
  ],
  women: [
    ['lawn-suit', 'Rose'],
    ['kurti', 'Ivory'],
    ['abaya', 'Black'],
  ],
  kids: [
    ['girls-frock', 'Lemon'],
    ['boys-kurta', 'Sky'],
    ['kids-casual', 'Charcoal'],
  ],
  shoes: [
    ['peshawari-chappal', 'Tan'],
    ['khussa', 'Maroon'],
    ['sneakers', 'White'],
  ],
  bags: [
    ['handbag', 'Tan'],
    ['backpack', 'Olive'],
    ['clutch', 'Gold'],
  ],
  accessories: [
    ['jewellery', 'Gold'],
    ['stole', 'Charcoal'],
    ['cap', 'Ivory'],
  ],
}

function castArt(cast, index) {
  const [subcategory, colorName] = cast[index]
  const draw = BY_SUBCATEGORY[subcategory]
  return draw ? draw(palette(colorFor(colorName))) : ''
}

function categoryBanner(slug, name) {
  const cast = CATEGORY_CAST[slug] ?? CATEGORY_CAST.men
  const tints = BACKDROP[slug] ?? BACKDROP.men
  // 16:5, matching the aspect the category header reserves, with the art kept
  // clear of the edges so nothing gets cropped at any breakpoint.
  const BW = 1600
  const BH = 500
  const K = 0.86
  const figure = (index, cx, scale) =>
    `<g transform="translate(${cx - 200 * scale} ${(BH - 480 * scale) / 2 - 6}) scale(${scale})">${castArt(cast, index)}</g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BW} ${BH}" width="${BW}" height="${BH}" role="img" aria-label="${escapeXml(name)} collection illustration">
  <defs>
    <linearGradient id="cbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${tints[0]}"/>
      <stop offset="1" stop-color="${tints[2]}"/>
    </linearGradient>
  </defs>
  <rect width="${BW}" height="${BH}" fill="url(#cbg)"/>
  <circle cx="400" cy="250" r="205" fill="#FFFFFF" opacity="0.42"/>
  <circle cx="800" cy="240" r="222" fill="#FFFFFF" opacity="0.34"/>
  <circle cx="1200" cy="250" r="205" fill="#FFFFFF" opacity="0.42"/>
  ${figure(0, 400, K)}
  ${figure(1, 800, K * 1.06)}
  ${figure(2, 1200, K)}
</svg>
`
}

function categoryTile(slug, name) {
  const cast = CATEGORY_CAST[slug] ?? CATEGORY_CAST.men
  const tints = BACKDROP[slug] ?? BACKDROP.men
  const T = 600

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${T} ${T}" width="${T}" height="${T}" role="img" aria-label="${escapeXml(name)} illustration">
  <defs>
    <linearGradient id="tbg" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="${tints[0]}"/>
      <stop offset="1" stop-color="${tints[1]}"/>
    </linearGradient>
  </defs>
  <rect width="${T}" height="${T}" fill="url(#tbg)"/>
  <circle cx="300" cy="286" r="218" fill="#FFFFFF" opacity="0.45"/>
  <g transform="translate(114 36) scale(0.93)">${castArt(cast, 1)}</g>
</svg>
`
}

// --- read the catalogue -----------------------------------------------------
const source = fs.readFileSync(path.join(ROOT, 'lib', 'mock-data', 'products.ts'), 'utf8')
const blocks = source.split(/\n {4}id: '/).slice(1)

fs.mkdirSync(PRODUCT_DIR, { recursive: true })
fs.mkdirSync(CATEGORY_DIR, { recursive: true })

let written = 0
for (const block of blocks) {
  const field = (key) => block.match(new RegExp(`\\n {4}${key}: '(.+?)',\\n`))?.[1]
  const name = field('name')
  const category = field('category')
  const subcategory = field('subcategory')
  const colors = block.match(/\n {4}colors: \[(.+?)\],\n/)?.[1]
  const images = block.match(/\n {4}images: \[([\s\S]+?)\],\n/)?.[1]
  if (!name || !category || !images) continue

  const files = [...images.matchAll(/'([^']+)'/g)].map((m) => m[1])
  const colorNames = colors ? [...colors.matchAll(/'([^']+)'/g)].map((m) => m[1]) : []

  files.forEach((file, i) => {
    fs.writeFileSync(
      path.join(PRODUCT_DIR, path.basename(file)),
      productPanel({
        name,
        category,
        subcategory: subcategory ?? '',
        variant: i,
        // Each gallery image shows the next colourway the product comes in.
        colorName: colorNames[i % Math.max(1, colorNames.length)] ?? 'One Size',
      }),
    )
    written += 1
  })
}

// --- categories -------------------------------------------------------------
const categorySource = fs.readFileSync(path.join(ROOT, 'lib', 'mock-data', 'categories.ts'), 'utf8')
const categoryBlocks = categorySource.split(/\n {4}slug: '/).slice(1)

let categoryCount = 0
for (const block of categoryBlocks) {
  const slug = block.match(/^([a-z-]+)'/)?.[1]
  const name = block.match(/\n {4}name: '(.+?)',\n/)?.[1]
  if (!slug || !name) continue
  fs.writeFileSync(path.join(CATEGORY_DIR, `${slug}.svg`), categoryBanner(slug, name))
  fs.writeFileSync(path.join(CATEGORY_DIR, `${slug}-tile.svg`), categoryTile(slug, name))
  categoryCount += 1
}

console.log(`wrote ${written} product illustrations to public/products/`)
console.log(`wrote ${categoryCount} category banners + tiles to public/categories/`)
