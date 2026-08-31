/**
 * Screenshots the storefront at the three breakpoints in the brief.
 * Usage: node scripts/shots.mjs <outDir> [baseUrl]
 */
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'

const OUT = process.argv[2]
const BASE = process.argv[3] ?? 'http://localhost:3210'
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const VIEWPORTS = {
  mobile: { width: 390, height: 844, isMobile: true, deviceScaleFactor: 2 },
  tablet: { width: 834, height: 1112, deviceScaleFactor: 1 },
  desktop: { width: 1440, height: 950, deviceScaleFactor: 1 },
}

const PAGES = (
  process.env.SHOT_PAGES ??
  'home:/,category:/women,product:/product/classic-cotton-kurta-navy,cart:/cart,checkout:/checkout,search:/search?q=kurta'
)
  .split(',')
  .map((entry) => {
    const i = entry.indexOf(':')
    return { name: entry.slice(0, i), url: entry.slice(i + 1) }
  })

const SIZES = (process.env.SHOT_SIZES ?? 'mobile,tablet,desktop').split(',')
const FULL = process.env.SHOT_FULL === '1'

fs.mkdirSync(OUT, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'],
})

const errors = []

for (const size of SIZES) {
  const page = await browser.newPage()
  await page.setViewport(VIEWPORTS[size])
  page.on('pageerror', (e) => errors.push(`[${size}] pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[${size}] console: ${m.text()}`)
  })

  for (const target of PAGES) {
    await page.goto(BASE + target.url, { waitUntil: 'networkidle0', timeout: 45000 })
    // Let fonts settle so text doesn't shift mid-capture.
    await page.evaluate(() => document.fonts?.ready)
    await new Promise((r) => setTimeout(r, 250))
    await page.screenshot({
      path: path.join(OUT, `${target.name}-${size}.png`),
      fullPage: FULL,
    })
  }
  await page.close()
}

await browser.close()

if (errors.length) {
  console.log('--- browser errors ---')
  console.log([...new Set(errors)].join('\n'))
} else {
  console.log('no console or page errors')
}
console.log(`screenshots written to ${OUT}`)
