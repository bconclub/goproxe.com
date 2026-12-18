// Server-only: uses the Razorpay key through lib/razorpay `call`.
import { call, cleanNotes, notesOf, isoFromUnix, mapPaymentStatus, RazorpayError } from '../razorpay'

/**
 * Bank tier billing: eNACH e-mandate (Z, 17 Dec 2026, rule for every business).
 *
 * A charge above ₹15,000 (GST included) can't auto-debit from a card or UPI
 * without the payer approving each time, so such a business gets ONE way to
 * pay: a bank account mandate, approved once by net banking, debit card or
 * Aadhaar. Once on this tier a business stays on it (the dashboard remembers).
 *
 * Razorpay Subscriptions can't be limited to eMandate, so this uses Razorpay
 * Recurring Payments: a registration link with `method: emandate` (an invoice,
 * `inv_…`, type link) shows only the bank mandate. Razorpay does not charge by
 * itself here; `chargeDueMandates` (run daily by .github/workflows/bank-charges.yml)
 * does, one cycle at a time.
 *
 * Razorpay is the record, there is no table of our own:
 *   - the link's notes carry the plan (kind=proxe_bank, total, term, first charge day)
 *   - every debit is an order with receipt `bank-<inv id>` and notes {due, try}
 *
 * API shapes from Razorpay's docs as read on 17 Dec 2026:
 *   POST /v1/subscription_registration/auth_links   (customer, type link, amount 0,
 *        subscription_registration {method emandate, max_amount})
 *   GET  /v1/payments/:id                           token_id after authorisation
 *   GET  /v1/customers/:id/tokens                   recurring_details.status
 *   POST /v1/orders  then  POST /v1/payments/create/recurring
 *   GET  /v1/orders?receipt=…&expand[]=payments
 */

export const BANK_KIND = 'proxe_bank'
/** Card / UPI auto-debit ceiling. Above it, per debit, a business is on the bank tier. */
export const BANK_TIER_MIN_MINOR = 1_500_000
/** A failed debit is tried again after this many days (Razorpay: wait 3 days). */
export const RETRY_AFTER_DAYS = 3
/** Tries per billing cycle before it stays failed for a person to look at. */
export const MAX_TRIES = 3

export function needsBankTier(perDebitMinor: number, sticky?: boolean | null): boolean {
  return sticky === true || (Number.isFinite(perDebitMinor) && perDebitMinor > BANK_TIER_MIN_MINOR)
}

/**
 * Largest single debit the mandate allows: twice the charge, at least ₹50,000,
 * so a few more seats later never need a new mandate. Capped at ₹1 crore.
 */
export function mandateMaxMinor(totalMinor: number): number {
  return Math.min(1_000_000_000, Math.max(5_000_000, Math.ceil((totalMinor * 2) / 100) * 100))
}

// ---- dates (all billing days are IST calendar days, 'YYYY-MM-DD') ----

const IST_MS = 330 * 60_000

export function istDay(ms: number): string {
  return new Date(ms + IST_MS).toISOString().slice(0, 10)
}

/** Midnight IST of a day, as an ISO instant. */
export function istMidnightIso(day: string): string {
  return new Date(Date.parse(`${day}T00:00:00+05:30`)).toISOString()
}

/** anchor + n months, keeping the anchor's day and clamping to the month's last day. */
export function addMonthsClamped(anchor: string, n: number): string {
  const [y, m, d] = anchor.split('-').map(Number)
  const total = y * 12 + (m - 1) + n
  const ny = Math.floor(total / 12)
  const nm = total % 12
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate()
  return `${ny}-${String(nm + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`
}

/** Every due day from the anchor up to and including `today`. */
export function dueDays(anchor: string, intervalMonths: number, today: string): string[] {
  const out: string[] = []
  if (!/^\d{4}-\d{2}-\d{2}$/.test(anchor) || intervalMonths < 1) return out
  for (let i = 0; i < 1200; i++) {
    const day = addMonthsClamped(anchor, i * intervalMonths)
    if (day > today) break
    out.push(day)
  }
  return out
}

/** The first due day after `today`. */
export function nextDueDay(anchor: string, intervalMonths: number, today: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(anchor) || intervalMonths < 1) return null
  for (let i = 0; i < 1200; i++) {
    const day = addMonthsClamped(anchor, i * intervalMonths)
    if (day > today) return day
  }
  return null
}

// ---- Razorpay shapes used here ----

export interface BankLink {
  id: string
  type?: string
  status: string // issued | paid | cancelled | expired | …
  customer_id?: string | null
  customer_details?: { name?: string | null; email?: string | null; contact?: string | null } | null
  payment_id?: string | null
  short_url?: string | null
  paid_at?: number | null
  created_at: number
  notes?: Record<string, string> | unknown[]
}

export interface BankToken {
  id: string
  bank?: string | null
  method?: string | null
  max_amount?: number | null
  auth_type?: string | null
  recurring_details?: { status?: string | null; failure_reason?: string | null } | null
}

export interface BankPayment {
  id: string
  amount: number
  currency: string
  status: string // created | authorized | captured | refunded | failed
  method?: string | null
  token_id?: string | null
  error_code?: string | null
  error_description?: string | null
  error_reason?: string | null
  created_at: number
}

export interface BankCharge {
  order_id: string
  due: string
  try: number
  amount: number
  created_at: number
  payments: BankPayment[]
}

export interface MandateState {
  link: BankLink
  token: BankToken | null
  /** Registration payment (₹0), which carries the token. */
  registration: BankPayment | null
  charges: BankCharge[]
}

export interface BankPlan {
  totalMinor: number
  subtotalMinor: number | null
  gstMinor: number | null
  intervalMonths: number
  term: string
  anchor: string | null
  planName: string
}

/** The plan written on the link at checkout. */
export function planOf(link: BankLink): BankPlan {
  const n = notesOf(link)
  const term = n.term === 'quarterly' || n.term === 'yearly' ? n.term : 'monthly'
  const intervalMonths = term === 'yearly' ? 12 : term === 'quarterly' ? 3 : 1
  const paidDay = link.paid_at ? istDay(link.paid_at * 1000) : null
  const first = /^\d{4}-\d{2}-\d{2}$/.test(n.first_charge || '') ? n.first_charge : null
  // Paid up to a set day: cycles run from it (a mandate set up late pays that
  // cycle at once). Otherwise from the day the mandate was set up.
  const anchor = first ?? paidDay
  return {
    totalMinor: Number(n.total_minor) || 0,
    subtotalMinor: Number(n.subtotal_minor) || null,
    gstMinor: Number(n.gst_minor) || null,
    intervalMonths,
    term,
    anchor,
    planName: n.plan_name || 'PROXe Core',
  }
}

/** Mandate word, in Razorpay subscription terms so the dashboards need no new states. */
export function mandateWord(state: Pick<MandateState, 'link' | 'token' | 'registration'>): 'created' | 'authenticated' | 'active' | 'cancelled' | 'expired' | 'paused' {
  const { link, token, registration } = state
  if (link.status === 'expired') return 'expired'
  if (link.status === 'cancelled' || link.status === 'deleted') return 'cancelled'
  if (link.status !== 'paid') return 'created'
  const t = String(token?.recurring_details?.status || '').toLowerCase()
  if (t === 'confirmed') return 'active'
  if (t === 'rejected' || t === 'cancelled') return 'cancelled'
  if (t === 'paused') return 'paused'
  if (t === 'expired') return 'expired'
  if (registration?.status === 'failed') return 'cancelled'
  return 'authenticated' // paid, bank still confirming (initiated / not yet visible)
}

const isPaid = (p: BankPayment) => p.status === 'captured' || p.status === 'authorized'
const isPending = (p: BankPayment) => p.status === 'created'

/** A try whose order never got a payment (API error between the two calls) counts as failed after an hour. */
function tryFailed(c: BankCharge, nowMs: number): boolean {
  if (c.payments.length === 0) return nowMs - c.created_at * 1000 > 3600_000
  return c.payments.every((p) => p.status === 'failed')
}

export type NextCharge = { due: string; try: number } | null

/**
 * The one debit to make now, or null. Oldest unpaid cycle first; never two at
 * once; a debit still with the bank blocks everything; a cycle that failed
 * MAX_TRIES times stops further debits until a person looks at it.
 */
export function nextCharge(state: MandateState, nowMs = Date.now()): NextCharge {
  if (mandateWord(state) !== 'active') return null
  const plan = planOf(state.link)
  if (!plan.anchor || plan.totalMinor <= 0) return null
  const today = istDay(nowMs)
  for (const due of dueDays(plan.anchor, plan.intervalMonths, today)) {
    const tries = state.charges.filter((c) => c.due === due)
    if (tries.some((c) => c.payments.some(isPaid))) continue
    if (tries.some((c) => c.payments.some(isPending) || (c.payments.length === 0 && !tryFailed(c, nowMs)))) return null
    const failed = tries.filter((c) => tryFailed(c, nowMs))
    if (failed.length >= MAX_TRIES) return null
    const lastAt = Math.max(0, ...failed.map((c) => Math.max(c.created_at, ...c.payments.map((p) => p.created_at))))
    if (failed.length && nowMs - lastAt * 1000 < RETRY_AFTER_DAYS * 86400_000) return null
    return { due, try: failed.length + 1 }
  }
  return null
}

function paymentView(p: BankPayment) {
  const status = mapPaymentStatus(p.status)
  return {
    status,
    amount_minor: p.amount,
    currency: p.currency,
    payment_method: 'emandate',
    error_code: status === 'failed' ? (p.error_code ?? p.error_reason ?? null) : null,
    error_description: status === 'failed' ? (p.error_description ?? null) : null,
    created_at: isoFromUnix(p.created_at),
  }
}

/**
 * /api/billing/status body for a bank mandate: the same keys the dashboards
 * read for a Razorpay subscription, plus `provider: 'bank'`, the bank and the
 * mandate's own status. Pure, so it is unit-tested.
 */
export function buildBankStatus(state: MandateState, nowMs = Date.now()) {
  const plan = planOf(state.link)
  const word = mandateWord(state)
  const today = istDay(nowMs)
  const payments = state.charges
    .flatMap((c) => c.payments.map((p) => ({ p, due: c.due })))
    .sort((a, b) => b.p.created_at - a.p.created_at)
  const paidDues = new Set(payments.filter((x) => isPaid(x.p)).map((x) => x.due))
  const dues = plan.anchor ? dueDays(plan.anchor, plan.intervalMonths, today) : []
  const unpaid = dues.filter((d) => !paidDues.has(d))
  const lastTry = payments[0]?.p ?? null
  const openFailed = unpaid.some((d) => {
    const tries = state.charges.filter((c) => c.due === d)
    return tries.length > 0 && tries.every((c) => tryFailed(c, nowMs)) && !tries.some((c) => c.payments.some(isPending))
  })
  const processing = payments.some((x) => isPending(x.p) && !paidDues.has(x.due))
  const ended = word === 'cancelled' || word === 'expired'

  const status = ended ? word : word === 'created' ? 'created' : openFailed ? 'past_due' : 'active'
  const paymentState = processing ? 'processing' : openFailed ? 'failed' : 'ok'
  const next = ended ? null : unpaid[0] ?? (plan.anchor ? nextDueDay(plan.anchor, plan.intervalMonths, today) : null)
  const prev = [...paidDues].sort().pop() ?? null

  return {
    subscription_id: state.link.id,
    provider: 'bank' as const,
    status,
    dodo_status: status,
    razorpay_status: word,
    mandate_status: state.token?.recurring_details?.status ?? null,
    bank: state.token?.bank ?? null,
    amount_minor: plan.totalMinor || null,
    currency: 'INR',
    tax_inclusive: true,
    subtotal_minor: plan.subtotalMinor,
    tax_minor: plan.gstMinor,
    interval: plan.intervalMonths === 12 ? 'Year' : 'Month',
    interval_count: plan.intervalMonths === 12 ? 1 : plan.intervalMonths,
    next_billing_date: next ? istMidnightIso(next) : null,
    previous_billing_date: prev ? istMidnightIso(prev) : null,
    cancel_at_next_billing_date: false,
    product_name: plan.planName,
    plan_name: plan.planName.split(/\s+[-(+]/)[0]?.trim() || null,
    last_payment: lastTry ? paymentView(lastTry) : null,
    last_attempt: lastTry ? paymentView(lastTry) : null,
    payment_state: paymentState,
    grace_until: null,
    // Each bank debit that went through. A recurring debit has no Razorpay invoice page.
    invoices: payments
      .filter((x) => isPaid(x.p))
      .map((x) => ({ payment_id: x.p.id, amount_minor: x.p.amount, currency: x.p.currency, created_at: isoFromUnix(x.p.created_at), invoice_url: null })),
    needs_payment: openFailed,
    // Only while the mandate is not set up yet: the bank-only link itself.
    pay_url: word === 'created' ? state.link.short_url ?? null : null,
  }
}

// ---- Razorpay calls ----

export async function createBankMandate(input: {
  name: string
  email: string
  contact: string
  description: string
  totalMinor: number
  notes: Record<string, string | number | null | undefined>
}): Promise<BankLink> {
  const now = Math.floor(Date.now() / 1000)
  return call<BankLink>('POST', '/subscription_registration/auth_links', {
    customer: { name: input.name, email: input.email, contact: input.contact },
    type: 'link',
    amount: 0,
    currency: 'INR',
    description: input.description.slice(0, 2048),
    subscription_registration: { method: 'emandate', max_amount: mandateMaxMinor(input.totalMinor) },
    // The dashboard opens the link itself; Razorpay doesn't also send it.
    sms_notify: false,
    email_notify: false,
    expire_by: now + 30 * 86400,
    notes: cleanNotes({ ...input.notes, kind: BANK_KIND }),
  })
}

export async function loadMandate(linkId: string): Promise<MandateState> {
  const link = await call<BankLink>('GET', `/invoices/${encodeURIComponent(linkId)}`)
  if (notesOf(link).kind !== BANK_KIND) throw new RazorpayError(404, 'not_bank_mandate', 'Not a PROXe bank mandate')
  const registration = link.payment_id ? await call<BankPayment>('GET', `/payments/${encodeURIComponent(link.payment_id)}`).catch(() => null) : null
  let token: BankToken | null = null
  if (registration?.token_id && link.customer_id) {
    const tokens = await call<{ items?: BankToken[] }>('GET', `/customers/${encodeURIComponent(link.customer_id)}/tokens`).catch(() => null)
    token = tokens?.items?.find((t) => t.id === registration.token_id) ?? null
  }
  const orders = await call<{ items?: Array<{ id: string; amount: number; receipt?: string | null; created_at: number; notes?: Record<string, string> | unknown[]; payments?: { items?: BankPayment[] } }> }>(
    'GET',
    `/orders?receipt=${encodeURIComponent(`bank-${link.id}`)}&count=100&expand[]=payments`
  )
  const charges: BankCharge[] = (orders.items || [])
    .filter((o) => o.receipt === `bank-${link.id}` && notesOf(o).mandate === link.id)
    .map((o) => ({
      order_id: o.id,
      due: notesOf(o).due || '',
      try: Number(notesOf(o).try) || 1,
      amount: o.amount,
      created_at: o.created_at,
      payments: o.payments?.items || [],
    }))
  return { link, token, registration, charges }
}

/**
 * Every PROXe bank mandate link (paid or not).
 *
 * Razorpay leaves registration links (subscription_registration auth links)
 * OUT of GET /invoices?type=link, so that list alone finds none (18 Dec 2026:
 * Windchasers' approved mandate was missed and nothing was debited). The sure
 * way in is the ₹0 eMandate approval payment, which carries the link's id in
 * invoice_id. Both sources are read and merged.
 */
export async function listMandateLinks(): Promise<BankLink[]> {
  const byId = new Map<string, BankLink>()
  const keep = (i: BankLink) => { if (notesOf(i).kind === BANK_KIND) byId.set(i.id, i) }
  for (let skip = 0; skip < 5000; skip += 100) {
    const page = await call<{ items?: BankLink[] }>('GET', `/invoices?type=link&count=100&skip=${skip}`)
    const items = page.items || []
    items.forEach(keep)
    if (items.length < 100) break
  }
  const linkIds = new Set<string>()
  for (let skip = 0; skip < 20000; skip += 100) {
    const page = await call<{ items?: Array<BankPayment & { invoice_id?: string | null }> }>('GET', `/payments?count=100&skip=${skip}`)
    const items = page.items || []
    for (const p of items) {
      if (p.method === 'emandate' && p.amount === 0 && p.invoice_id && isPaid(p)) linkIds.add(p.invoice_id)
    }
    if (items.length < 100) break
  }
  for (const id of linkIds) {
    if (byId.has(id)) continue
    keep(await call<BankLink>('GET', `/invoices/${encodeURIComponent(id)}`))
  }
  return [...byId.values()]
}

/**
 * Debit one cycle. Checks the amount against the plan and the mandate's cap
 * before anything moves. Returns the payment id.
 */
export async function chargeCycle(state: MandateState, charge: { due: string; try: number }): Promise<string> {
  const plan = planOf(state.link)
  const token = state.token
  const customer = state.link.customer_details || {}
  if (!token || mandateWord(state) !== 'active') throw new Error('mandate not active')
  if (!(plan.totalMinor > 0)) throw new Error('no amount on the plan')
  if (token.max_amount && plan.totalMinor > token.max_amount) throw new Error('amount above the mandate cap')
  if (!state.link.customer_id || !customer.email || !customer.contact) throw new Error('customer details missing on the link')
  const notes = { kind: BANK_KIND, mandate: state.link.id, due: charge.due, try: String(charge.try) }
  const order = await call<{ id: string }>('POST', '/orders', {
    amount: plan.totalMinor,
    currency: 'INR',
    receipt: `bank-${state.link.id}`,
    payment_capture: true,
    notes,
  })
  const pay = await call<{ razorpay_payment_id: string }>('POST', '/payments/create/recurring', {
    email: customer.email,
    contact: customer.contact,
    amount: plan.totalMinor,
    currency: 'INR',
    order_id: order.id,
    customer_id: state.link.customer_id,
    token: token.id,
    recurring: true,
    description: `${plan.planName}, cycle from ${charge.due}`.slice(0, 255),
    notes,
  })
  return pay.razorpay_payment_id
}

/**
 * The daily run: every confirmed mandate, at most one debit each. `dryRun`
 * only reports. Never throws for one mandate's failure.
 */
export async function chargeDueMandates(opts: { dryRun?: boolean; nowMs?: number } = {}) {
  const report: Array<{ mandate: string; brand: string | null; action: string; detail?: string }> = []
  for (const link of await listMandateLinks()) {
    const brand = notesOf(link).brand_name || null
    if (link.status !== 'paid') continue
    try {
      const state = await loadMandate(link.id)
      const next = nextCharge(state, opts.nowMs)
      if (!next) { report.push({ mandate: link.id, brand, action: 'nothing due', detail: mandateWord(state) }); continue }
      if (opts.dryRun) { report.push({ mandate: link.id, brand, action: 'would charge', detail: `${next.due} try ${next.try} ${planOf(link).totalMinor}` }); continue }
      const id = await chargeCycle(state, next)
      report.push({ mandate: link.id, brand, action: 'charged', detail: `${next.due} try ${next.try} ${id}` })
    } catch (e) {
      report.push({ mandate: link.id, brand, action: 'error', detail: (e as Error)?.message })
    }
  }
  return report
}
