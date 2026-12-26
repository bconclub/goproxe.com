'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import HeroPhoneCapture from '../components/shared/HeroPhoneCapture'
import WhatsAppGate from '../components/shared/WhatsAppGate'
import { useDeployModal } from '../contexts/DeployModalContext'
import { track } from '../lib/analytics'
import { captureAttribution } from '../lib/attribution'
import { CORE_PLAN, detectMarket, type Market } from '../lib/market'
import { TERMS, type BillingTerm } from '../lib/billing/pricing'
import { CORE_ALLOWANCE, GST_PERCENT, HIGHER_PLAN, inr, num } from '../lib/billing/plan'
import { startMotion } from './motion'

/**
 * Prices, the call-back form, WhatsApp and onboarding are the site's own:
 * nothing here is typed by hand or a second copy. The look is in new.css
 * (every rule under .nh), the movement in motion.ts, pictures in
 * public/home-new.
 */

const IMG = '/home-new/'
const TABS: { term: BillingTerm; name: string }[] = [
  { term: 'monthly', name: '1 month' },
  { term: 'quarterly', name: '3 months' },
  { term: 'yearly', name: '12 months' },
]
const ASKS = [
  ['Is the doctor in on Saturday?', 'What are the batch timings?', 'Are admissions open?'],
  ['Can I book a check-up?', 'Do you have a trial session?', 'Can someone come today?'],
]
const WHO: [string, string][] = [
  ['Clinics', 'steth'], ['Coaching', 'marker'], ['Education', 'books'],
  ['Healthcare', 'thermo'], ['Gyms', 'dumbbell'], ['Home services', 'spanner'],
]
const FAQ: [string, string][] = [
  ['Can my team take over?', 'Anytime. PROXe hands over the moment someone steps in, with the whole conversation. It picks back up when they step away.'],
  ['What counts as a lead?', 'One person. If they message on WhatsApp, then Instagram, then call, that is still one lead.'],
  [`What if we cross ${num(CORE_ALLOWANCE.leads)} leads?`, 'Nothing goes silent. PROXe keeps replying by text, and you can add a top-up pack.'],
  ['Which languages does it speak?', 'English, Hindi, Tamil, Malayalam and Kannada.'],
  ['Can I cancel anytime?', 'Yes. Cancel anytime and keep your data export.'],
]
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

export default function NewHome() {
  const root = useRef<HTMLElement>(null)
  const price = useRef<HTMLElement>(null)
  const { openModal, startDeploy, isStartingCheckout } = useDeployModal()
  const [term, setTerm] = useState<BillingTerm>('monthly')
  const [market, setMarket] = useState<Market>('inr')
  const [wa, setWa] = useState<string | null>(null)
  const closeWa = useCallback(() => setWa(null), [])

  // Which ad brought them: saved on landing, before they open any other page.
  useEffect(() => { captureAttribution() }, [])
  // Correct the market before the first paint, so nobody sees rupees turn into dollars.
  useIsoLayoutEffect(() => { setMarket(detectMarket()) }, [])
  useEffect(() => (root.current ? startMotion(root.current) : undefined), [])
  useEffect(() => {
    if (!price.current) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      track('pricing_view', { market: detectMarket() })
      io.disconnect()
    }, { threshold: 0.06 })
    io.observe(price.current)
    return () => io.disconnect()
  }, [])

  const india = market === 'inr'
  const talk = () => {
    track('plan_select', { plan: 'core_3000', term, market, location: 'new_home' })
    openModal('new_home_3000')
  }
  const start = (location: string) =>
    india ? (
      <a className="btn" href={`/onboarding?term=${term}`}
        onClick={() => track('plan_select', { plan: 'core', term, market, location })}>Start onboarding</a>
    ) : (
      <button type="button" className="btn" disabled={isStartingCheckout}
        onClick={() => { track('plan_select', { plan: 'core', market, location }); void startDeploy('pricing_core') }}>
        {isStartingCheckout ? 'Opening checkout' : 'Get started'}
      </button>
    )
  const waLink = (label: string, location: string) => (
    <a href="https://wa.me/918123808817" onClick={(e) => { e.preventDefault(); setWa(location) }}>{label}</a>
  )

  return (
    <main className="proxe-root nh" ref={root}>
      <section className="top">
        <img className="grass" src={IMG + 'n-grass.webp'} alt="" />
        <div className="ball"><img src={IMG + 'n-ball.webp'} alt="A new red cricket ball rolling to a stop in the grass" fetchPriority="high" /></div>
        <img className="grass front" src={IMG + 'n-grass.webp'} alt="" />
        <header>
          <a href="#top" className="logo"><img src={IMG + 'logo-white.png'} alt="PROXe" /></a>
          <nav><a href="#product">Product</a><a href="#pricing">Pricing</a>{waLink('WhatsApp', 'new_home_header')}</nav>
        </header>
        <div className="copy">
          <h1>That was<br />an easy<br />catch.</h1>
          <p>PROXe answers every lead, scores it and follows up until it’s booked.</p>
          <HeroPhoneCapture />
        </div>
      </section>

      <section className="channels">
        <img className="dabba" src={IMG + 'n-dabba.webp'} alt="A masala dabba, every spice in its own bowl" />
        <div className="copy">
          <h2>Every lead<br />has a<br />place.</h2>
          <ul>{['WhatsApp', 'Instagram', 'Website', 'Calls', 'Forms'].map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      </section>

      <section className="leads" aria-label="Messages leads send">
        {ASKS.map((asks, i) => (
          <div className={`run ${i ? 'b' : 'a'}`} key={i}>
            {[0, 1].map((k) => <div key={k} aria-hidden={k === 1}>{asks.map((a) => <span key={a}>{a}</span>)}</div>)}
          </div>
        ))}
      </section>

      <section className="product" id="product">
        <div className="phones">
          <div className="phone back">
            <img src={IMG + 'n-phone.webp'} alt="" />
            <div className="screen"><i /><div className="list"><img src={IMG + 'ld-body.webp'} alt="The PROXe Leads list, every lead with its score" /></div><img src={IMG + 'ld-nav.webp'} alt="" /></div>
          </div>
          <div className="phone front">
            <img src={IMG + 'n-phone.webp'} alt="" />
            <div className="screen"><i /><img src={IMG + 'ib-head.webp'} alt="The PROXe inbox, leads landing one by one" />
              <div className="list rows">{Array.from({ length: 11 }, (_, i) => <img key={i} src={`${IMG}ib-${i + 1}.webp`} alt="" />)}</div>
              <img src={IMG + 'ib-nav.webp'} alt="" /></div>
          </div>
        </div>
        <div className="copy">
          <h2>Four<br />need you.<br />PROXe has<br />the rest.</h2>
          <p>Every lead lands here, with a score. Your team steps in whenever it wants.</p>
        </div>
      </section>

      {/* id: the call-back form points here once the phone is ringing */}
      <section className="how" id="voice">
        <article><h2>It picks<br />up.</h2><div className="thing hand"><img src={IMG + 'n-hand.webp'} alt="A red telephone handset" /></div><p>Day and night, on every channel.</p></article>
        <article><h2>It keeps<br />score.</h2><div className="thing scale"><img src={IMG + 'n-scale.webp'} alt="A kitchen scale weighing a mango" /><b className="needle" /></div><p>So your team calls the right lead first.</p></article>
        <article><h2>It calls<br />again.</h2><div className="thing clock"><img src={IMG + 'n-clock.webp'} alt="An alarm clock" /><b className="hour" /><b className="min" /></div><p>Until the lead is booked.</p></article>
      </section>

      <section className="who" aria-label="Who PROXe is for">
        <ul>{WHO.map(([name, pic]) => <li key={name}><img src={`${IMG}n-${pic}.webp`} alt="" /><span>{name}</span></li>)}</ul>
      </section>

      <section className="price" id="pricing" ref={price}>
        <div className="bill"><div className="print">
          <img src={IMG + 'logo-ink.png'} alt="PROXe" />
          {india ? <>
            <div className="row">Up to {num(CORE_ALLOWANCE.leads)} leads<b>{inr(TERMS[term].core_monthly_inr / 100)} a month</b></div>
            <div className="row">Up to {num(HIGHER_PLAN.leads)} leads<b>{inr(HIGHER_PLAN.monthly_by_term[term])} a month</b></div>
            <div className="row gst">+ {GST_PERCENT}% GST</div>
          </> : <>
            <div className="row">Up to {num(CORE_ALLOWANCE.leads)} leads<b>${CORE_PLAN.usd.value} a month</b></div>
            <div className="row">More leads<b>Talk to us</b></div>
          </>}
        </div></div>
        <div className="copy">
          <h2>That’s<br />the whole<br />bill.</h2>
          {india && <div className="terms" role="group" aria-label="Pay for">
            {TABS.map((t) => <button key={t.term} type="button" aria-pressed={t.term === term} onClick={() => setTerm(t.term)}>{t.name}</button>)}
          </div>}
          {india && <p>Pay less a month on 3 or 12 months.</p>}
          {start('new_home_pricing')}
          <button type="button" className="plain" onClick={talk}>More than {num(CORE_ALLOWANCE.leads)} leads? Talk to the team</button>
        </div>
      </section>

      <section className="faq" id="faq">
        <img className="horn" src={IMG + 'n-horn.webp'} alt="A white and yellow megaphone" />
        <div className="copy">
          <h2>Go on,<br />ask.</h2>
          {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>

      <section className="end">
        <img className="torch" src={IMG + 'n-torch.webp'} alt="A lime torch, switched on" />
        <div className="copy">
          <h2>Somebody’s<br />awake.</h2>
          <p>PROXe answers your leads, day and night.</p>
          {start('new_home_end')}
        </div>
        <footer>
          <a href="/pricing">Pricing</a><a href="/industries/clinics">Clinics</a><a href="/what-is-proxe">What is PROXe</a><a href="/watch">Watch</a><a href="/blog">Blog</a>{waLink('Contact', 'new_home_footer')}<a href="/privacy-policy">Privacy</a><a href="/terms">Terms</a>
          <img src={IMG + 'logo-white.png'} alt="PROXe" />
        </footer>
      </section>

      <WhatsAppGate open={wa !== null} onClose={closeWa} location={wa ?? 'new_home'} />
    </main>
  )
}
