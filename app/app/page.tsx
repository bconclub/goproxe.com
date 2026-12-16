import type { Metadata } from 'next'
import Aura from '../onboarding/Aura'
import '../onboarding/trial.css'
import './app.css'

/**
 * /app - download the PROXe Android app (Z, 11 and 16 Dec 2026).
 * A plain download page: headline, button, version, then the phones. Z's copy:
 * "Never miss a lead on the go." The screens are the real Android app (PROXe/mobile,
 * whose web copy is served at proxe.goproxe.com/app) rendered at phone size with
 * made-up sample leads, so no customer data is shown. NOT the web dashboard.
 * The button and the version line both follow the latest GitHub release of
 * bconclub/proxe-app, so a new build shows here with no site change.
 */
export const metadata: Metadata = {
  title: 'Get the PROXe app for Android | PROXe',
  description: 'Never miss a lead on the go. Download the PROXe app for Android.',
  robots: { index: false, follow: true },
}

const APK = 'https://github.com/bconclub/proxe-app/releases/latest/download/PROXe.apk'
const WHATSAPP = 'https://wa.me/918123808817'

const STEPS = [
  'Tap Download on your phone.',
  'If Android asks, allow the install.',
  'Sign in with your work email.',
  'Allow notifications.',
]

type Release = { version: string; date: string; mb: number | null }

/** Latest app release, re-read hourly. Null when GitHub can't be reached. */
async function latestRelease(): Promise<Release | null> {
  try {
    const r = await fetch('https://api.github.com/repos/bconclub/proxe-app/releases/latest', {
      headers: { Accept: 'application/vnd.github+json' },
      next: { revalidate: 3600 },
    })
    if (!r.ok) return null
    const j = await r.json()
    const version = String(j.tag_name || '').replace(/^v/, '')
    if (!version) return null
    const apk = (j.assets || []).find((a: { name: string }) => a.name === 'PROXe.apk')
    const date = new Date(j.published_at).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
    })
    return { version, date, mb: apk?.size ? Math.round(apk.size / 1048576) : null }
  } catch {
    return null
  }
}

function Phone({ src, alt, side }: { src: string; alt: string; side?: 'left' | 'right' }) {
  return (
    <div className={`ap-phone${side ? ` ap-phone-${side}` : ''}`} aria-hidden={side ? true : undefined}>
      <span className="ap-btn ap-btn-power" />
      <span className="ap-btn ap-btn-vol" />
      <div className="ap-glass">
        <div className="ap-statusbar">
          <span>9:41</span>
          <span className="ap-cam" />
          <span className="ap-sys"><i className="ap-sig" /><i className="ap-bat" /></span>
        </div>
        <img src={src} alt={alt} width={780} height={1688} loading={side ? 'lazy' : 'eager'} />
      </div>
    </div>
  )
}

export default async function AppPage() {
  const rel = await latestRelease()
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
          <img className="ap-icon" src="/proxe/icon-192.png" alt="" width={64} height={64} />
          <h1 id="ap-title">
            Never miss a lead <span>on the go.</span>
          </h1>
          <a className="ap-download" href={APK} download="PROXe.apk">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3" />
            </svg>
            Download for Android
          </a>
          <p className="ap-small">
            {rel ? `Version ${rel.version} · Updated ${rel.date} · ` : ''}Android 8+{rel?.mb ? ` · ${rel.mb} MB` : ''}
          </p>
        </section>

        <section className="ap-stage" aria-label="The PROXe app">
          <Phone src="/app/screen-inbox.webp" alt="" side="left" />
          <Phone src="/app/screen-home.webp" alt="The PROXe app overview" />
          <Phone src="/app/screen-leads.webp" alt="" side="right" />
        </section>

        <section className="ap-how" aria-label="How to install">
          <ol className="ap-steps">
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
