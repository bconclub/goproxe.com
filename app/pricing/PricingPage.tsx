'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { FiArrowRight, FiCheck, FiRefreshCw, FiZap } from 'react-icons/fi'
import { useDeployModal } from '../contexts/DeployModalContext'
import { track } from '../lib/analytics'
import { PRICING, TERMS, type BillingTerm } from '../lib/billing/pricing'
import { CORE_ALLOWANCE, TOP_UP_PACKS, GST_PERCENT, inr, num, perUnit, savingPct } from '../lib/billing/plan'
import Calculator from './Calculator'
import Aura from '../onboarding/Aura'
import '../onboarding/trial.css'
import CallMeNowButton from '../components/shared/CallMeNowButton'
import WhatsAppHeaderButton from '../components/shared/WhatsAppHeaderButton'
import { INCLUDED, HOW, PRICING_FAQ } from './content'
import s from './pricing.module.css'

const SEAT_PRICE = PRICING.seat_price.INR / 100

type PackKind = 'minutes' | 'leads'

// Same three terms as /onboarding.
const PLANS: { term: BillingTerm; name: string; save?: string; recommended?: boolean }[] = [
  { term: 'monthly', name: 'Monthly' },
  { term: 'quarterly', name: '3 months', save: 'Save 10%', recommended: true },
  { term: 'yearly', name: '12 months', save: 'Save 20%' },
]

export default function PricingPage() {
  const { openModal, startDeploy, isStartingCheckout } = useDeployModal()
  const [kind, setKind] = useState<PackKind>('minutes')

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
          <h1 className={s.h1}>One plan. <span>Every lead answered.</span></h1>
          <p className={s.lede}>
            Everything PROXe does is in Core. Pick how you pay: the longer the term, the lower the monthly price.
          </p>
        </header>

        {/* ── Plans: the same Core, three terms ── */}
        <section id="plan" className={s.terms} aria-label="PROXe Core plans">
          {PLANS.map((p) => {
            const t = TERMS[p.term]
            const monthly = t.core_monthly_inr / 100
            return (
              <article key={p.term} className={s.term} data-rec={p.recommended ? 'true' : undefined}>
                {p.recommended ? <span className={s.termTag}>Recommended</span> : null}
                <p className={s.termName}>{p.name}{p.save ? <span className={s.termSave}>{p.save}</span> : null}</p>
                <p className={s.termPrice}>{inr(monthly)}<small> / month</small></p>
                <p className={s.termBilled}>{t.months === 1 ? 'Billed every month' : `${inr(monthly * t.months)} billed every ${t.months} months`} + GST</p>
                <button type="button" className={p.recommended ? s.ctaPrimary : s.ctaGhost} onClick={() => deploy(`pricing_page_${p.term}`)} disabled={isStartingCheckout}>
                  Deploy PROXe <FiArrowRight size={15} />
                </button>
              </article>
            )
          })}
        </section>
        <div className={s.termsNote}>
          <span>Every plan includes everything below.</span>
          <CallMeNowButton source="pricing_page_call" onBookInstead={() => openModal('pricing_page_call')} className={s.ctaCall} />
        </div>

        {/* ── What every plan includes ── */}
        <section className={s.section} aria-labelledby="get">
          <h2 id="get" className={s.h2}>What you get every month</h2>
          <dl className="metric-grid">
            <div className="metric"><dt>{num(CORE_ALLOWANCE.leads)}</dt><dd>Managed leads</dd></div>
            <div className="metric"><dt>{num(CORE_ALLOWANCE.minutes)}</dt><dd>AI voice minutes</dd></div>
            <div className="metric"><dt>250</dt><dd>Dialer minutes</dd></div>
            <div className="metric"><dt>{CORE_ALLOWANCE.seats}</dt><dd>Team seats +<br />1 super admin</dd></div>
          </dl>
          <ul className={s.included}>
            {INCLUDED.map((f) => (
              <li key={f}><span className={s.tick}><FiCheck size={12} /></span>{f}</li>
            ))}
          </ul>
        </section>

        {/* ── Top-ups ── */}
        <section id="topups" className={s.section} aria-labelledby="topups-h">
          <div className={s.sectionHead}>
            <h2 id="topups-h" className={s.h2}>Need more? Add a top-up pack</h2>
            <div className={s.toggle} role="group" aria-label="Show packs as">
              <button type="button" aria-pressed={kind === 'minutes'} onClick={() => setKind('minutes')}>Minutes</button>
              <button type="button" aria-pressed={kind === 'leads'} onClick={() => setKind('leads')}>Leads</button>
            </div>
          </div>
          <div className={s.packs}>
            {TOP_UP_PACKS.map((p) => (
              <div key={p.price} className={s.pack}>
                {savingPct(p) > 0 && <span className={s.packSave}>Save {savingPct(p)}%</span>}
                <div>
                  <p className={s.packPrice}>{inr(p.price)}</p>
                  <p className={s.packRate}>{kind === 'minutes' ? `₹${perUnit(p, 'minutes')} a minute` : `₹${perUnit(p, 'leads')} a lead`}</p>
                </div>
                <div className={s.packOpts}>
                  <p data-on={kind === 'minutes'}><strong>{num(p.minutes)}</strong> minutes</p>
                  <span>or</span>
                  <p data-on={kind === 'leads'}><strong>{num(p.leads)}</strong> leads</p>
                </div>
              </div>
            ))}
          </div>
          <Calculator />
          <p className={s.rollover}>
            <FiRefreshCw aria-hidden /> <span><strong>Your top-ups roll over.</strong> Pick minutes or leads when you buy. Anything you don&apos;t use carries into next month, so your pool of extra minutes and leads keeps building.</span>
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
            <h3 className={s.scaleH}>Need more every month?</h3>
            <p className={s.scaleText}>Move to the Scale plan, priced for your volume. For multi-location teams and anyone topping up every month: volume rates, unlimited seats, priority onboarding and custom integrations.</p>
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
