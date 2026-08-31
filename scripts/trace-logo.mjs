/**
 * Vectorises the Rozana Kart brand mark out of `Brand icon.png` and writes
 * resolution-independent assets:
 *
 *   public/brand/rozana-mark.svg   – the solo icon
 *   public/brand/rozana-mark-*.png – HD raster exports rendered from the vector
 *   components/brand/mark-path.ts  – path data consumed by <RozanaMark />
 *
 * The source art is only 275x167, so upscaling it would just produce a blurry
 * icon. Instead we unmix each pixel into {background, blue, teal} coverage,
 * smooth those coverage fields, pull sub-pixel iso-contours out of them with
 * marching squares, and fit smooth cubic curves. The result is true vector art
 * that stays crisp at any size.
 *
 * Run with: npm run brand:build
 */
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const SRC = path.join(ROOT, 'Brand icon.png')

// Reference colours measured off the artwork.
const BG = [241, 241, 240]
const BLUE = [26, 79, 148]
const TEAL = [74, 165, 176]

// The solo mark's bounding box in the source image.
const MARK_BOX = { left: 99, top: 85, width: 67, height: 68 }

const UPSCALE = 16
const VIEW = 512

// --- colour unmixing --------------------------------------------------------
// Approximates the least-squares split of a pixel across the three reference
// colours by refining a coarse scan of the simplex. Far more forgiving of
// antialiased edges than a hard threshold.
function unmix(r, g, b) {
  let cb = 0.33
  let ct = 0.33
  let step = 0.125
  let best = { wb: cb, wt: ct, e: Infinity }
  const err = (wb, wt) => {
    const wg = 1 - wb - wt
    const dr = BG[0] * wg + BLUE[0] * wb + TEAL[0] * wt - r
    const dg = BG[1] * wg + BLUE[1] * wb + TEAL[1] * wt - g
    const db = BG[2] * wg + BLUE[2] * wb + TEAL[2] * wt - b
    return dr * dr + dg * dg + db * db
  }
  for (let pass = 0; pass < 7; pass++) {
    best = { wb: cb, wt: ct, e: Infinity }
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        const wb = Math.min(1, Math.max(0, cb + i * step))
        const wt = Math.min(1, Math.max(0, ct + j * step))
        if (wb + wt > 1) continue
        const e = err(wb, wt)
        if (e < best.e) best = { wb, wt, e }
      }
    }
    cb = best.wb
    ct = best.wt
    step /= 2.5
  }
  return [best.wb, best.wt]
}

// --- separable box blur (3 passes ~= Gaussian) ------------------------------
function blur(field, w, h, radius) {
  let src = field
  let dst = new Float32Array(w * h)
  for (let pass = 0; pass < 3; pass++) {
    // horizontal
    for (let y = 0; y < h; y++) {
      const row = y * w
      let sum = 0
      for (let x = -radius; x <= radius; x++) sum += src[row + Math.min(w - 1, Math.max(0, x))]
      for (let x = 0; x < w; x++) {
        dst[row + x] = sum / (radius * 2 + 1)
        const out = src[row + Math.min(w - 1, Math.max(0, x - radius))]
        const inn = src[row + Math.min(w - 1, Math.max(0, x + radius + 1))]
        sum += inn - out
      }
    }
    ;[src, dst] = [dst, src]
    // vertical
    for (let x = 0; x < w; x++) {
      let sum = 0
      for (let y = -radius; y <= radius; y++) sum += src[Math.min(h - 1, Math.max(0, y)) * w + x]
      for (let y = 0; y < h; y++) {
        dst[y * w + x] = sum / (radius * 2 + 1)
        const out = src[Math.min(h - 1, Math.max(0, y - radius)) * w + x]
        const inn = src[Math.min(h - 1, Math.max(0, y + radius + 1)) * w + x]
        sum += inn - out
      }
    }
    ;[src, dst] = [dst, src]
  }
  return src
}

// --- marching squares -------------------------------------------------------
function isoContours(field, W, H, level) {
  const at = (x, y) => field[y * W + x]
  const segs = []
  const ip = (a, b) => (level - a) / (b - a)

  for (let y = 0; y < H - 1; y++) {
    for (let x = 0; x < W - 1; x++) {
      const tl = at(x, y)
      const tr = at(x + 1, y)
      const br = at(x + 1, y + 1)
      const bl = at(x, y + 1)
      let idx = 0
      if (tl >= level) idx |= 8
      if (tr >= level) idx |= 4
      if (br >= level) idx |= 2
      if (bl >= level) idx |= 1
      if (idx === 0 || idx === 15) continue

      const T = () => [x + ip(tl, tr), y]
      const R = () => [x + 1, y + ip(tr, br)]
      const B = () => [x + ip(bl, br), y + 1]
      const L = () => [x, y + ip(tl, bl)]
      const push = (a, b) => segs.push([a, b])
      const center = (tl + tr + br + bl) / 4

      switch (idx) {
        case 1:
          push(L(), B())
          break
        case 2:
          push(B(), R())
          break
        case 3:
          push(L(), R())
          break
        case 4:
          push(T(), R())
          break
        case 5:
          if (center >= level) {
            push(L(), T())
            push(B(), R())
          } else {
            push(L(), B())
            push(T(), R())
          }
          break
        case 6:
          push(T(), B())
          break
        case 7:
          push(L(), T())
          break
        case 8:
          push(T(), L())
          break
        case 9:
          push(T(), B())
          break
        case 10:
          if (center >= level) {
            push(T(), R())
            push(B(), L())
          } else {
            push(T(), L())
            push(B(), R())
          }
          break
        case 11:
          push(T(), R())
          break
        case 12:
          push(L(), R())
          break
        case 13:
          push(B(), R())
          break
        case 14:
          push(L(), B())
          break
      }
    }
  }

  // Undirected stitch: each crossing point is a node, each segment an edge.
  // fill-rule="evenodd" makes winding direction irrelevant downstream.
  const key = (p) => `${p[0].toFixed(4)}|${p[1].toFixed(4)}`
  const adj = new Map()
  segs.forEach((s, i) => {
    for (const [a, b] of [
      [s[0], s[1]],
      [s[1], s[0]],
    ]) {
      const k = key(a)
      if (!adj.has(k)) adj.set(k, [])
      adj.get(k).push({ i, to: b })
    }
  })
  const used = new Uint8Array(segs.length)
  const loops = []
  for (let start = 0; start < segs.length; start++) {
    if (used[start]) continue
    used[start] = 1
    const loop = [segs[start][0], segs[start][1]]
    let cur = segs[start][1]
    for (;;) {
      const nexts = adj.get(key(cur))
      const nxt = nexts && nexts.find((e) => !used[e.i])
      if (!nxt) break
      used[nxt.i] = 1
      cur = nxt.to
      loop.push(cur)
    }
    if (loop.length > 2 && key(loop[0]) === key(loop[loop.length - 1])) loop.pop()
    if (loop.length > 12) loops.push(loop)
  }
  return loops
}

// --- simplify + smooth ------------------------------------------------------
function rdp(pts, eps) {
  if (pts.length < 3) return pts
  const d2 = (p, a, b) => {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const len = dx * dx + dy * dy
    if (len === 0) return (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2
    let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len
    t = Math.max(0, Math.min(1, t))
    return (p[0] - (a[0] + t * dx)) ** 2 + (p[1] - (a[1] + t * dy)) ** 2
  }
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [i, j] = stack.pop()
    let maxD = -1
    let maxI = -1
    for (let k = i + 1; k < j; k++) {
      const d = d2(pts[k], pts[i], pts[j])
      if (d > maxD) {
        maxD = d
        maxI = k
      }
    }
    if (maxD > eps * eps) {
      keep[maxI] = 1
      stack.push([i, maxI], [maxI, j])
    }
  }
  return pts.filter((_, i) => keep[i])
}

function area(pts) {
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % pts.length]
    a += p[0] * q[1] - q[0] * p[1]
  }
  return Math.abs(a) / 2
}

function toPath(pts, scale, ox, oy, tension = 1 / 6) {
  const n = pts.length
  const f = (v) => Math.round(v * 100) / 100
  const P = (i) => pts[((i % n) + n) % n]
  const X = (p) => f((p[0] - ox) * scale)
  const Y = (p) => f((p[1] - oy) * scale)
  let d = `M${X(P(0))} ${Y(P(0))}`
  for (let i = 0; i < n; i++) {
    const p0 = P(i - 1)
    const p1 = P(i)
    const p2 = P(i + 1)
    const p3 = P(i + 2)
    const c1 = [p1[0] + (p2[0] - p0[0]) * tension, p1[1] + (p2[1] - p0[1]) * tension]
    const c2 = [p2[0] - (p3[0] - p1[0]) * tension, p2[1] - (p3[1] - p1[1]) * tension]
    d += `C${X(c1)} ${Y(c1)} ${X(c2)} ${Y(c2)} ${X(p2)} ${Y(p2)}`
  }
  return `${d}Z`
}

// --- build ------------------------------------------------------------------
const PAD = 3
const w = Math.round((MARK_BOX.width + PAD * 2) * UPSCALE)
const h = Math.round((MARK_BOX.height + PAD * 2) * UPSCALE)

const { data } = await sharp(SRC)
  .extract({
    left: MARK_BOX.left - PAD,
    top: MARK_BOX.top - PAD,
    width: MARK_BOX.width + PAD * 2,
    height: MARK_BOX.height + PAD * 2,
  })
  .resize(w, h, { kernel: 'lanczos3' })
  .raw()
  .toBuffer({ resolveWithObject: true })

let blueField = new Float32Array(w * h)
let tealField = new Float32Array(w * h)
const cache = new Map()
for (let i = 0; i < w * h; i++) {
  const r = data[i * 3]
  const g = data[i * 3 + 1]
  const b = data[i * 3 + 2]
  const k = (r >> 1) * 16384 + (g >> 1) * 128 + (b >> 1)
  let v = cache.get(k)
  if (!v) {
    v = unmix(r, g, b)
    cache.set(k, v)
  }
  blueField[i] = v[0]
  tealField[i] = v[1]
}

const radius = Math.max(1, Math.round(UPSCALE * (Number(process.env.BR) || 0.75)))
blueField = blur(blueField, w, h, radius)
tealField = blur(tealField, w, h, radius)

const EPS = UPSCALE * (Number(process.env.EPS) || 0.33)
const traceLayer = (field, level, minArea) =>
  isoContours(field, w, h, level)
    .map((l) => rdp(l, EPS))
    .filter((l) => l.length > 6 && area(l) > minArea * UPSCALE * UPSCALE)

const blueLoops = traceLayer(blueField, 0.5, 1.5)
// Traced slightly into the blue so the shared border never shows a hairline
// gap once the blue layer is painted on top.
const tealLoops = traceLayer(tealField, 0.38, 1.5)

const all = [...blueLoops, ...tealLoops]
let minX = Infinity
let minY = Infinity
let maxX = -Infinity
let maxY = -Infinity
for (const l of all) {
  for (const p of l) {
    if (p[0] < minX) minX = p[0]
    if (p[0] > maxX) maxX = p[0]
    if (p[1] < minY) minY = p[1]
    if (p[1] > maxY) maxY = p[1]
  }
}
const spanX = maxX - minX
const spanY = maxY - minY
const span = Math.max(spanX, spanY)
const scale = VIEW / span
// Centre the art inside a square viewBox so <RozanaMark> can be sized with a
// single `size` prop and still sit optically centred in circular containers.
const ox = minX - (span - spanX) / 2
const oy = minY - (span - spanY) / 2

const render = (loops) =>
  loops
    .sort((a, b) => area(b) - area(a))
    .map((l) => toPath(l, scale, ox, oy))
    .join('')

const bluePath = render(blueLoops)
const tealPath = render(tealLoops)

const svg = (blueCol, tealCol) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW} ${VIEW}" width="${VIEW}" height="${VIEW}">` +
  `<path fill="${tealCol}" fill-rule="evenodd" d="${tealPath}"/>` +
  `<path fill="${blueCol}" fill-rule="evenodd" d="${bluePath}"/></svg>`

const BRAND_BLUE = '#16307A'
const BRAND_TEAL = '#3AB0A2'

const brandDir = path.join(ROOT, 'public', 'brand')
fs.mkdirSync(brandDir, { recursive: true })
fs.writeFileSync(path.join(brandDir, 'rozana-mark.svg'), svg(BRAND_BLUE, BRAND_TEAL))
fs.writeFileSync(path.join(brandDir, 'rozana-mark-white.svg'), svg('#FFFFFF', BRAND_TEAL))

const tsDir = path.join(ROOT, 'components', 'brand')
fs.mkdirSync(tsDir, { recursive: true })
fs.writeFileSync(
  path.join(tsDir, 'mark-path.ts'),
  `// GENERATED by scripts/trace-logo.mjs from "Brand icon.png" -- do not edit by hand.\n` +
    `// Run \`npm run brand:build\` to regenerate.\n` +
    `export const MARK_VIEWBOX = ${VIEW}\n\n` +
    `export const MARK_ACCENT_PATH =\n  '${tealPath}'\n\n` +
    `export const MARK_BODY_PATH =\n  '${bluePath}'\n`,
)

// HD raster exports rendered straight from the vector.
const sizes = [32, 64, 180, 192, 512, 1024]
for (const s of sizes) {
  await sharp(Buffer.from(svg(BRAND_BLUE, BRAND_TEAL)), { density: 1200 })
    .resize(s, s)
    .png({ compressionLevel: 9 })
    .toFile(path.join(brandDir, `rozana-mark-${s}.png`))
}

// favicon.ico — a single 48px PNG wrapped in an ICO container. Every current
// browser reads PNG-in-ICO, and browsers request /favicon.ico whether or not
// the document declares one.
const icoPng = await sharp(Buffer.from(svg(BRAND_BLUE, BRAND_TEAL)), { density: 1200 })
  .resize(48, 48)
  .png({ compressionLevel: 9 })
  .toBuffer()

const icoHeader = Buffer.alloc(22)
icoHeader.writeUInt16LE(0, 0) // reserved
icoHeader.writeUInt16LE(1, 2) // type: icon
icoHeader.writeUInt16LE(1, 4) // image count
icoHeader.writeUInt8(48, 6) // width
icoHeader.writeUInt8(48, 7) // height
icoHeader.writeUInt8(0, 8) // palette size
icoHeader.writeUInt8(0, 9) // reserved
icoHeader.writeUInt16LE(1, 10) // colour planes
icoHeader.writeUInt16LE(32, 12) // bits per pixel
icoHeader.writeUInt32LE(icoPng.length, 14)
icoHeader.writeUInt32LE(22, 18) // offset to image data
fs.writeFileSync(path.join(ROOT, 'app', 'favicon.ico'), Buffer.concat([icoHeader, icoPng]))

console.log(`blue loops: ${blueLoops.length}, teal loops: ${tealLoops.length}`)
console.log(`path size: ${((bluePath.length + tealPath.length) / 1024) | 0}KB`)
console.log(
  `wrote public/brand/ (svg + ${sizes.length} png sizes) and components/brand/mark-path.ts`,
)
