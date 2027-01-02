import { PRICING, TERMS } from './billing/pricing'
import { CORE_ALLOWANCE, CORE_DIALER_MINUTES, GST_PERCENT, HIGHER_PLAN, LEAD_PACKS, TOP_UP_VALID_MONTHS, VOICE_PACKS } from './billing/plan'

/**
 * The plans as plain data for AI assistants: /llms.txt, /api/plans and
 * /openapi.json all read this, and it reads the same constants as /pricing.
 * Undecided facts (the 3,000 plan's seats) are left out, not guessed.
 */
export const SITE = 'https://goproxe.com'

export const PLAN_FACTS = {
  currency: 'INR',
  gst: `Prices exclude ${GST_PERCENT}% GST`,
  outside_india: {
    currency: 'USD',
    note: 'Same plans everywhere. Outside India the 1,000-lead plan is billed in US dollars and PROXe adds no tax.',
    core_1000_price_per_month: {
      monthly: TERMS.monthly.core_monthly_usd / 100,
      three_months: TERMS.quarterly.core_monthly_usd / 100,
      twelve_months: TERMS.yearly.core_monthly_usd / 100,
    },
    how_to_buy: `${SITE}/onboarding`,
  },
  plans: [
    {
      id: 'core-1000',
      leads_per_month: CORE_ALLOWANCE.leads,
      ai_voice_minutes_per_month: CORE_ALLOWANCE.minutes,
      dialer_minutes_per_month: CORE_DIALER_MINUTES,
      team_seats: CORE_ALLOWANCE.seats,
      price_per_month: {
        monthly: TERMS.monthly.core_monthly_inr / 100,
        three_months: TERMS.quarterly.core_monthly_inr / 100,
        twelve_months: TERMS.yearly.core_monthly_inr / 100,
      },
      how_to_buy: `${SITE}/onboarding`,
    },
    {
      id: 'core-3000',
      leads_per_month: HIGHER_PLAN.leads,
      ai_voice_minutes_per_month: HIGHER_PLAN.minutes,
      dialer_minutes_per_month: HIGHER_PLAN.dialer,
      price_per_month: {
        monthly: HIGHER_PLAN.monthly_by_term.monthly,
        three_months: HIGHER_PLAN.monthly_by_term.quarterly,
        twelve_months: HIGHER_PLAN.monthly_by_term.yearly,
      },
      how_to_buy: `Talk to the team from ${SITE}/pricing`,
    },
    {
      id: 'scale',
      for: `More than ${HIGHER_PLAN.leads} leads a month, or several locations`,
      price: 'Quoted for your volume',
      how_to_buy: `Talk to the team from ${SITE}/pricing`,
    },
  ],
  extra_seat_per_month: PRICING.seat_price.INR / 100,
  top_ups: {
    valid_months: TOP_UP_VALID_MONTHS,
    extra_leads: LEAD_PACKS.map((p) => ({ price: p.price, leads: p.qty })),
    extra_voice_minutes: VOICE_PACKS.map((p) => ({ price: p.price, minutes: p.qty })),
  },
  trial: {
    days: 7,
    applies_to: 'core-1000',
    verification_charge: 5,
    terms: 'A Rs 5 check is taken and refunded in full. The plan starts on day 8 unless cancelled before then.',
    url: `${SITE}/onboarding`,
  },
  channels: ['WhatsApp', 'Website chat', 'Instagram DM', 'Facebook Messenger', 'Email', 'Voice calls (inbound and outbound)'],
  whatsapp_fees: 'Not included. Meta bills WhatsApp conversation fees directly to the business.',
}
