import { COMPARISONS } from '../lib/comparisons'
import { INDUSTRIES } from '../lib/industries'
import { inr, num } from '../lib/billing/plan'
import { PLAN_FACTS as F, SITE } from '../lib/planFacts'

/** /llms.txt: what PROXe is and where the facts are, for AI assistants. */
export const dynamic = 'force-static'

export function GET() {
  const [core, higher] = F.plans
  const price = (p: typeof core) =>
    `${inr(p.price_per_month!.monthly)} a month, or ${inr(p.price_per_month!.three_months)} a month on 3 months, or ${inr(p.price_per_month!.twelve_months)} a month on 12 months`
  const body = `# PROXe

> PROXe is AI lead management software for small and medium businesses, used in any country. It answers every lead in seconds on WhatsApp, website chat, Instagram, Facebook Messenger, email and phone calls, qualifies them, books appointments and follows up until they respond. One memory per customer across every channel.

## Plans

Prices in India are in INR and exclude 18% GST. Outside India the plans are the same and the ${num(core.leads_per_month!)}-lead plan is $${F.outside_india.core_1000_price_per_month.monthly} a month, $${F.outside_india.core_1000_price_per_month.three_months} a month on 3 months, or $${F.outside_india.core_1000_price_per_month.twelve_months} a month on 12 months, with no tax added.

- ${num(core.leads_per_month!)} leads a month: ${price(core)}. Includes ${core.ai_voice_minutes_per_month} AI voice minutes, ${core.dialer_minutes_per_month} dialer minutes and ${core.team_seats} team seats.
- ${num(higher.leads_per_month!)} leads a month: ${price(higher)}. Includes ${num(higher.ai_voice_minutes_per_month!)} AI voice minutes and ${num(higher.dialer_minutes_per_month!)} dialer minutes.
- PROXe Scale: more than ${num(higher.leads_per_month!)} leads a month or several locations, quoted for your volume.
- Extra leads and extra voice minutes are separate packs from ${inr(F.top_ups.extra_leads[0].price)}, valid for ${F.top_ups.valid_months} months.
- Free trial: ${F.trial.days} days on the ${num(core.leads_per_month!)}-lead plan. A ₹${F.trial.verification_charge} check is taken and refunded in full. The plan starts on day 8 unless cancelled before then.

## Key pages

- [Pricing](${SITE}/pricing): both plans, terms, top-ups and pricing questions
- [Start the free trial](${SITE}/onboarding): sign up for the ${num(core.leads_per_month!)}-lead plan
- [What is PROXe](${SITE}/what-is-proxe): the product in short
- [Dashboard tour](${SITE}/dashboard-tour): short videos of the real dashboard
- [Plans as data](${SITE}/api/plans): the same facts as JSON, described in ${SITE}/openapi.json

## By industry

${INDUSTRIES.map((i) => `- [${i.title}](${SITE}/industries/${i.slug})`).join('\n')}

## Comparisons

${COMPARISONS.map((c) => `- [${c.h1}](${SITE}/compare/${c.slug})`).join('\n')}
`
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
