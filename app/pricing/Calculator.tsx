'use client'

import { useEffect, useState } from 'react'
import { FiCheck, FiCopy, FiPhoneCall, FiUsers } from 'react-icons/fi'
import { LEAD_PACKS, VOICE_PACKS, TOP_UP_VALID_MONTHS, inr, num, type TopUpPack } from '../lib/billing/plan'
import { track } from '../lib/analytics'
import s from './pricing.module.css'

/**
 * Top-up calculator: "I need 250 extra minutes / 1,500 extra leads, what do
 * I buy?" Core is a flat price shown elsewhere; this only prices the extra.
 *
 * Leads and voice minutes are separate packs. The cheapest cover is searched
 * for rather than rounded: every mix of large and medium packs,
 * topped up with small ones, ranked by price, then fewest packs, then least
 * left over. Inputs sync to the URL (?leads=&minutes=) so a pre-filled link
 * can be sent.
 */

// Past these, the 3,000-lead plan is the better buy, so the sliders stop here (Z, 23 Dec 2026).
const MAX_LEADS = 3_000
const MAX_MINUTES = 1_000

type Line = { pack: TopUpPack; qty: number }

function cover(need: number, packs: TopUpPack[]): Line[] {
  if (need <= 0) return []
  const unit = 'qty' as const
  const [small, mid, big] = [...packs].sort((a, b) => a.qty - b.qty)
  let best: { cost: number; packs: number; spare: number; q: [number, number, number] } | null = null
  for (let b = 0; b <= Math.ceil(need / big[unit]); b++) {
    for (let m = 0; m <= Math.ceil(Math.max(0, need - b * big[unit]) / mid[unit]); m++) {
      const left = need - b * big[unit] - m * mid[unit]
      const sm = left > 0 ? Math.ceil(left / small[unit]) : 0
      const cost = b * big.price + m * mid.price + sm * small.price
      const packs = b + m + sm
      const spare = b * big[unit] + m * mid[unit] + sm * small[unit] - need
      if (!best || cost < best.cost || (cost === best.cost && (packs < best.packs || (packs === best.packs && spare < best.spare)))) {
        best = { cost, packs, spare, q: [b, m, sm] }
      }
    }
  }
  return ([[big, best!.q[0]], [mid, best!.q[1]], [small, best!.q[2]]] as [TopUpPack, number][])
    .filter(([, qty]) => qty > 0)
    .map(([pack, qty]) => ({ pack, qty }))
}

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, Math.round(n || 0)))

function Slider({ value, max, step, unit, label, onChange }: { value: number; max: number; step: number; unit: string; label: string; onChange: (n: number) => void }) {
  return (
    <div className={s.slider}>
      <input type="range" className={s.range} min={0} max={max} step={step} value={Math.min(value, max)}
        style={{ ['--fill' as string]: `${(Math.min(value, max) / max) * 100}%` }}
        onChange={(e) => onChange(Number(e.target.value))} aria-label={label} />
      <div className={s.sliderEnds}><span>0</span><span>{num(max / 2)}</span><span>{num(max)} {unit}</span></div>
    </div>
  )
}
const sum = (lines: Line[], f: (l: Line) => number) => lines.reduce((a, l) => a + f(l), 0)

function Result({ unit, need, lines }: { unit: 'leads' | 'minutes'; need: number; lines: Line[] }) {
  if (need <= 0) return <p className={s.calcEmpty}>Enter extra {unit} to see the packs.</p>
  const got = sum(lines, (l) => l.qty * l.pack.qty)
  return (
    <>
      <ul className={s.calcLines}>
        {lines.map((l) => (
          <li key={l.pack.price}>
            <span>{l.qty} × {inr(l.pack.price)} pack <small>{num(l.pack.qty)} {unit} each</small></span>
            <b>{inr(l.qty * l.pack.price)}</b>
          </li>
        ))}
      </ul>
      <p className={s.calcGot}>
        <FiCheck aria-hidden /> You get <b>{num(got)} {unit}</b>
        {got > need ? <>, {num(got - need)} more than you need, kept for {TOP_UP_VALID_MONTHS} months</> : null}
      </p>
    </>
  )
}

export default function Calculator() {
  const [leads, setLeads] = useState(0)
  const [minutes, setMinutes] = useState(0)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    if (q.has('leads')) setLeads(clamp(Number(q.get('leads')), MAX_LEADS))
    if (q.has('minutes')) setMinutes(clamp(Number(q.get('minutes')), MAX_MINUTES))
  }, [])

  useEffect(() => {
    const q = new URLSearchParams()
    if (leads) q.set('leads', String(leads))
    if (minutes) q.set('minutes', String(minutes))
    const qs = q.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`)
  }, [leads, minutes])

  const leadLines = cover(leads, LEAD_PACKS)
  const minuteLines = cover(minutes, VOICE_PACKS)
  const total = sum(leadLines, (l) => l.qty * l.pack.price) + sum(minuteLines, (l) => l.qty * l.pack.price)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      track('cta_click', { target: 'topup_copy_link', leads, minutes })
    } catch { /* clipboard blocked: the URL bar already holds the link */ }
  }

  return (
    <section className={s.calc} aria-labelledby="calc-h">
      <div className={s.calcIn}>
        <h2 id="calc-h" className={s.calcH}>Top-up calculator</h2>
        <p className={s.calcLede}>
          Enter the extra leads or voice minutes you need and see the packs and the price.
        </p>

        <label className={s.bigField}>
          <span className={s.fieldHead}><i><FiPhoneCall aria-hidden /></i>Extra AI voice minutes</span>
          <div className={s.bigInput}>
            <input type="number" inputMode="numeric" min={0} max={MAX_MINUTES} step={50} value={minutes || ''} placeholder="0"
              onChange={(e) => setMinutes(clamp(Number(e.target.value), MAX_MINUTES))} />
            <small>minutes</small>
          </div>
          <Slider value={minutes} max={MAX_MINUTES} step={50} unit="minutes" label="Extra voice minutes slider" onChange={setMinutes} />
        </label>
        <Result unit="minutes" need={minutes} lines={minuteLines} />

        <label className={s.bigField}>
          <span className={s.fieldHead}><i><FiUsers aria-hidden /></i>Extra leads</span>
          <div className={s.bigInput}>
            <input type="number" inputMode="numeric" min={0} max={MAX_LEADS} step={100} value={leads || ''} placeholder="0"
              onChange={(e) => setLeads(clamp(Number(e.target.value), MAX_LEADS))} />
            <small>leads</small>
          </div>
          <Slider value={leads} max={MAX_LEADS} step={100} unit="leads" label="Extra leads slider" onChange={setLeads} />
        </label>
        <Result unit="leads" need={leads} lines={leadLines} />
        {leads >= 2_000 ? <p className={s.calcHint}>Getting this many extra leads every month? The 3,000-lead plan also gives you 1,000 AI voice minutes and 1,000 dialer minutes.</p> : null}
      </div>

      <div className={s.bill} aria-live="polite">
        <p className={s.billKicker}>Your top-up</p>
        <p className={s.billBig}>{inr(total)}</p>
        <p className={s.billSmall}>
          {total
            ? [minutes > 0 && `${num(sum(minuteLines, (l) => l.qty * l.pack.qty))} minutes`, leads > 0 && `${num(sum(leadLines, (l) => l.qty * l.pack.qty))} leads`].filter(Boolean).join(' + ')
            : 'Nothing extra needed'}
        </p>
        <ul className={s.billCovers}>
          <li><FiCheck aria-hidden /> One-time purchase, not a monthly charge</li>
          <li><FiCheck aria-hidden /> Leads and voice minutes are bought separately</li>
          <li><FiCheck aria-hidden /> Unused credits stay with you for {TOP_UP_VALID_MONTHS} months</li>
        </ul>
        <button type="button" className={s.copyBtn} onClick={copyLink}>
          {copied ? <><FiCheck /> Link copied</> : <><FiCopy /> Copy link to this top-up</>}
        </button>
      </div>
    </section>
  )
}
