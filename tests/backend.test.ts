import { describe, it, before, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createDatabase, type Database } from '../lib/server/db'
import { seedCatalogue, listProducts, findProduct, listProductReviews, listFeaturedReviews } from '../lib/server/catalogue'
import { register, login, logout, sessionUser, hashPassword, issueSession, sha256, rateGuard } from '../lib/server/auth'
import { createOrder, cancelOrder, orderFrom, requestReturn } from '../lib/server/orders'
import { adminMutation, adminData } from '../lib/server/admin'
import { updateAccount, accountFrom } from '../lib/server/account'
import { quoteCheckout } from '../lib/server/pricing'
import { operationalBackup, exportCSV, csvCell, invoiceHTML } from '../lib/server/exports'
import { bootstrapOwner } from '../lib/server/setup'
import { getRates, RATES_SOURCE } from '../lib/server/rates'
import { HttpError } from '../lib/server/errors'
import { POST as orderPOST } from '../app/api/orders/route'
import { GET as orderGET, POST as orderActionPOST } from '../app/api/orders/[id]/route'
import { GET as invoiceGET } from '../app/api/orders/[id]/invoice/route'
import { POST as adminPOST, GET as adminGET } from '../app/api/admin/route'
import { GET as backupGET } from '../app/api/admin/backup/route'
import { GET as ratesGET } from '../app/api/integrations/rates/route'
import { GET as accountGET, POST as accountPOST } from '../app/api/account/route'
import { POST as quotePOST } from '../app/api/checkout/quote/route'
import { GET as meGET } from '../app/api/auth/me/route'
import { POST as loginPOST } from '../app/api/auth/login/route'
import { POST as logoutPOST } from '../app/api/auth/logout/route'
import { POST as registerPOST } from '../app/api/auth/register/route'
import { GET as productGET } from '../app/api/products/route'
import { GET as healthGET } from '../app/api/health/route'
import { GET as storeGET } from '../app/api/store/route'
import type { Product as SeedProduct } from '../lib/types'
import type { User, CreateOrderInput, Coupon, Order } from '../lib/commerce/types'

const fixture: SeedProduct = { id:'test-product',slug:'cotton-test-kurta',name:'Cotton Test Kurta',category:'men',subcategory:'kurta',gender:'men',description:'Test catalogue item',material:'Cotton',images:['/products/test.jpg'],sizes:['S','M'],colors:['Navy','White'],sellingPrice:1500,purchasePrice:800,supplierId:'private-supplier',availability:'in_stock',featured:true,trending:false,rating:4.8,reviewCount:99,deliveryEstimateDays:[3,5],status:'active',createdAt:'2026-01-01T00:00:00.000Z' }
const alice: User = { id:'customer-a',name:'Alice',email:'alice@example.com',role:'customer' }
const bob: User = { id:'customer-b',name:'Bob',email:'bob@example.com',role:'customer' }
const admin: User = { id:'admin-test',name:'Owner',email:'owner@example.com',role:'admin' }
const customer = { name:'Alice',phone:'03001234567',city:'Lahore',address:'10 Test Street' }
const item = { productId:fixture.id,size:'S',color:'Navy',quantity:1 }
const input = (extra: Partial<CreateOrderInput> = {}): CreateOrderInput => ({ items:[{...item}],customer:{...customer},paymentMethod:'cod',idempotencyKey:randomUUID(),...extra })
const rejectsStatus = (promise: Promise<unknown>, status: number) => assert.rejects(promise,(e: unknown) => e instanceof HttpError && e.status === status)
const globalDB = globalThis as typeof globalThis & { __rozanaDatabase?: Promise<Database> }
let db: Database, temp: string, filename: string, aliceToken: string, bobToken: string, adminToken: string, commonHash: string
const req = (url: string, body?: unknown, token?: string, origin: string | null = 'http://localhost') => new Request('http://localhost'+url,{ method: body === undefined ? 'GET' : 'POST',headers: { ...(body === undefined ? {} : { 'Content-Type':'application/json' }),...(origin ? { Origin:origin } : {}),...(token ? { Cookie:`rk_session=${token}` } : {}) },...(body === undefined ? {} : { body: JSON.stringify(body) }) })
const stock = async () => Number((await db.rows('SELECT stock FROM variants WHERE product_id=? AND size=? AND color=?',[fixture.id,item.size,item.color]))[0].stock)
async function coupon(overrides: Partial<Coupon> = {}): Promise<Coupon> {
  const c = await adminMutation(db,admin,{ action:'createCoupon',coupon:{ code:'TEN',type:'percent',value:10,minSubtotal:0,perUserLimit:1,active:true,...overrides } })
  assert('coupon' in c); return c.coupon
}
async function delivered(order: Order): Promise<Order> {
  await adminMutation(db,admin,{ action:'orderStatus',id:order.id,status:'packed' })
  await adminMutation(db,admin,{ action:'orderStatus',id:order.id,status:'shipped',tracking:'TRACK-123' })
  const result = await adminMutation(db,admin,{ action:'orderStatus',id:order.id,status:'delivered' })
  assert('order' in result); return result.order
}
async function worker(order: CreateOrderInput, token = aliceToken): Promise<{ status:number; body:{ order?:Order; error?:string } }> {
  return new Promise((resolve,reject) => {
    const payload = Buffer.from(JSON.stringify({ input:order,token })).toString('base64url')
    const child = spawn(process.execPath,['--import','tsx',path.join(process.cwd(),'tests','backend-worker.ts'),payload],{ cwd:process.cwd(),env:{ ...process.env,DB_DRIVER:'sqlite',SQLITE_PATH:filename,NODE_ENV:'test',APP_ORIGIN:'http://localhost' },windowsHide:true,stdio:['ignore','pipe','pipe'] })
    let out='',err=''
    child.stdout.on('data',chunk => { out += chunk }); child.stderr.on('data',chunk => { err += chunk })
    child.on('error',reject)
    const timer = setTimeout(() => { child.kill(); reject(new Error('Worker timed out')) },30000)
    child.on('exit',code => { clearTimeout(timer); if (code !== 0) return reject(new Error(`Worker exited ${code}: ${err}`)); try { resolve(JSON.parse(out.trim())) } catch { reject(new Error(`Invalid worker result: ${out}`)) } })
  })
}

describe('real relational backend',() => {
  before(async () => { commonHash = await hashPassword('Test-password-123'); delete process.env.APP_ORIGIN })
  beforeEach(async () => {
    temp = await mkdtemp(path.join(tmpdir(),'rk-backend-')); filename = path.join(temp,'test.sqlite')
    db = await createDatabase({ driver:'sqlite',filename })
    await seedCatalogue(db,[fixture])
    for (const user of [alice,bob,admin]) await db.execute('INSERT INTO users(id,name,email,password_hash,role,created_at) VALUES (?,?,?,?,?,?)',[user.id,user.name,user.email,commonHash,user.role,new Date().toISOString()])
    aliceToken = await issueSession(db,alice.id); bobToken = await issueSession(db,bob.id); adminToken = await issueSession(db,admin.id)
    globalDB.__rozanaDatabase = Promise.resolve(db)
  })
  afterEach(async () => {
    delete globalDB.__rozanaDatabase
    await db.close()
    assert.equal(path.dirname(path.resolve(temp)),path.resolve(tmpdir()))
    assert(path.basename(temp).startsWith('rk-backend-'))
    await rm(temp,{recursive:true,force:true})
  })

  it('persists relational entities across close/reopen, preserves inventory on reseed and enforces rollback/FKs',async () => {
    assert.equal((await findProduct(db,fixture.id))!.variants.length,4)
    await db.execute('UPDATE variants SET stock=7 WHERE product_id=?',[fixture.id])
    assert.equal(await seedCatalogue(db,[fixture]),0)
    await assert.rejects(db.transaction(async tx => {
      await tx.execute('UPDATE variants SET stock=1 WHERE product_id=?',[fixture.id])
      await tx.execute('INSERT INTO wishlist(user_id,product_id,created_at) VALUES (?,?,?)',['nonexistent',fixture.id,new Date().toISOString()])
    }))
    assert.equal(await stock(),7)
    await db.close(); db = await createDatabase({ driver:'sqlite',filename }); globalDB.__rozanaDatabase = Promise.resolve(db)
    assert.equal(await stock(),7); assert.equal((await listProducts(db)).length,1)
    assert.equal((await sessionUser(db,aliceToken))!.id,alice.id)
    assert.equal((await db.rows('PRAGMA integrity_check'))[0].integrity_check,'ok')
  })

  it('normalizes emails, scrypt hashes passwords, stores SHA-only sessions and expires/revokes them',async () => {
    const result = await register(db,{ name:'New Buyer',email:' New@Example.COM ',password:'Long-test-password' })
    assert.equal(result.user.email,'new@example.com'); assert.equal(result.user.role,'customer')
    const [stored] = await db.rows('SELECT * FROM users WHERE id=?',[result.user.id])
    assert(String(stored.password_hash).startsWith('scrypt$')); assert(!String(stored.password_hash).includes('Long-test-password'))
    assert.equal((await login(db,{email:'NEW@example.com',password:'Long-test-password'})).user.id,result.user.id)
    await rejectsStatus(login(db,{email:'new@example.com',password:'wrong'}),401)
    await rejectsStatus(login(db,{email:"a'--@example.com",password:'wrong'}),401)
    assert.equal((await db.rows('SELECT token_hash FROM sessions WHERE user_id=?',[result.user.id]))[0].token_hash,sha256(result.token))
    assert.equal((await sessionUser(db,result.token))!.id,result.user.id)
    await db.execute('UPDATE sessions SET expires_at=? WHERE token_hash=?',['2000-01-01T00:00:00.000Z',sha256(result.token)])
    assert.equal(await sessionUser(db,result.token),null)
    await logout(db,aliceToken); assert.equal(await sessionUser(db,aliceToken),null)
  })

  it('auth routes return sanitized users, replace cookies, enforce CSRF and reject role injection',async () => {
    assert.deepEqual(await (await meGET(req('/api/auth/me'))).json(),{ user:null })
    assert.equal((await registerPOST(req('/api/auth/register',{name:'Injected',email:'injected@example.com',password:'Strong-password',role:'admin'}))).status,400)
    assert.equal((await loginPOST(req('/api/auth/login',{email:alice.email,password:'Test-password-123'},undefined,null))).status,403)
    const request = new Request('https://shop.example/api/auth/login',{ method:'POST',headers:{Origin:'https://shop.example','Content-Type':'application/json',Cookie:`rk_session=${aliceToken}`},body:JSON.stringify({email:alice.email,password:'Test-password-123'}) })
    const response = await loginPOST(request)
    assert.equal(response.status,200)
    const cookie = response.headers.get('set-cookie')!
    assert(cookie.includes('HttpOnly')); assert(cookie.includes('Secure')); assert(cookie.includes('SameSite=Lax'))
    assert.equal(await sessionUser(db,aliceToken),null)
    assert(!JSON.stringify(await response.json()).includes('password'))
    const newToken = cookie.split(';')[0].slice('rk_session='.length)
    assert.equal((await logoutPOST(req('/api/auth/logout',{},newToken))).status,200)
    assert.equal(await sessionUser(db,newToken),null)
  })

  it('hides acquisition costs/suppliers and seed review claims in public catalogue',async () => {
    const p = (await listProducts(db))[0]
    assert(!('purchasePrice' in p)); assert(!('supplierId' in p)); assert.equal(p.reviewCount,0); assert.equal(p.rating,0)
    assert.equal(p.stockTotal,48)
    assert.equal((await listProducts(db,{},true))[0].purchasePrice,800)
    const response = await productGET(req('/api/products?search=cotton&limit=1'))
    assert.equal(response.status,200); assert(!JSON.stringify(await response.json()).includes('private-supplier'))
    assert.equal((await productGET(req('/api/products?sort=sql-injection'))).status,400)
  })

  it('returns authoritative quotes without stock/coupon reservation and recalculates the same totals for checkout',async () => {
    await coupon({usageLimit:2})
    const basket = {items:[item],coupon:'ten'}
    const quotes = await Promise.all([quoteCheckout(db,alice,basket),quoteCheckout(db,null,basket)])
    assert.deepEqual(quotes[0],{subtotal:1500,discount:150,deliveryFee:199,total:1549,coupon:'TEN'})
    assert.deepEqual(quotes[1],quotes[0]); assert.equal(await stock(),12)
    assert.equal(Number((await db.rows('SELECT used_count FROM coupons'))[0].used_count),0)
    const order = await createOrder(db,alice,input({coupon:'ten'}))
    assert.equal(order.total,quotes[0].total); assert.equal(await stock(),11)
    await rejectsStatus(quoteCheckout(db,alice,basket),409)
    const free = await quoteCheckout(db,bob,{items:[{...item,quantity:2}]})
    assert.equal(free.deliveryFee,0); assert.equal(free.subtotal,3000)
    assert.equal((await quotePOST(req('/api/checkout/quote',{items:[item]}))).status,200)
    assert.equal((await quotePOST(req('/api/checkout/quote',{items:[item]},undefined,'https://evil.example'))).status,403)
  })

  it('rejects price tampering, invalid variants/negative quantities, and rolls back failed multi-item orders',async () => {
    assert.equal((await orderPOST(req('/api/orders',{...input(),total:1},aliceToken))).status,400)
    assert.equal((await orderPOST(req('/api/orders',{...input(),items:[{...item,unitPrice:1}]},aliceToken))).status,400)
    assert.equal((await orderPOST(req('/api/orders',input({items:[{...item,quantity:-1}]}),aliceToken))).status,400)
    await rejectsStatus(createOrder(db,alice,input({items:[item,{...item,size:'INVALID'}]})),400)
    assert.equal(await stock(),12); assert.equal((await db.rows('SELECT * FROM orders')).length,0)
    await db.execute('UPDATE variants SET stock=0 WHERE size=?',['M'])
    await rejectsStatus(createOrder(db,alice,input({items:[item,{...item,size:'M'}]})),409)
    assert.equal(await stock(),12)
    assert.equal((await orderPOST(req('/api/orders',input()))).status,401)
  })

  it('rolls back stock, coupon usage and order rows if persistence fails after reservation',async () => {
    await coupon({usageLimit:1})
    await db.execute("CREATE TRIGGER fail_order_item BEFORE INSERT ON order_items BEGIN SELECT RAISE(ABORT, 'Injected persistence failure'); END")
    await assert.rejects(createOrder(db,alice,input({coupon:'TEN'})))
    assert.equal(await stock(),12)
    assert.equal(Number((await db.rows('SELECT used_count FROM coupons'))[0].used_count),0)
    assert.equal((await db.rows('SELECT * FROM orders')).length,0)
    assert.equal((await db.rows('SELECT * FROM coupon_redemptions')).length,0)
    await db.execute('DROP TRIGGER fail_order_item')
    assert.equal((await createOrder(db,alice,input({coupon:'TEN'}))).discount,150)
  })

  it('validates complete variant matrices and preserves stock on metadata-only admin edits',async () => {
    const product = {slug:'new-product',name:'New item',category:fixture.category,subcategory:fixture.subcategory,gender:fixture.gender,description:fixture.description,material:fixture.material,
      images:fixture.images,sizes:['S'],colors:['Blue'],sellingPrice:2000,featured:false,trending:false,deliveryEstimateDays:[3,5],status:'active',variants:[{size:'S',color:'Blue',stock:2}]}
    await rejectsStatus(adminMutation(db,admin,{action:'createProduct',product:{...product,colors:['Blue','Red']}}),400)
    assert.equal((await db.rows('SELECT * FROM products')).length,1)
    const created = await adminMutation(db,admin,{action:'createProduct',product})
    assert('product' in created)
    const id = created.product.id
    assert.equal(created.product.stockTotal,2)
    const metadata: Omit<typeof product,'variants'> & { variants?: typeof product.variants } = { ...product }
    delete metadata.variants
    const updated = await adminMutation(db,admin,{action:'updateProduct',id,product:{...metadata,sellingPrice:2100}})
    assert('product' in updated); assert.equal(updated.product.stockTotal,2); assert.equal(updated.product.sellingPrice,2100)
    await rejectsStatus(adminMutation(db,admin,{action:'adjustStock',variantId:updated.product.variants[0].id,delta:-3,reason:'Invalid decrement'}),409)
    const adjusted = await adminMutation(db,admin,{action:'adjustStock',variantId:updated.product.variants[0].id,delta:-1,reason:'Stock count corrected'})
    assert('variant' in adjusted); assert.equal(adjusted.variant.stock,1)
  })

  it('idempotent retries consume stock/coupons once, reject changed requests, and scope keys by account',async () => {
    await coupon({perUserLimit:3})
    const original = input({coupon:'TEN',items:[item,{...item}]})
    const first = await createOrder(db,alice,original)
    assert.equal(first.items.length,1); assert.equal(first.items[0].quantity,2)
    const second = await createOrder(db,alice,{...original,items:[{...item,quantity:2}]})
    assert.equal(second.id,first.id); assert.equal(await stock(),10)
    assert.equal(Number((await db.rows('SELECT used_count FROM coupons'))[0].used_count),1)
    await rejectsStatus(createOrder(db,alice,{...original,customer:{...customer,city:'Karachi'}}),409)
    const other = await createOrder(db,bob,original); assert.notEqual(other.id,first.id)
  })

  it('keeps immutable order prices after catalogue updates and draft products cannot be bought',async () => {
    const order = await createOrder(db,alice,input())
    await db.execute('UPDATE products SET selling_price=9000 WHERE id=?',[fixture.id])
    assert.equal((await orderFrom(db,order.id,alice)).items[0].unitPrice,1500)
    assert.equal((await orderFrom(db,order.id,alice)).total,1699)
    await adminMutation(db,admin,{action:'draftProduct',id:fixture.id})
    assert.equal((await listProducts(db)).length,0)
    await rejectsStatus(createOrder(db,alice,input()),400)
    await adminMutation(db,admin,{action:'publishProduct',id:fixture.id})
    assert.equal((await listProducts(db))[0].sellingPrice,9000)
  })

  it('persists stock safety across separate processes handling concurrent HTTP-style requests',async () => {
    await db.execute('UPDATE variants SET stock=2 WHERE product_id=? AND size=? AND color=?',[fixture.id,item.size,item.color])
    const results = await Promise.all(Array.from({length:4},() => worker(input())))
    assert.equal(results.filter(r => r.status === 201).length,2)
    assert.equal(results.filter(r => r.status === 409).length,2)
    assert.equal(await stock(),0)
    assert.equal((await db.rows('SELECT * FROM orders')).length,2)
    assert.equal(Number((await db.rows('SELECT SUM(quantity) AS n FROM order_items'))[0].n),2)
  })

  it('serializes duplicate idempotency keys across separate processes',async () => {
    await coupon({usageLimit:1})
    const order = input({coupon:'TEN'})
    const results = await Promise.all(Array.from({length:3},() => worker(order)))
    assert(results.every(r => r.status === 201))
    assert.equal(new Set(results.map(r => r.body.order!.id)).size,1)
    assert.equal(await stock(),11)
    assert.equal(Number((await db.rows('SELECT used_count FROM coupons'))[0].used_count),1)
  })

  it('enforces global and per-user coupon limits, date windows, minimums and discount caps',async () => {
    const c = await coupon({usageLimit:1,maxDiscount:100})
    const attempts = await Promise.allSettled([createOrder(db,alice,input({coupon:'TEN'})),createOrder(db,bob,input({coupon:'TEN'}))])
    assert.equal(attempts.filter(a => a.status === 'fulfilled').length,1)
    const success = attempts.find(a => a.status === 'fulfilled') as PromiseFulfilledResult<Order>
    assert.equal(success.value.discount,100); assert.equal(await stock(),11)
    await adminMutation(db,admin,{action:'deleteCoupon',id:c.id})
    await rejectsStatus(createOrder(db,bob,input({coupon:'TEN'})),400)
    await coupon({code:'MIN',minSubtotal:2000})
    await rejectsStatus(quoteCheckout(db,alice,{items:[item],coupon:'MIN'}),400)
    await coupon({code:'OLD',expiresAt:'2020-01-01T00:00:00.000Z'})
    await rejectsStatus(quoteCheckout(db,alice,{items:[item],coupon:'OLD'}),400)
    await coupon({code:'LATER',startsAt:'2099-01-01T00:00:00.000Z'})
    await rejectsStatus(quoteCheckout(db,alice,{items:[item],coupon:'LATER'}),400)
  })

  it('isolates account orders/wishlist/addresses, denies customer admin actions and private invoices',async () => {
    const order = await createOrder(db,alice,input())
    await updateAccount(db,alice,{action:'wishlist',productId:fixture.id})
    await updateAccount(db,alice,{action:'address',...customer})
    const a = await accountFrom(db,alice), b = await accountFrom(db,bob)
    assert.equal(a.wishlist.length,1); assert.equal(a.addresses.length,1); assert.equal(a.orders.length,1)
    assert.equal(b.wishlist.length,0); assert.equal(b.addresses.length,0); assert.equal(b.orders.length,0)
    await updateAccount(db,alice,{action:'wishlist',productId:fixture.id}); assert.equal((await accountFrom(db,alice)).wishlist.length,0)
    await rejectsStatus(adminMutation(db,alice,{action:'draftProduct',id:fixture.id}),403)
    assert.equal((await adminPOST(req('/api/admin',{action:'draftProduct',id:fixture.id},aliceToken))).status,403)
    assert.equal((await adminGET(req('/api/admin?section=customers',undefined,aliceToken))).status,403)
    assert.equal((await ratesGET(req('/api/integrations/rates',undefined,aliceToken))).status,403)
    assert.equal((await backupGET(req('/api/admin/backup',undefined,aliceToken))).status,403)
    assert.equal((await accountGET(req('/api/account'))).status,401)
    const params = {params:Promise.resolve({id:order.id})}
    assert.equal((await orderGET(req(`/api/orders/${order.id}`,undefined,bobToken),params)).status,404)
    assert.equal((await invoiceGET(req(`/api/orders/${order.id}/invoice`,undefined,bobToken),params)).status,404)
    assert.equal((await orderActionPOST(req(`/api/orders/${order.id}`,{action:'cancel'},bobToken),params)).status,404)
    assert.equal((await orderGET(req(`/api/orders/${order.id}`,undefined,adminToken),params)).status,200)
  })

  it('allows only valid status transitions and restocks cancellation exactly once before shipping',async () => {
    const order = await createOrder(db,alice,input())
    await rejectsStatus(adminMutation(db,admin,{action:'orderStatus',id:order.id,status:'delivered'}),409)
    await adminMutation(db,admin,{action:'orderStatus',id:order.id,status:'packed'})
    await rejectsStatus(adminMutation(db,admin,{action:'orderStatus',id:order.id,status:'shipped'}),400)
    await cancelOrder(db,alice,order.id); await cancelOrder(db,alice,order.id)
    assert.equal(await stock(),12)
    assert.equal((await db.rows("SELECT * FROM audit WHERE action='order.cancelled'")).length,1)
    await rejectsStatus(adminMutation(db,admin,{action:'orderStatus',id:order.id,status:'confirmed'}),409)
    const shipping = await createOrder(db,alice,input())
    await delivered(shipping)
    await rejectsStatus(cancelOrder(db,alice,shipping.id),409)
    await rejectsStatus(adminMutation(db,admin,{action:'orderStatus',id:shipping.id,status:'packed'}),409)
  })

  it('requires bank payment before shipping and records payment/refund exactly once',async () => {
    await rejectsStatus(createOrder(db,alice,input({paymentMethod:'bank_transfer'})),400)
    await adminMutation(db,admin,{action:'settingsUpdate',settings:{storeName:'Test store',supportEmail:'',bankInstructions:'Test bank details'}})
    const order = await createOrder(db,alice,input({paymentMethod:'bank_transfer'}))
    await adminMutation(db,admin,{action:'orderStatus',id:order.id,status:'packed'})
    await rejectsStatus(adminMutation(db,admin,{action:'orderStatus',id:order.id,status:'shipped',tracking:'BANK-1'}),409)
    await adminMutation(db,admin,{action:'recordPayment',id:order.id,reference:'Received bank transfer'})
    await rejectsStatus(adminMutation(db,admin,{action:'recordPayment',id:order.id,reference:'duplicate'}),409)
    await cancelOrder(db,alice,order.id)
    const result = await adminMutation(db,admin,{action:'refundManual',id:order.id,reference:'Refunded externally'})
    assert('order' in result); assert.equal(result.order.paymentStatus,'refunded')
    await rejectsStatus(adminMutation(db,admin,{action:'refundManual',id:order.id,reference:'duplicate'}),409)
    assert.equal((await db.rows('SELECT * FROM payment_records')).length,2)
    assert.equal(await stock(),12)
  })

  it('restricts returns to delivered orders, one-time approval/restock and paid manual refunds',async () => {
    const order = await createOrder(db,alice,input())
    await rejectsStatus(requestReturn(db,alice,order.id,'Fit issue'),409)
    await delivered(order)
    const r = await requestReturn(db,alice,order.id,'Fit issue')
    assert.equal((await requestReturn(db,alice,order.id,'Again')).id,r.id)
    const approved = await adminMutation(db,admin,{action:'returnDecision',id:r.id,decision:'approved',restock:true})
    assert('return' in approved); assert.equal(approved.return.restocked,true); assert.equal(await stock(),12)
    await rejectsStatus(adminMutation(db,admin,{action:'returnDecision',id:r.id,decision:'approved',restock:true}),409)
    await rejectsStatus(adminMutation(db,admin,{action:'refundManual',id:r.id,reference:'No payment'}),409)
    await adminMutation(db,admin,{action:'recordPayment',id:order.id,reference:'COD collected'})
    const refund = await adminMutation(db,admin,{action:'refundManual',id:r.id,reference:'Refund sent'})
    assert('return' in refund); assert.equal(refund.return.status,'refunded'); assert.equal(refund.return.refundAmount,order.total)
    await rejectsStatus(adminMutation(db,admin,{action:'refundManual',id:r.id,reference:'Repeated'}),409)
    assert.equal(await stock(),12)
  })

  it('permits only delivered owners to write one verified review and derives public ratings',async () => {
    const review = {action:'review',productId:fixture.id,rating:5,title:'Good fit',body:'Arrived as ordered.'}
    await rejectsStatus(updateAccount(db,alice,review),403)
    const order = await createOrder(db,alice,input())
    await rejectsStatus(updateAccount(db,alice,review),403)
    await delivered(order)
    await rejectsStatus(updateAccount(db,bob,review),403)
    const response = await accountPOST(req('/api/account',review,aliceToken))
    assert.equal(response.status,200); assert.equal((await response.json()).review.verifiedPurchase,true)
    await rejectsStatus(updateAccount(db,alice,review),409)
    assert.equal((await listProductReviews(fixture.id)).length,1)
    assert.equal((await listFeaturedReviews())[0].author,alice.name)
    assert.equal((await findProduct(db,fixture.id))!.reviewCount,1); assert.equal((await findProduct(db,fixture.id))!.rating,5)
  })

  it('enforces same-origin/content-type/streaming body limits before mutations',async () => {
    assert.equal((await orderPOST(req('/api/orders',input(),aliceToken,'https://evil.example'))).status,403)
    assert.equal((await orderPOST(req('/api/orders',input(),aliceToken,null))).status,403)
    const wrongType = new Request('http://localhost/api/orders',{method:'POST',headers:{Origin:'http://localhost','Content-Type':'text/plain',Cookie:`rk_session=${aliceToken}`},body:JSON.stringify(input())})
    assert.equal((await orderPOST(wrongType)).status,415)
    const tooLarge = req('/api/orders',{...input(),padding:'x'.repeat(70000)},aliceToken)
    assert.equal((await orderPOST(tooLarge)).status,413)
    const malformed = new Request('http://localhost/api/orders',{method:'POST',headers:{Origin:'http://localhost','Content-Type':'application/json',Cookie:`rk_session=${aliceToken}`},body:'{'})
    assert.equal((await orderPOST(malformed)).status,400)
    const cross = req('/api/orders',input(),aliceToken); cross.headers.set('sec-fetch-site','cross-site')
    assert.equal((await orderPOST(cross)).status,403); assert.equal(await stock(),12)
  })

  it('persists rate guards through reopen instead of resetting with a process',async () => {
    await rateGuard(db,'sensitive-attempt',2,900); await rateGuard(db,'sensitive-attempt',2,900)
    await db.close(); db = await createDatabase({driver:'sqlite',filename}); globalDB.__rozanaDatabase = Promise.resolve(db)
    await rejectsStatus(rateGuard(db,'sensitive-attempt',2,900),429)
    assert.equal((await db.rows('SELECT key_hash FROM rate_guards'))[0].key_hash,sha256('sensitive-attempt'))
  })

  it('sanitizes exports, formula escapes CSV and safely renders invoice/customer text',async () => {
    const order = await createOrder(db,alice,input({customer:{...customer,name:'<script>alert(1)</script>'}}))
    const invoice = invoiceHTML(order,'<img src=x onerror=alert(1)>')
    assert(!invoice.includes('<script>')); assert(invoice.includes('&lt;script&gt;'))
    assert.equal(csvCell(' =HYPERLINK("evil")'),'"\' =HYPERLINK(""evil"")"')
    assert.equal(csvCell('normal, "quoted"'),'"normal, ""quoted"""')
    const backup = JSON.stringify(await operationalBackup(db,admin))
    for (const secret of ['password_hash','token_hash',aliceToken,commonHash,'request_hash','idempotency_key']) assert(!backup.includes(secret))
    assert((await exportCSV(db,admin,'orders')).includes(order.id))
    await rejectsStatus(exportCSV(db,alice,'orders'),403)
    await rejectsStatus(exportCSV(db,admin,'__proto__'),400)
    const invoiceResponse = await invoiceGET(req(`/api/orders/${order.id}/invoice`,undefined,aliceToken),{params:Promise.resolve({id:order.id})})
    assert.equal(invoiceResponse.status,200); assert(invoiceResponse.headers.get('content-security-policy')!.includes("default-src 'none'"))
  })

  it('exposes only public settings/health fields and admin sections are populated from real tables',async () => {
    await adminMutation(db,admin,{action:'settingsUpdate',settings:{storeName:'Test store',supportEmail:'support@example.com',bankInstructions:'Contact us for transfer details'}})
    assert.deepEqual(await (await storeGET(req('/api/store'))).json(),{settings:{storeName:'Test store',supportEmail:'support@example.com',bankInstructions:'Contact us for transfer details'}})
    assert.deepEqual(await (await healthGET(req('/api/health'))).json(),{status:'ok',driver:'sqlite',schemaVersion:1})
    for (const section of ['overview','products','orders','customers','coupons','returns','audit','settings'] as const) {
      const data = await adminData(db,admin,section); assert(section in data)
    }
  })

  it('validates real REST response shape, persists a 24h cache and gracefully handles provider failures',async () => {
    let calls = 0
    const fetcher: typeof fetch = async (url,init) => {
      assert.equal(url,RATES_SOURCE); assert(init?.signal); calls++
      return new Response(JSON.stringify({result:'success',base_code:'USD',time_last_update_unix:Math.floor(Date.now()/1000),rates:{PKR:280.25}}),{headers:{'Content-Type':'application/json'}})
    }
    const first = await getRates(db,admin,fetcher); assert.equal(first.cached,false); assert.equal(first.rate,280.25)
    await db.close(); db = await createDatabase({driver:'sqlite',filename}); globalDB.__rozanaDatabase = Promise.resolve(db)
    const second = await getRates(db,admin,fetcher); assert.equal(second.cached,true); assert.equal(calls,1)
    assert.equal(second.attribution,'Rates By Exchange Rate API'); assert.equal(second.source,'https://www.exchangerate-api.com')
    await db.execute("UPDATE integration_rates SET fetched_at='2000-01-01T00:00:00.000Z'")
    await rejectsStatus(getRates(db,admin,async () => new Response(JSON.stringify({result:'success',base_code:'USD',time_last_update_unix:1,rates:{PKR:-1}}))),502)
    await rejectsStatus(getRates(db,admin,async () => { throw new Error('network failure') }),502)
    await rejectsStatus(getRates(db,alice,fetcher),403)
    assert.equal((await findProduct(db,fixture.id))!.sellingPrice,1500)
  })

  it('bootstraps only explicitly, ignores local credentials and refuses generated production owner',async () => {
    await rejectsStatus(bootstrapOwner(db,{production:true,ownerFile:path.join(temp,'owner.json')}),400)
    await rejectsStatus(bootstrapOwner(db,{email:'owner@example.com'}),400)
    await db.execute("DELETE FROM audit WHERE actor_id='admin-test'")
    await db.execute("DELETE FROM sessions WHERE user_id='admin-test'")
    await db.execute("DELETE FROM users WHERE id='admin-test'")
    const ownerFile = path.join(temp,'local-owner.json')
    const local = await bootstrapOwner(db,{ownerFile})
    assert.equal(local.created,true); assert.equal(await readFile(path.join(temp,'.gitignore'),'utf8'),'*\n')
    const creds = JSON.parse(await readFile(ownerFile,'utf8'))
    assert.equal((await login(db,{email:creds.email,password:creds.password})).user.role,'admin')
    assert.equal((await bootstrapOwner(db,{ownerFile})).created,false)
  })

  it('refuses SQLite on Vercel before any database can be opened',async () => {
    const previous = process.env.VERCEL
    process.env.VERCEL = '1'
    try { await assert.rejects(createDatabase({driver:'sqlite',filename:':memory:'}),/SQLite requires durable storage/) }
    finally { if(previous === undefined) delete process.env.VERCEL; else process.env.VERCEL = previous }
  })
})
