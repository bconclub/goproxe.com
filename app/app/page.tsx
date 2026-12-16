import type { Metadata } from 'next'
import Aura from '../onboarding/Aura'
import '../onboarding/trial.css'
import './app.css'

/**
 * /app - download the PROXe Android app (Z, 11 Dec 2026).
 * Z's copy: "Never miss a lead on the go." Screens are real captures of the
 * PROXe dashboard at phone width (the app is the dashboard in a TWA), with
 * every lead name, phone number and staff name swapped for sample ones before
 * capture. Keep it short: headline, download, three screens, four steps.
 * The button points at the latest GitHub release of bconclub/proxe-app.
 */
export const metadata: Metadata = {
  title: 'Get the PROXe app for Android | PROXe',
  description: 'Never miss a lead on the go. Download the PROXe app for Android.',
  robots: { index: false, follow: true },
}

const APK = 'https://github.com/bconclub/proxe-app/releases/latest/download/PROXe.apk'
const WHATSAPP = 'https://wa.me/918123808817'

const SCREENS = [
  { src: '/app/screen-inbox.webp', label: 'Inbox', w: 580, h: 1167 },
  { src: '/app/screen-leads.webp', label: 'Leads', w: 579, h: 1116 },
  { src: '/app/screen-home.webp', label: 'Overview', w: 579, h: 1116 },
]

const STEPS = [
  'Tap Download on your phone.',
  'If Android asks, allow the install.',
  'Sign in with your work email.',
  'Allow notifications.',
]

export default function AppPage() {
  return (
    <div className="tp ap-page">
      <Aura />

      <header className="site-header">
        <div className="container header-inner">
          <div className="brand-group">
            <a href="/" className="wordmark" aria-label="PROXe home">
              <img src="/proxe/brand/proxe-logo-white.webp" alt="PROXe" width={711} height={152} />
            </a>
          </div>
        </div>
      </header>

      <main className="ap-container">
        <section className="ap-hero" aria-labelledby="ap-title">
          <img className="ap-icon" src="/proxe/icon-192.png" alt="" width={72} height={72} />
          <h1 id="ap-title">
            Never miss a lead <span>on the go.</span>
          </h1>
          <a className="ap-download" href={APK} download="PROXe.apk">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3" />
            </svg>
            Download for Android
          </a>
          <p className="ap-small">Android 8+ · About 27 MB</p>
        </section>

        <section className="ap-screens" aria-label="The PROXe app">
          {SCREENS.map((s) => (
            <figure key={s.src} className="ap-shot">
              <div className="ap-frame">
                <img src={s.src} alt={`PROXe app, ${s.label} screen`} width={s.w} height={s.h} loading="lazy" />
              </div>
              <figcaption>{s.label}</figcaption>
            </figure>
          ))}
        </section>

        <section className="ap-install" aria-labelledby="ap-install-title">
          <h2 id="ap-install-title">Install</h2>
          <ol>
            {STEPS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="ap-help">
            Stuck? <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp us</a>.
          </p>
        </section>
      </main>
    </div>
  )
}
