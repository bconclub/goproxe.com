'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FiArrowRight } from 'react-icons/fi'
import { useDeployModal } from '../contexts/DeployModalContext'
import { track } from '../lib/analytics'
import { TERMS, type BillingTerm } from '../lib/billing/pricing'
import { CORE_ALLOWANCE, CORE_DIALER_MINUTES, HIGHER_PLAN, GST_PERCENT, inr, num, usd } from '../lib/billing/plan'
import { useMarket } from '../lib/useMarket'
import CallMeNowButton from '../components/shared/CallMeNowButton'
import s from './pricing.module.css'

/**
 * The two plans with the Monthly / 3 months / 12 months switch. One block,
 * shown on /pricing and on the homepage (Z, 23 Dec 2026), so the two can never
 * quote different prices. Same plans in every country; only the currency and
 * the tax line follow the visitor (Z, 2 Jan 2027).
 */

const TERM_TABS: { term: BillingTerm; name: string; save?: string }[] = [
  { term: 'monthly', name: 'Monthly' },
  { term: 'quarterly', name: '3 months', save: 'Save 10%' },
  { term: 'yearly', name: '12 months', save: 'Save 20%' },
]

export default function Plans({ location }: { location: string }) {
  const { openModal } = useDeployModal()
  const [term, setTerm] = useState<BillingTerm>('monthly')
  const t = TERMS[term]
  const { market, india, ready } = useMarket()
  const price = india ? inr : usd
  const coreOn = (x: BillingTerm) => (india ? TERMS[x].core_monthly_inr : TERMS[x].core_monthly_usd) / 100
  const coreMonthly = coreOn(term)
  const higherMonthly = HIGHER_PLAN.monthly_by_term[term]

  return (
    <div className={`${s.page} ${s.plansBlock}`}>
        <div className={s.termTabs} role="group" aria-label="Billing term">
          {TERM_TABS.map((tab) => (
            <button key={tab.term} type="button" aria-pressed={tab.term === term} onClick={() => setTerm(tab.term)}>
              {tab.name}{tab.save ? <small>{tab.save}</small> : null}
            </button>
          ))}
        </div>
        <section id="plan" className={s.terms} aria-label="PROXe plans" style={ready ? undefined : { visibility: 'hidden' }}>
          <article className={s.term}>
            <p className={s.termName}>Up to {num(CORE_ALLOWANCE.leads)} leads a month</p>
            <p className={s.termPrice}>{t.months > 1 ? <s className={s.was}>{price(coreOn('monthly'))}</s> : null}{price(coreMonthly)}<small> / month</small></p>
            <p className={s.termBilled}>
              {t.months === 1 ? 'Billed every month' : `${price(coreMonthly * t.months)} billed every ${t.months} months`}
            </p>
            <ul className={s.termList}>
              <li><b>{num(CORE_ALLOWANCE.leads)}</b> managed leads</li>
              <li><b>{num(CORE_ALLOWANCE.minutes)}</b> AI voice minutes</li>
              <li><b>{num(CORE_DIALER_MINUTES)}</b> dialer minutes</li>
              <li><b>{CORE_ALLOWANCE.seats}</b> team seats + 1 super admin</li>
            </ul>
            <Link href={`/onboarding?term=${term}`} className={s.ctaPrimary} onClick={() => track('plan_select', { plan: 'core', term, market, location: `${location}_core` })}>
              Start onboarding <FiArrowRight size={15} />
            </Link>
          </article>
          <article className={s.term} data-rec="true">
            <p className={s.termName}>Up to {num(HIGHER_PLAN.leads)} leads a month</p>
            {/* No dollar price decided for this plan yet. */}
            {india ? <>
              <p className={s.termPrice}>{t.months > 1 ? <s className={s.was}>{inr(HIGHER_PLAN.price)}</s> : null}{inr(higherMonthly)}<small> / month</small></p>
              <p className={s.termBilled}>
                {t.months === 1 ? 'Billed every month' : `${inr(higherMonthly * t.months)} billed every ${t.months} months`}
              </p>
            </> : <>
              <p className={s.termPrice}>Let’s talk</p>
              <p className={s.termBilled}>We’ll give you the price on a short call</p>
            </>}
            <ul className={s.termList}>
              <li><b>{num(HIGHER_PLAN.leads)}</b> managed leads</li>
              <li><b>{num(HIGHER_PLAN.minutes)}</b> AI voice minutes</li>
              <li><b>{num(HIGHER_PLAN.dialer)}</b> dialer minutes</li>
              <li>Everything in the 1,000 plan</li>
            </ul>
            <button type="button" className={s.ctaPrimary} onClick={() => { track('plan_select', { plan: 'core_3000', term, market, location }); openModal(`${location}_3000`) }}>
              Talk to the team <FiArrowRight size={15} />
            </button>
          </article>
        </section>
        <div className={s.termsNote}>
          <span style={ready ? undefined : { visibility: 'hidden' }}>{india ? `Prices exclude ${GST_PERCENT}% GST.` : 'Prices in US dollars.'}</span>
          <CallMeNowButton source={`${location}_call`} onBookInstead={() => openModal(`${location}_call`)} className={s.ctaCall} />
        </div>
    </div>
  )
}
