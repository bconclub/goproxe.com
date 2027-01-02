/**
 * What the plans include and what the top-up packs cost, as sold on
 * /pricing (source: the "PROXe Plan & Pricing" sheet, Oct 2026).
 *
 * The Core and seat prices themselves live in ./pricing.ts (the checkout
 * engine); this file only holds the allowances and packs the buy flow does not
 * charge for yet. All amounts are INR, exclusive of 18% GST.
 */

export const CORE_ALLOWANCE = {
  minutes: 250,
  leads: 1_000,
  seats: 2,
} as const

/** Dialer minutes in Core, as sold on /onboarding. */
export const CORE_DIALER_MINUTES = 250

/**
 * The 3,000-lead plan (Z, 3 Dec 2026): Rs 27,999 a month, excl. GST. Its name
 * and seats are not decided yet, so the page shows neither.
 */
export const HIGHER_PLAN = {
  price: 27_999,
  leads: 3_000,
  minutes: 1_000,
  dialer: 1_000,
  /** Per month on each term: the same 10% and 20% off as Core (Z, 23 Dec 2026). */
  monthly_by_term: { monthly: 27_999, quarterly: 25_199, yearly: 22_399 },
} as const

export interface TopUpPack {
  /** Rupees, excl. GST. */
  price: number
  /** Leads or voice minutes in the pack. */
  qty: number
}

/**
 * Top-ups are two separate things (Z, 23 Dec 2026): extra leads, and extra
 * voice minutes. Never "minutes or leads" in one pack, and no per-unit rates
 * on the page. Lead packs are Z's figures of 23 Dec; voice packs are the
 * existing sheet (Oct 2026).
 */
export const LEAD_PACKS: TopUpPack[] = [
  { price: 2_500, qty: 500 },
  { price: 5_000, qty: 1_500 },
  { price: 10_000, qty: 3_000 },
]
export const VOICE_PACKS: TopUpPack[] = [
  { price: 2_500, qty: 150 },
  { price: 5_000, qty: 350 },
  { price: 10_000, qty: 800 },
]
/** Unused top-up credits stay for this many months (Z, 23 Dec 2026). */
export const TOP_UP_VALID_MONTHS = 6

export const GST_PERCENT = 18

/** An extra seat outside India, dollars a month (Z, 30 Nov 2026). */
export const EXTRA_SEAT_USD = 11

export const usd = (dollars: number) => `$${dollars.toLocaleString('en-US')}`
export const inr = (rupees: number) => `₹${rupees.toLocaleString('en-IN')}`
export const num = (n: number) => n.toLocaleString('en-IN')
