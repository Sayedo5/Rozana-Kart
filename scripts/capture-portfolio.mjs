import puppeteer from 'puppeteer-core'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
const root = 'D:/Project/Mypersonal-portfolio/public/projects/fullstack-2026/rozana-kart'
const base = 'http://127.0.0.1:5341', manifest = []
await mkdir(root, { recursive: true })
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
let stage = 'start'
try {
  const page = await browser.newPage()
  async function capture(screen, route, width, height, source) {
    stage = screen
    await page.setViewport({ width, height, deviceScaleFactor: 1 })
    await page.goto(base + route, { waitUntil: 'networkidle0' })
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].filter(image => {
        const box = image.getBoundingClientRect()
        return box.top < innerHeight && box.bottom > 0
      }).map(image => image.decode().catch(() => {})))
    })
    const valid = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.images].every(image => {
      const box = image.getBoundingClientRect()
      return box.top >= innerHeight || box.bottom <= 0 || (image.complete && image.naturalWidth > 0)
    }))
    if (!valid) throw new Error('Overflow or unloaded visible image')
    await page.screenshot({ path: root + '/' + screen + '.png' })
    manifest.push({ file: 'fullstack-2026/rozana-kart/' + screen + '.png', route, viewport: { width, height }, capturedOn: new Date().toISOString(), source: source ?? 'Unaltered browser screenshot of the actual local Rozana Kart application with sample inventory and licensed illustrative real photography.' })
    await writeFile(root + '/capture-manifest.json', JSON.stringify(manifest, null, 2) + '\n')
    console.log('Captured ' + screen)
  }
  await capture('desktop', '/', 1440, 960)
  await capture('tablet', '/search', 768, 1024)
  await capture('phone', '/search', 390, 844)
  await capture('collection', '/women', 1440, 1080)
  await capture('product', '/product/cream-knit-top', 1440, 1120)
  stage = 'owner sign-in'
  const owner = JSON.parse(await readFile('.app-data/local-owner.json', 'utf8'))
  await page.goto(base + '/account/login', { waitUntil: 'networkidle0' })
  await page.locator('input[name=email]').fill(owner.email)
  await page.locator('input[name=password]').fill(owner.password)
  const response = page.waitForResponse(result => result.url().endsWith('/api/auth/login') && result.request().method() === 'POST')
  await page.locator('main form button.btn-primary').click()
  const signedIn = await response
  if (signedIn.status() !== 200) throw new Error('Sign-in HTTP ' + signedIn.status())
  console.log('Owner sign-in HTTP 200')
  await page.waitForFunction(() => !location.pathname.includes('/login'))
  stage = 'admin navigation'
  await capture('admin', '/admin?section=products', 1440, 1120, 'Actual authenticated local product and inventory management screen. Only sample merchandise and generic local development owner identity; no password or customer addresses.')
  await page.waitForFunction(() => document.querySelector('nav[aria-label="Admin sections"] button[aria-current="page"]')?.textContent.includes('Products'))
  await page.select('main select', 'active')
  await page.waitForFunction(() => !document.querySelector('main')?.textContent.includes('Admin UI QA'))
  await page.screenshot({ path: root + '/admin.png' })
  stage = 'exchange-rate API'
  const rates = await page.evaluate(async () => {
    const response = await fetch('/api/integrations/rates'), data = await response.json()
    return { status: response.status, valid: Number.isFinite(data.rate) && data.rate > 0, base: data.base, quote: data.quote, source: data.source, cached: data.cached }
  })
  if (rates.status !== 200 || !rates.valid) throw new Error('Rates HTTP ' + rates.status)
  await writeFile('.browser-evidence/live-api-report.json', JSON.stringify(rates, null, 2))
  console.log(JSON.stringify({ captured: manifest.length, allVisibleImagesLoaded: true, liveRates: rates.status }))
} catch (error) {
  console.error('Capture failed at ' + stage + ': ' + error.message)
  process.exitCode = 1
} finally { await browser.close() }
