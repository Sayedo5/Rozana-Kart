/**
 * Independent browser/API integration QA on a parent-provided LOCAL test server.
 * Never bootstraps, seeds, migrates, resets credentials or reads .env.
 * Creates labelled QA records via APIs/UI and leaves the QA product as a draft.
 * Usage: node components/admin/verify-admin-live.mjs URL [ignored-local-owner-json]
 */
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { randomBytes } from 'node:crypto'
import puppeteer from 'puppeteer-core'

const base = process.argv[2]
assert.ok(base, 'Use the parent-provided local server URL')
assert.ok(
  ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname),
  'Live QA is restricted to a local test server',
)
const origin = new URL(base).origin
const operationsOnly = process.argv.includes('--operations-only')
const owner = JSON.parse(await readFile(process.argv[3] ?? '.app-data/local-owner.json', 'utf8'))
assert.ok(
  typeof owner.email === 'string' && typeof owner.password === 'string',
  'Existing parent-created local owner credentials required',
)
const evidence = path.join(os.tmpdir(), 'rozana-admin-live-qa')
await mkdir(evidence, { recursive: true })
const stamp = Date.now().toString(36)
const runtimeErrors = [],
  apiFailures = [],
  checks = [],
  mutations = []
const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
let page
let qaProductId
let oldSettings
let customerPage
let restored = false
let stage = 'owner sign-in'

async function api(target, url, body) {
  return target.evaluate(
    async (endpoint, payload) => {
      const response = await fetch(endpoint, {
        credentials: 'same-origin',
        cache: 'no-store',
        ...(payload
          ? {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            }
          : {}),
      })
      return { status: response.status, data: await response.json() }
    },
    url,
    body ?? null,
  )
}
async function click(text) {
  const found = await page.evaluate((value) => {
    const button = Array.from(document.querySelectorAll('button')).find(
      (element) =>
        element.textContent.trim() === value &&
        element.getClientRects().length &&
        !element.closest('[hidden]') &&
        !element.disabled,
    )
    button?.click()
    return !!button
  }, text)
  assert.ok(found, `Enabled control: ${text}`)
}
async function fill(selector, value) {
  await page.focus(selector)
  await page.keyboard.down('Control')
  await page.keyboard.press('a')
  await page.keyboard.up('Control')
  await page.keyboard.press('Backspace')
  await page.type(selector, value)
  await page.keyboard.press('Tab')
}
async function section(value) {
  stage = `section ${value}`
  await page.goto(`${origin}/admin?section=${value}`, { waitUntil: 'networkidle0', timeout: 60000 })
  await page.waitForSelector('[aria-label="Admin sections"]')
  await page.waitForFunction(
    () => !document.querySelector('[role="status"]')?.textContent.includes('Loading store data'),
  )
  assert.equal(
    await page.evaluate(() => document.body.innerText.includes('We couldn’t load this section')),
    false,
    `Section ${value} loads from backend`,
  )
}
async function mutation(action, trigger) {
  stage = `mutation ${action}`
  const pending = page.waitForResponse(
    (response) => {
      const request = response.request()
      return (
        new URL(response.url()).pathname === '/api/admin' &&
        request.method() === 'POST' &&
        JSON.parse(request.postData() ?? '{}').action === action
      )
    },
    { timeout: 20000 },
  )
  pending.catch(() => undefined)
  await trigger()
  const response = await pending
  const data = await response.json()
  assert.equal(response.status(), 200, `${action}: ${data.error ?? 'successful response'}`)
  mutations.push({ action, status: response.status() })
  checks.push({ name: action, pass: true })
  await new Promise((resolve) => setTimeout(resolve, 250))
  return data
}
async function closed() {
  await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 0)
}
async function close() {
  await page.keyboard.press('Escape')
  await closed()
}
async function overflow(name) {
  const measure = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
    dialogs: Array.from(document.querySelectorAll('dialog[open]')).map((dialog) => ({
      width: dialog.clientWidth,
      scroll: dialog.scrollWidth,
    })),
  }))
  assert.ok(measure.scroll <= measure.width + 1, `${name}: no page overflow`)
  assert.ok(
    measure.dialogs.every((dialog) => dialog.scroll <= dialog.width + 1),
    `${name}: no dialog overflow`,
  )
  checks.push({ name, ...measure, pass: true })
}
async function login(target, credentials) {
  await target.goto(`${origin}/account/login?next=/admin`, { waitUntil: 'networkidle0' })
  await target.type('[name="email"]', credentials.email)
  await target.type('[name="password"]', credentials.password)
  const pending = target.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/auth/login' &&
      response.request().method() === 'POST',
  )
  pending.catch(() => undefined)
  await target.evaluate(() =>
    document.querySelector('[name="password"]').closest('form').requestSubmit(),
  )
  const response = await pending
  const result = await response.json()
  assert.equal(
    response.status(),
    200,
    `Owner login succeeds: ${typeof result.error === 'string' ? result.error : 'HTTP response'}`,
  )
  await target.waitForSelector('[aria-label="Admin sections"]', { timeout: 30000 })
}
async function status(value) {
  await page.waitForFunction(
    (expected) =>
      Array.from(document.querySelectorAll('dialog[open] [class*="badge"]')).some(
        (badge) => badge.textContent.trim().toLowerCase() === expected,
      ),
    {},
    value,
  )
}
async function privateScreenshot(filename, productList = false) {
  const redaction = await page.addStyleTag({
    content: `${productList ? '' : 'table tbody,'} [class*="identityText"], [class*="detailBlock"] { visibility: hidden !important; } input, textarea { color: transparent !important; text-shadow: none !important; }`,
  })
  await redaction.evaluate((style) => {
    style.id = 'admin-qa-redaction'
  })
  try {
    await page.screenshot({ path: path.join(evidence, filename), fullPage: true })
  } finally {
    await page.evaluate(() => document.getElementById('admin-qa-redaction')?.remove())
  }
}

try {
  page = await browser.newPage()
  page.on('pageerror', (error) => runtimeErrors.push(String(error)))
  page.on('response', (response) => {
    if (
      new URL(response.url()).pathname.startsWith('/api/') &&
      response.status() >= 400 &&
      !(new URL(response.url()).pathname === '/api/integrations/rates' && response.status() === 502)
    )
      apiFailures.push({ path: new URL(response.url()).pathname, status: response.status() })
  })
  await page.setViewport({ width: 1440, height: 1000 })
  await login(page, owner)
  console.log(
    operationsOnly
      ? 'Owner browser sign-in passed; checking operations.'
      : 'Owner browser sign-in passed; checking all sections at three viewport sizes.',
  )
  const products = await api(page, '/api/admin?section=products')
  assert.equal(products.status, 200)
  const realPhoto = products.data.products
    .flatMap((product) => product.images)
    .find((url) => /\.(?:jpe?g|png|webp)(?:\?|$)/i.test(url))
  assert.ok(realPhoto, 'The seed contains a real product photo path')
  oldSettings = (await api(page, '/api/admin?section=settings')).data.settings
  if (!operationsOnly) {
    for (const width of [1440, 834, 390]) {
      await page.setViewport({ width, height: width === 390 ? 844 : 1000 })
      for (const name of [
        'overview',
        'products',
        'orders',
        'customers',
        'coupons',
        'returns',
        'audit',
        'settings',
      ]) {
        await section(name)
        await overflow(`${name}-${width}`)
        if (name === 'overview' || name === 'products' || (width === 390 && name === 'settings'))
          await privateScreenshot(`${name}-${width}.png`, name === 'products')
      }
      if (width < 950) {
        await page.click('[aria-label="Open admin navigation"]')
        await overflow(`drawer-${width}`)
        await page.keyboard.press('Escape')
        assert.equal(
          await page.$eval(
            '[aria-label="Open admin navigation"]',
            (button) => document.activeElement === button,
          ),
          true,
          'Drawer restores focus',
        )
      }
    }
    await page.setViewport({ width: 1440, height: 1000 })
    console.log('Responsive sections passed; exercising inventory mutations.')
    await section('products')
    await click('Add product')
    await page.setViewport({ width: 390, height: 844 })
    await overflow('Product editor phone')
    assert.equal(
      await page.evaluate(() =>
        document.querySelector('dialog[open]').contains(document.activeElement),
      ),
      true,
      'Product editor captures keyboard focus',
    )
    await page.setViewport({ width: 1440, height: 1000 })
    for (const [name, value] of Object.entries({
      name: `Admin UI QA ${stamp}`,
      slug: `admin-ui-qa-${stamp}`,
      subcategory: 'qa',
      material: 'Cotton',
      sellingPrice: '2200',
      description: 'A labelled local QA product created through the admin interface.',
      images: realPhoto,
      sizes: 'S, M',
      colors: 'Navy, Ivory',
      stock: '4',
    }))
      await fill(`dialog [name="${name}"]`, value)
    const created = await mutation('createProduct', () => click('Create draft'))
    qaProductId = created.product.id
    assert.equal(created.product.status, 'draft')
    assert.equal(created.product.variants.length, 4)
    await closed()
    await page.click(`[aria-label="Edit Admin UI QA ${stamp}"]`)
    assert.equal(
      await page.$eval('dialog [name="images"]', (field) => field.readOnly),
      false,
      'Owner can edit existing product image paths',
    )
    await fill('[name="sellingPrice"]', '2300')
    await mutation('updateProduct', () => click('Save draft changes'))
    await closed()
    await page.click(`[aria-label="Publish Admin UI QA ${stamp}"]`)
    await mutation('publishProduct', () => click('Publish product'))
    await closed()
    await page.click(`[aria-label="Edit Admin UI QA ${stamp}"]`)
    await fill('[name="sellingPrice"]', '2400')
    await click('Review live changes')
    assert.ok(await page.$('[aria-label^="Product change review"]'))
    await mutation('updateProduct', () => click('Confirm live update'))
    await closed()
    await page.click(`[aria-label="Adjust stock for Admin UI QA ${stamp}"]`)
    await fill('dialog input[type="number"]', '2')
    await fill('[name="reason"]', 'Local UI QA stock receipt')
    const adjusted = await mutation('adjustStock', () => click('Save adjustment'))
    assert.equal(adjusted.variant.stock, 6)
    await closed()
    const product = (await api(page, '/api/admin?section=products')).data.products.find(
      (item) => item.id === qaProductId,
    )
    assert.equal(product.sellingPrice, 2400)
    assert.equal(product.stockTotal, 18)
    if (!oldSettings.bankInstructions.trim()) {
      await section('settings')
      await fill(
        '[name="bankInstructions"]',
        'LOCAL QA ONLY: manually record transfer reference. No real bank account or gateway.',
      )
      await mutation('settingsUpdate', () => click('Save settings'))
    }
    const customerContext = await browser.createBrowserContext()
    console.log('Inventory persisted; checking customer role denial and order workflows.')
    customerPage = await customerContext.newPage()
    await customerPage.goto(`${origin}/account/login`, { waitUntil: 'networkidle0' })
    const registered = await api(customerPage, '/api/auth/register', {
      name: `Admin QA Customer ${stamp}`,
      email: `admin-qa-${stamp}@example.test`,
      password: randomBytes(18).toString('base64url'),
    })
    assert.equal(registered.status, 201)
    await customerPage.goto(`${origin}/admin`, { waitUntil: 'networkidle0' })
    await customerPage.waitForFunction(() =>
      document.body.innerText.includes('This workspace is for store admins'),
    )
    assert.equal(await customerPage.$('[aria-label="Admin sections"]'), null)
    checks.push({ name: 'Customer role denied', pass: true })
    const customer = {
      name: `Admin QA Customer ${stamp}`,
      phone: '03001234567',
      city: 'Lahore',
      address: 'Local QA delivery address',
    }
    const body = {
      items: [
        {
          productId: qaProductId,
          size: product.variants[0].size,
          color: product.variants[0].color,
          quantity: 1,
        },
      ],
      customer,
      idempotencyKey: `adminqa-bank-${stamp}`,
      paymentMethod: 'bank_transfer',
    }
    const orderResponse = await api(customerPage, '/api/orders', body)
    assert.equal(orderResponse.status, 201)
    const order = orderResponse.data.order
    await section('orders')
    await page.click(`[aria-label="View order ${order.id}"]`)
    await page.setViewport({ width: 390, height: 844 })
    await overflow('Order detail phone')
    await page.setViewport({ width: 1440, height: 1000 })
    await click('Review status update')
    await mutation('orderStatus', () => click('Update status'))
    await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 1)
    await status('packed')
    await fill('[name="tracking"]', `QA-${stamp}`)
    assert.equal(
      await page.$eval('dialog form button', (button) => button.disabled),
      true,
      'Unpaid bank transfer cannot ship',
    )
    await fill('dialog input:not([name])', `QA-PAY-${stamp}`)
    await click('Review payment record')
    await mutation('recordPayment', () => click('Record manual payment'))
    await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 1)
    await status('paid')
    await click('Review status update')
    await mutation('orderStatus', () => click('Update status'))
    await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 1)
    await status('shipped')
    await click('Review status update')
    await mutation('orderStatus', () => click('Update status'))
    await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 1)
    await status('delivered')
    await close()
    const delivered = (await api(page, `/api/orders/${order.id}`)).data.order
    assert.equal(delivered.status, 'delivered')
    assert.equal(delivered.paymentStatus, 'paid')
    assert.equal(delivered.tracking, `QA-${stamp}`)
    const request = await api(customerPage, `/api/orders/${order.id}`, {
      action: 'return',
      reason: 'Local admin UI QA return inspection',
    })
    assert.equal(request.status, 200)
    await section('returns')
    const returned = (await api(page, '/api/admin?section=returns')).data.returns.find(
      (item) => item.orderId === order.id,
    )
    await page.click(`[aria-label="Review return ${returned.id}"]`)
    await page.setViewport({ width: 390, height: 844 })
    await overflow('Return detail phone')
    await page.setViewport({ width: 1440, height: 1000 })
    await page.click('dialog input[type="checkbox"]')
    await click('Review decision')
    await mutation('returnDecision', () => click('Approve return'))
    await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 1)
    await status('approved')
    await fill('dialog input:not([type="checkbox"])', `QA-REFUND-${stamp}`)
    await click('Review refund record')
    await mutation('refundManual', () => click('Record manual refund'))
    await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 1)
    await status('refunded')
    await close()
    const refunds = (await api(page, '/api/admin?section=returns')).data.returns.find(
      (item) => item.id === returned.id,
    )
    assert.equal(refunds.status, 'refunded')
    assert.equal(refunds.restocked, true)
    assert.equal(refunds.refundAmount, delivered.total)
    const cod = await api(customerPage, '/api/orders', {
      ...body,
      idempotencyKey: `adminqa-cod-${stamp}`,
      paymentMethod: 'cod',
    })
    assert.equal(cod.status, 201)
    await section('orders')
    await page.click(`[aria-label="View order ${cod.data.order.id}"]`)
    await page.select('dialog select', 'cancelled')
    await click('Review status update')
    await mutation('orderStatus', () => click('Cancel order'))
    await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 1)
    await close()
    assert.equal(
      (await api(page, '/api/admin?section=products')).data.products.find(
        (item) => item.id === qaProductId,
      ).stockTotal,
      18,
      'Return and cancellation restore stock once',
    )
  }
  await section('coupons')
  console.log(
    operationsOnly
      ? 'Checking coupons/settings/downloads.'
      : 'Order, return, refund and inventory reconciliation passed; checking coupons/settings/downloads.',
  )
  await click('Add coupon')
  await page.setViewport({ width: 390, height: 844 })
  await overflow('Coupon editor phone')
  await page.setViewport({ width: 1440, height: 1000 })
  await fill('dialog [name="code"]', `QA_${stamp.toUpperCase()}`)
  await fill('dialog [name="value"]', '10')
  const coupon = await mutation('createCoupon', () => click('Create coupon'))
  await closed()
  await page.click(`[aria-label="Edit coupon ${coupon.coupon.code}"]`)
  await fill('dialog [name="value"]', '15')
  await mutation('updateCoupon', () => click('Save coupon'))
  await closed()
  await page.click(`[aria-label="Deactivate coupon ${coupon.coupon.code}"]`)
  await mutation('deleteCoupon', () => click('Deactivate coupon'))
  await closed()
  await section('settings')
  await fill('[name="storeName"]', `${oldSettings.storeName} QA`)
  await mutation('settingsUpdate', () => click('Save settings'))
  assert.equal(
    (await api(page, '/api/admin?section=settings')).data.settings.storeName,
    `${oldSettings.storeName} QA`,
  )
  await fill('[name="storeName"]', oldSettings.storeName)
  await fill('[name="bankInstructions"]', oldSettings.bankInstructions)
  await mutation('settingsUpdate', () => click('Save settings'))
  const rates = await api(page, '/api/integrations/rates')
  assert.ok([200, 502].includes(rates.status))
  assert.ok(await page.$('a[href="https://www.exchangerate-api.com"]'))
  checks.push({
    name: 'FX reference attribution and availability',
    status: rates.status,
    pass: true,
  })
  const backupResponse = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/admin/backup',
  )
  await click('Download backup')
  const backup = await backupResponse
  assert.equal(backup.status(), 200)
  // Chrome downloads intentionally expose an empty response body to Puppeteer.
  // Read the same authenticated endpoint independently to validate the exported JSON.
  const snapshotResponse = await api(page, '/api/admin/backup')
  assert.equal(snapshotResponse.status, 200)
  const snapshot = snapshotResponse.data
  assert.equal(snapshot.format, 'rozana-kart-operational-export')
  assert.equal('sessions' in snapshot, false)
  assert.ok(snapshot.users.every((user) => !('password_hash' in user)))
  checks.push({ name: 'Backup download excludes auth secrets', pass: true })
  for (const name of ['products', 'orders', 'customers', 'audit']) {
    await section(name)
    const pending = page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/api/admin/export',
    )
    await click('Export CSV')
    const exported = await pending
    assert.equal(exported.status(), 200)
    assert.ok(exported.headers()['content-type'].includes('text/csv'))
    checks.push({ name: `${name} CSV export`, pass: true })
  }
  if (qaProductId) {
    await section('products')
    await page.click(`[aria-label="Move to draft Admin UI QA ${stamp}"]`)
    await mutation('draftProduct', () => click('Move to draft'))
    await closed()
  }
  restored = true
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await section('overview')
  await overflow('Reduced motion')
  await page.click('[aria-label="Sign out"]')
  await page.waitForFunction(() => location.pathname === '/account/login')
  await page.goto(`${origin}/admin`, { waitUntil: 'networkidle0' })
  await page.waitForFunction(() => location.pathname === '/account/login')
  assert.equal(new URL(page.url()).searchParams.get('next'), '/admin')
  checks.push({ name: 'Sign out and anonymous redirect', pass: true })
  assert.deepEqual(runtimeErrors, [], 'No browser runtime errors')
  assert.deepEqual(apiFailures, [], 'No unexpected failed API calls')
  await writeFile(
    path.join(evidence, 'report.json'),
    JSON.stringify(
      {
        mode: 'Real local API and browser; manual payments are QA records only',
        scope: operationsOnly ? 'Operations only' : 'Full admin integration',
        base: origin,
        qaProductId,
        checks,
        mutations,
        runtimeErrors,
        apiFailures,
      },
      null,
      2,
    ),
  )
  console.log(
    JSON.stringify({
      status: 'PASS',
      mode: 'real local API',
      checks: checks.length,
      mutations: mutations.length,
      qaProductId,
      evidence,
    }),
  )
} catch (error) {
  if (page) await privateScreenshot('failure.png').catch(() => undefined)
  await writeFile(
    path.join(evidence, 'failure.json'),
    JSON.stringify(
      { stage, error: String(error), checks, mutations, runtimeErrors, apiFailures, qaProductId },
      null,
      2,
    ),
  )
  throw error
} finally {
  // Restore only the temporary QA edits; no direct SQL, bootstrap, or real payment action.
  if (!restored && page && qaProductId)
    await api(page, '/api/admin', { action: 'draftProduct', id: qaProductId }).catch(
      () => undefined,
    )
  if (!restored && page && oldSettings)
    await api(page, '/api/admin', { action: 'settingsUpdate', settings: oldSettings }).catch(
      () => undefined,
    )
  await browser.close()
}
