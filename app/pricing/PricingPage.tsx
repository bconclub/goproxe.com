'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { FiArrowRight, FiChevronDown, FiPlusCircle, FiZap } from 'react-icons/fi'
import { useDeployModal } from '../contexts/DeployModalContext'
import { track } from '../lib/analytics'
import { PRICING } from '../lib/billing/pricing'
import { EXTRA_SEAT_USD, TOP_UP_VALID_MONTHS, GST_PERCENT, inr, usd } from '../lib/billing/plan'
import { detectMarket } from '../lib/market'
import { useMarket } from '../lib/useMarket'
import Calculator from './Calculator'
import Plans from './Plans'
import Aura from '../onboarding/Aura'
import { Channels, Features, Sprites } from '../onboarding/sections'
import '../onboarding/trial.css'
import WhatsAppHeaderButton from '../components/shared/WhatsAppHeaderButton'
import { HOW, pricingFaq } from './content'
import s from './pricing.module.css'

const SEAT_PRICE = PRICING.seat_price.INR / 100

export default function PricingPage() {
  const { openModal } = useDeployModal()
  const { market, india, ready } = useMarket()
  const [showCalc, setShowCalc] = useState(false)

  useEffect(() => {
    track('pricing_view', { market: detectMarket(), location: 'pricing_page' })
    // A shared top-up link (?leads= / ?minutes=) opens the calculator straight away.
    const q = new URLSearchParams(window.location.search)
    if (q.has('leads') || q.has('minutes') || window.location.hash === '#topups') setShowCalc(true)
  }, [])

  return (
    <div className="tp">
      <Aura />
      <Sprites />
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
            <a href="#topups" onClick={() => setShowCalc(true)}>Top-ups</a>
            <a href="#faq">Questions</a>
            <WhatsAppHeaderButton location="pricing_page" />
            <Link href="/onboarding" className="login" onClick={() => track('plan_select', { plan: 'core', market, location: 'pricing_page_header' })}>Start onboarding</Link>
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
        <Plans location="pricing_page" />
        </div>

        {/* ── What both plans include: same blocks as /onboarding ── */}
        <Channels india={ready && india} />
        <Features />

        <div className={`${s.wrap} ${s.wrapNext}`}>
        {/* ── Top-ups: one small row, the calculator opens on demand (Z, 23 Dec 2026) ── */}
        <section id="topups" className={s.section} aria-label="Top-ups">
          {/* The packs have rupee prices only, so elsewhere this opens a chat with the team. */}
          <button type="button" className={s.topupBar} aria-expanded={india ? showCalc : undefined} onClick={() => (india ? setShowCalc((v) => !v) : openModal('pricing_page_topups'))}>
            <span className={s.topupIco}><FiPlusCircle aria-hidden /></span>
            <span className={s.topupText}>
              <strong>Need extra leads or voice minutes?</strong>
              <small>Add a top-up any month. Unused credits stay for {TOP_UP_VALID_MONTHS} months.</small>
            </span>
            <span className={s.topupOpen}>{india ? <>{showCalc ? 'Close' : 'Open calculator'} <FiChevronDown aria-hidden data-open={showCalc} /></> : <>Talk to the team <FiArrowRight aria-hidden /></>}</span>
          </button>
          {showCalc && india ? <Calculator /> : null}
          <div className={s.seatRow}>
            <div className={s.seatName}>
              <strong>Extra seat</strong>
              <span>For more of your team</span>
            </div>
            <div className={s.seatPrice} style={ready ? undefined : { visibility: 'hidden' }}>
              <span>Per seat</span>
              <strong>{india ? inr(SEAT_PRICE) : usd(EXTRA_SEAT_USD)}<small> / month</small></strong>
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
          <button type="button" className={s.ctaGhost} onClick={() => { track('plan_select', { plan: 'scale', market, location: 'pricing_page' }); openModal('pricing_page_scale') }}>
            Talk to the team <FiArrowRight size={15} />
          </button>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className={s.section} aria-labelledby="faq-h" style={ready ? undefined : { visibility: 'hidden' }}>
          <h2 id="faq-h" className={s.h2}>Pricing questions</h2>
          <div className={s.faq}>
            {pricingFaq(market).map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <p className={s.gstNote} style={ready ? undefined : { visibility: 'hidden' }}>{india ? `All prices in INR, exclusive of ${GST_PERCENT}% GST.` : 'All prices in US dollars.'}</p>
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
