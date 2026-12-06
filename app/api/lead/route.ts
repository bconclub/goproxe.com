import { NextResponse } from 'next/server'
import { looksLikeJunkText } from '../../lib/junkLead'
import { sendCapiEventResult, deriveEventId, matchKeys, type CapiEvent } from '../../lib/metaCapi'
import { upsertProxeLead, updateProxeBooking, stampMetaSent } from '../../lib/leadsSupabase'

/**
 * Lead sink → PROXe/Beacon Supabase (`all_leads`) + Google Sheet.
 *
 * The browser POSTs captured leads here; this server route fans each lead out to
 * two places, in parallel, neither blocking the other:
 *   1. The shared PROXe/Beacon Supabase — goproxe.com dogfoods PROXe, so form
 *      leads land in the SAME `all_leads` the product runs on, tagged brand +
 *      source (see `app/lib/leadsSupabase.ts`). This is the source of truth.
 *   2. A Google Apps Script Web App bound to a sheet — a human-readable backup
 *      (see `google-apps-script/leads-sheet.gs`).
 * Both targets are server-only env vars, so neither URL/key ships to the client.
 *
 * Two payload kinds:
 *   { type: 'lead',    name, email, phone, brandName, websiteUrl, source }
 *   { type: 'booking', email, bookingLabel, bookingTime }
 * Both sinks upsert onto the existing lead (sheet by email, Supabase by phone /
 * email) so the booking update lands on the same row as the original lead.
 *
 * Never throws to the client — a failed write must not break the UX. The lead is
 * also in GA (`form_completed`) and the visitor's localStorage.
 */

const WEBHOOK_URL = process.env.LEADS_WEBHOOK_URL

interface LeadPayload {
  /** Shared with the browser's pixel call so Meta deduplicates the pair. */
  eventId?: string
  /** Meta's own browser cookies — they materially improve match quality. */
  fbp?: string
  fbc?: string
  /** Page the conversion happened on. */
  sourceUrl?: string
  type?: 'lead' | 'booking'
  name?: string
  email?: string
  phone?: string
  brandName?: string
  businessType?: string
  websiteUrl?: string
  source?: string
  bookingLabel?: string
  bookingTime?: string
  /** Saved while typing, before the call was asked for: a lead, not a conversion. */
  partial?: boolean
  /** A later save for an already-reported Lead: not a second conversion. */
  followUp?: boolean
  // First-touch attribution
  channel?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  referrer?: string
  landingPage?: string
}

/** Forward the lead to the Google Sheet backup. Resolves a status, never throws. */
async function forwardToSheet(body: LeadPayload): Promise<'ok' | 'not_configured' | 'error'> {
  if (!WEBHOOK_URL) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[api/lead] LEADS_WEBHOOK_URL not set — lead not written to sheet:', {
        type: body.type,
        email: body.email,
      })
    }
    return 'not_configured'
  }
  try {
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: body.type ?? 'lead',
        name: body.name ?? '',
        email: body.email ?? '',
        phone: body.phone ?? '',
        brand: body.brandName ?? '',
        website: body.websiteUrl ?? '',
        source: body.source ?? '',
        bookingDate: body.bookingLabel ?? '',
        bookingTime: body.bookingTime ?? '',
        channel: body.channel ?? '',
        utmSource: body.utmSource ?? '',
        utmMedium: body.utmMedium ?? '',
        utmCampaign: body.utmCampaign ?? '',
        referrer: body.referrer ?? '',
        landingPage: body.landingPage ?? '',
        receivedAt: new Date().toISOString(),
      }),
      // Apps Script web apps 302-redirect to googleusercontent; follow it.
      redirect: 'follow',
    })
    if (!res.ok) {
      console.error('[api/lead] sheet webhook returned', res.status)
      return 'error'
    }
    return 'ok'
  } catch (err) {
    console.error('[api/lead] sheet forward failed', err)
    return 'error'
  }
}

/** Push the lead into the shared PROXe/Beacon Supabase. Resolves, never throws. */
async function forwardToSupabase(body: LeadPayload): Promise<string> {
  try {
    const result =
      body.type === 'booking'
        ? await updateProxeBooking(body)
        : await upsertProxeLead(body)
    return result.ok ? 'ok' : result.reason
  } catch (err) {
    console.error('[api/lead] supabase forward threw', err)
    return 'db_error'
  }
}

export async function POST(request: Request) {
  let body: LeadPayload
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, reason: 'bad_request' }, { status: 400 })
  }

  // Keyboard-mash names and brands ("wdwdwd") are not leads: they never reach
  // the dashboard, the sheet or Meta (Z, 4 Dec 2026).
  if (looksLikeJunkText(body.name) || looksLikeJunkText(body.brandName)) {
    console.log('[api/lead] junk name, not saved', { source: body.source })
    return NextResponse.json({ ok: false, reason: 'bad_name' }, { status: 400 })
  }

  // Fan out to both sinks in parallel. The Supabase row is the source of truth;
  // the sheet is a backup. We report ok if EITHER captured the lead, so a single
  // sink being unconfigured/down never breaks the form UX.
  const [supabase, sheet] = await Promise.all([
    forwardToSupabase(body),
    forwardToSheet(body),
  ])

  const captured = supabase === 'ok' || sheet === 'ok'

  // Server-side twin of the browser's Lead/Schedule pixel event. The browser
  // fires the pixel; this fires the same conversion from our server so the
  // slice that ad blockers and iOS drop still reaches Meta.
  //
  // Deduplication: the client sends `eventId` and uses the SAME id for its
  // pixel call, so Meta merges the pair into one conversion. When it is absent
  // (older clients, server-to-server callers) the id is derived from the
  // contact details, which is stable for the same person and still dedupes a
  // retry — but a browser that fired an unmatched pixel id would double-count,
  // which is why the client passes one.
  // Meta optimises toward whatever we report as Lead, so only a real enquiry
  // counts: name + phone + brand (Z, 9 Oct 2026). A bare number (hero "Call me
  // back", "Call me now") still saves the lead and still dials; it just is not
  // a conversion. Z accepted the higher cost per lead: a bare-number Lead (7 Oct)
  // taught the ads to find people who type a number and never become customers,
  // and 30 of 41 Closed Lost leads in 45 days came from Meta ads.
  // History: 5-6 Oct required name + brand BEFORE the call, which cut leads to
  // zero. Not that: the call never waits, only the Meta event does.
  const phoneDigits = (body.phone || '').replace(/\D/g, '')
  // Z, 6 Dec 2026: a form fill sends Meta nothing (no Enquiry). The site
  // only reports a real booking (Schedule), and only with name + brand name +
  // phone. Lead and QualifiedLead come from PROXe core, behind the same rule.
  const complete = Boolean(body.name?.trim()) && Boolean(body.brandName?.trim()) && phoneDigits.length >= 10
  const notAConversion =
    body.businessType === 'job_seeker' ||
    body.partial === true ||
    body.followUp === true ||
    body.type !== 'booking' ||
    !complete
  if (captured && !notAConversion) {
    const isBooking = body.type === 'booking'
    const seed = `${body.email || ''}|${body.phone || ''}|${body.type}`
    // The site never says "Lead" any more (Z, 20 Oct 2026). A form fill is an
    // Enquiry: Meta records it but cannot optimise on it. "Lead" goes only from
    // PROXe core, once a person marks the lead good or a real booking exists:
    // "Free Fire" and "Golu" (name + phone + one-letter brand) were each sent as
    // a Lead within two minutes, and the ads learn from every one of those.
    const eventName = isBooking ? 'Schedule' : 'Enquiry'
    const eventId = body.eventId || deriveEventId(isBooking ? 'sched' : 'lead', seed)
    const capiEvent = {
      eventName,
      eventId,
      eventSourceUrl: body.sourceUrl,
      user: {
        email: body.email,
        phone: body.phone,
        firstName: body.name?.split(' ')[0],
        clientIp:
          request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
          request.headers.get('x-real-ip'),
        userAgent: request.headers.get('user-agent'),
        fbp: body.fbp,
        fbc: body.fbc,
      },
      custom: { source: body.source, lead_type: body.type },
    } satisfies CapiEvent
    void sendCapiEventResult(capiEvent).then((r) =>
      // On the lead row, so the admin Meta tab shows what the site told Meta:
      // the details it carried (keys), Meta's answer, and, when this server
      // could not send (no token here), the ready event as `relay` for PROXe
      // core's cron to send with core's own token.
      stampMetaSent({ phone: body.phone, email: body.email }, eventName, {
        events: [eventName], event_id: eventId, source: body.source, sent: r.sent,
        keys: matchKeys(r.item),
        ...(r.sent ? { fbtrace: r.fbtrace ?? null, events_received: r.eventsReceived ?? null } : { error: r.error }),
        ...(r.sent || !r.item || r.error?.startsWith('http_4') ? {} : { relay: r.item }),
      }),
    )
  }

  return NextResponse.json({ ok: captured, supabase, sheet })
}
