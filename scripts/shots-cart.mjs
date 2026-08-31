/**
 * Walks a real add-to-cart -> cart -> checkout -> confirmation flow and
 * screenshots each step, so the populated states get looked at too.
 * Usage: node scripts/shots-cart.mjs <outDir> [baseUrl]
 */
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'

const OUT = process.argv[2]
const BASE = process.argv[3] ?? 'http://localhost:3210'
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const VIEWPORTS = {
  mobile: { width: 390, height: 844, isMobile: true, deviceScaleFactor: 2 },
  desktop: { width: 1440, height: 950, deviceScaleFactor: 1 },
}

fs.mkdirSync(OUT, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'],
})

const errors = []
const shot = (page, name) => page.screenshot({ path: path.join(OUT, `${name}.png`) })

for (const [size, viewport] of Object.entries(VIEWPORTS)) {
  const page = await browser.newPage()
  await page.setViewport(viewport)
  page.on('pageerror', (e) => errors.push(`[${size}] pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[${size}] console: ${m.text()}`)
  })

  // Each pass starts from an empty cart, so the quantities in the shots are honest.
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  // 1. Product page -> pick a size/colour -> add to cart (toast should appear).
  await page.goto(`${BASE}/product/handmade-peshawari-chappal-tan`, { waitUntil: 'networkidle0' })
  await page.evaluate(() => document.fonts?.ready)
  const buttons = await page.$$('button')
  for (const button of buttons) {
    const label = await button.evaluate((el) => el.textContent?.trim())
    if (label === '42') {
      await button.click()
      break
    }
  }
  await page.evaluate(() => {
    const add = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Add to Cart'),
    )
    add?.click()
  })
  await new Promise((r) => setTimeout(r, 500))
  await shot(page, `toast-${size}`)

  // A second line item, so the cart isn't a single row.
  await page.goto(`${BASE}/product/embroidered-kurti-ivory`, { waitUntil: 'networkidle0' })
  await page.evaluate(() => {
    const add = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Add to Cart'),
    )
    add?.click()
  })
  await new Promise((r) => setTimeout(r, 400))

  // 2. Cart
  await page.goto(`${BASE}/cart`, { waitUntil: 'networkidle0' })
  await page.evaluate(() => document.fonts?.ready)
  await new Promise((r) => setTimeout(r, 300))
  await shot(page, `cart-full-${size}`)

  // 3. Checkout — submit empty first to capture inline validation.
  await page.goto(`${BASE}/checkout`, { waitUntil: 'networkidle0' })
  await page.evaluate(() => document.fonts?.ready)
  await new Promise((r) => setTimeout(r, 300))
  await shot(page, `checkout-full-${size}`)

  await page.evaluate(() => {
    const submit = [...document.querySelectorAll('button[type="submit"]')].pop()
    submit?.click()
  })
  await new Promise((r) => setTimeout(r, 400))
  await shot(page, `checkout-errors-${size}`)

  // 4. Fill it properly and place the order.
  await page.type('#field-name', 'Ahmed Raza')
  await page.type('#field-phone', '03001234567')
  await page.select('#field-city', 'Lahore')
  await page.type('#field-address', 'House 42, Street 7, Gulberg III, near Main Market')
  await new Promise((r) => setTimeout(r, 200))
  await shot(page, `checkout-filled-${size}`)

  await page.evaluate(() => {
    const submit = [...document.querySelectorAll('button[type="submit"]')].pop()
    submit?.click()
  })
  await page.waitForFunction(() => location.pathname.startsWith('/order-confirmation'), {
    timeout: 15000,
  })
  await new Promise((r) => setTimeout(r, 700))
  await shot(page, `confirmation-${size}`)

  console.log(`${size}: ended at ${page.url()}`)
  await page.close()
}

await browser.close()

if (errors.length) {
  console.log('--- browser errors ---')
  console.log([...new Set(errors)].join('\n'))
} else {
  console.log('no console or page errors')
}
