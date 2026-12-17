// Bank tier (eNACH) checks. Run: node scripts/bank.test.cjs  - no network, no keys.
const fs = require('fs'), vm = require('vm'), ts = require('typescript'), assert = require('node:assert/strict'), crypto = require('node:crypto')
function load(file, mocks = {}, globals = {}) {
  const exports = {}
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
  vm.runInNewContext(js, { exports, require: (n) => { if (n in mocks) return mocks[n]; throw Error('Unexpected import ' + n) }, URL, URLSearchParams, AbortSignal, Buffer, Date, Math, console: { ...console, error() {}, warn() {} }, process: { env: {} }, ...globals })
  return exports
}
const calls = []
let replies = {}
const fetch = async (url, init) => {
  const path = url.replace('https://api.razorpay.com/v1', '')
  calls.push({ method: init.method, path, body: init.body ? JSON.parse(init.body) : undefined })
  const key = Object.keys(replies).find((k) => path.startsWith(k))
  const body = key ? (typeof replies[key] === 'function' ? replies[key](path) : replies[key]) : {}
  return new Response(JSON.stringify(body), { status: 200 })
}
const rzp = load('app/lib/razorpay.ts', { 'node:crypto': crypto }, { process: { env: { RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 's' } }, fetch })
const bank = load('app/lib/billing/bank.ts', { '../razorpay': rzp })

let n = 0
const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b))
async function check(name, fn) { await fn(); console.log('PASS ' + name); n++ }
const T = (s) => Date.parse(s) / 1000
const link = (o = {}) => ({ id: 'inv_AAAAAAAAAAAAAA', type: 'link', status: 'paid', customer_id: 'cust_1', customer_details: { email: 'a@b.c', contact: '+919000000000' }, payment_id: 'pay_reg', short_url: 'https://rzp.io/i/x', paid_at: T('2026-12-20T06:00:00Z'), created_at: T('2026-12-20T05:00:00Z'), notes: { kind: 'proxe_bank', term: 'monthly', total_minor: '1769292', subtotal_minor: '1499400', gst_minor: '269892', first_charge: '2027-01-01', plan_name: 'PROXe Core + 5 extra seats' }, ...o })
const token = (status = 'confirmed') => ({ id: 'token_1', bank: 'HDFC', max_amount: 5000000, recurring_details: { status } })
const state = (o = {}) => ({ link: link(), token: token(), registration: { id: 'pay_reg', status: 'captured', amount: 0, currency: 'INR', token_id: 'token_1', created_at: 0 }, charges: [], ...o })
const pay = (status, at) => ({ id: 'pay_' + status + at, amount: 1769292, currency: 'INR', status, created_at: T(at) })
const charge = (due, tr, payments, at) => ({ order_id: 'order_' + due + tr, due, try: tr, amount: 1769292, created_at: T(at), payments })

;(async () => {
  await check('threshold: above ₹15,000 per debit, or sticky', () => {
    assert.equal(bank.needsBankTier(1_500_000), false)
    assert.equal(bank.needsBankTier(1_500_001), true)
    assert.equal(bank.needsBankTier(1_179_882, true), true)
  })
  await check('mandate cap: twice the charge, at least ₹50,000', () => {
    assert.equal(bank.mandateMaxMinor(1_769_292), 5_000_000)
    assert.equal(bank.mandateMaxMinor(5_000_000), 10_000_000)
  })
  await check('due days clamp month ends and stop at today', () => {
    same(bank.dueDays('2027-01-31', 1, '2027-04-01'), ['2027-01-31', '2027-02-28', '2027-03-31'])
    same(bank.dueDays('2027-01-01', 3, '2027-07-01'), ['2027-01-01', '2027-04-01', '2027-07-01'])
    same(bank.dueDays('2027-01-01', 1, '2026-12-31'), [])
    assert.equal(bank.nextDueDay('2027-01-01', 1, '2027-01-01'), '2027-02-01')
  })
  await check('anchor: first_charge day, else the day the mandate was set up', () => {
    assert.equal(bank.planOf(link()).anchor, '2027-01-01')
    assert.equal(bank.planOf(link({ notes: { kind: 'proxe_bank', total_minor: '1' } })).anchor, '2026-12-20')
  })
  await check('nothing before the first charge day', () => {
    assert.equal(bank.nextCharge(state(), Date.parse('2026-12-31T10:00:00Z')), null)
  })
  await check('first cycle charged on 1 Jan (IST), once', () => {
    same(bank.nextCharge(state(), Date.parse('2026-12-31T19:00:00Z')), { due: '2027-01-01', try: 1 })
    const s = state({ charges: [charge('2027-01-01', 1, [pay('created', '2027-01-01T03:00:00Z')], '2027-01-01T03:00:00Z')] })
    assert.equal(bank.nextCharge(s, Date.parse('2027-01-02T03:00:00Z')), null)
    const paid = state({ charges: [charge('2027-01-01', 1, [pay('captured', '2027-01-01T03:00:00Z')], '2027-01-01T03:00:00Z')] })
    assert.equal(bank.nextCharge(paid, Date.parse('2027-01-20T03:00:00Z')), null)
    same(bank.nextCharge(paid, Date.parse('2027-02-01T03:00:00Z')), { due: '2027-02-01', try: 1 })
  })
  await check('no debit unless the bank confirmed the mandate', () => {
    for (const st of ['initiated', 'rejected', 'cancelled', 'paused']) assert.equal(bank.nextCharge(state({ token: token(st) }), Date.parse('2027-01-05T03:00:00Z')), null)
    assert.equal(bank.nextCharge(state({ link: link({ status: 'issued' }) }), Date.parse('2027-01-05T03:00:00Z')), null)
  })
  await check('failed debit retried after 3 days, at most 3 tries, then stops', () => {
    const f1 = [charge('2027-01-01', 1, [pay('failed', '2027-01-01T03:00:00Z')], '2027-01-01T03:00:00Z')]
    assert.equal(bank.nextCharge(state({ charges: f1 }), Date.parse('2027-01-03T03:00:00Z')), null)
    same(bank.nextCharge(state({ charges: f1 }), Date.parse('2027-01-04T04:00:00Z')), { due: '2027-01-01', try: 2 })
    const f3 = [1, 2, 3].map((i) => charge('2027-01-01', i, [pay('failed', `2027-01-0${i * 3}T03:00:00Z`)], `2027-01-0${i * 3}T03:00:00Z`))
    assert.equal(bank.nextCharge(state({ charges: f3 }), Date.parse('2027-02-05T03:00:00Z')), null)
  })
  await check('an order left without a payment blocks for an hour, then counts as a failed try', () => {
    const c = [charge('2027-01-01', 1, [], '2027-01-01T03:00:00Z')]
    assert.equal(bank.nextCharge(state({ charges: c }), Date.parse('2027-01-01T03:30:00Z')), null)
    same(bank.nextCharge(state({ charges: c }), Date.parse('2027-01-04T04:00:00Z')), { due: '2027-01-01', try: 2 })
  })
  await check('status: link not used yet = add-payment state with the link', () => {
    const s = bank.buildBankStatus(state({ link: link({ status: 'issued', paid_at: null, payment_id: null }), token: null, registration: null }), Date.parse('2026-12-20T05:00:00Z'))
    assert.equal(s.razorpay_status, 'created'); assert.equal(s.pay_url, 'https://rzp.io/i/x'); assert.equal(s.provider, 'bank')
  })
  await check('status: confirmed, next charge 1 Jan, amount with GST', () => {
    const s = bank.buildBankStatus(state(), Date.parse('2026-12-21T05:00:00Z'))
    assert.equal(s.status, 'active'); assert.equal(s.payment_state, 'ok'); assert.equal(s.amount_minor, 1769292)
    assert.equal(s.next_billing_date, '2026-12-31T18:30:00.000Z'); assert.equal(s.pay_url, null); assert.equal(s.bank, 'HDFC')
  })
  await check('status: failed debit = past_due + failed; paid debit listed', () => {
    const f = bank.buildBankStatus(state({ charges: [charge('2027-01-01', 1, [pay('failed', '2027-01-01T03:00:00Z')], '2027-01-01T03:00:00Z')] }), Date.parse('2027-01-02T05:00:00Z'))
    assert.equal(f.status, 'past_due'); assert.equal(f.payment_state, 'failed'); assert.equal(f.needs_payment, true)
    const p = bank.buildBankStatus(state({ charges: [charge('2027-01-01', 1, [pay('captured', '2027-01-02T03:00:00Z')], '2027-01-01T03:00:00Z')] }), Date.parse('2027-01-05T05:00:00Z'))
    assert.equal(p.status, 'active'); assert.equal(p.invoices.length, 1); assert.equal(p.next_billing_date, '2027-01-31T18:30:00.000Z')
  })
  await check('registration link body: emandate only, amount 0, no Razorpay SMS/email', async () => {
    calls.length = 0; replies = { '/subscription_registration/auth_links': { id: 'inv_new', short_url: 'https://rzp.io/i/y', status: 'issued' } }
    await bank.createBankMandate({ name: 'A', email: 'a@b.c', contact: '+919000000000', description: 'd', totalMinor: 1769292, notes: { term: 'monthly', total_minor: 1769292 } })
    const b = calls[0].body
    assert.equal(calls[0].path, '/subscription_registration/auth_links'); assert.equal(b.type, 'link'); assert.equal(b.amount, 0)
    assert.equal(b.subscription_registration.method, 'emandate'); assert.equal(b.subscription_registration.max_amount, 5000000)
    assert.equal(b.notes.kind, 'proxe_bank'); assert.equal(b.sms_notify, false)
  })
  await check('debit: order then recurring payment with the token, exact plan amount', async () => {
    calls.length = 0; replies = { '/orders': { id: 'order_9' }, '/payments/create/recurring': { razorpay_payment_id: 'pay_9' } }
    const id = await bank.chargeCycle(state(), { due: '2027-01-01', try: 1 })
    assert.equal(id, 'pay_9')
    assert.equal(calls[0].body.amount, 1769292); assert.equal(calls[0].body.receipt, 'bank-inv_AAAAAAAAAAAAAA'); assert.equal(calls[0].body.notes.due, '2027-01-01')
    assert.equal(calls[1].body.token, 'token_1'); assert.equal(calls[1].body.order_id, 'order_9'); assert.equal(calls[1].body.recurring, true); assert.equal(calls[1].body.customer_id, 'cust_1')
  })
  await check('debit refused above the mandate cap or on an unconfirmed mandate', async () => {
    calls.length = 0
    await assert.rejects(bank.chargeCycle(state({ token: { ...token(), max_amount: 1000 } }), { due: '2027-01-01', try: 1 }))
    await assert.rejects(bank.chargeCycle(state({ token: token('initiated') }), { due: '2027-01-01', try: 1 }))
    assert.equal(calls.length, 0)
  })
  await check('loadMandate keeps only this mandate\'s orders', async () => {
    replies = {
      '/invoices/': link(), '/payments/pay_reg': { id: 'pay_reg', status: 'captured', token_id: 'token_1', amount: 0, currency: 'INR', created_at: 1 },
      '/customers/cust_1/tokens': { items: [token()] },
      '/orders?': { items: [{ id: 'o1', amount: 1769292, receipt: 'bank-inv_AAAAAAAAAAAAAA', created_at: 1, notes: { mandate: 'inv_AAAAAAAAAAAAAA', due: '2027-01-01', try: '1' }, payments: { items: [] } }, { id: 'o2', amount: 1, receipt: 'bank-inv_OTHER', created_at: 1, notes: { mandate: 'inv_OTHER' } }] },
    }
    const s = await bank.loadMandate('inv_AAAAAAAAAAAAAA')
    assert.equal(s.token.id, 'token_1'); assert.equal(s.charges.length, 1); assert.equal(s.charges[0].due, '2027-01-01')
  })
  console.log(`\n${n} bank checks passed`)
})().catch((e) => { console.error(e); process.exit(1) })
