'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { FiArrowRight, FiCheck, FiRefreshCw, FiZap } from 'react-icons/fi'
import { useDeployModal } from '../contexts/DeployModalContext'
import { track } from '../lib/analytics'
import { PRICING, TERMS, type BillingTerm } from '../lib/billing/pricing'
import { CORE_ALLOWANCE, CORE_DIALER_MINUTES, HIGHER_PLAN, LEAD_PACKS, VOICE_PACKS, TOP_UP_VALID_MONTHS, GST_PERCENT, inr, num, type TopUpPack } from '../lib/billing/plan'
import Calculator from './Calculator'
import Aura from '../onboarding/Aura'
import '../onboarding/trial.css'
import CallMeNowButton from '../components/shared/CallMeNowButton'
import WhatsAppHeaderButton from '../components/shared/WhatsAppHeaderButton'
import { INCLUDED, HOW, PRICING_FAQ } from './content'
import s from './pricing.module.css'

const SEAT_PRICE = PRICING.seat_price.INR / 100

const CORE_PRICE = PRICING.core_price.INR / 100

const TERM_TABS: { term: BillingTerm; name: string; save?: string }[] = [
  { term: 'monthly', name: 'Monthly' },
  { term: 'quarterly', name: '3 months', save: 'Save 10%' },
  { term: 'yearly', name: '12 months', save: 'Save 20%' },
]

function Packs({ title, unit, packs }: { title: string; unit: string; packs: TopUpPack[] }) {
  return (
    <div className={s.packGroup}>
      <h3 className={s.packTitle}>{title}</h3>
      <div className={s.packs}>
        {packs.map((p) => (
          <div key={p.price} className={s.pack}>
            <p className={s.packQty}><strong>{num(p.qty)}</strong> {unit}</p>
            <p className={s.packPrice}>{inr(p.price)}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function PricingPage() {
  const { openModal, startDeploy, isStartingCheckout } = useDeployModal()
  const [term, setTerm] = useState<BillingTerm>('monthly')
  const t = TERMS[term]
  const coreMonthly = t.core_monthly_inr / 100
  const higherMonthly = HIGHER_PLAN.monthly_by_term[term]

  useEffect(() => {
    track('pricing_view', { market: 'inr', location: 'pricing_page' })
  }, [])

  const deploy = (source: string) => {
    track('plan_select', { plan: 'core', market: 'inr', location: source })
    void startDeploy(source)
  }

  return (
    <div className="tp">
      <Aura />
      <header className="site-header">
        <div className="container header-inner">
          <div className="brand-group">
            <Link href="/" className="wordmark" aria-label="PROXe home">
              <img src="/proxe/brand/proxe-logo-white.webp" alt="PROXe" width={711} height={152} />
            </Link>
            <span className="brand-description">AI for Lead Management</span>
          </div>
          <nav className="navigation" aria-label="Pricing navigation">
            <a href="#plan">Plans</a>
            <a href="#topups">Top-ups</a>
            <a href="#faq">Questions</a>
            <WhatsAppHeaderButton location="pricing_page" />
            <button type="button" className="login" onClick={() => deploy('pricing_page_header')}>Deploy PROXe</button>
          </nav>
        </div>
      </header>

      <main className={s.page}>
        <div className={s.wrap}>
        {/* ── Hero ── */}
        <header className={s.hero}>
          <h1 className={s.h1}>Two plans. <span>Every lead handled.</span></h1>
          <p className={s.lede}>Pick by how many leads you get in a month. Both plans do everything PROXe does.</p>
        </header>

        {/* ── Plans ── */}
        <div className={s.termTabs} role="group" aria-label="Billing term">
          {TERM_TABS.map((tab) => (
            <button key={tab.term} type="button" aria-pressed={tab.term === term} onClick={() => setTerm(tab.term)}>
              {tab.name}{tab.save ? <small>{tab.save}</small> : null}
            </button>
          ))}
        </div>
        <section id="plan" className={s.terms} aria-label="PROXe plans">
          <article className={s.term}>
            <p className={s.termName}>Up to {num(CORE_ALLOWANCE.leads)} leads a month</p>
            <p className={s.termPrice}>{t.months > 1 ? <s className={s.was}>{inr(CORE_PRICE)}</s> : null}{inr(coreMonthly)}<small> / month</small></p>
            <p className={s.termBilled}>
              {t.months === 1 ? 'Billed every month' : `${inr(coreMonthly * t.months)} billed every ${t.months} months`}
            </p>
            <ul className={s.termList}>
              <li><b>{num(CORE_ALLOWANCE.leads)}</b> managed leads</li>
              <li><b>{num(CORE_ALLOWANCE.minutes)}</b> AI voice minutes</li>
              <li><b>{num(CORE_DIALER_MINUTES)}</b> dialer minutes</li>
              <li><b>{CORE_ALLOWANCE.seats}</b> team seats + 1 super admin</li>
            </ul>
            <button type="button" className={s.ctaPrimary} onClick={() => deploy(`pricing_page_core_${term}`)} disabled={isStartingCheckout}>
              Deploy PROXe <FiArrowRight size={15} />
            </button>
          </article>
          <article className={s.term} data-rec="true">
            <p className={s.termName}>Up to {num(HIGHER_PLAN.leads)} leads a month</p>
            <p className={s.termPrice}>{t.months > 1 ? <s className={s.was}>{inr(HIGHER_PLAN.price)}</s> : null}{inr(higherMonthly)}<small> / month</small></p>
            <p className={s.termBilled}>
              {t.months === 1 ? 'Billed every month' : `${inr(higherMonthly * t.months)} billed every ${t.months} months`}
            </p>
            <ul className={s.termList}>
              <li><b>{num(HIGHER_PLAN.leads)}</b> managed leads</li>
              <li><b>{num(HIGHER_PLAN.minutes)}</b> AI voice minutes</li>
              <li><b>{num(HIGHER_PLAN.dialer)}</b> dialer minutes</li>
              <li>Everything in the 1,000 plan</li>
            </ul>
            <button type="button" className={s.ctaPrimary} onClick={() => { track('plan_select', { plan: 'core_3000', term, market: 'inr', location: 'pricing_page' }); openModal('pricing_page_3000') }}>
              Talk to the team <FiArrowRight size={15} />
            </button>
          </article>
        </section>
        <div className={s.termsNote}>
          <span>Prices exclude {GST_PERCENT}% GST.</span>
          <CallMeNowButton source="pricing_page_call" onBookInstead={() => openModal('pricing_page_call')} className={s.ctaCall} />
        </div>

        {/* ── What both plans include ── */}
        <section className={s.section} aria-labelledby="get">
          <h2 id="get" className={s.h2}>In both plans</h2>
          <ul className={s.included}>
            {INCLUDED.map((f) => (
              <li key={f}><span className={s.tick}><FiCheck size={12} /></span>{f}</li>
            ))}
          </ul>
        </section>

        {/* ── Top-ups ── */}
        <section id="topups" className={s.section} aria-labelledby="topups-h">
          <h2 id="topups-h" className={s.h2}>Need a little more this month?</h2>
          <Packs title="Extra leads" unit="leads" packs={LEAD_PACKS} />
          <Packs title="Extra AI voice minutes" unit="minutes" packs={VOICE_PACKS} />
          <Calculator />
          <p className={s.rollover}>
            <FiRefreshCw aria-hidden /> <span><strong>Top-ups last {TOP_UP_VALID_MONTHS} months.</strong> Anything you don&apos;t use this month stays with you for {TOP_UP_VALID_MONTHS} months from the day you buy it.</span>
          </p>
          <div className={s.seatRow}>
            <div className={s.seatName}>
              <strong>Extra seat</strong>
              <span>For more of your team</span>
            </div>
            <div className={s.seatPrice}>
              <span>Per seat</span>
              <strong>{inr(SEAT_PRICE)}<small> / month</small></strong>
            </div>
          </div>
        </section>

        {/* ── How it works ── */}
        <section className={s.section} aria-labelledby="how">
          <h2 id="how" className={s.h2}>How it works</h2>
          <ol className={s.how}>
            {HOW.map((h, i) => (
              <li key={h.t}><span className={s.howNum}>{i + 1}</span><p><strong>{h.t}</strong> {h.d}</p></li>
            ))}
          </ol>
        </section>

        {/* ── Scale ── */}
        <section className={s.scale}>
          <div>
            <p className={s.tier}><FiZap aria-hidden /> PROXe Scale</p>
            <h3 className={s.scaleH}>More than 3,000 leads a month?</h3>
            <p className={s.scaleText}>Scale is priced for your volume. For multi-location teams: volume rates, unlimited seats, priority onboarding and custom integrations.</p>
          </div>
          <button type="button" className={s.ctaGhost} onClick={() => { track('plan_select', { plan: 'scale', market: 'inr', location: 'pricing_page' }); openModal('pricing_page_scale') }}>
            Talk to the team <FiArrowRight size={15} />
          </button>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className={s.section} aria-labelledby="faq-h">
          <h2 id="faq-h" className={s.h2}>Pricing questions</h2>
          <div className={s.faq}>
            {PRICING_FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <p className={s.gstNote}>All prices in INR, exclusive of {GST_PERCENT}% GST.</p>
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <Link href="/" className="wordmark" aria-label="PROXe home">
            <img src="/proxe/brand/proxe-logo-white.webp" alt="PROXe" width={711} height={152} />
          </Link>
          <p>© 2026 PROXe. All rights reserved.</p>
          <div>
            <a href="/privacy-policy">Privacy</a> · <a href="/terms">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
