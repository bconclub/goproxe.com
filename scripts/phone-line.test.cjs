// Phone number rent on dashboard Billing checkouts. Run: node scripts/phone-line.test.cjs  - no network, no keys.
const fs = require('fs'), vm = require('vm'), ts = require('typescript'), assert = require('node:assert/strict'), crypto = require('node:crypto')
const env = { RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 's' }
const calls = []
const fetch = async (url, init) => {
  const path = url.replace('https://api.razorpay.com/v1', '')
  calls.push({ path, body: init.body ? JSON.parse(init.body) : undefined })
  const body = path === '/plans' ? { id: 'plan_1' } : path === '/subscriptions' ? { id: 'sub_1', short_url: 'https://rzp.io/s' } : { id: 'inv_1', short_url: 'https://rzp.io/b' }
  return new Response(JSON.stringify(body), { status: 200 })
}
function load(file, mocks = {}) {
  const exports = {}
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
  vm.runInNewContext(js, { exports, require: (n) => { if (n in mocks) return mocks[n]; throw Error('Unexpected import ' + n) }, URL, URLSearchParams, AbortSignal, Buffer, Date, Math, Response, console: { ...console, error() {} }, process: { env }, fetch })
  return exports
}
const rzp = load('app/lib/razorpay.ts', { 'node:crypto': crypto })
const pricing = load('app/lib/billing/pricing.ts')
const route = load('app/api/checkout/route.ts', {
  'next/server': { NextResponse: { json: (b, i) => new Response(JSON.stringify(b), i) } },
  '../../lib/dodo': { INCLUDED_SEATS: 2, getDodoClient: () => null },
  '../../lib/leadsSupabase': { markCheckoutStarted: async () => {} },
  '../../lib/razorpay': rzp, '../../lib/billing/pricing': pricing, '../../lib/billing/countries': load('app/lib/billing/countries.ts'),
  '../../lib/billing/bank': load('app/lib/billing/bank.ts', { '../razorpay': rzp }),
})
const post = async (b) => {
  calls.length = 0
  const r = await route.POST(new Request('https://goproxe.com/api/checkout', { method: 'POST', body: JSON.stringify({ market: 'inr', email: 'a@b.c', name: 'A', phone: '9000000000', brandName: 'Acme', gstin: '29ABCDE1234F1Z5', source: 'dashboard_billing:acme', ...b }) }))
  return { status: r.status, body: await r.json() }
}
const startAt = new Date(Date.now() + 8 * 86400_000).toISOString()
;(async () => {
  // 3 extra seats + one ₹500 number: ₹13,496 + GST = ₹15,925.28, above ₹15,000 so bank mandate.
  let r = await post({ seats: 5, lineMonthlyMinor: 50_000, startAt })
  assert.equal(r.body.provider, 'bank'); assert.equal(r.body.lineMonthlyMinor, 50_000)
  let n = calls[0].body.notes
  assert.equal(n.total_minor, '1592528'); assert.equal(n.subtotal_minor, '1349600'); assert.equal(n.line_monthly_minor, '50000'); assert.equal(n.kind, 'proxe_bank')
  assert.equal(n.plan_name, 'PROXe Core + 3 extra seats + phone number')
  // 2 extra seats: ₹14,746.28 stays on Razorpay card/UPI; the plan is the exact total.
  r = await post({ seats: 4, lineMonthlyMinor: 50_000, startAt })
  assert.equal(r.body.provider, 'razorpay'); assert.equal(r.body.lineMonthlyMinor, 50_000)
  assert.equal(calls.find((c) => c.path === '/plans').body.item.amount, 1_474_646)
  // 3 months: rent for 3 months, no discount, and every note survives the 15 limit.
  r = await post({ seats: 2, term: 'quarterly', lineMonthlyMinor: 50_000, startAt })
  n = calls[0].body.notes
  assert.equal(n.total_minor, String(Math.round((899_900 + 50_000) * 3 * 1.18))); assert.equal(n.line_monthly_minor, '50000')
  // No number: same charge as before.
  r = await post({ seats: 2 }); assert.equal(calls.find((c) => c.path === '/plans').body.item.amount, 1_179_882); assert.equal(r.body.lineMonthlyMinor, 0)
  // Refused, never dropped: odd, negative, huge, text, or from a public page.
  for (const b of [{ lineMonthlyMinor: 50_001 }, { lineMonthlyMinor: -50_000 }, { lineMonthlyMinor: 2_000_000 }, { lineMonthlyMinor: '50000' }, { lineMonthlyMinor: 50_000, source: 'goproxe_pricing' }]) {
    r = await post(b); assert.equal(r.status, 400); assert.equal(r.body.reason, 'bad_line_amount'); assert.equal(calls.length, 0)
  }
  console.log('PASS phone number rent')
})().catch((e) => { console.error(e); process.exit(1) })
