/**
 * Fails if any page scrolls horizontally at any of the three breakpoints, and
 * reports which elements are wider than the viewport. Horizontal overflow is
 * the failure mode that eyeballing a screenshot misses most easily.
 *
 * Usage: node scripts/check-responsive.mjs [baseUrl]
 */
import puppeteer from 'puppeteer-core'

const BASE = process.argv[2] ?? 'http://localhost:3000'
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const VIEWPORTS = {
  smallMobile: { width: 320, height: 740, isMobile: true, deviceScaleFactor: 1 },
  mobile: { width: 390, height: 844, isMobile: true, deviceScaleFactor: 2 },
  tablet: { width: 834, height: 1112, deviceScaleFactor: 1 },
  desktop: { width: 1440, height: 950, deviceScaleFactor: 1 },
  largeDesktop: { width: 1920, height: 1080, deviceScaleFactor: 1 },
}

const PAGES = [
  '/',
  '/women',
  '/men?sub=shirts',
  '/product/classic-white-shirt',
  '/product/blue-wrap-dress',
  '/cart',
  '/checkout',
  '/search?q=shirt',
  '/help/delivery',
  '/nope-404',
]

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--hide-scrollbars'],
})

const failures = []

for (const [size, viewport] of Object.entries(VIEWPORTS)) {
  const page = await browser.newPage()
  await page.setViewport(viewport)

  // Seed a cart so /cart and /checkout are checked in their populated state,
  // which is where overflow actually shows up.
  await page.goto(`${BASE}/product/cream-knit-top`, { waitUntil: 'networkidle0' })
  await page.evaluate(() => {
    const add = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Add to Cart'),
    )
    add?.click()
  })
  await new Promise((r) => setTimeout(r, 350))
  await page.goto(`${BASE}/product/navy-commuter-backpack`, { waitUntil: 'networkidle0' })
  await page.evaluate(() => {
    const add = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Add to Cart'),
    )
    add?.click()
  })
  await new Promise((r) => setTimeout(r, 350))

  for (const path of PAGES) {
    await page.goto(BASE + path, { waitUntil: 'networkidle0' })
    await page.evaluate(() => document.fonts?.ready)
    await new Promise((r) => setTimeout(r, 150))

    const result = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth
      const offenders = []
      for (const el of document.querySelectorAll('body *')) {
        const rect = el.getBoundingClientRect()
        if (rect.width === 0) continue
        // Ignore elements that scroll their own content on purpose (rails).
        const style = getComputedStyle(el)
        if (style.overflowX === 'auto' || style.overflowX === 'scroll') continue
        if (rect.right > vw + 1 || rect.left < -1) {
          offenders.push({
            tag: el.tagName.toLowerCase(),
            cls: (el.getAttribute('class') ?? '').slice(0, 70),
            left: Math.round(rect.left),
            right: Math.round(rect.right),
          })
        }
      }
      return {
        vw,
        scrollWidth: document.documentElement.scrollWidth,
        offenders: offenders.slice(0, 5),
      }
    })

    if (result.scrollWidth > result.vw + 1) {
      failures.push({ size, path, ...result })
    }
  }

  await page.close()
}

await browser.close()

if (failures.length === 0) {
  console.log(`PASS — no horizontal overflow in ${PAGES.length * Object.keys(VIEWPORTS).length} route/viewport combinations`)
} else {
  console.log(`FAIL — ${failures.length} page/breakpoint combinations overflow horizontally:\n`)
  for (const f of failures) {
    console.log(`  [${f.size}] ${f.path}  viewport ${f.vw}px, scrollWidth ${f.scrollWidth}px`)
    for (const o of f.offenders) {
      console.log(`      <${o.tag} class="${o.cls}"> spans ${o.left}..${o.right}`)
    }
  }
  process.exitCode = 1
}
