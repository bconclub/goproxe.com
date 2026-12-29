// /onboarding/international in a browser. Run with the dev server up:
//   node scripts/intl-trial.test.cjs http://localhost:3047 <screenshot folder>
// The checkout call is intercepted: nothing is created at Razorpay.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const [base = 'http://localhost:3002', out] = process.argv.slice(2)

;(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 } })
      const sent = []
      await page.route('**/api/checkout', async (r) => { sent.push(r.request().postDataJSON()); await r.fulfill({ json: { ok: false } }) })
      await page.goto(base + '/onboarding/international', { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2500)
      const text = await page.locator('main').innerText()
      assert.ok(text.includes('$149')); assert.ok(!/₹|GSTIN|\+ GST/.test(text), 'rupee or GST text on the international page')
      if (out) await page.screenshot({ path: `${out}/intl-${width}.png` })
      await page.locator('#full-name').fill('Test Person'); await page.locator('#business-name').fill('Test LLC')
      await page.locator('#work-email').fill('test@example.com'); await page.locator('#phone').fill('2025550123')
      await page.locator('form button[type=submit]').click()
      await page.getByText('Start with your country code').waitFor(); assert.equal(sent.length, 0)
      await page.locator('#phone').fill('+1 202 555 0123')
      await page.locator('form button[type=submit]').click(); await page.locator('.form-error').waitFor()
      assert.equal(sent.length, 1); assert.equal(sent[0].market, 'usd'); assert.equal(sent[0].trial, true); assert.equal(sent[0].phone, '+12025550123')
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
      await page.goto(base + '/onboarding', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1500)
      const inr = await page.locator('main').innerText()
      assert.ok(inr.includes('₹9,999') && inr.includes('GSTIN') && !inr.includes('$149'), 'the India page changed')
      await page.goto(base + '/pricing', { waitUntil: 'domcontentloaded' })
      const link = page.locator('a[href="/onboarding/international"]').first(); await link.waitFor()
      if (out) { await link.scrollIntoViewIfNeeded(); await page.waitForTimeout(1200); await page.screenshot({ path: `${out}/pricing-${width}.png` }) }
      console.log(width + 'px passed'); await page.close()
    }
  } finally { await browser.close() }
})().catch((e) => { console.error(e); process.exitCode = 1 })
