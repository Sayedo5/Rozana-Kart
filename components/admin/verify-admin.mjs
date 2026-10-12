/**
 * UI and contract wiring checks against explicit API fixtures, not database proof.
 * Run: node --import tsx components/admin/verify-admin.mjs http://127.0.0.1:3013
 * Saves screenshots/report to the system temp directory; never seeds a store DB.
 */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import puppeteer from 'puppeteer-core'
import { products as seed } from '../../lib/mock-data/products.ts'

const base = process.argv[2] ?? 'http://127.0.0.1:3013'
const evidence = path.join(os.tmpdir(), 'rozana-admin-ui-qa')
await mkdir(evidence, { recursive: true })
const now = new Date().toISOString()
const admin = { id: 'qa-admin', name: 'Store Owner', email: 'owner@example.test', role: 'admin' }
const customer = {
  id: 'qa-customer',
  name: 'Test Customer',
  email: 'customer@example.test',
  role: 'customer',
  createdAt: now,
  orderCount: 3,
  totalSpent: 6400,
}
const product = {
  ...seed[0],
  variants: seed[0].sizes.flatMap((size, index) =>
    seed[0].colors.map((color) => ({ id: `variant-${index}-${color}`, size, color, stock: 12 })),
  ),
  stockTotal: seed[0].sizes.length * seed[0].colors.length * 12,
}
const order = {
  id: 'QA-ORDER-001',
  userId: customer.id,
  items: [
    {
      id: 'qa-item',
      productId: product.id,
      variantId: product.variants[0].id,
      slug: product.slug,
      name: product.name,
      image: product.images[0],
      size: product.sizes[0],
      color: product.colors[0],
      quantity: 1,
      unitPrice: product.sellingPrice,
      lineTotal: product.sellingPrice,
    },
  ],
  customer: {
    name: customer.name,
    phone: '03001234567',
    city: 'Lahore',
    address: 'QA address for UI verification',
  },
  subtotal: product.sellingPrice,
  discount: 0,
  deliveryFee: 199,
  total: product.sellingPrice + 199,
  currency: 'PKR',
  coupon: null,
  status: 'packed',
  paymentMethod: 'bank_transfer',
  paymentStatus: 'pending',
  tracking: null,
  placedAt: now,
  updatedAt: now,
  estimatedDelivery: { from: now, to: now },
}
const returnedOrder = { ...order, id: 'QA-ORDER-002', status: 'delivered', paymentStatus: 'paid' }
const coupon = {
  id: 'qa-coupon',
  code: 'WELCOME10',
  type: 'percent',
  value: 10,
  minSubtotal: 1000,
  maxDiscount: 500,
  usageLimit: 100,
  perUserLimit: 1,
  usedCount: 3,
  active: true,
  startsAt: null,
  expiresAt: null,
  createdAt: now,
}
const returned = {
  id: 'qa-return',
  orderId: returnedOrder.id,
  userId: customer.id,
  reason: 'Size did not fit. Fixture for testing review flow.',
  status: 'requested',
  restocked: false,
  refundAmount: 0,
  decisionNote: null,
  createdAt: now,
  updatedAt: now,
}
const fixtures = {
  overview: {
    overview: {
      orderCount: 2,
      revenue: returnedOrder.total,
      customerCount: 1,
      productCount: 1,
      pendingOrders: 1,
      pendingReturns: 1,
      lowStockVariants: 0,
      recentOrders: [order, returnedOrder],
    },
  },
  products: { products: [product] },
  orders: { orders: [order, returnedOrder] },
  customers: { customers: [customer] },
  coupons: { coupons: [coupon] },
  returns: { returns: [returned] },
  audit: {
    audit: [
      {
        id: 'qa-event',
        actorId: admin.id,
        action: 'product.updated',
        entityType: 'product',
        entityId: product.id,
        details: { slug: product.slug },
        createdAt: now,
      },
    ],
  },
  settings: {
    settings: {
      storeName: 'Rozana Kart',
      supportEmail: 'support@example.test',
      bankInstructions: 'Manual transfer reference instructions for UI verification.',
    },
  },
}
const mutations = []
const downloads = []
let currentUser = admin
let failSection = null
let failMutation = false
let failRates = false
const runtimeErrors = []
const results = []
const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})

async function setup(page) {
  page.on('pageerror', (error) => runtimeErrors.push(String(error)))
  await page.setRequestInterception(true)
  page.on('request', async (request) => {
    if (request.isInterceptResolutionHandled()) return
    const url = new URL(request.url())
    if (url.origin !== new URL(base).origin || !url.pathname.startsWith('/api/')) {
      await request.continue()
      return
    }
    const respond = (body, status = 200, headers = {}) =>
      request.respond({
        status,
        contentType: 'application/json',
        body: JSON.stringify(body),
        headers,
      })
    if (url.pathname === '/api/auth/me') {
      await respond({ user: currentUser })
      return
    }
    if (url.pathname === '/api/auth/logout') {
      await respond({ ok: true })
      return
    }
    if (url.pathname === '/api/integrations/rates') {
      await respond(
        failRates
          ? { error: 'Rate provider unavailable (QA fixture)' }
          : {
              base: 'USD',
              quote: 'PKR',
              rate: 280.5,
              updatedAt: now,
              fetchedAt: now,
              cached: true,
              attribution: 'Rates By Exchange Rate API',
              source: 'https://www.exchangerate-api.com',
            },
        failRates ? 502 : 200,
      )
      return
    }
    if (url.pathname === '/api/admin/export' || url.pathname === '/api/admin/backup') {
      downloads.push(url.pathname + url.search)
      await respond({ operational: 'QA fixture' }, 200, {
        'Content-Disposition': 'attachment; filename="qa-export.json"',
      })
      return
    }
    if (url.pathname === '/api/admin' && request.method() === 'GET') {
      const section = url.searchParams.get('section')
      await respond(
        failSection === section
          ? { error: 'Section temporarily unavailable (QA fixture)' }
          : fixtures[section],
        failSection === section ? 503 : 200,
      )
      return
    }
    if (url.pathname === '/api/admin' && request.method() === 'POST') {
      const payload = JSON.parse(request.postData() ?? '{}')
      mutations.push(payload)
      if (failMutation) {
        await respond({ error: 'Stock conflict (QA fixture)' }, 409)
        return
      }
      switch (payload.action) {
        case 'createProduct': {
          const created = {
            ...product,
            ...payload.product,
            id: 'qa-new-product',
            stockTotal: payload.product.variants.reduce((sum, variant) => sum + variant.stock, 0),
            variants: payload.product.variants.map((variant, index) => ({
              ...variant,
              id: `qa-new-${index}`,
            })),
          }
          fixtures.products.products.push(created)
          await respond({ product: created })
          break
        }
        case 'updateProduct':
          Object.assign(
            fixtures.products.products.find((item) => item.id === payload.id),
            payload.product,
          )
          await respond({ product })
          break
        case 'publishProduct':
        case 'draftProduct': {
          const target = fixtures.products.products.find((item) => item.id === payload.id)
          target.status = payload.action === 'publishProduct' ? 'active' : 'draft'
          await respond({ product: target })
          break
        }
        case 'adjustStock':
          product.variants.find((variant) => variant.id === payload.variantId).stock +=
            payload.delta
          await respond({
            variant: product.variants.find((variant) => variant.id === payload.variantId),
          })
          break
        case 'recordPayment':
          fixtures.orders.orders.find((item) => item.id === payload.id).paymentStatus = 'paid'
          await respond({ order })
          break
        case 'orderStatus':
          Object.assign(
            fixtures.orders.orders.find((item) => item.id === payload.id),
            { status: payload.status, tracking: payload.tracking ?? null },
          )
          await respond({ order })
          break
        case 'createCoupon':
          fixtures.coupons.coupons.push({
            ...coupon,
            ...payload.coupon,
            id: 'qa-new-coupon',
            usedCount: 0,
          })
          await respond({ coupon })
          break
        case 'updateCoupon':
          Object.assign(
            fixtures.coupons.coupons.find((item) => item.id === payload.id),
            payload.coupon,
          )
          await respond({ coupon })
          break
        case 'deleteCoupon':
          fixtures.coupons.coupons.find((item) => item.id === payload.id).active = false
          await respond({ ok: true })
          break
        case 'returnDecision':
          Object.assign(returned, {
            status: payload.decision,
            restocked: payload.restock,
            decisionNote: payload.note,
          })
          await respond({ return: returned })
          break
        case 'refundManual':
          returned.status = 'refunded'
          returned.refundAmount = returnedOrder.total
          returnedOrder.paymentStatus = 'refunded'
          await respond({ return: returned })
          break
        case 'settingsUpdate':
          fixtures.settings.settings = payload.settings
          await respond({ settings: payload.settings })
          break
        default:
          await respond({ error: 'Unknown QA action' }, 400)
      }
      return
    }
    await respond({ error: 'Unknown QA endpoint' }, 404)
  })
}
async function clickText(page, text, selector = 'button') {
  const clicked = await page.evaluate(
    (value, query) => {
      const elements = Array.from(document.querySelectorAll(query))
      const button = elements.find(
        (element) =>
          element.textContent.trim() === value &&
          element.getClientRects().length > 0 &&
          !element.closest('[hidden]') &&
          !element.disabled,
      )
      button?.click()
      return !!button
    },
    text,
    selector,
  )
  assert.ok(clicked, `Visible enabled control: ${text}`)
}
async function waitText(page, text) {
  await page.waitForFunction(
    (value) => document.body.innerText.includes(value),
    { timeout: 20000 },
    text,
  )
}
async function openSection(page, section) {
  await page.goto(`${base}/admin${section === 'overview' ? '' : `?section=${section}`}`, {
    waitUntil: 'networkidle0',
    timeout: 60000,
  })
  await page.waitForSelector('[aria-label="Admin sections"]', { timeout: 30000 })
  await page.waitForFunction(
    () => !document.querySelector('[role="status"]')?.textContent.includes('Loading store data'),
    { timeout: 20000 },
  )
}
async function noOverflow(page, name) {
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
    dialog: Array.from(document.querySelectorAll('dialog[open]')).map((dialog) => ({
      width: dialog.clientWidth,
      scroll: dialog.scrollWidth,
    })),
  }))
  assert.ok(
    dimensions.scroll <= dimensions.width + 1,
    `${name}: page overflow ${JSON.stringify(dimensions)}`,
  )
  for (const dialog of dimensions.dialog)
    assert.ok(dialog.scroll <= dialog.width + 1, `${name}: dialog overflow`)
  results.push({ name, ...dimensions, pass: true })
}
async function fill(page, selector, value) {
  await page.waitForSelector(selector)
  await page.$eval(
    selector,
    (element, text) => {
      element.value = text
      element.dispatchEvent(new Event('input', { bubbles: true }))
      element.dispatchEvent(new Event('change', { bubbles: true }))
    },
    value,
  )
}
async function fillControlled(page, selector, value) {
  await page.focus(selector)
  await page.keyboard.down('Control')
  await page.keyboard.press('a')
  await page.keyboard.up('Control')
  await page.keyboard.press('Backspace')
  await page.type(selector, value)
  await page.keyboard.press('Tab')
}
async function closeDialog(page) {
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 0)
}
async function waitMutation(page, action, start = 0) {
  const deadline = Date.now() + 10000
  while (!mutations.slice(start).some((item) => item.action === action) && Date.now() < deadline)
    await new Promise((resolve) => setTimeout(resolve, 50))
  const result = mutations.slice(start).find((item) => item.action === action)
  if (!result)
    console.log(
      JSON.stringify(
        await page.evaluate(() => ({
          alerts: Array.from(document.querySelectorAll('[role="alert"]')).map(
            (element) => element.textContent,
          ),
          invalidFields: Array.from(
            document.querySelectorAll('dialog input, dialog textarea, dialog select'),
          )
            .filter((element) => !element.validity.valid)
            .map((element) => ({
              name: element.name,
              value: element.value,
              message: element.validationMessage,
            })),
        })),
      ),
    )
  assert.ok(result, `Connected POST action ${action}`)
  await new Promise((resolve) => setTimeout(resolve, 300))
  results.push({ action, payload: result, pass: true })
  return result
}

try {
  const page = await browser.newPage()
  await setup(page)
  for (const width of process.argv.includes('--flows-only') ? [] : [1440, 834, 390]) {
    await page.setViewport({ width, height: width === 390 ? 844 : 1000 })
    for (const section of Object.keys(fixtures)) {
      await openSection(page, section)
      await noOverflow(page, `${section}-${width}`)
      if (
        section === 'overview' ||
        section === 'products' ||
        (width === 390 && section === 'settings')
      )
        await page.screenshot({
          path: path.join(evidence, `${section}-${width}.png`),
          fullPage: true,
        })
    }
    await openSection(page, 'products')
    await clickText(page, 'Add product')
    await noOverflow(page, `product-editor-${width}`)
    await closeDialog(page)
    if (width < 950) {
      await page.click('[aria-label="Open admin navigation"]')
      await noOverflow(page, `drawer-${width}`)
      await page.screenshot({ path: path.join(evidence, `drawer-${width}.png`), fullPage: true })
      await page.keyboard.press('Escape')
      assert.equal(
        await page.$eval(
          '[aria-label="Open admin navigation"]',
          (element) => element === document.activeElement,
        ),
        true,
        'Drawer restores focus',
      )
    }
    if (width === 390) {
      for (const [section, action] of [
        ['orders', 'View'],
        ['coupons', 'Add coupon'],
        ['returns', 'View'],
      ]) {
        await openSection(page, section)
        await clickText(page, action)
        await noOverflow(page, `${section}-dialog-phone`)
        await closeDialog(page)
      }
    }
  }
  await page.setViewport({ width: 1440, height: 1000 })
  await openSection(page, 'products')
  await clickText(page, 'Edit')
  await fill(page, 'input[name="sellingPrice"]', '2550')
  await clickText(page, 'Review live changes')
  assert.ok(
    await page.$('dialog[open] [aria-label^="Product change review"]'),
    'Live edits require before/after review',
  )
  await clickText(page, 'Confirm live update')
  const updated = await waitMutation(page, 'updateProduct')
  assert.equal(updated.product.sellingPrice, 2550)
  assert.equal('variants' in updated.product, false, 'Editing metadata preserves stock')
  await page.waitForFunction(() => !document.querySelector('dialog[open]'))
  await clickText(page, 'Draft')
  await clickText(page, 'Move to draft')
  await waitMutation(page, 'draftProduct')
  await waitText(page, 'Publish')
  await clickText(page, 'Publish')
  await clickText(page, 'Publish product')
  await waitMutation(page, 'publishProduct')
  await page.waitForFunction(() => !document.querySelector('dialog[open]'))
  await clickText(page, 'Stock')
  await fillControlled(page, 'dialog input[type="number"]', '-999')
  assert.equal(
    await page.$eval(
      'dialog button[type="submit"], dialog form button:last-child',
      (button) => button.disabled,
    ),
    true,
  )
  await fillControlled(page, 'dialog input[type="number"]', '5')
  await fill(page, 'textarea[name="reason"]', 'QA stock delivery')
  failMutation = true
  const start = mutations.length
  await clickText(page, 'Save adjustment')
  await waitMutation(page, 'adjustStock', start)
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll('dialog[open] [role="alert"]')).some((element) =>
      element.textContent.includes('Stock conflict'),
    ),
  )
  failMutation = false
  await clickText(page, 'Save adjustment')
  await waitText(page, 'Variant stock updated.')
  await page.waitForFunction(() => !document.querySelector('dialog[open]'))
  await clickText(page, 'Add product')
  for (const [name, value] of Object.entries({
    name: 'QA product draft',
    slug: 'qa-product-draft',
    subcategory: 'qa',
    material: 'Cotton',
    sellingPrice: '1500',
    description: 'A contract fixture for testing product creation.',
    images: '/brand/rozana-mark.svg',
    sizes: 'S, M',
    colors: 'Navy',
    stock: '3',
  }))
    await fill(page, `dialog [name="${name}"]`, value)
  await clickText(page, 'Create draft')
  const created = await waitMutation(page, 'createProduct')
  assert.equal(created.product.status, 'draft')
  assert.equal(created.product.variants.length, 2)
  await openSection(page, 'orders')
  await page.click(`[aria-label="View order ${order.id}"]`)
  await noOverflow(page, 'order-detail-desktop')
  assert.equal(
    await page.$eval('dialog form button', (button) => button.disabled),
    true,
    'Unpaid bank transfers cannot ship',
  )
  await fillControlled(page, 'dialog input:not([name])', 'QA-BANK-REF-01')
  await clickText(page, 'Review payment record')
  await clickText(page, 'Record manual payment')
  await waitMutation(page, 'recordPayment')
  await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 1)
  await fill(page, '[name="tracking"]', 'QA-TRACK-001')
  await clickText(page, 'Review status update')
  await clickText(page, 'Update status')
  const shipped = await waitMutation(page, 'orderStatus')
  assert.equal(shipped.status, 'shipped')
  assert.equal(shipped.tracking, 'QA-TRACK-001')
  await closeDialog(page)
  await openSection(page, 'coupons')
  await clickText(page, 'Add coupon')
  await fill(page, '[name="code"]', 'QA25')
  await fill(page, '[name="value"]', '25')
  await clickText(page, 'Create coupon')
  await waitMutation(page, 'createCoupon')
  await page.waitForFunction(() => !document.querySelector('dialog[open]'))
  await page.click('[aria-label="Deactivate coupon WELCOME10"]')
  await clickText(page, 'Deactivate coupon')
  await waitMutation(page, 'deleteCoupon')
  await openSection(page, 'returns')
  await clickText(page, 'View')
  await clickText(page, 'Review decision')
  await clickText(page, 'Approve return')
  await waitMutation(page, 'returnDecision')
  await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 1)
  await waitText(page, 'Completed refund reference')
  await fillControlled(page, 'dialog input', 'QA-REFUND-01')
  await clickText(page, 'Review refund record')
  await clickText(page, 'Record manual refund')
  await waitMutation(page, 'refundManual')
  await closeDialog(page)
  await openSection(page, 'settings')
  assert.equal(
    await page.$eval('a[href="https://www.exchangerate-api.com"]', (element) =>
      element.textContent.trim(),
    ),
    'Rates By Exchange Rate API',
  )
  await fill(page, '[name="storeName"]', 'Rozana QA store')
  await clickText(page, 'Save settings')
  await waitMutation(page, 'settingsUpdate')
  await clickText(page, 'Download backup')
  await openSection(page, 'orders')
  await clickText(page, 'Export CSV')
  await waitText(page, 'CSV downloaded.')
  assert.ok(downloads.includes('/api/admin/backup'))
  assert.ok(downloads.includes('/api/admin/export?type=orders'))
  failRates = true
  await openSection(page, 'settings')
  await waitText(page, 'Rate provider unavailable (QA fixture)')
  await noOverflow(page, 'rates-error')
  failRates = false
  failSection = 'products'
  await openSection(page, 'products')
  await waitText(page, 'We couldn’t load this section')
  failSection = null
  await clickText(page, 'Try again')
  await waitText(page, product.name)
  currentUser = { ...customer, role: 'customer' }
  await page.goto(base + '/admin', { waitUntil: 'networkidle0' })
  await waitText(page, 'This workspace is for store admins')
  assert.equal(await page.$('[aria-label="Admin sections"]'), null)
  currentUser = null
  await page.goto(base + '/admin', { waitUntil: 'networkidle0' })
  await page.waitForFunction(() => location.pathname === '/account/login')
  assert.equal(new URL(page.url()).searchParams.get('next'), '/admin')
  currentUser = admin
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await openSection(page, 'overview')
  await noOverflow(page, 'reduced-motion')
  assert.deepEqual(runtimeErrors, [], 'No browser runtime errors')
  await writeFile(
    path.join(evidence, 'report.json'),
    JSON.stringify(
      {
        mode: 'API fixtures; no database or live payment proof',
        results,
        mutations,
        downloads,
        runtimeErrors,
      },
      null,
      2,
    ),
  )
  console.log(
    JSON.stringify({
      status: 'PASS',
      mode: 'API fixtures',
      checks: results.length,
      mutations: mutations.length,
      downloads,
      evidence,
    }),
  )
} catch (error) {
  await writeFile(
    path.join(evidence, 'failure.json'),
    JSON.stringify({ error: String(error), results, mutations, runtimeErrors }, null, 2),
  )
  throw error
} finally {
  await browser.close()
}
