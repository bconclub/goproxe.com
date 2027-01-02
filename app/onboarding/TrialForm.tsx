'use client'

import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { PRICING, TERMS, formatMoney, isPlausibleGstin, parseTerm, termQuote, type BillingTerm } from '../lib/billing/pricing'
import { COUNTRIES, detectCountry, isCountry } from '../lib/billing/countries'
import { taxFor } from '../lib/billing/tax'
import { usd } from '../lib/billing/plan'
import Aura from './Aura'
import { Channels, Features, Sprites } from './sections'
import WhatYouGet from './WhatYouGet'
import './trial.css'

const TRIAL_DAYS = 7

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
]

// 3 months is the one we recommend, but Monthly stays the default choice (Z, 10 Dec 2026).
const PLANS: { term: BillingTerm; name: string; save?: string; note: string; recommended?: boolean }[] = [
  { term: 'monthly', name: 'Monthly', note: 'Billed monthly' },
  { term: 'quarterly', name: '3 months', save: 'Save 10%', note: 'Billed every 3 months', recommended: true },
  { term: 'yearly', name: '12 months', save: 'Save 20%', note: 'Billed yearly' },
]

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const rupees = (minor: number) => formatMoney(minor, 'INR')

function dayEight(): string {
  const d = new Date(Date.now() + TRIAL_DAYS * 86400 * 1000)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

type Field = 'name' | 'business' | 'email' | 'phone' | 'street' | 'city' | 'state' | 'pin'

/**
 * One page for everyone, one check (Z, 2 Jan 2027): is the visitor in India?
 * If so, rupees and GST. If not, dollars, and nothing Indian on the page. The
 * Country field shows only outside India and decides the tax line, nothing
 * else. `?country=AE` opens the page as a given country.
 */
export default function TrialForm() {
  // Unknown until the page is on the device: the HTML itself carries nothing that belongs to one country.
  const [country, setCountry] = useState('')
  // Prices stay hidden until the country is known, so nobody sees rupees turn into dollars.
  const [placed, setPlaced] = useState(false)
  useIsoLayoutEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('country')?.toUpperCase()
    setCountry(isCountry(asked) ? asked : detectCountry() ?? '')
    setPlaced(true)
  }, [])
  const intl = country !== 'IN'
  const market = intl ? 'usd' : 'inr'
  const tax = taxFor(country)
  const [taxId, setTaxId] = useState('')
  const pickCountry = (code: string) => {
    setCountry(code)
    setTaxId('')
  }
  const hideUntilPlaced = placed ? undefined : ({ visibility: 'hidden' } as const)
  const [term, setTerm] = useState<BillingTerm>('monthly')
  // /pricing sends the term picked there (?term=quarterly). Monthly stays the default.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('term')
    if (raw) setTerm(parseTerm(raw))
  }, [])
  const [f, setF] = useState<Record<Field, string>>({
    name: '', business: '', email: '', phone: '', street: '', city: '', state: '', pin: '',
  })
  const [gstin, setGstin] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const q = useMemo(() => termQuote({
    seats: PRICING.included_seats, term, currency: intl ? 'USD' : 'INR', tax_mode: intl ? 'international' : 'gst',
  }), [term, intl])
  const total = intl ? usd(q.grand_total / 100) : rupees(q.grand_total)
  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }))

  const gstinTyped = gstin.trim().length > 0
  const gstinOk = !gstinTyped || isPlausibleGstin(gstin)
  const problems: Partial<Record<Field | 'gstin' | 'country', string>> = {}
  if (!country) problems.country = 'Pick your country'
  if (f.name.trim().length < 2) problems.name = 'Enter your full name'
  if (f.business.trim().length < 2) problems.business = 'Enter your business name'
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) problems.email = 'Enter a valid email'
  if (intl) {
    if (!/^\+\d{8,15}$/.test(f.phone.replace(/[\s()-]/g, ''))) problems.phone = 'Start with your country code, like +971'
  } else if (f.phone.replace(/\D/g, '').length !== 10) problems.phone = 'Enter a 10-digit mobile number'
  if (gstinTyped) {
    // A GST invoice needs the registered billing address; without a GSTIN we skip it.
    if (f.street.trim().length < 4) problems.street = 'Enter your billing address'
    if (f.city.trim().length < 2) problems.city = 'Enter your city'
    if (!f.state) problems.state = 'Pick your state'
    if (!/^\d{6}$/.test(f.pin.trim())) problems.pin = '6-digit PIN'
  }
  if (!gstinOk) problems.gstin = 'This GSTIN does not look right'
  const valid = Object.keys(problems).length === 0
  const show = (k: Field | 'gstin' | 'country') => (touched && problems[k] ? <span className="err">{problems[k]}</span> : null)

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
          market,
          seats: PRICING.included_seats,
          term,
          trial: true,
          source: 'trial_page',
          country,
          taxId: intl && tax.idLabel ? taxId.trim() || undefined : undefined,
          name: f.name.trim(),
          brandName: f.business.trim(),
          email: f.email.trim(),
          phone: `${intl ? '+' : '+91'}${f.phone.replace(/\D/g, '')}`,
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
      <Sprites />

      <header className="site-header">
        <div className="container header-inner">
          <div className="brand-group">
            <a href="/" className="wordmark" aria-label="PROXe home">
              <img src="/proxe/brand/proxe-logo-white.webp" alt="PROXe" width={711} height={152} />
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
        <section className="section signup signup-top" id="signup" aria-labelledby="signup-heading">
          <div className="container signup-grid">
            <div className="signup-recap">
              <h1 id="signup-heading">
                Start your {TRIAL_DAYS}-day <span>free trial</span>
              </h1>
              <p>Get 1,000 managed leads, AI voice and dialer minutes, and every channel in one inbox. Free until {dayEight()}, cancel anytime before.</p>
                <div className="plans" role="radiogroup" aria-label="Choose your plan" style={hideUntilPlaced}>
                  {PLANS.map((p) => (
                    <button key={p.term} type="button" role="radio" aria-checked={p.term === term} className={`plan${p.term === term ? ' on' : ''}${p.recommended ? ' rec' : ''}`} onClick={() => setTerm(p.term)}>
                      {p.recommended ? <span className="rec-tag">Recommended</span> : null}
                      <span className="radio" aria-hidden />
                      <span className="plan-main">
                        <span className="plan-name">
                          {p.name}
                          {p.save ? <span className="save">{p.save}</span> : null}
                        </span>
                        <small>{p.note}</small>
                      </span>
                      <span className="plan-price">
                        <strong>{intl ? usd(TERMS[p.term].core_monthly_usd / 100) : rupees(TERMS[p.term].core_monthly_inr)}</strong>
                        <small>{intl ? '/month' : '/month + GST'}</small>
                      </span>
                    </button>
                  ))}
                </div>
              <div className="trust-row">
                <span className="trust-item">
                  <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-lock" /></svg>
                  <span>Secured by <strong className="razorpay">Razorpay</strong></span>
                </span>
                <span className="trust-item">
                  <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-invoice" /></svg>
                  {intl ? 'Invoice by email' : 'GST invoice by email'}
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
                {intl ? <div className="field">
                  <label htmlFor="country">Country *</label>
                  <select id="country" value={country} onChange={(e) => pickCountry(e.target.value)} autoComplete="off" style={hideUntilPlaced}>
                    <option value="" disabled>Select your country</option>
                    {COUNTRIES.filter(([code]) => code !== 'IN').map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                  </select>
                  {show('country')}
                </div> : null}
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="work-email">Work email *</label>
                    <input id="work-email" type="email" value={f.email} onChange={set('email')} autoComplete="email" placeholder="you@company.com" maxLength={254} />
                    {show('email')}
                  </div>
                  <div className="field">
                    <label htmlFor="phone">Phone *</label>
                    <div className="phone-field">
                      {intl ? null : <span className="phone-prefix" aria-hidden="true">+91</span>}
                      <input id="phone" type="tel" inputMode={intl ? 'tel' : 'numeric'} value={f.phone} onChange={set('phone')} autoComplete={intl ? 'tel' : 'tel-national'} placeholder={!intl ? '10-digit number' : country === 'AE' ? '+971 50 123 4567' : 'With country code'} maxLength={intl ? 22 : 10} />
                    </div>
                    {show('phone')}
                  </div>
                </div>
                {intl ? (tax.idLabel && country ? <div className="field">
                  <label htmlFor="tax-id">
                    {tax.idLabel} <span className="optional">(optional, for your invoice)</span>
                  </label>
                  <input id="tax-id" value={taxId} onChange={(e) => setTaxId(e.target.value)} placeholder={`Enter your ${tax.idLabel}`} maxLength={40} spellCheck={false} />
                </div> : null) : <div className="field">
                  <label htmlFor="gstin">
                    GSTIN <span className="optional">(optional, for a GST invoice)</span>
                  </label>
                  <input id="gstin" value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} placeholder="Enter your GSTIN" maxLength={15} spellCheck={false} />
                  {show('gstin')}
                </div>}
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

              <div className="payment-summary" style={hideUntilPlaced}>
                <h3>
                  Pay today <span>{intl ? '$0' : '₹0'}</span>
                </h3>
                <p>
                  From {dayEight()}: <strong>{total}{term === 'monthly' ? '/month' : ` every ${TERMS[term].months} months`}</strong>{intl ? null : ' incl. GST'}
                </p>
                {intl && country ? <p className="tax-note">{tax.note}</p> : null}
                {error ? <p className="form-error">{error}</p> : null}
                <button type="submit" className="button" disabled={busy}>
                  {busy ? 'Opening Razorpay…' : `Start ${TRIAL_DAYS}-day free trial`}
                </button>
                <p className="refund-note">{intl ? 'We take a $0.10 card check and refund it in full.' : 'We take a ₹5 check and refund it in full.'} Cancel before day 8 and you pay nothing.</p>
              </div>
            </form>
          </div>
        </section>

        <section className="section film" aria-labelledby="film-heading">
          <div className="container">
            <h2 className="section-title" id="film-heading">See PROXe at work</h2>
            <div className="film-frame">
              {/* Same film, two cuts: landscape on desktop, vertical on phones (trial.css shows one). */}
              <video className="film-wide" src="/trial/proxe-launch-wide.mp4" poster="/trial/proxe-launch-wide-poster.jpg" controls playsInline preload="none" width={1280} height={720} />
              <video className="film-tall" src="/trial/proxe-launch.mp4" poster="/trial/proxe-launch-poster.jpg" controls playsInline preload="none" width={720} height={1280} />
            </div>
          </div>
        </section>

        <WhatYouGet term={term} intl={intl} />

        <Channels india={!intl} />

        <Features />

      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <a href="/" className="wordmark" aria-label="PROXe home">
            <img src="/proxe/brand/proxe-logo-white.webp" alt="PROXe" width={711} height={152} />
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
