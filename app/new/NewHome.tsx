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
// What a lead sends, and what comes back when you tap it
const ASKS: [string, string][][] = [
  [['Is the doctor in on Saturday?', 'Yes. Is 11 am good?'], ['What are the batch timings?', '7 am or 6 pm?'], ['Are admissions open?', 'Yes. Come see the campus?']],
  [['Can I book a check-up?', 'Done. Tuesday, 10 am.'], ['Do you have a trial session?', 'Tomorrow, 7 am. Coming?'], ['Can someone come today?', 'Yes. 4 pm at your place.']],
]
// Bowl centre and width as % of the thali picture, and its powder colour
const BOWLS: { name: string; x: number; y: number; w: number; c: string }[] = [
  { name: 'WhatsApp', x: 50.2, y: 19, w: 33.5, c: '#17c653' },
  { name: 'Instagram', x: 78.2, y: 34.4, w: 31.8, c: '#ee2a9c' },
  { name: 'Meta ads', x: 77.6, y: 67.2, w: 31.8, c: '#0a5cf5' },
  { name: 'Google', x: 49, y: 82.9, w: 31.4, c: '#ffffff' },
  { name: 'Website', x: 21.5, y: 67.1, w: 30.6, c: '#6b31f4' },
  { name: 'Calls', x: 22, y: 34.8, w: 31.8, c: '#e02c16' },
]
const STEPS = [
  { t: 'They land here.', p: 'WhatsApp, Instagram, Meta, Google, calls and your website. One list.', web: 'web-home', app: 'arrive', alt: 'The PROXe dashboard, with new leads coming in through the day' },
  { t: 'This one first.', p: 'Every lead gets a score. Your team calls the hottest one.', web: 'web-pipeline', app: 'hot', alt: 'The PROXe pipeline, with the lead to call first and its score' },
  { t: 'It keeps at it.', p: 'Messages, reminders, calls. It doesn’t forget.', web: 'web-inbox', app: 'followup', alt: 'The PROXe inbox, every conversation in one place' },
  { t: 'Booked.', p: 'It’s in the calendar. Your team just has to show up.', web: 'web-bookings', app: 'calendar', alt: 'The PROXe calendar, a week of booked appointments' },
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
  const [step, setStep] = useState(0)
  const [lit, setLit] = useState(true)
  const [music, setMusic] = useState(false)
  const song = useRef<HTMLAudioElement>(null)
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

  // The app clip on show plays; when it ends the next screen comes up.
  useEffect(() => {
    const stage = root.current?.querySelector('.stage')
    if (!stage) return
    const clips = Array.from(stage.querySelectorAll('video'))
    clips.forEach((v, i) => { if (i !== step) v.pause(); else v.currentTime = 0 })
    const v = clips[step]
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !calm) void v.play().catch(() => {}); else v.pause() }, { threshold: 0.25 })
    io.observe(stage)
    return () => io.disconnect()
  }, [step])
  // Music is on by default. Browsers hold sound back until the first tap or key, so it starts right then if not at once.
  const playMusic = useCallback((on: boolean) => {
    const a = song.current
    if (!a) return Promise.resolve(false)
    a.volume = 0.55
    if (!on) { a.pause(); return Promise.resolve(false) }
    return a.play().then(() => true, () => false)
  }, [])
  useEffect(() => {
    let off = false, resume = false
    try { off = sessionStorage.getItem('nh-music') === 'off' } catch {}
    const events = ['pointerup', 'touchend', 'keydown', 'click'] as const
    const unlisten = () => events.forEach((e) => removeEventListener(e, first, true))
    const first = (e: Event) => {
      if ((e.target as Element | null)?.closest?.('.music')) return unlisten()
      void playMusic(true).then((ok) => { if (ok) unlisten() })
    }
    if (!off) {
      events.forEach((e) => addEventListener(e, first, true))
      void playMusic(true).then((ok) => { if (ok) unlisten() })
    }
    const hide = () => {
      if (document.hidden) { resume = !song.current?.paused; void playMusic(false) } else if (resume) void playMusic(true)
    }
    document.addEventListener('visibilitychange', hide)
    return () => { unlisten(); document.removeEventListener('visibilitychange', hide) }
  }, [playMusic])
  const toggleMusic = () => {
    const on = !!song.current?.paused
    try { sessionStorage.setItem('nh-music', on ? 'on' : 'off') } catch {}
    void playMusic(on)
  }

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
      {/* "pre": the batsman is in and the ball is not here yet. motion.ts plays the shot, the dive and the catch */}
      <section className="top pre">
        <img className="grass" src={IMG + 'n-grass.webp'} alt="" />
        <div className="bat" aria-hidden="true">
          <img className="b1" src={IMG + 'v-bat1.webp'} alt="" /><img className="b2 on" src={IMG + 'v-bat2.webp'} alt="" fetchPriority="high" /><img className="b3" src={IMG + 'v-bat3.webp'} alt="" />
        </div>
        <button type="button" className="ball" data-act="ball" aria-label="Play the catch again"><img src={IMG + 'n-ball.webp'} alt="A new red cricket ball lying in the grass" fetchPriority="high" /></button>
        <img className="grass front" src={IMG + 'n-grass.webp'} alt="" />
        <div className="dive" aria-hidden="true"><img className="on" src={IMG + 'v-dive1.webp'} alt="" /><img src={IMG + 'v-dive2.webp'} alt="" /></div>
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
        <div className="thali">
          <img src={IMG + 'v-thali.webp'} alt="A steel masala dabba. Each bowl of powder carries a channel’s logo, with PROXe in the middle" draggable={false} />
          {BOWLS.map((b, k) => <button type="button" key={b.name} data-act="bowl" data-k={k} data-c={b.c} aria-label={b.name}
            style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, backgroundSize: `${10000 / b.w}% auto`, backgroundPosition: `${(100 * (b.x - b.w / 2)) / (100 - b.w)}% ${(100 * (b.y * 1.00914 - b.w / 2)) / (100.914 - b.w)}%` }} />)}
        </div>
        <div className="copy">
          <h2>Every lead<br />has a<br />place.</h2>
          <ul>{BOWLS.map((b, k) => <li key={b.name}><button type="button" data-act="bowl" data-k={k} data-c={b.c}>{b.name}</button></li>)}</ul>
        </div>
      </section>

      <section className="leads" aria-label="Messages leads send">
        {ASKS.map((asks, i) => (
          <div className={`run ${i ? 'b' : 'a'}`} key={i}>
            {[0, 1].map((k) => <div key={k} aria-hidden={k === 1}>{asks.map(([q, a]) => <button type="button" key={q} tabIndex={k ? -1 : 0} data-act="ask" data-q={q} data-a={a}>{q}</button>)}</div>)}
          </div>
        ))}
      </section>

      <section className="product" id="product">
        <div className="head"><h2>Here they<br />come.</h2><p>The dashboard for your desk. The app for everywhere else. Every lead on both.<small>Sample data</small></p></div>
        <div className="stage">
          <div className="web">{STEPS.map((x, i) => <img key={x.web} className={i === step ? 'on' : ''} src={`${IMG}${x.web}.webp`} alt={i === step ? x.alt : ''} loading="lazy" />)}</div>
          <div className="phone"><img src={IMG + 'n-phone.webp'} alt="" />
            <div className="screen"><i />{STEPS.map((x, i) => <video key={x.app} className={i === step ? 'on' : ''} src={`${IMG}v-${x.app}.mp4`} muted playsInline preload="metadata" aria-hidden="true" onEnded={() => setStep((n) => (n === i ? (i + 1) % STEPS.length : n))} />)}</div>
          </div>
        </div>
        <div className="steps">{STEPS.map((x, i) => <button type="button" key={x.t} aria-pressed={i === step} onClick={() => setStep(i)}><b>{x.t}</b><span>{x.p}</span></button>)}</div>
      </section>

      {/* id: the call-back form points here once the phone is ringing */}
      <section className="how" id="voice">
        <article><h2>It picks<br />up.</h2><button type="button" className="thing hand" data-act="hand" aria-label="Pick up the phone"><img src={IMG + 'n-hand.webp'} alt="A red telephone handset" /></button><p>Day and night, on every channel.</p></article>
        <article><h2>It keeps<br />score.</h2><button type="button" className="thing scale" data-act="scale" aria-label="Press the scale"><img src={IMG + 'n-scale.webp'} alt="A kitchen scale weighing a mango" /><b className="needle" /></button><p>So your team calls the right lead first.</p></article>
        <article><h2>It calls<br />again.</h2><button type="button" className="thing clock" data-act="clock" aria-label="Ring the alarm"><img src={IMG + 'n-clock.webp'} alt="An alarm clock" /><b className="hour" /><b className="min" /></button><p>Until the lead is booked.</p></article>
      </section>

      <section className="who" aria-label="Who PROXe is for">
        <ul>{WHO.map(([name, pic]) => <li key={name} data-act="who"><img src={`${IMG}n-${pic}.webp`} alt="" /><span>{name}</span></li>)}</ul>
      </section>

      <section className="price" id="pricing" ref={price}>
        <div className="tray" data-act="saunf"><img src={IMG + 'v-tray.webp'} alt="A steel bill tray with a bowl of coloured saunf" />
          <div className="print" key={term}>
            <img src={IMG + 'logo-ink.png'} alt="PROXe" />
            {india ? <>
              <div className="big"><b>{inr(TERMS[term].core_monthly_inr / 100)}</b>a month, up to {num(CORE_ALLOWANCE.leads)} leads</div>
              <div className="row">Up to {num(HIGHER_PLAN.leads)} leads<b>{inr(HIGHER_PLAN.monthly_by_term[term])} a month</b></div>
              <div className="row gst">+ {GST_PERCENT}% GST</div>
            </> : <>
              <div className="big"><b>${CORE_PLAN.usd.value}</b>a month, up to {num(CORE_ALLOWANCE.leads)} leads</div>
              <div className="row">More leads<b>Talk to us</b></div>
            </>}
          </div>
        </div>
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
        <button type="button" className="horn" data-act="horn" aria-label="Shout"><img src={IMG + 'n-horn.webp'} alt="A white and yellow megaphone" /></button>
        <div className="copy">
          <h2>Go on,<br />ask.</h2>
          {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>

      <section className={lit ? 'end' : 'end dark'}>
        <button type="button" className="torch" aria-pressed={lit} aria-label="Torch" onClick={() => setLit(!lit)}><i className="beam" /><img src={IMG + 'n-torch.webp'} alt="A lime torch" /><i className="lens" /><i className="knob" /></button>
        <div className="copy">
          <h2>{lit ? 'Somebody’s' : 'Nobody’s'}<br />awake.</h2>
          <p>PROXe answers your leads, day and night.</p>
          {start('new_home_end')}
        </div>
        <footer>
          <a href="/pricing">Pricing</a><a href="/industries/clinics">Clinics</a><a href="/what-is-proxe">What is PROXe</a><a href="/watch">Watch</a><a href="/blog">Blog</a>{waLink('Contact', 'new_home_footer')}<a href="/privacy-policy">Privacy</a><a href="/terms">Terms</a>
          <img src={IMG + 'logo-white.png'} alt="PROXe" />
        </footer>
      </section>

      <audio ref={song} src={IMG + 'music.m4a'} preload="none" loop onPlay={() => setMusic(true)} onPause={() => setMusic(false)} />
      <button type="button" className="music" aria-label="Music" aria-pressed={music} onClick={toggleMusic}><i /><i /><i />{music ? 'Music on' : 'Music off'}</button>
      <WhatsAppGate open={wa !== null} onClose={closeWa} location={wa ?? 'new_home'} />
    </main>
  )
}
