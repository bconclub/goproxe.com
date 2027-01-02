// One site for every country: prices, tax and phone follow where the visitor is.
//   node scripts/onboarding-country.test.cjs http://localhost:3047 <screenshot folder> [one place]
// The checkout call is intercepted: nothing is created at Razorpay.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const [base = 'http://localhost:3002', out, only] = process.argv.slice(2)

const PLACES = [
  // An Indian phone language in Dubai is still Dubai.
  { id: 'dubai', tz: 'Asia/Dubai', locale: 'en-IN', country: 'AE', tax: '5% in its own VAT return', field: 'TRN', phone: '+971 50 123 4567' },
  { id: 'riyadh', tz: 'Asia/Riyadh', locale: 'en-US', country: 'SA', tax: '15% in its own VAT return', field: 'VAT number', phone: '+966 50 123 4567' },
  { id: 'newyork', tz: 'America/New_York', locale: 'en-US', country: 'US', tax: 'No tax added to your bill.', field: 'Tax number', phone: '+1 202 555 0123' },
  { id: 'india', tz: 'Asia/Kolkata', locale: 'en-IN', country: 'IN', field: 'GSTIN', phone: '9876543210' },
]
const INDIAN = /₹|GST|IndiaMART|Justdial|Rest of world|International|Outside India|FOUNDING/i

async function visit(browser, place, width) {
  const india = place.country === 'IN'
  const ctx = await browser.newContext({ viewport: { width, height: 1000 }, timezoneId: place.tz, locale: place.locale })
  const page = await ctx.newPage()
  const at = `${place.id} ${width}px`
  const sent = []
  await page.route('**/api/checkout', async (r) => { sent.push(r.request().postDataJSON()); await r.fulfill({ json: { ok: false } }) })
  const shot = async (name) => { if (out) await page.screenshot({ path: `${out}/${place.id}-${width}-${name}.png` }) }
  const ready = () => page.waitForFunction(() => { const e = document.querySelector('.plans, #plan'); return e && getComputedStyle(e).visibility === 'visible' })

  // The link already shared must land on the one page.
  await page.goto(base + '/onboarding/international', { waitUntil: 'domcontentloaded' }); await ready()
  assert.equal(new URL(page.url()).pathname, '/onboarding', at)
  // India has no country to pick; someone abroad sees theirs and is never offered India.
  if (india) assert.equal(await page.locator('#country').count(), 0, at)
  else {
    assert.equal(await page.locator('#country').inputValue(), place.country, at)
    assert.equal(await page.locator('#country option[value="IN"]').count(), 0, at)
  }
  const text = await page.locator('main').innerText()
  for (const t of ['Monthly', '3 months', '12 months', 'Save 10%', 'Save 20%', 'Recommended', ...(india ? ['₹9,999', '₹8,999', '₹7,999', 'incl. GST'] : ['$149', '$134', '$119', place.tax])]) assert.ok(text.includes(t), `${at}: missing ${t}`)
  if (!india) assert.ok(!INDIAN.test(text), `${at}: ${INDIAN.exec(text)}`)
  assert.ok(text.includes(place.field), `${at}: no ${place.field} field`)
  await shot('onboarding')
  await page.locator('.plan', { hasText: '3 months' }).click()
  assert.ok((await page.locator('.payment-summary').innerText()).includes(india ? '₹31,856.46 every 3 months' : '$402 every 3 months'), at)
  await page.locator('.plan', { hasText: '12 months' }).click()
  assert.ok((await page.locator('.payment-summary').innerText()).includes(india ? '₹1,13,' : '$1,428 every 12 months'), at)
  await page.locator('#full-name').fill('Test Person'); await page.locator('#business-name').fill('Test LLC')
  await page.locator('#work-email').fill('test@example.com'); await page.locator('#phone').fill(place.phone)
  await page.locator('form button[type=submit]').click(); await page.locator('.form-error').waitFor()
  assert.equal(sent.length, 1, at)
  assert.equal(sent[0].country, place.country); assert.equal(sent[0].market, india ? 'inr' : 'usd'); assert.equal(sent[0].term, 'yearly'); assert.equal(sent[0].trial, true)
  if (!india) {
    await page.locator('#country').selectOption('QA')
    assert.ok((await page.locator('.payment-summary').innerText()).includes('no VAT in Qatar'), at)
    assert.ok((await page.locator('.plans').innerText()).includes('$149'), at)
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${at}: sideways scroll`)

  for (const path of ['/pricing', '/', '/new']) {
    await page.goto(base + path, { waitUntil: 'domcontentloaded' })
    const block = page.locator(path === '/pricing' ? 'main' : '#pricing')
    if (path !== '/new') await ready(); else await page.waitForTimeout(800)
    await page.waitForTimeout(500); await block.scrollIntoViewIfNeeded()
    const t = await block.innerText()
    assert.ok(t.includes(india ? '₹9,999' : '$149'), `${at} ${path}: no price`)
    if (!india) assert.ok(!/₹|IndiaMART|Justdial|Rest of world|International|FOUNDING/i.test(t), `${at} ${path}: ${/₹|IndiaMART|Justdial|Rest of world|International|FOUNDING/i.exec(t)}`)
    assert.ok(await block.locator('a[href^="/onboarding?term="]').count(), `${at} ${path}: no sign-up link`)
    await page.waitForTimeout(700); await shot(path === '/' ? 'home' : path.slice(1))
  }
  console.log(at + ' passed'); await ctx.close()
}

/** What a slow phone shows before the page's code has run: nothing that belongs to India. */
async function firstPaint(browser) {
  const ctx = await browser.newContext({ javaScriptEnabled: false }); const page = await ctx.newPage()
  for (const path of ['/onboarding', '/pricing', '/', '/new']) {
    await page.goto(base + path, { waitUntil: 'domcontentloaded' })
    const t = await page.locator('body').innerText()
    const hit = /₹|GST|\+91|IndiaMART|Justdial|Rest of world/i.exec(t)
    assert.ok(!hit, `${path} before load shows "${hit && t.slice(Math.max(0, hit.index - 60), hit.index + 40)}"`)
  }
  console.log('first paint passed'); await ctx.close()
}

;(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
  try {
    const runs = await Promise.allSettled([firstPaint(browser), ...(PLACES.filter((p) => !only || p.id === only).map(async (p) => { for (const w of [390, 1440]) await visit(browser, p, w) }))])
    for (const r of runs) if (r.status === 'rejected') { console.error(r.reason); process.exitCode = 1 }
  } finally { await browser.close() }
})()
