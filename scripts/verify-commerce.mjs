import puppeteer from 'puppeteer-core'
import assert from 'node:assert/strict'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
const base=process.argv[2]??'http://127.0.0.1:5341', evidence='.browser-evidence'
await mkdir(evidence,{recursive:true})
const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-first-run']})
const checks=[], errors=[], screenshots=[]
const check=(name,ok)=>{assert.ok(ok,name);checks.push(name)}
try{
 const context=await browser.createBrowserContext(), page=await context.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 await page.setViewport({width:1440,height:960,deviceScaleFactor:1})
 const api=async(path,body)=>page.evaluate(async({path,body})=>{const r=await fetch(path,{method:body===undefined?'GET':'POST',headers:body===undefined?undefined:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,data:await r.json()}},{path,body})
 const go=async(path)=>{const r=await page.goto(base+path,{waitUntil:'networkidle0'});check('Route '+path,r.status()<400)}
 const shot=async(name)=>{await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>!i.loading||i.loading!=='lazy').map(i=>i.decode().catch(()=>{})))});await page.screenshot({path:evidence+'/'+name+'.png',fullPage:true});screenshots.push(name)}
 for(const width of [390,768,1440]){
  await page.setViewport({width,height:width===390?844:960,deviceScaleFactor:1});await go('/');
  check('Home no overflow '+width,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await shot('store-'+width)
  await go('/women');check('Category no overflow '+width,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await shot('women-'+width)
 }
 await page.setViewport({width:1440,height:960,deviceScaleFactor:1})
 await go('/search?q=backpack&sort=price-asc');check('Search matches real catalogue',await page.$eval('main',e=>e.textContent.includes('Navy Commuter Backpack')))
 await go('/product/cream-knit-top');await shot('product-desktop')
 await page.locator('button::-p-text(Add to Cart)').click();await go('/cart');check('Cart contains selected variant',await page.$eval('main',e=>e.textContent.includes('Cream Knit Top')));await shot('cart-desktop')
 await go('/checkout');check('Checkout requires account',await page.$eval('main',e=>e.textContent.includes('Sign in to checkout')))
 const suffix=Date.now(), email='storefront-'+suffix+'@example.test',password=randomBytes(20).toString('base64url')
 await go('/account/register?next=/checkout');await page.locator('input[name=name]').fill('Demo Shopper');await page.locator('input[name=email]').fill(email);await page.locator('input[name=password]').fill(password);await page.locator('form button.btn-primary').click();await page.waitForFunction(()=>location.pathname==='/checkout');await page.waitForSelector('#field-name')
 await page.locator('#field-name').fill('Demo Shopper');await page.locator('#field-phone').fill('03001234567');await page.select('#field-city','Islamabad');await page.locator('#field-address').fill('Sample address, demonstration only')
 await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Place Order')&&!b.disabled))
 check('Cart preserved across registration',await page.$eval('main',e=>e.textContent.includes('Cream Knit Top')))
 await shot('checkout-desktop')
 const customerAdmin=await api('/api/admin?section=products');check('Customer cannot read admin',customerAdmin.status===403)
 const adminContext=await browser.createBrowserContext(), adminPage=await adminContext.newPage();await adminPage.goto(base+'/account/login',{waitUntil:'networkidle0'})
 const owner=JSON.parse(await readFile('.app-data/local-owner.json','utf8'))
 await adminPage.locator('input[name=email]').fill(owner.email);await adminPage.locator('input[name=password]').fill(owner.password);await adminPage.locator('form button.btn-primary').click();await adminPage.waitForFunction(()=>location.pathname==='/account')
 const adminApi=async(body)=>adminPage.evaluate(async body=>{const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return{status:r.status,data:await r.json()}},body)
 const code='QA'+suffix;const coupon=await adminApi({action:'createCoupon',coupon:{code,type:'percent',value:10,minSubtotal:0,perUserLimit:1,usageLimit:10,active:true}});check('Coupon persisted',coupon.status===200)
 await page.locator('#coupon').fill(code);await page.locator('button::-p-text(Apply)').click();await page.waitForFunction(()=>document.querySelector('main').textContent.includes('Discount:'))
 await page.locator('main form button[type=submit]').click();await page.waitForFunction(()=>location.pathname.startsWith('/order-confirmation/'));await page.waitForFunction(()=>document.querySelector('main').textContent.toLowerCase().includes('confirmed'))
 const id=new URL(page.url()).pathname.split('/').at(-1), persisted=await api('/api/orders/'+id)
 check('Checkout persists authoritative order',persisted.status===200&&persisted.data.order.total===3141&&persisted.data.order.discount===349)
 await page.reload({waitUntil:'networkidle0'});check('Order survives browser reload',(await api('/api/orders/'+id)).status===200)
 const guestContext=await browser.createBrowserContext(),guest=await guestContext.newPage();await guest.goto(base+'/');const denied=await guest.evaluate(async id=>(await fetch('/api/orders/'+id)).status,id);check('Anonymous cannot read order',denied===401)
 for(const status of ['packed','shipped','delivered'])check('Order transition '+status,(await adminApi({action:'orderStatus',id,status, ...(status==='shipped'?{tracking:'DEMO-DISPATCH-001'}:{})})).status===200)
 check('Record manual COD payment',(await adminApi({action:'recordPayment',id,reference:'DEMO-CASH-001'})).status===200)
 const returned=await api('/api/orders/'+id,{action:'return',reason:'Demonstration return: verify complete workflow'});check('Delivered return persists',returned.status===200)
 const requestId=returned.data.return.id;check('Admin approves return',(await adminApi({action:'returnDecision',id:requestId,decision:'approved',restock:true,note:'Demonstration return accepted'})).status===200)
 check('Manual refund recorded',(await adminApi({action:'refundManual',id:requestId,reference:'DEMO-REFUND-001'})).status===200)
 // Screenshots used publicly contain no addresses, real customers, credentials or private order records.
 await adminPage.setViewport({width:1440,height:960});await adminPage.goto(base+'/admin',{waitUntil:'networkidle0'});await adminPage.waitForFunction(()=>document.querySelector('main').textContent.includes('Overview'));await adminPage.screenshot({path:evidence+'/admin-overview.png',fullPage:true});screenshots.push('admin-overview')
 await page.setViewport({width:390,height:844});await go('/');await page.locator('button[aria-label="Open menu"]').click();await page.waitForSelector('[role=dialog]');check('Drawer keyboard focus',await page.evaluate(()=>document.querySelector('[role=dialog]').contains(document.activeElement)));await page.keyboard.press('Escape');check('Drawer escape closes',!(await page.$('[role=dialog]')))
 await page.evaluate(()=>localStorage.setItem('rozana-kart:cart:v1','[null]'));await go('/cart');check('Invalid local cart safely discarded',await page.$eval('main',e=>e.textContent.toLowerCase().includes('empty')))
 check('No uncaught client exceptions',errors.length===0)
 await writeFile(evidence+'/storefront-report.json',JSON.stringify({at:new Date().toISOString(),base,checks,screenshots,errors,limitations:['Local SQLite only; no cloud PostgreSQL or payment gateway verified','Sample customer and inventory data only']},null,2))
 console.log(JSON.stringify({pass:checks.length,fail:errors.length,screenshots,evidence}))
}finally{await browser.close()}


