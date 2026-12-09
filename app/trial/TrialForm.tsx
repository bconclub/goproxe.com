'use client'

import { useMemo, useState } from 'react'
import { PRICING, TERMS, formatMoney, isPlausibleGstin, termQuote, type BillingTerm } from '../lib/billing/pricing'
import Aura from './Aura'
import './trial.css'

const TRIAL_DAYS = 7

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
]

const PLANS: { term: BillingTerm; name: string; save?: string; note?: string }[] = [
  { term: 'monthly', name: 'Monthly' },
  { term: 'quarterly', name: '3 months', save: 'Save 10%', note: 'Billed every 3 months' },
  { term: 'yearly', name: '12 months', save: 'Save 20%', note: 'Billed yearly' },
]




const rupees = (minor: number) => formatMoney(minor, 'INR')

function dayEight(): string {
  const d = new Date(Date.now() + TRIAL_DAYS * 86400 * 1000)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

type Field = 'name' | 'business' | 'email' | 'phone' | 'street' | 'city' | 'state' | 'pin'

export default function TrialForm() {
  const [term, setTerm] = useState<BillingTerm>('monthly')
  const [showPlans, setShowPlans] = useState(false)
  const [f, setF] = useState<Record<Field, string>>({
    name: '', business: '', email: '', phone: '', street: '', city: '', state: '', pin: '',
  })
  const [gstin, setGstin] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const q = useMemo(() => termQuote({ seats: PRICING.included_seats, term, tax_mode: 'gst' }), [term])
  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }))

  const gstinTyped = gstin.trim().length > 0
  const gstinOk = !gstinTyped || isPlausibleGstin(gstin)
  const problems: Partial<Record<Field | 'gstin', string>> = {}
  if (f.name.trim().length < 2) problems.name = 'Enter your full name'
  if (f.business.trim().length < 2) problems.business = 'Enter your business name'
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) problems.email = 'Enter a valid email'
  if (f.phone.replace(/\D/g, '').length !== 10) problems.phone = 'Enter a 10-digit mobile number'
  if (gstinTyped) {
    // A GST invoice needs the registered billing address; without a GSTIN we skip it.
    if (f.street.trim().length < 4) problems.street = 'Enter your billing address'
    if (f.city.trim().length < 2) problems.city = 'Enter your city'
    if (!f.state) problems.state = 'Pick your state'
    if (!/^\d{6}$/.test(f.pin.trim())) problems.pin = '6-digit PIN'
  }
  if (!gstinOk) problems.gstin = 'This GSTIN does not look right'
  const valid = Object.keys(problems).length === 0
  const show = (k: Field | 'gstin') => (touched && problems[k] ? <span className="err">{problems[k]}</span> : null)

  async function start() {
    setTouched(true)
    if (!valid || busy) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          market: 'inr',
          seats: PRICING.included_seats,
          term,
          trial: true,
          source: 'trial_page',
          name: f.name.trim(),
          brandName: f.business.trim(),
          email: f.email.trim(),
          phone: `+91${f.phone.replace(/\D/g, '')}`,
          gstin: gstinTyped ? gstin.trim().toUpperCase() : undefined,
          address: gstinTyped ? `${f.street.trim()}, ${f.city.trim()}, ${f.state} ${f.pin.trim()}` : undefined,
        }),
      })
      const data = await res.json().catch(() => null)
      if (data?.ok && data.checkoutUrl) {
        window.location.href = data.checkoutUrl as string
        return
      }
      setError('We could not open the Razorpay page. Please try again, or write to brands@bconclub.com and we will set it up for you.')
    } catch {
      setError('Your connection dropped before we could open Razorpay. Please try again.')
    }
    setBusy(false)
  }

  return (
    <div className="tp">
      <Aura />
      <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style={{ position: 'absolute', overflow: 'hidden' }}>
        <defs>
          <linearGradient id="instagram-gradient" x1="0" y1="1" x2=".85" y2="0">
            <stop offset="0" stopColor="#ffdc80" />
            <stop offset=".28" stopColor="#f77737" />
            <stop offset=".55" stopColor="#e1306c" />
            <stop offset=".8" stopColor="#c13584" />
            <stop offset="1" stopColor="#5851db" />
          </linearGradient>
        </defs>
        <symbol id="icon-chat" viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H8l-5 2 1.5-5A8.5 8.5 0 1 1 21 11.5Z" /></symbol>
        <symbol id="icon-phone" viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A18 18 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.7 3.1a2 2 0 0 1-.5 2l-1.4 1.4a14 14 0 0 0 5.9 5.9l1.4-1.4a2 2 0 0 1 2-.5l3.1.7a2 2 0 0 1 1.7 2Z" /></symbol>
        <symbol id="icon-mail" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m2 6 10 7L22 6" /></symbol>
        <symbol id="icon-calendar" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 2v6M17 2v6M3 11h18" /></symbol>
        <symbol id="icon-layers" viewBox="0 0 24 24"><path d="m12 2 10 6-10 6L2 8l10-6ZM2 12l10 6 10-6M2 16l10 6 10-6" /></symbol>
        <symbol id="icon-chart" viewBox="0 0 24 24"><path d="M4 20V13M9 20V9M14 20V5M19 20V2" /></symbol>
        <symbol id="icon-mobile" viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M10 5h4M11 19h2" /></symbol>
        <symbol id="icon-lock" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="12" rx="2" /><path d="M8 10V6a4 4 0 0 1 8 0v4M12 15v3" /></symbol>
        <symbol id="icon-invoice" viewBox="0 0 24 24"><path d="M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h8" /></symbol>
        <symbol id="whatsapp-bubble" viewBox="0 0 48 48"><path fill="#25D366" stroke="#fff" strokeWidth="2" d="M24 3a20 20 0 0 0-17.2 30.2L4 44l11-2.9A20 20 0 1 0 24 3Z" /></symbol>
      </svg>

      <header className="site-header">
        <div className="container header-inner">
          <div className="brand-group">
            <a href="/" className="wordmark" aria-label="PROXe home">
              PRO<span>X</span>e
            </a>
            <span className="brand-description">AI for Lead Management</span>
          </div>
          <nav className="navigation" aria-label="Main navigation">
            <a href="#channels">How it works</a>
            <a href="#features">Features</a>
            <a href="#signup" className="login">Start free trial</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-heading">
          <div className="container hero-inner">
            <h1 id="hero-heading">
              Start your {TRIAL_DAYS}-day
              <span>free trial</span>
            </h1>
            <p className="hero-description">One AI that answers, follows up and manages every lead you get.</p>
            <a href="#signup" className="button">Start your free trial</a>
            <p className="trial-note">₹5 today, refunded. Cancel anytime.</p>
            <figure className="laptop" aria-label="PROXe lead management dashboard">
              <div className="laptop-bezel">
                <span className="laptop-camera" aria-hidden="true" />
                <div className="laptop-screen">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/home/Leads.webp" alt="PROXe dashboard showing the lead pipeline" width={1920} height={944} fetchPriority="high" />
                </div>
              </div>
              <div className="laptop-base" aria-hidden="true" />
            </figure>
          </div>
        </section>

        <section className="section metrics" aria-labelledby="metrics-heading">
          <div className="container">
            <h2 className="section-title" id="metrics-heading">What you get</h2>
            <dl className="metric-grid">
              <div className="metric"><dt>1,000</dt><dd>Managed leads a month</dd></div>
              <div className="metric"><dt>250</dt><dd>AI voice minutes</dd></div>
              <div className="metric"><dt>250</dt><dd>Dialer minutes</dd></div>
              <div className="metric"><dt>{PRICING.included_seats}</dt><dd>Team seats +<br />1 super admin</dd></div>
            </dl>
          </div>
        </section>

        <section className="section channels" id="channels" aria-labelledby="channels-heading">
          <div className="container">
            <h2 className="section-title" id="channels-heading">Every channel, one inbox</h2>
            <div className="logo-wall">
              <figure className="channel">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <use href="#whatsapp-bubble" />
                  <path fill="#fff" d="M17 12c-2 0-4 2-4 5 0 8 10 18 18 18 3 0 6-2 6-5 0-1-1-2-2-2l-6-3c-1 0-2 1-3 3-4-1-8-5-9-9 2-1 3-2 3-3l-2-4c0-1-1-1-1-1Z" />
                </svg>
                <figcaption>WhatsApp</figcaption>
              </figure>
              <figure className="channel">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <use href="#whatsapp-bubble" />
                  <path fill="#fff" d="M16 12h10c6 0 9 3 9 7 0 3-2 5-4 6 3 1 5 3 5 6 0 5-4 8-10 8H16V12Zm6 5v6h4c2 0 3-1 3-3s-1-3-3-3h-4Zm0 11v6h5c2 0 3-1 3-3s-1-3-3-3h-5Z" transform="translate(0 -2)" />
                </svg>
                <figcaption>WhatsApp Business</figcaption>
              </figure>
              <figure className="channel">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <rect x="5" y="5" width="38" height="38" rx="11" fill="none" stroke="url(#instagram-gradient)" strokeWidth="4" />
                  <circle cx="24" cy="24" r="9" fill="none" stroke="url(#instagram-gradient)" strokeWidth="4" />
                  <circle cx="35" cy="13" r="2.8" fill="#e1306c" />
                </svg>
                <figcaption>Instagram</figcaption>
              </figure>
              <figure className="channel">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <circle cx="24" cy="24" r="22" fill="#1877F2" />
                  <path fill="#fff" d="M28 46V28h6l1-7h-7v-4c0-2 1-3 4-3h4V8c-2 0-4-1-6-1-7 0-11 4-11 11v3h-6v7h6v18Z" />
                </svg>
                <figcaption>Facebook</figcaption>
              </figure>
              <figure className="channel">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <path d="M8 37 24 10" stroke="#FBBC04" strokeWidth="12" strokeLinecap="round" />
                  <path d="m24 10 16 27" stroke="#4285F4" strokeWidth="12" strokeLinecap="round" />
                  <circle cx="8" cy="37" r="6" fill="#34A853" />
                </svg>
                <figcaption>Google Ads</figcaption>
              </figure>
              <figure className="channel" aria-label="IndiaMART">
                <svg className="wide-logo" viewBox="0 0 180 52" role="img" aria-label="IndiaMART">
                  <circle cx="18" cy="27" r="15" fill="#e52536" />
                  <circle cx="10" cy="10" r="3.5" fill="#e52536" />
                  <circle cx="25" cy="8" r="4" fill="#e52536" />
                  <path d="M7 33V19l11 12 11-12v14" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
                  <text x="38" y="34" fontSize="25" fontFamily="Arial,sans-serif" fontWeight="700" letterSpacing="-1.4" fill="#fff">IndiaMART</text>
                </svg>
              </figure>
              <figure className="channel" aria-label="JustDial">
                <svg className="wide-logo" viewBox="0 0 180 52" role="img" aria-label="JustDial">
                  <text x="8" y="37" fontFamily="Arial,sans-serif" fontSize="38" fontWeight="800" letterSpacing="-3">
                    <tspan fill="#1683e9">Just</tspan>
                    <tspan fill="#ff8c00">dial</tspan>
                  </text>
                </svg>
              </figure>
              <figure className="channel">
                <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-chat" /></svg>
                <figcaption>Website chat</figcaption>
              </figure>
              <figure className="channel">
                <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-phone" /></svg>
                <figcaption>Phone calls</figcaption>
              </figure>
              <figure className="channel">
                <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-mail" /></svg>
                <figcaption>Email</figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section className="section features" id="features" aria-labelledby="features-heading">
          <div className="container">
            <h2 className="section-title" id="features-heading">Built in</h2>
            <div className="feature-grid">
              {[
                ['icon-chat', 'Replies in seconds', 'Every enquiry gets an answer, 24/7, in your customer’s language.'],
                ['icon-calendar', 'Qualifies and books visits', 'Turns enquiries into qualified leads and confirmed appointments.'],
                ['icon-layers', 'Automatic follow-ups', 'Follows up on its own until the lead answers.'],
                ['icon-phone', 'Team dialer', 'Call leads straight from PROXe, with every call recorded and summarised.'],
                ['icon-chart', 'Live dashboard', 'Your pipeline, lead scores and next steps, in real time.'],
                ['icon-mobile', 'PROXe app', 'Leads, calls and conversations on your phone, on the go.'],
              ].map(([icon, title, text]) => (
                <article className="feature" key={title}>
                  <div className="feature-icon">
                    <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href={`#${icon}`} /></svg>
                  </div>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section signup" id="signup" aria-labelledby="signup-heading">
          <div className="container signup-grid">
            <div className="signup-recap">
              <h2 id="signup-heading">
                Try <span>PROXe</span> for {TRIAL_DAYS} days. See more leads turn into business.
              </h2>
              <p>Get 1,000 managed leads, AI voice and dialer minutes, and every channel in one inbox. Free until {dayEight()}, cancel anytime before.</p>
              <button type="button" className="more" onClick={() => setShowPlans((v) => !v)} aria-expanded={showPlans}>
                {showPlans ? 'Hide plan options' : 'See 3-month and 12-month options'}
              </button>
              {showPlans ? (
                <div className="plans" role="radiogroup" aria-label="Choose your plan">
                  {PLANS.map((p) => (
                    <button key={p.term} type="button" role="radio" aria-checked={p.term === term} className={`plan ${p.term === term ? 'on' : ''}`} onClick={() => setTerm(p.term)}>
                      <span className="plan-top">
                        {p.name}
                        {p.save ? <span className="save">{p.save}</span> : null}
                        <span className="radio" aria-hidden />
                      </span>
                      <small>{rupees(TERMS[p.term].core_monthly_inr)}/month + GST{p.note ? ` · ${p.note}` : ''}</small>
                    </button>
                  ))}
                </div>
              ) : null}
              <div className="trust-row">
                <span className="trust-item">
                  <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-lock" /></svg>
                  <span>Secured by <strong className="razorpay">Razorpay</strong></span>
                </span>
                <span className="trust-item">
                  <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-invoice" /></svg>
                  GST invoice by email
                </span>
              </div>
            </div>

            <form className="form-card" aria-label="Start your PROXe free trial" onSubmit={(e) => { e.preventDefault(); start() }} noValidate>
              <div className="form-fields">
                <div className="field">
                  <label htmlFor="full-name">Full name *</label>
                  <input id="full-name" value={f.name} onChange={set('name')} autoComplete="name" placeholder="Enter your full name" maxLength={120} />
                  {show('name')}
                </div>
                <div className="field">
                  <label htmlFor="business-name">Business name *</label>
                  <input id="business-name" value={f.business} onChange={set('business')} autoComplete="organization" placeholder="Enter your business name" maxLength={160} />
                  {show('business')}
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="work-email">Work email *</label>
                    <input id="work-email" type="email" value={f.email} onChange={set('email')} autoComplete="email" placeholder="you@company.com" maxLength={254} />
                    {show('email')}
                  </div>
                  <div className="field">
                    <label htmlFor="phone">Phone *</label>
                    <div className="phone-field">
                      <span className="phone-prefix" aria-hidden="true">+91</span>
                      <input id="phone" type="tel" inputMode="numeric" value={f.phone} onChange={set('phone')} autoComplete="tel-national" placeholder="10-digit number" maxLength={10} />
                    </div>
                    {show('phone')}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="gstin">
                    GSTIN <span className="optional">(optional, for a GST invoice)</span>
                  </label>
                  <input id="gstin" value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} placeholder="Enter your GSTIN" maxLength={15} spellCheck={false} />
                  {show('gstin')}
                </div>
                {gstinTyped ? (
                  <>
                    <div className="field">
                      <label htmlFor="street">Billing address *</label>
                      <input id="street" value={f.street} onChange={set('street')} autoComplete="street-address" placeholder="Street, building, area" />
                      {show('street')}
                    </div>
                    <div className="field-row">
                      <div className="field">
                        <label htmlFor="city">City *</label>
                        <input id="city" value={f.city} onChange={set('city')} autoComplete="address-level2" placeholder="City" />
                        {show('city')}
                      </div>
                      <div className="field">
                        <label htmlFor="state">State *</label>
                        <select id="state" value={f.state} onChange={set('state')} autoComplete="address-level1">
                          <option value="">Select state</option>
                          {STATES.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                        {show('state')}
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="pin">PIN *</label>
                      <input id="pin" value={f.pin} onChange={set('pin')} inputMode="numeric" maxLength={6} autoComplete="postal-code" placeholder="6-digit PIN" />
                      {show('pin')}
                    </div>
                  </>
                ) : null}
              </div>

              <div className="payment-summary">
                <h3>
                  Pay today <span>₹5</span>
                </h3>
                <p>
                  From {dayEight()}: <strong>{rupees(q.grand_total)}{term === 'monthly' ? '/month' : ` every ${TERMS[term].months} months`}</strong> incl. GST
                </p>
                {error ? <p className="form-error">{error}</p> : null}
                <button type="submit" className="button" disabled={busy}>
                  {busy ? 'Opening Razorpay…' : `Start ${TRIAL_DAYS}-day free trial`}
                </button>
                <p className="refund-note">Refundable ₹5 check. Cancel before day 8 and you pay nothing.</p>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <a href="/" className="wordmark" aria-label="PROXe home">
            PRO<span>X</span>e
          </a>
          <p>© 2026 PROXe. All rights reserved.</p>
          <div>
            <a href="/privacy-policy">Privacy</a> · <a href="/terms">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
