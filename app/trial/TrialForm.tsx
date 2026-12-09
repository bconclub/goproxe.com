'use client'

import { useMemo, useState } from 'react'
import { PRICING, TERMS, formatMoney, isPlausibleGstin, termQuote, type BillingTerm } from '../lib/billing/pricing'
import styles from './trial.module.css'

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

const INCLUDED = ['1,000 managed leads', '250 AI voice minutes', '250 dialer minutes', `${PRICING.included_seats} team seats`]

const rupees = (minor: number) => formatMoney(minor, 'INR')

function dayEight(): string {
  const d = new Date(Date.now() + TRIAL_DAYS * 86400 * 1000)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

type Field = 'name' | 'business' | 'email' | 'phone' | 'street' | 'city' | 'state' | 'pin'

export default function TrialForm() {
  const [term, setTerm] = useState<BillingTerm>('monthly')
  const [f, setF] = useState<Record<Field, string>>({
    name: '', business: '', email: '', phone: '', street: '', city: '', state: '', pin: '',
  })
  const [gstin, setGstin] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const q = useMemo(() => termQuote({ seats: PRICING.included_seats, term, tax_mode: 'gst' }), [term])
  const perMonth = TERMS[term].core_monthly_inr
  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }))

  const gstinTyped = gstin.trim().length > 0
  const gstinOk = !gstinTyped || isPlausibleGstin(gstin)
  const problems: Partial<Record<Field | 'gstin', string>> = {}
  if (f.name.trim().length < 2) problems.name = 'Enter your full name'
  if (f.business.trim().length < 2) problems.business = 'Enter your business name'
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) problems.email = 'Enter a valid email'
  if (f.phone.replace(/\D/g, '').length !== 10) problems.phone = 'Enter a 10-digit mobile number'
  if (f.street.trim().length < 4) problems.street = 'Enter your billing address'
  if (f.city.trim().length < 2) problems.city = 'Enter your city'
  if (!f.state) problems.state = 'Pick your state'
  if (!/^\d{6}$/.test(f.pin.trim())) problems.pin = '6-digit PIN'
  if (!gstinOk) problems.gstin = 'This GSTIN does not look right'
  const valid = Object.keys(problems).length === 0
  const show = (k: Field | 'gstin') => (touched && problems[k] ? <span className={styles.err}>{problems[k]}</span> : null)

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
          address: `${f.street.trim()}, ${f.city.trim()}, ${f.state} ${f.pin.trim()}`,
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
    <main className={styles.wrap}>
      <div className={styles.grid}>
        <section className={styles.left}>
          <h1 className={styles.title}>Start your {TRIAL_DAYS}-day free trial</h1>
          <p className={styles.sub}>
            No charge for {TRIAL_DAYS} days. We check your card or UPI with a small refundable amount, then your plan
            starts on day 8. Cancel anytime before.
          </p>

          <div className={styles.plans} role="radiogroup" aria-label="Choose your plan">
            {PLANS.map((p) => {
              const on = p.term === term
              const tq = termQuote({ seats: PRICING.included_seats, term: p.term, tax_mode: 'gst' })
              return (
                <button
                  key={p.term}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className={`${styles.plan} ${on ? styles.planOn : ''}`}
                  onClick={() => setTerm(p.term)}
                >
                  <span className={styles.planTop}>
                    <span className={styles.planName}>{p.name}</span>
                    {p.save ? <span className={styles.save}>{p.save}</span> : null}
                    <span className={`${styles.radio} ${on ? styles.radioOn : ''}`} aria-hidden />
                  </span>
                  <span className={styles.price}>
                    {rupees(TERMS[p.term].core_monthly_inr)}
                    <small>/month</small>
                  </span>
                  <span className={styles.billed}>
                    {p.note ? `${p.note}: ${rupees(tq.subtotal)} + GST` : 'Billed monthly, + GST'}
                  </span>
                  <ul className={styles.inc}>
                    {INCLUDED.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </button>
              )
            })}
          </div>

          <div className={styles.strip}>
            <span className={styles.stripLabel}>Included in every plan</span>
            {INCLUDED.map((i) => (
              <span key={i} className={styles.stripItem}>
                {i}
              </span>
            ))}
          </div>

          <div className={styles.what}>
            <h2>An AI that answers, follows up and manages every lead you get.</h2>
            <p>WhatsApp, website, Instagram and voice in one place, with a live dashboard for your team.</p>
          </div>
        </section>

        <section className={styles.card} aria-label="Your details">
          <h2 className={styles.cardTitle}>Your details</h2>
          <div className={styles.fields}>
            <label className={styles.full}>
              Full name
              <input value={f.name} onChange={set('name')} placeholder="Your full name" autoComplete="name" />
              {show('name')}
            </label>
            <label className={styles.full}>
              Business name
              <input value={f.business} onChange={set('business')} placeholder="Your business name" autoComplete="organization" />
              {show('business')}
            </label>
            <label>
              Work email
              <input value={f.email} onChange={set('email')} placeholder="you@company.com" type="email" autoComplete="email" />
              {show('email')}
            </label>
            <label>
              Phone
              <span className={styles.phone}>
                <span>+91</span>
                <input value={f.phone} onChange={set('phone')} placeholder="10-digit mobile" inputMode="numeric" autoComplete="tel-national" />
              </span>
              {show('phone')}
            </label>
            <label className={styles.full}>
              <span className={styles.labelRow}>
                GSTIN (optional) <em>For a GST invoice you can claim back</em>
              </span>
              <input value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} placeholder="e.g. 29ABCDE1234F1Z5" maxLength={15} />
              {show('gstin')}
            </label>
            <label className={styles.full}>
              Billing address
              <input value={f.street} onChange={set('street')} placeholder="Street address, building, area" autoComplete="street-address" />
              {show('street')}
            </label>
            <div className={styles.three}>
              <label>
                City
                <input value={f.city} onChange={set('city')} placeholder="City" autoComplete="address-level2" />
                {show('city')}
              </label>
              <label>
                State
                <select value={f.state} onChange={set('state')} autoComplete="address-level1">
                  <option value="">Select state</option>
                  {STATES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                {show('state')}
              </label>
              <label>
                PIN
                <input value={f.pin} onChange={set('pin')} placeholder="PIN" inputMode="numeric" maxLength={6} autoComplete="postal-code" />
                {show('pin')}
              </label>
            </div>
          </div>

          <div className={styles.summary}>
            <h3>Order summary</h3>
            <div className={styles.row}>
              <span>Plan</span>
              <b>{PLANS.find((p) => p.term === term)!.name}</b>
            </div>
            <div className={styles.row}>
              <span>
                Trial ({TRIAL_DAYS} days)
                <small>Refundable check on your card or UPI today</small>
              </span>
              <b>₹0 today</b>
            </div>
            <div className={styles.row}>
              <span>From {dayEight()}</span>
              <b>{rupees(q.subtotal)}</b>
            </div>
            <div className={styles.row}>
              <span>GST (18%)</span>
              <b>{rupees(q.tax)}</b>
            </div>
            <div className={`${styles.row} ${styles.total}`}>
              <span>Total from day 8{term !== 'monthly' ? `, for ${TERMS[term].months} months` : ''}</span>
              <b>{rupees(q.grand_total)}</b>
            </div>
            {term !== 'monthly' ? (
              <p className={styles.hint}>
                That is {rupees(perMonth)} a month. Amounts over ₹15,000 are paid by card, and your bank asks you to
                approve each renewal.
              </p>
            ) : null}
          </div>

          {error ? <p className={styles.error}>{error}</p> : null}
          <button type="button" className={styles.cta} onClick={start} disabled={busy}>
            {busy ? 'Opening Razorpay…' : `Start ${TRIAL_DAYS}-day free trial`}
          </button>
          <p className={styles.trust}>Secured by Razorpay · GST invoice by email</p>
        </section>
      </div>
    </main>
  )
}
