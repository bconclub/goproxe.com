'use client'

import { useState } from 'react'
import { useDeployModal } from '../contexts/DeployModalContext'
import { track } from '../lib/analytics'
import { TERMS, type BillingTerm } from '../lib/billing/pricing'
import { CORE_ALLOWANCE, CORE_DIALER_MINUTES, HIGHER_PLAN, inr, num, usd } from '../lib/billing/plan'

/**
 * "What you get" with a switch between the packages (Z, 27 Dec 2026: 1,000
 * leads is only one of them). Prices follow the term picked in the plan list.
 * The 3,000 plan's seat count is not decided, so none is shown.
 */

type Pack = 'core' | 'higher' | 'enterprise'

const TABS: { id: Pack; name: string }[] = [
  { id: 'core', name: `${num(CORE_ALLOWANCE.leads)} leads` },
  { id: 'higher', name: `${num(HIGHER_PLAN.leads)} leads` },
  { id: 'enterprise', name: 'Enterprise' },
]

export default function WhatYouGet({ term, intl = false }: { term: BillingTerm; intl?: boolean }) {
  const { openModal } = useDeployModal()
  const [pack, setPack] = useState<Pack>('core')

  const { months } = TERMS[term]
  const billed = months > 1 ? `, billed every ${months} months` : ''

  const view: Record<Pack, { stats: [string, React.ReactNode][]; line: string }> = {
    core: {
      stats: [
        [num(CORE_ALLOWANCE.leads), 'Managed leads a month'],
        [num(CORE_ALLOWANCE.minutes), 'AI voice minutes'],
        [num(CORE_DIALER_MINUTES), 'Dialer minutes'],
        [String(CORE_ALLOWANCE.seats), <>Team seats +<br />1 super admin</>],
      ],
      line: intl ? `${usd(TERMS[term].core_monthly_usd / 100)} a month${billed}` : `${inr(TERMS[term].core_monthly_inr / 100)} a month + GST${billed}`,
    },
    higher: {
      stats: [
        [num(HIGHER_PLAN.leads), 'Managed leads a month'],
        [num(HIGHER_PLAN.minutes), 'AI voice minutes'],
        [num(HIGHER_PLAN.dialer), 'Dialer minutes'],
      ],
      // No dollar price decided for this plan yet.
      line: intl ? 'Talk to us for the price' : `${inr(HIGHER_PLAN.monthly_by_term[term])} a month + GST${billed}`,
    },
    enterprise: {
      stats: [
        [`${num(HIGHER_PLAN.leads)}+`, 'Managed leads a month'],
        ['Custom', 'Voice and dialer minutes'],
        ['Unlimited', 'Team seats'],
      ],
      line: 'Priced for your volume, with priority onboarding and custom integrations',
    },
  }
  const v = view[pack]

  return (
    <section className="section metrics" aria-labelledby="metrics-heading">
      <div className="container">
        <h2 className="section-title" id="metrics-heading">What you get</h2>
        <div className="pack-tabs" role="group" aria-label="Package">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-pressed={t.id === pack} onClick={() => setPack(t.id)}>{t.name}</button>
          ))}
        </div>
        <div aria-live="polite">
          <dl className="metric-grid" data-n={v.stats.length} key={pack}>
            {v.stats.map(([n, label]) => (
              <div className={/^\d/.test(n) ? 'metric' : 'metric word'} key={n + String(label)}><dt>{n}</dt><dd>{label}</dd></div>
            ))}
          </dl>
          <p className="pack-line">{v.line}</p>
        </div>
        {pack === 'core' ? (
          <a className="button pack-cta" href="#signup">Start 7-day free trial</a>
        ) : (
          <button
            type="button"
            className="button pack-cta"
            onClick={() => {
              track('plan_select', { plan: pack === 'higher' ? 'core_3000' : 'scale', term, market: intl ? 'usd' : 'inr', location: 'onboarding_what_you_get' })
              openModal(pack === 'higher' ? 'onboarding_3000' : 'onboarding_scale')
            }}
          >
            Talk to the team
          </button>
        )}
      </div>
    </section>
  )
}
