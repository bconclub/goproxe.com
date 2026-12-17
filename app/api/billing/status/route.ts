import { NextResponse } from 'next/server'
import { getDodoClient, getSiteUrl } from '../../../lib/dodo'
import {
  explicitProvider,
  razorpayConfigured,
  shouldTryRazorpayAfterDodo,
  loadBillingStatus,
} from '../../../lib/razorpay'
import { buildOffer, findSwitch, isSwitched, stopDodo } from '../../../lib/billing/switch'
import { loadMandate, buildBankStatus } from '../../../lib/billing/bank'

/**
 * Billing status for one subscription, read by the PROXe brand dashboards.
 *
 * GET /api/billing/status?subscription_id=sub_…[&provider=razorpay]
 *
 * Dodo and Razorpay subscription ids both start with `sub_`. A dashboard whose
 * subscription is on Razorpay sends `provider=razorpay`; the body has the same
 * keys either way (plus `provider`). Without the param the id is looked up on
 * Dodo as always, and only if Dodo does not know it (404, or Dodo is not
 * configured) and the id has Razorpay's 19-character shape is Razorpay tried.
 *
 * The dashboards show a Billing page and a red "payment failed" bar from this.
 * They call here instead of Dodo because the Dodo key lives only on this server:
 * it controls every PROXe payment and must never be copied into brand envs.
 * The pay button goes to /pay/<subscription_id>, returned as `pay_url`.
 *
 * Same key model as /pay and /api/checkout/resume: the subscription id is
 * random and unpublished, and only status/amount/dates come back, never the
 * customer's name, email or address.
 */

export const runtime = 'nodejs'

/** Dashboards live on <brand>.proxe.si and a few legacy brand hosts. */
function corsHeaders(origin: string | null): Record<string, string> {
  const allowed =
    !!origin &&
    (/^https:\/\/([a-z0-9-]+\.)*proxe\.si$/.test(origin) ||
      /^https:\/\/([a-z0-9-]+\.)*goproxe\.com$/.test(origin) ||
      /^https:\/\/proxe\.(lokazen\.in|bconclub\.com|bybo\.in|axlrate\.com)$/.test(origin) ||
      /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin) ||
      /^http:\/\/localhost(:\d+)?$/.test(origin))
  return allowed
    ? { 'Access-Control-Allow-Origin': origin!, Vary: 'Origin', 'Access-Control-Allow-Methods': 'GET, OPTIONS' }
    : { Vary: 'Origin' }
}

export function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request.headers.get('origin')) })
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const headers = { ...corsHeaders(request.headers.get('origin')), 'Cache-Control': 'no-store' }
  const subscriptionId = url.searchParams.get('subscription_id')?.trim()
  // Bank tier (eNACH mandate link, inv_…), Z 17 Dec 2026.
  if (subscriptionId?.startsWith('inv_') && url.searchParams.get('provider') === 'bank') {
    if (!razorpayConfigured()) return NextResponse.json({ error: 'not_configured' }, { status: 503, headers })
    try {
      return NextResponse.json(buildBankStatus(await loadMandate(subscriptionId)), { headers })
    } catch (err) {
      const upstream = (err as { status?: number })?.status
      const status = upstream === 404 || upstream === 400 ? 404 : 502
      if (status === 502) console.error('[api/billing/status] bank', subscriptionId, upstream)
      return NextResponse.json({ error: status === 404 ? 'not_found' : 'upstream_error' }, { status, headers })
    }
  }
  if (!subscriptionId?.startsWith('sub_')) {
    return NextResponse.json({ error: 'subscription_id required' }, { status: 400, headers })
  }

  const providerParam = url.searchParams.get('provider')
  const razorpayStatus = async () => {
    try {
      return NextResponse.json(await loadBillingStatus(subscriptionId, getSiteUrl(url.origin)), { headers })
    } catch (err) {
      const upstream = (err as { status?: number })?.status
      // Razorpay answers 400 to an id it does not recognise, as well as 404.
      const status = upstream === 404 || upstream === 400 ? 404 : 502
      if (status === 502) console.error('[api/billing/status] razorpay', subscriptionId, upstream)
      return NextResponse.json({ error: status === 404 ? 'not_found' : 'upstream_error' }, { status, headers })
    }
  }
  if (explicitProvider(providerParam) === 'razorpay') {
    if (!razorpayConfigured()) return NextResponse.json({ error: 'not_configured' }, { status: 503, headers })
    return razorpayStatus()
  }

  const client = getDodoClient()
  if (!client) {
    if (shouldTryRazorpayAfterDodo(providerParam, subscriptionId)) return razorpayStatus()
    return NextResponse.json({ error: 'not_configured' }, { status: 503, headers })
  }

  try {
    const sub = await client.subscriptions.retrieve(subscriptionId)

    // A plan being moved to Razorpay (see lib/billing/switch). Once the client
    // has approved the Razorpay mandate, that subscription IS their plan: answer
    // with it, and make sure Dodo takes nothing more. A lookup failure must not
    // take the status down, so it degrades to the plain Dodo answer.
    const moved = await findSwitch(subscriptionId).catch((err) => {
      console.error('[api/billing/status] switch lookup', subscriptionId, (err as { status?: number })?.status)
      return null
    })
    if (isSwitched(moved)) {
      await stopDodo(client, sub).catch((err) =>
        console.error('[api/billing/status] could not stop Dodo after switch', subscriptionId, err)
      )
      try {
        const payload = await loadBillingStatus(moved!.id, getSiteUrl(url.origin))
        return NextResponse.json({ ...payload, switched_from: subscriptionId }, { headers })
      } catch (err) {
        console.error('[api/billing/status] switched plan unreadable', moved!.id, (err as { status?: number })?.status)
      }
    }
    const [product, payments] = await Promise.all([
      client.products.retrieve(sub.product_id).catch(() => null),
      client.payments.list({ subscription_id: subscriptionId, page_size: 25 }).catch(() => null),
    ])
    const items = payments?.items ?? []
    const last = items[0] ?? null
    /**
     * Every open of a /pay link mints a dues invoice that sits at
     * requires_payment_method until paid. Those are not attempts: on 23 Oct one
     * sat on top of Ahoy's failed UPI payment and the dashboard read "not paid
     * yet" instead of "failed". The last real attempt skips them.
     */
    // Unpaid /pay invoices expire to 'cancelled' after ~15 min: not attempts either.
    const lastTry =
      items.find((p) => p.status && !p.status.startsWith('requires_') && p.status !== 'cancelled') ?? null
    // Set once periodPayment is known (below): a paid period reports that payment.
    let attempt = lastTry
    // The list view has no failure reason; fetch it only when there was one.
    let attemptError =
      attempt?.status === 'failed'
        ? ((await client.payments.retrieve(attempt.payment_id).catch(() => null))?.error_code ?? null)
        : null
    // Recurring prices carry `price`, usage-based ones `fixed_price`.
    const plan = product?.price as
      | { price?: number; fixed_price?: number; currency?: string; tax_inclusive?: boolean | null }
      | undefined
    const planAmount = plan?.price ?? plan?.fixed_price ?? null
    /**
     * The current period is paid when a full-price payment succeeded at or after
     * the last billing date. Dodo can leave a subscription on_hold after the
     * money lands: Ahoy's 22 Oct UPI autopay showed failed, put the subscription
     * on hold, then flipped to succeeded on 26 Oct and Dodo never reactivated it.
     * The money decides, not the stale status.
     */
    const periodStart = sub.previous_billing_date ? Date.parse(sub.previous_billing_date) - 60 * 60 * 1000 : null
    const periodPayment =
      periodStart !== null && planAmount
        ? (items.find(
            (p) =>
              p.status === 'succeeded' &&
              Date.parse(p.created_at) >= periodStart &&
              p.total_amount >= planAmount * 0.99
          ) ?? null)
        : null
    // What Dodo says ('past_due' is newer than this SDK's union), and what it means.
    const dodoStatus = sub.status as string
    const status = periodPayment && (dodoStatus === 'on_hold' || dodoStatus === 'past_due') ? 'active' : dodoStatus
    const needsPayment = status === 'on_hold' || status === 'past_due'
    if (periodPayment && attempt?.status === 'failed' && Date.parse(attempt.created_at) >= periodStart!) {
      // A retry that failed after the period was already paid is noise.
      attempt = periodPayment
      attemptError = null
    }
    /**
     * One word for the dashboard bar. Z's rule (23 Oct): red only on a real
     * failure, nothing at all for processing or not-yet-paid. A client
     * cancelling their own payment request is still a failure (Z corrected
     * this the same day); 'due' means owed with no attempt yet.
     */
    /**
     * A grace period we granted by hand (subscription metadata.grace_until,
     * ISO date). Dodo won't reactivate or re-date an on_hold subscription
     * without a payment, so an extra trial week is recorded here and the
     * dashboards stay quiet until it ends (Ahoy, 26 Oct).
     */
    const graceUntil = typeof sub.metadata?.grace_until === 'string' ? sub.metadata.grace_until : null
    const inGrace = !!graceUntil && Date.parse(graceUntil) > Date.now()
    const paymentState: 'ok' | 'processing' | 'failed' | 'due' | 'grace' =
      inGrace && needsPayment
        ? 'grace'
        : attempt?.status === 'processing'
        ? 'processing'
        : !needsPayment
          ? 'ok'
          : attempt?.status === 'failed'
            ? 'failed'
            : 'due'

    return NextResponse.json(
      {
        subscription_id: sub.subscription_id,
        status,
        // Raw Dodo status; differs from `status` only when a paid period is stuck on_hold.
        dodo_status: dodoStatus,
        // The plan's own price and currency. The subscription object reports
        // Dodo's USD settlement figure (Ahoy's ₹9,999 plan reads as 10516 USD),
        // which is not what the client is charged.
        amount_minor: planAmount ?? sub.recurring_pre_tax_amount,
        currency: plan?.currency ?? sub.currency,
        tax_inclusive: plan?.tax_inclusive ?? sub.tax_inclusive,
        interval: sub.payment_frequency_interval,
        next_billing_date: sub.next_billing_date,
        previous_billing_date: sub.previous_billing_date,
        cancel_at_next_billing_date: sub.cancel_at_next_billing_date,
        product_name: product?.name ?? null,
        // What the client bought, without Dodo's checkout variant ("(India)",
        // "- 7 Day Trial", "- 3 Months"): those describe the link we sent.
        plan_name: product?.name?.split(/\s+[-(]/)[0]?.trim() || null,
        last_payment: last
          ? {
              status: last.status,
              amount_minor: last.total_amount,
              currency: last.currency,
              payment_method: last.payment_method ?? null,
              error_code: last.status === 'failed' ? attemptError : null,
              created_at: last.created_at,
            }
          : null,
        last_attempt: attempt
          ? {
              status: attempt.status,
              amount_minor: attempt.total_amount,
              currency: attempt.currency,
              payment_method: attempt.payment_method ?? null,
              error_code: attemptError,
              created_at: attempt.created_at,
            }
          : null,
        payment_state: paymentState,
        // Set while a hand-granted grace period runs: show no bar, no pay button.
        grace_until: inGrace ? graceUntil : null,
        // Paid bills with Dodo's invoice PDF, newest first.
        invoices: items
          .filter((p) => p.status === 'succeeded' && p.invoice_url)
          .map((p) => ({
            payment_id: p.payment_id,
            amount_minor: p.total_amount,
            currency: p.currency,
            created_at: p.created_at,
            invoice_url: p.invoice_url,
          })),
        // on_hold / past_due: money is owed (see payment_state for the bar).
        needs_payment: needsPayment,
        pay_url: `${getSiteUrl(url.origin)}/pay/${encodeURIComponent(subscriptionId)}`,
        // Present only when this plan can move to Razorpay; the dashboard decides when to show it.
        switch_offer: buildOffer(sub, plan?.currency, needsPayment, moved),
      },
      { headers }
    )
  } catch (err) {
    const status = (err as { status?: number })?.status === 404 ? 404 : 502
    if (status === 404 && shouldTryRazorpayAfterDodo(providerParam, subscriptionId)) return razorpayStatus()
    if (status === 502) console.error('[api/billing/status]', subscriptionId, err)
    return NextResponse.json({ error: status === 404 ? 'not_found' : 'upstream_error' }, { status, headers })
  }
}
