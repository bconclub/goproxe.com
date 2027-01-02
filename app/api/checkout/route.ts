import { NextResponse } from 'next/server'
import {
  getDodoClient,
  getCoreProductId,
  getSeatProductId,
  getBillingCurrency,
  getSiteUrl,
  INCLUDED_SEATS,
  type Market,
} from '../../lib/dodo'
import { markCheckoutStarted } from '../../lib/leadsSupabase'
import { razorpayConfigured, createPlan, createSubscription, cleanNotes } from '../../lib/razorpay'
import { quote, formatMoney, parseLineMonthly, parseTerm, termQuote, TERMS } from '../../lib/billing/pricing'
import { isCountry } from '../../lib/billing/countries'
import { needsBankTier, createBankMandate } from '../../lib/billing/bank'

/**
 * Checkout session → Razorpay (INR, when its keys are set) or Dodo Payments.
 *
 * PROVIDER CHOICE, in one place: market 'inr' AND `razorpayConfigured()`
 * (RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET both set) → Razorpay subscription,
 * `checkoutUrl` is its hosted authorisation link. Everything else (USD, or INR
 * with no Razorpay keys) → the Dodo path below, untouched. One exception (Z,
 * 29 Dec 2026): a USD free trial (/onboarding, buyer outside India) is Razorpay too. A Razorpay failure
 * does NOT fall back to Dodo: the two tax the sale differently, and the buyer
 * was already shown Razorpay's total.
 *
 * The browser POSTs the plan the visitor picked; this server route opens a
 * hosted Dodo checkout and hands back the URL to redirect to. The API key stays
 * server-side.
 *
 * Body:
 *   {
 *     market?: 'inr' | 'usd',   // which price point — defaults to INR (home market)
 *     seats?: number,           // TOTAL seats wanted; anything over the 2 included
 *                               // is added as add-on quantity
 *     name?, email?, brandName? // prefill, all optional
 *   }
 *
 * Response: { ok: true, checkoutUrl, sessionId } — the caller redirects to
 * `checkoutUrl`. On failure it returns ok:false with a reason and never throws,
 * so a misconfigured integration degrades to "talk to sales" rather than a 500.
 */

export const runtime = 'nodejs'

/**
 * Dodo requires E.164 ('+' then digits). The landing form accepts anything,
 * and a bare local number ("9876543210") made Dodo reject the whole session —
 * the buyer then got silently bounced to the sales calendar instead of
 * payment. Coerce the obvious shapes; return null when unsure so the phone is
 * simply omitted and Dodo collects it on the hosted page.
 */
function normalizeE164(raw: string | undefined, market: Market): string | null {
  if (!raw) return null
  const cleaned = raw.trim().replace(/[^\d+]/g, '')
  const digits = cleaned.replace(/\D/g, '')
  if (cleaned.startsWith('+')) {
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null
  }
  // Bare national number: assume the market's home country.
  if (digits.length === 10) return market === 'inr' ? `+91${digits}` : `+1${digits}`
  // Country code typed without the '+'.
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`
  return null
}

interface CheckoutPayload {
  market?: Market
  seats?: number
  name?: string
  email?: string
  phone?: string
  brandName?: string
  /**
   * Buyer's GSTIN, collected on /deploy. Its presence is what turns an Indian
   * sale into a reverse-charge sale: 18% is not levied, the buyer self-assesses
   * and claims input credit. Until this existed, every Indian business was
   * silently billed as B2C and found out afterwards.
   */
  gstin?: string
  /** Where the click came from, carried into Dodo metadata + the lead row. */
  source?: string
  /** monthly (default) | quarterly | yearly. Non-monthly is Razorpay only. */
  term?: string
  /** Buyer's country (ISO code) from /onboarding. It decides currency and tax. */
  country?: string
  /** Their tax number outside India (TRN, VAT number), kept in notes for the invoice. */
  taxId?: string
  /**
   * Free trial, Razorpay only (used by /onboarding). The buyer authorises now with
   * Razorpay's small refundable check; the first charge lands TRIAL_DAYS later.
   */
  trial?: boolean
  /** Billing address typed on /onboarding, kept in notes for the GST invoice. */
  address?: string
  /**
   * ISO time of the first charge, for a client who has already paid up to that
   * day (dashboard Billing, config.billingStartsOn). Razorpay only; must be
   * 5 minutes to 100 days ahead or the request is refused, never dropped.
   */
  startAt?: string
  /**
   * The dashboard's word that this workspace is on the bank tier (it went above
   * ₹15,000 once and stays there, Z 17 Dec 2026). Dashboard Billing only.
   */
  bankTier?: boolean
  /**
   * Monthly rent of the client's own phone numbers, paise before GST (Z, 24 Dec
   * 2026). Dashboard Billing only; echoed back so it can check it was charged.
   */
  lineMonthlyMinor?: number
}

/** Free-trial length for /onboarding checkouts. */
const TRIAL_DAYS = 7

/** startAt as Unix seconds when it is a sane future date; null if not given; 'bad' if unusable. */
function parseStartAt(v: unknown, now = Date.now()): number | null | 'bad' {
  if (v === undefined || v === null || v === '') return null
  const t = Date.parse(String(v))
  if (!Number.isFinite(t) || t < now + 5 * 60_000 || t > now + 100 * 24 * 3600_000) return 'bad'
  return Math.floor(t / 1000)
}

/**
 * Shape check only: state code, PAN, entity digit, 'Z', checksum. NOT a claim
 * that the number is registered, which needs a GSTN lookup. Mirrors
 * `app/lib/billing/pricing.ts` so the page and this route cannot disagree about
 * which tax case a buyer is in.
 */
function isPlausibleGstin(gstin: string | undefined): boolean {
  const g = String(gstin ?? '').trim().toUpperCase()
  return /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)
}

export async function POST(request: Request) {
  let body: CheckoutPayload
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, reason: 'bad_request' }, { status: 400 })
  }

  const market: Market = body.market === 'usd' ? 'usd' : 'inr'
  // India pays rupees with GST, everyone else dollars without it. Never the mix.
  if (body.country !== undefined && (!isCountry(body.country) || (body.country === 'IN') !== (market === 'inr'))) {
    return NextResponse.json({ ok: false, reason: 'bad_country' }, { status: 400 })
  }
  if (market === 'inr' && razorpayConfigured()) {
    return razorpayCheckout(body)
  }
  // Never let a USD trial reach Dodo below: it ignores `trial` and would charge today.
  if (market === 'usd' && body.trial === true) {
    if (!razorpayConfigured()) return NextResponse.json({ ok: false, reason: 'not_configured' })
    return razorpayUsdTrial(body)
  }
  // 3-month and yearly terms exist only on Razorpay (INR).
  if (body.startAt) {
    return NextResponse.json({ ok: false, reason: 'start_date_not_offered' }, { status: 400 })
  }
  if (parseTerm(body.term) !== 'monthly') {
    return NextResponse.json({ ok: false, reason: 'term_not_offered' }, { status: 400 })
  }

  const client = getDodoClient()
  if (!client) {
    return NextResponse.json({ ok: false, reason: 'not_configured' })
  }

  const coreProductId = getCoreProductId(market)
  if (!coreProductId) {
    console.error('[api/checkout] no Core product configured for market', market)
    return NextResponse.json({ ok: false, reason: 'product_not_configured' })
  }

  // Seats: Core bundles INCLUDED_SEATS. Only bill the overflow.
  //
  // Seats ride as an ADD-ON on the Core cart line, never as a second product:
  // Dodo rejects two subscription products in one checkout with 422 "Only one
  // subscription product allowed per checkout" (hit live, 27 Aug). The env var
  // therefore holds an adn_* add-on id, attached to the Core products in Dodo.
  const requestedSeats = Number.isFinite(body.seats) ? Math.floor(Number(body.seats)) : INCLUDED_SEATS
  const extraSeats = Math.max(0, requestedSeats - INCLUDED_SEATS)
  const seatAddonId = extraSeats > 0 ? getSeatProductId(market) : null
  if (extraSeats > 0 && !seatAddonId) {
    // Don't silently drop paid seats — better to fail loudly than under-charge.
    console.error('[api/checkout] extra seats requested but no seat add-on configured', { market, extraSeats })
    return NextResponse.json({ ok: false, reason: 'seat_product_not_configured' })
  }

  const productCart = [
    {
      product_id: coreProductId,
      quantity: 1,
      ...(seatAddonId ? { addons: [{ addon_id: seatAddonId, quantity: extraSeats }] } : {}),
    },
  ]

  const origin = (() => {
    try { return new URL(request.url).origin } catch { return undefined }
  })()
  const siteUrl = getSiteUrl(origin)
  const billingCurrency = getBillingCurrency(market)

  const email = body.email?.trim()
  const name = body.name?.trim()
  const phone = normalizeE164(body.phone, market)

  // Reverse charge only exists for an Indian supply. A USD buyer typing an
  // Indian GSTIN does not create one, so the market gate comes first.
  const gstin = market === 'inr' && isPlausibleGstin(body.gstin) ? body.gstin!.trim().toUpperCase() : null
  const taxMode: 'b2c' | 'rcm' | 'international' =
    market !== 'inr' ? 'international' : gstin ? 'rcm' : 'b2c'
  const businessName = body.brandName?.trim()

  /**
   * Dodo pairs these two: it rejects `customer_business_name` without a
   * `tax_id`. Sent together or not at all, and only when we hold a well-formed
   * GSTIN. Typed loosely because the pair is not in the SDK's params type; the
   * retry below is what makes sending it safe regardless.
   */
  const taxFields: Record<string, unknown> = gstin
    ? { customer_business_name: businessName || name || 'Business' }
    : {}

  try {
    const sessionParams = {
      product_cart: productCart,
      ...(billingCurrency ? { billing_currency: billingCurrency } : {}),
      // Only send a customer object when we actually have an email — Dodo
      // collects it on the hosted page otherwise. Phone rides along so nothing
      // the buyer already typed on our form has to be typed again.
      ...(email
        ? {
            customer: {
              email,
              name: name || '',
              ...(phone ? { phone_number: phone } : {}),
              // Prefilled so a buyer who typed their GSTIN on /deploy does not
              // type it again on the payment page.
              ...(gstin ? { tax_id: gstin } : {}),
            },
          }
        : {}),
      ...taxFields,
      // NOTE: customer_business_name is deliberately NOT sent. Dodo rejects it
      // with 400 "customer_business_name cannot be provided without tax_id",
      // and we don't collect a GST/VAT number on the landing form. The brand
      // name still reaches us via metadata below.
      return_url: `${siteUrl}/thank-you?checkout=success`,
      // Marked so the landing page can tell a real abandonment apart from an
      // ordinary visit to the pricing anchor. Without the marker, walking away
      // from a hosted checkout was completely invisible to us.
      cancel_url: `${siteUrl}/?checkout=cancelled#pricing`,
      // A lean checkout: pay and get out. Everything below defaults to ON in
      // Dodo, so each line is a field or panel deliberately removed.
      customization: {
        theme: 'dark' as const,
        // The order summary defaults to expanded, which pushes the card fields
        // below the fold and re-opens the "is this the right price?" question
        // at the worst moment. Collapsed — still one tap away, not in the way.
        show_order_details: false,
        show_on_demand_tag: false,
      },
      feature_flags: {
        // We already quote by detected market and charge in that same currency
        // (lib/market.ts). A currency switcher on Dodo's page would let someone
        // see ₹9,999 here and be billed $149 there — the exact mismatch the
        // shared market detection exists to prevent.
        allow_currency_selection: false,
        // No public discount codes on founding pricing. An empty "promo code?"
        // box only invites people to leave and hunt for one.
        allow_discount_code: false,
        // On for a buyer who declared a GSTIN on /deploy, so Dodo validates it
        // and applies reverse charge. Off otherwise: a B2C buyer has nothing to
        // put in it and an empty tax field only costs completions.
        allow_tax_id: Boolean(gstin),
        // Off: stay on Dodo until the payment or mandate actually settles. With
        // it on, buyers were handed to /thank-you with status=pending before
        // any card was confirmed, saw "Payment received" and left (6 Oct).
        redirect_immediately: false,
      },
      // Only the zipcode is required. Street/city/state are not needed to bill a
      // subscription and every extra required field costs completions.
      minimal_address: true,
      // INR e-mandate ceiling. RBI recurring card payments authorise a maximum
      // amount up front; Dodo sends max(this, actual charge) and falls back to a
      // ₹15,000 default. At ₹9,999 the default happens to work, but it breaks
      // the moment a customer adds 6+ seats at ₹999 (₹15,993 > ₹15,000) — the
      // renewal would fail a month later, silently. Raising the ceiling costs
      // the customer nothing (they are still only charged the real amount) and
      // cannot be changed later without re-subscribing everyone.
      ...(market === 'inr' ? { mandate_min_amount_inr_paise: 2_500_000 } : {}),
      // Carried through to the webhook so we can match the payment back to the
      // lead without a second lookup.
      metadata: {
        market,
        seats: String(requestedSeats),
        source: body.source?.trim() || 'goproxe_pricing',
        // Carried so the webhook can write the right tax case onto the
        // subscription without re-deriving it. The mode is frozen at purchase:
        // adding a GSTIN later changes future invoices, never past ones.
        tax_mode: taxMode,
        ...(gstin ? { gstin } : {}),
        ...(body.brandName?.trim() ? { brand_name: body.brandName.trim() } : {}),
      },
    }

    let session
    try {
      session = await client.checkoutSessions.create(sessionParams)
    } catch (err) {
      // Anything Dodo dislikes in the prefill must never cost the sale. Retry
      // once with only the fields we know it accepts and let the hosted page
      // collect the rest. The GSTIN still reaches us through metadata, so the
      // tax case is recorded correctly even when the prefill is rejected.
      if (!email) throw err
      console.error('[api/checkout] session failed with prefill attached, retrying bare', err)
      const bare = { ...sessionParams } as Record<string, unknown>
      delete bare.customer_business_name
      session = await client.checkoutSessions.create({
        ...(bare as typeof sessionParams),
        customer: { email, name: name || '' },
        customization: { ...sessionParams.customization },
        feature_flags: { ...sessionParams.feature_flags, allow_tax_id: Boolean(gstin) },
      })
    }

    if (!session.checkout_url) {
      console.error('[api/checkout] session created without a checkout_url', session.session_id)
      return NextResponse.json({ ok: false, reason: 'no_checkout_url' }, { status: 502 })
    }

    // Stamp the lead as "reached the payment page". Combined with the webhook
    // (which only writes on real money movement), this is what surfaces
    // abandoned checkouts. Awaited but non-fatal.
    await markCheckoutStarted({
      email,
      sessionId: session.session_id,
      market,
      source: body.source ?? null,
    })

    return NextResponse.json({
      ok: true,
      checkoutUrl: session.checkout_url,
      sessionId: session.session_id,
    })
  } catch (err) {
    console.error('[api/checkout] session creation failed', err)
    return NextResponse.json({ ok: false, reason: 'checkout_failed' }, { status: 502 })
  }
}

/**
 * USD free trial on Razorpay (/onboarding outside India): same plan and terms as
 * India, the included seats only, no GST. Card only: Razorpay takes foreign currency on
 * nothing else. The first charge lands TRIAL_DAYS after the buyer submits.
 */
async function razorpayUsdTrial(body: CheckoutPayload) {
  const term = parseTerm(body.term)
  if (body.startAt || body.lineMonthlyMinor) {
    return NextResponse.json({ ok: false, reason: 'not_offered' }, { status: 400 })
  }
  const q = termQuote({ seats: INCLUDED_SEATS, term, currency: 'USD', tax_mode: 'international' })
  const email = body.email?.trim() || null
  const phone = normalizeE164(body.phone, 'usd')
  const firstChargeAt = Math.floor(Date.now() / 1000) + TRIAL_DAYS * 86400
  const notes = cleanNotes({
    trial_until: new Date(firstChargeAt * 1000).toISOString().slice(0, 10),
    market: 'usd',
    term,
    country: body.country ?? null,
    tax_id: body.taxId?.trim().slice(0, 40) || null,
    seats: q.seats,
    source: body.source?.trim() || 'trial_page',
    tax_mode: 'international',
    subtotal_minor: q.subtotal,
    total_minor: q.grand_total,
    brand_name: body.brandName?.trim() || null,
    email,
    name: body.name?.trim() || null,
    phone,
  })
  try {
    const plan = await createPlan({
      name: term === 'monthly' ? 'PROXe Core' : `PROXe Core (${term === 'yearly' ? 'yearly' : '3 months'})`,
      description: `${formatMoney(q.grand_total, 'USD')}, billed ${TERMS[term].label}`,
      amountMinor: q.grand_total,
      currency: 'USD',
      period: term === 'yearly' ? 'yearly' : 'monthly',
      interval: term === 'quarterly' ? 3 : 1,
      notes,
    })
    const sub = await createSubscription({ planId: plan.id, notes, startAt: firstChargeAt, ...(term === 'monthly' ? {} : { totalCount: term === 'yearly' ? 10 : 40 }), notifyEmail: email, notifyPhone: phone })
    if (!sub.short_url) {
      console.error('[api/checkout] razorpay USD subscription created without a short_url', sub.id)
      return NextResponse.json({ ok: false, reason: 'no_checkout_url' }, { status: 502 })
    }
    await markCheckoutStarted({ email, sessionId: sub.id, market: 'usd', source: body.source ?? null, provider: 'razorpay' })
    return NextResponse.json({
      ok: true,
      checkoutUrl: sub.short_url,
      sessionId: sub.id,
      provider: 'razorpay',
      subscriptionId: sub.id,
      startAt: new Date(firstChargeAt * 1000).toISOString(),
    })
  } catch (err) {
    const e = err as { status?: number; code?: string | null; message?: string }
    console.error('[api/checkout] razorpay USD trial failed', e?.status, e?.code, e?.message)
    return NextResponse.json({ ok: false, reason: 'checkout_failed' }, { status: 502 })
  }
}

/**
 * INR on Razorpay.
 *
 * A Razorpay plan has one fixed amount, so each checkout gets its own plan for
 * the exact monthly total and a subscription on it. PROXe is the seller here
 * (Razorpay is not a merchant of record), so 18% GST is on top in every case;
 * a GSTIN changes nothing about the amount and is recorded in `notes` for the
 * invoice. All money is integer paise from `quote()`.
 */
async function razorpayCheckout(body: CheckoutPayload) {
  const requestedSeats = Number.isFinite(body.seats) ? Math.floor(Number(body.seats)) : INCLUDED_SEATS
  const term = parseTerm(body.term)
  const lineMonthly = parseLineMonthly(body.lineMonthlyMinor)
  if (lineMonthly === null || (lineMonthly > 0 && !body.source?.trim().startsWith('dashboard_billing'))) {
    return NextResponse.json({ ok: false, reason: 'bad_line_amount' }, { status: 400 })
  }
  const q = termQuote({ seats: requestedSeats, term, tax_mode: 'gst', line_monthly: lineMonthly })
  const startAt = parseStartAt(body.startAt)
  if (startAt === 'bad' || (startAt && body.trial === true)) return NextResponse.json({ ok: false, reason: 'bad_start_date' }, { status: 400 })

  const email = body.email?.trim() || null
  const name = body.name?.trim() || null
  const phone = normalizeE164(body.phone, 'inr')
  const gstin = isPlausibleGstin(body.gstin) ? body.gstin!.trim().toUpperCase() : null
  const brandName = body.brandName?.trim() || null
  const source = body.source?.trim() || 'goproxe_pricing'
  const trial = body.trial === true
  const address = body.address?.trim().slice(0, 256) || null
  // Trial: the first charge lands TRIAL_DAYS from now; authorising today costs nothing.
  const firstChargeAt = trial ? Math.floor(Date.now() / 1000) + TRIAL_DAYS * 86400 : null
  const firstChargeDay = firstChargeAt ? new Date(firstChargeAt * 1000).toISOString().slice(0, 10) : null

  const planName = [
    'PROXe Core',
    q.billable_seats > 0 ? `${q.billable_seats} extra seat${q.billable_seats === 1 ? '' : 's'}` : null,
    lineMonthly > 0 ? 'phone number' : null,
  ].filter(Boolean).join(' + ')
  const termName = term === 'monthly' ? planName : `${planName} (${term === 'yearly' ? 'yearly' : '3 months'})`
  const notes = cleanNotes({
    // Razorpay keeps at most 15 notes, and cleanNotes drops whatever comes after
    // the 15th; `months` (implied by term) makes room for the trial or phone number keys.
    ...(term === 'monthly' ? {} : trial || lineMonthly > 0 ? { term } : { term, months: q.months }),
    ...(lineMonthly > 0 ? { line_monthly_minor: lineMonthly } : {}),
    ...(trial ? { trial_until: firstChargeDay } : {}),
    ...(startAt ? { first_charge: new Date(startAt * 1000).toISOString().slice(0, 10) } : {}),
    market: 'inr',
    seats: q.seats,
    source,
    tax_mode: 'gst',
    subtotal_minor: q.subtotal,
    gst_minor: q.tax,
    total_minor: q.grand_total,
    gstin,
    brand_name: brandName,
    email,
    name,
    phone,
    billing_address: address,
  })

  // Bank tier (Z, 17 Dec 2026): a dashboard Billing checkout whose charge is
  // above ₹15,000, or a workspace already on the tier, gets the eNACH-only
  // bank mandate link. No card, no UPI. Public goproxe.com pages are unchanged.
  if (source.startsWith('dashboard_billing') && !trial && needsBankTier(q.grand_total, body.bankTier === true)) {
    if (!email || !name || !phone) return NextResponse.json({ ok: false, reason: 'bank_details_missing' }, { status: 400 })
    try {
      const link = await createBankMandate({
        name,
        email,
        contact: phone,
        description: `${termName} for ${brandName || 'your business'}: ${formatMoney(q.grand_total, 'INR')} with GST, billed ${TERMS[term].label} from your bank account.`,
        totalMinor: q.grand_total,
        notes: {
          term,
          seats: q.seats,
          source,
          total_minor: q.grand_total,
          subtotal_minor: q.subtotal,
          gst_minor: q.tax,
          ...(lineMonthly > 0 ? { line_monthly_minor: lineMonthly } : {}),
          first_charge: startAt ? new Date(startAt * 1000 + 330 * 60_000).toISOString().slice(0, 10) : null,
          brand_name: brandName,
          plan_name: termName,
          gstin,
          billing_address: address,
        },
      })
      if (!link.short_url) return NextResponse.json({ ok: false, reason: 'no_checkout_url' }, { status: 502 })
      return NextResponse.json({
        ok: true,
        checkoutUrl: link.short_url,
        sessionId: link.id,
        provider: 'bank',
        subscriptionId: link.id,
        lineMonthlyMinor: lineMonthly,
        startAt: startAt ? new Date(startAt * 1000).toISOString() : null,
      })
    } catch (err) {
      const e = err as { status?: number; code?: string | null; message?: string }
      console.error('[api/checkout] bank mandate failed', e?.status, e?.code, e?.message)
      return NextResponse.json({ ok: false, reason: 'bank_mandate_failed', detail: e?.message || null }, { status: 502 })
    }
  }

  try {
    const plan = await createPlan({
      name: termName,
      description: `${formatMoney(q.subtotal, 'INR')} + 18% GST ${formatMoney(q.tax, 'INR')}, billed ${TERMS[term].label}`,
      amountMinor: q.grand_total,
      currency: 'INR',
      // Razorpay has no quarterly period: 3 months is monthly with interval 3.
      period: term === 'yearly' ? 'yearly' : 'monthly',
      interval: term === 'quarterly' ? 3 : 1,
      notes,
    })
    const sub = await createSubscription({
      planId: plan.id,
      notes,
      // Ten years of cycles whatever the term (120 monthly, 40 quarterly, 10 yearly).
      ...(term === 'monthly' ? {} : { totalCount: term === 'yearly' ? 10 : 40 }),
      ...(startAt ? { startAt } : {}),
      notifyEmail: email,
      notifyPhone: phone,
      ...(firstChargeAt ? { startAt: firstChargeAt } : {}),
    })
    if (!sub.short_url) {
      console.error('[api/checkout] razorpay subscription created without a short_url', sub.id)
      return NextResponse.json({ ok: false, reason: 'no_checkout_url' }, { status: 502 })
    }

    await markCheckoutStarted({
      email,
      sessionId: sub.id,
      market: 'inr',
      source: body.source ?? null,
      provider: 'razorpay',
    })

    return NextResponse.json({
      ok: true,
      checkoutUrl: sub.short_url,
      // Same key the Dodo path returns; for Razorpay it is the subscription id.
      sessionId: sub.id,
      provider: 'razorpay',
      subscriptionId: sub.id,
      lineMonthlyMinor: lineMonthly,
      // Echoed so the dashboard can confirm nothing is charged before this.
      startAt: startAt ? new Date(startAt * 1000).toISOString() : null,
    })
  } catch (err) {
    const e = err as { status?: number; code?: string | null; message?: string }
    console.error('[api/checkout] razorpay checkout failed', e?.status, e?.code, e?.message)
    return NextResponse.json({ ok: false, reason: 'checkout_failed' }, { status: 502 })
  }
}
