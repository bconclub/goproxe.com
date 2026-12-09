'use client'

import { useMemo, useState } from 'react'
import { PRICING, TERMS, formatMoney, isPlausibleGstin, termQuote, type BillingTerm } from '../lib/billing/pricing'
import styles from './trial.module.css'
import Aura from './Aura'
import { FaWhatsapp, FaInstagram } from 'react-icons/fa'
import { SiMeta, SiGoogleads } from 'react-icons/si'
import { Globe, PhoneCall, PhoneIncoming, Mail, Zap, CalendarCheck, Repeat, Headphones, LayoutDashboard, Smartphone } from 'lucide-react'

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

const USAGE: [string, string][] = [
  ['1,000', 'managed leads a month'],
  ['250', 'AI voice minutes'],
  ['250', 'dialer minutes'],
  [`${PRICING.included_seats}`, 'team seats + 1 super admin'],
]
/** Lettermark for channels with no icon in our icon sets (IndiaMART, JustDial). */
function Mark({ text, bg }: { text: string; bg: string }) {
  return (
    <span className={styles.mark} style={{ background: bg }} aria-hidden>
      {text}
    </span>
  )
}

type Channel = { label: string; icon: React.ReactNode }
const CHANNELS: Channel[] = [
  { label: 'WhatsApp API', icon: <FaWhatsapp size={22} color="#25D366" /> },
  { label: 'WhatsApp Business app', icon: <FaWhatsapp size={22} color="#25D366" /> },
  { label: 'Website chat', icon: <Globe size={22} color="#c4b5fd" /> },
  { label: 'Instagram', icon: <FaInstagram size={22} color="#ff5fa2" /> },
  { label: 'Facebook lead ads', icon: <SiMeta size={22} color="#4c8dff" /> },
  { label: 'Google Ads leads', icon: <SiGoogleads size={20} color="#fbbc04" /> },
  { label: 'IndiaMART', icon: <Mark text="IM" bg="#2e3192" /> },
  { label: 'JustDial', icon: <Mark text="JD" bg="#ff6d00" /> },
  { label: 'Inbound calls', icon: <PhoneIncoming size={22} color="#c8f45b" /> },
  { label: 'AI voice calls', icon: <PhoneCall size={22} color="#c8f45b" /> },
  { label: 'Team dialer', icon: <Headphones size={22} color="#c8f45b" /> },
  { label: 'Email', icon: <Mail size={22} color="#c4b5fd" /> },
]
const FEATURES = [
  { Icon: Zap, title: 'Replies in seconds', text: '24/7, in your customer’s own language.' },
  { Icon: CalendarCheck, title: 'Qualifies and books', text: 'Asks the right questions, books visits and demos.' },
  { Icon: Repeat, title: 'Automatic follow-ups', text: 'Keeps going until the lead answers.' },
  { Icon: Headphones, title: 'Team dialer', text: 'Call from PROXe. Every call recorded and summarised.' },
  { Icon: LayoutDashboard, title: 'Live dashboard', text: 'Pipeline, lead score and the next step, in one place.' },
  { Icon: Smartphone, title: 'PROXe app', text: 'Leads, calls and chats on your phone, on the go.' },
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
    <main className={styles.wrap}>
      <Aura />

      <section className={styles.hero}>
        <h1 className={styles.heroTitle}>
          Start your {TRIAL_DAYS}-day
          <span>free trial</span>
        </h1>
        <p className={styles.heroSub}>One AI that answers, follows up and manages every lead you get.</p>
        <a href="#start" className={styles.heroCta}>
          Start your free trial
        </a>
        <p className={styles.heroSmall}>₹5 today, refunded. Cancel anytime.</p>
        <div className={styles.shot}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/Leads.webp" alt="PROXe lead pipeline" width={1920} height={944} />
        </div>
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>What you get</h2>
        <div className={styles.stats}>
          {USAGE.map(([n, l]) => (
            <div key={l} className={styles.stat}>
              <b>{n}</b>
              <span>{l}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>Every channel, one inbox</h2>
        <ul className={styles.logos}>
          {CHANNELS.map(({ icon, label }) => (
            <li key={label}>
              <span className={styles.logo}>{icon}</span>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>Built in</h2>
        <div className={styles.features}>
          {FEATURES.map(({ Icon, title, text }) => (
            <div key={title} className={styles.feature}>
              <Icon size={26} strokeWidth={1.6} aria-hidden />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="start" className={styles.start}>
        <div className={styles.recap}>
          <h2>
            Try PROXe for {TRIAL_DAYS} days.
            <br />
            See more leads turn into business.
          </h2>
          <p>
            1,000 managed leads, AI voice and dialer minutes, and every channel in one inbox. Free until{' '}
            {dayEight()}, cancel anytime before.
          </p>
          <button type="button" className={styles.more} onClick={() => setShowPlans((v) => !v)} aria-expanded={showPlans}>
            {showPlans ? 'Hide plan options' : 'See 3-month and 12-month options'}
          </button>
          {showPlans ? (
            <div className={styles.plans} role="radiogroup" aria-label="Choose your plan">
              {PLANS.map((p) => {
                const on = p.term === term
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
                    <span className={styles.planPrice}>{rupees(TERMS[p.term].core_monthly_inr)}/month + GST</span>
                    {p.note ? <span className={styles.billed}>{p.note}</span> : null}
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>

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
                GSTIN (optional) <em>Add it for a GST invoice you can claim back</em>
              </span>
              <input value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} placeholder="e.g. 29ABCDE1234F1Z5" maxLength={15} />
              {show('gstin')}
            </label>
            {gstinTyped ? (
              <>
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
              </>
            ) : null}
          </div>

          <div className={styles.summary}>
            <div className={styles.payToday}>
              <span>Pay today</span>
              <b>₹5</b>
              <small>Card or UPI check, refunded automatically</small>
            </div>
            <div className={styles.row}>
              <span>Free trial</span>
              <b>{TRIAL_DAYS} days</b>
            </div>
            <p className={styles.later}>
              From {dayEight()}: {rupees(q.grand_total)} {term === 'monthly' ? 'a month' : `every ${TERMS[term].months} months`}, incl. GST. Cancel anytime before.
            </p>
          </div>

          {error ? <p className={styles.error}>{error}</p> : null}
          <button type="button" className={styles.cta} onClick={start} disabled={busy}>
            {busy ? 'Opening Razorpay…' : `Start ${TRIAL_DAYS}-day free trial · Pay ₹5`}
          </button>
          <p className={styles.trust}>Secured by Razorpay · GST invoice by email</p>
        </section>
      </section>
    </main>
  )
}
