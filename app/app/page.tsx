import type { Metadata } from 'next'
import Aura from '../trial/Aura'
import '../trial/trial.css'
import './app.css'

/**
 * /app - download the PROXe Android app. Where people who started a trial go to
 * get the app (Z, 11 Dec 2026). Design from ChatGPT in Z's BCON Club account,
 * ported onto the /trial base. One app for every company: sign in with your work
 * email and your company appears. The button points at the latest GitHub release
 * of bconclub/proxe-app, so a new build is live here with no site change.
 * There are no real app screenshots yet, so the phones are drawn in CSS.
 */
export const metadata: Metadata = {
  title: 'Get the PROXe app for Android | PROXe',
  description: 'Download the PROXe app for Android. Your leads, chats and calls in your pocket.',
  robots: { index: false, follow: true },
}

const APK = 'https://github.com/bconclub/proxe-app/releases/latest/download/PROXe.apk'
const WHATSAPP = 'https://wa.me/918123808817'

const LEADS = [
  { i: 'RS', ch: 'ap-wa', chl: 'WA', name: 'Ravi Sharma', time: 'Now', msg: 'Can we schedule a demo today?', tag: 'hot', unread: 2 },
  { i: 'PK', ch: 'ap-ig', chl: 'IG', name: 'Priya Kapoor', time: '2m', msg: 'Thank you. Please share details.', tag: 'warm' },
  { i: 'AM', ch: 'ap-im', chl: 'IM', name: 'Amit Mehta', time: '8m', msg: 'I need a quote for my business.', tag: 'hot', unread: 1 },
  { i: 'NS', ch: 'ap-wa', chl: 'WA', name: 'Neha Singh', time: '14m', msg: 'Sounds good, I will check.', tag: 'warm' },
]

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
)
const PHONE = 'M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4c0 2-2 3-4 2C8 18 4 12 3 7c-.5-2 .5-4 2-4z'

function Status() {
  return (
    <>
      <div className="ap-notch" />
      <div className="ap-status">
        <span>9:41</span>
        <span className="ap-status-right"><i /></span>
      </div>
    </>
  )
}

export default function AppPage() {
  return (
    <div className="tp ap-page">
      <Aura />

      <header className="site-header">
        <div className="container header-inner">
          <div className="brand-group">
            <a href="/" className="wordmark" aria-label="PROXe home">
              PRO<span>X</span>e
            </a>
            <span className="brand-description">The PROXe app</span>
          </div>
          <nav className="navigation" aria-label="Main navigation">
            <a href="#install">How to install</a>
            <a href="/trial" className="login">Start free trial</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="ap-container ap-hero" aria-labelledby="ap-main-title">
          <div className="ap-hero-copy">
            <span className="ap-app-logo">
              <img src="/proxe/icon-192.png" alt="PROXe app icon" width={80} height={80} />
            </span>
            <p className="ap-eyebrow">PROXe for Android</p>
            <h1 className="ap-title" id="ap-main-title">
              Your leads,<br />
              <span>in your pocket.</span>
            </h1>
            <p className="ap-sub">
              Every enquiry in one inbox. AI replies in seconds. Your team takes it from there, wherever they are.
            </p>
            <a className="ap-download" href={APK} download="PROXe.apk">
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3" />
              </svg>
              Download for Android
            </a>
            <p className="ap-small">Android 8+, about 27 MB, always the latest version</p>
            <p className="ap-iphone">
              On iPhone? <strong>Open your PROXe dashboard in Safari for now.</strong>
            </p>
          </div>

          <div className="ap-phones" aria-hidden="true">
            <div className="ap-phone-halo" />

            <div className="ap-phone ap-phone-back">
              <div className="ap-screen">
                <Status />
                <div className="ap-detail-top">
                  <span className="ap-back-arrow">‹</span>
                  <div>
                    <strong>Ravi Sharma</strong>
                    <small>WhatsApp · Sharma Dental</small>
                  </div>
                </div>
                <div className="ap-detail-name">Conversation</div>
                <div className="ap-detail-description">Lead activity · Today</div>
                <div className="ap-chat-bubble">Hi, can someone explain your pricing?</div>
                <div className="ap-chat-bubble ap-ai-bubble">
                  <div className="ap-ai-caption">PROXe AI replied</div>
                  Of course. I can help with the plans. How many leads do you get in a day?
                </div>
                <div className="ap-call-pill">Call Ravi</div>
              </div>
            </div>

            <div className="ap-phone ap-phone-front">
              <div className="ap-screen">
                <Status />
                <div className="ap-screen-header">
                  <b>Inbox</b>
                  <span className="ap-ava">ZA</span>
                </div>
                <div className="ap-search">Search messages</div>
                <div className="ap-filters">
                  <span className="ap-filter ap-selected">All</span>
                  <span className="ap-filter">Unread</span>
                  <span className="ap-filter">Assigned to me</span>
                </div>
                {LEADS.map((l) => (
                  <div className="ap-lead-row" key={l.name}>
                    <div className="ap-avatar">
                      {l.i}
                      <span className={`ap-channel ${l.ch}`}>{l.chl}</span>
                    </div>
                    <div className="ap-lead-body">
                      <div className="ap-lead-top">
                        <strong>{l.name}</strong>
                        <span className="ap-time">{l.time}</span>
                      </div>
                      <div className="ap-lead-message">{l.msg}</div>
                      <div className="ap-lead-meta">
                        <span className={`ap-tag ${l.tag === 'hot' ? 'ap-hot' : 'ap-warm'}`}>{l.tag === 'hot' ? 'Hot lead' : 'Warm'}</span>
                        {l.unread ? <span className="ap-unread">{l.unread}</span> : null}
                      </div>
                    </div>
                  </div>
                ))}
                <nav className="ap-bottom-tabs">
                  <div className="ap-tab ap-active"><Icon d="M4 5h16v12H8l-4 3z" />Inbox</div>
                  <div className="ap-tab">
                    <svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="3" /><path d="M5 21v-2a7 7 0 0 1 14 0v2" /></svg>
                    Leads
                  </div>
                  <div className="ap-tab"><Icon d={PHONE} />Calls</div>
                  <div className="ap-tab">
                    <svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="15" rx="2" /><path d="M8 3v4m8-4v4M9 13l2 2 4-4" /></svg>
                    Tasks
                  </div>
                </nav>
              </div>
            </div>
          </div>
        </section>

        <div className="ap-container">
          <section className="ap-benefits" aria-label="Why use the PROXe app">
            <div className="ap-benefit">
              <span className="ap-benefit-icon"><Icon d="M4 5h16v12H8l-4 3zM8 10h8m-8 4h5" /></span>
              <p>Reply to leads from anywhere.</p>
            </div>
            <div className="ap-benefit">
              <span className="ap-benefit-icon"><Icon d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></span>
              <p>Get a ping the moment a hot lead comes in.</p>
            </div>
            <div className="ap-benefit">
              <span className="ap-benefit-icon"><Icon d={PHONE} /></span>
              <p>Calls are recorded and saved to the lead.</p>
            </div>
          </section>
        </div>

        <section className="ap-container ap-install" id="install" aria-labelledby="ap-steps-title">
          <h2 className="ap-section-heading" id="ap-steps-title">Install in 4 steps.</h2>
          <p className="ap-section-description">From download to your first lead in a couple of minutes.</p>

          <div className="ap-steps">
            <article className="ap-step">
              <span className="ap-step-index">01</span>
              <h3>Download</h3>
              <p>Tap Download for Android on your phone.</p>
              <div className="ap-mini-screen" aria-hidden="true">
                <div className="ap-mini-device">
                  <div className="ap-mini-title">PROXe.apk</div>
                  <div className="ap-mini-copy">Download complete</div>
                  <div className="ap-mini-icon"><Icon d="M12 4v11m-5-5 5 5 5-5" /></div>
                  <div className="ap-mini-button">Open file</div>
                </div>
              </div>
            </article>

            <article className="ap-step">
              <span className="ap-step-index">02</span>
              <h3>Allow install</h3>
              <p>If Android asks, allow installs from this source, then tap Install.</p>
              <div className="ap-mini-screen" aria-hidden="true">
                <div className="ap-mini-device">
                  <div className="ap-mini-title">Install PROXe?</div>
                  <div className="ap-mini-copy">Allow from this source</div>
                  <div className="ap-mini-check"><span>✓</span>Allowed</div>
                  <div className="ap-mini-button">Install</div>
                </div>
              </div>
            </article>

            <article className="ap-step">
              <span className="ap-step-index">03</span>
              <h3>Sign in</h3>
              <p>Open PROXe and type your work email. Your company appears. Enter your password.</p>
              <div className="ap-mini-screen" aria-hidden="true">
                <div className="ap-mini-device">
                  <div className="ap-mini-title">Welcome to PROXe</div>
                  <div className="ap-mini-input">you@company.com</div>
                  <div className="ap-mini-input">Your company</div>
                  <div className="ap-mini-button">Sign in</div>
                </div>
              </div>
            </article>

            <article className="ap-step">
              <span className="ap-step-index">04</span>
              <h3>Allow access</h3>
              <p>Allow notifications, and call recordings if your team saves calls in PROXe.</p>
              <div className="ap-mini-screen" aria-hidden="true">
                <div className="ap-mini-device">
                  <div className="ap-mini-title">Stay in the loop</div>
                  <div className="ap-mini-copy">Get notified about new leads.</div>
                  <div className="ap-mini-icon"><Icon d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></div>
                  <div className="ap-mini-button">Allow notifications</div>
                </div>
              </div>
            </article>
          </div>

          <div className="ap-one-company">
            <span className="ap-company-mark">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 5V3h8v2M8 11h2m4 0h2M8 15h2m4 0h2" /></svg>
            </span>
            <p>
              <strong>One app for every company.</strong> Sign in with your work email and your company&apos;s PROXe opens.
            </p>
          </div>
        </section>

        <section className="ap-container">
          <div className="ap-help">
            <div>
              <p className="ap-help-kicker">Need a hand?</p>
              <h2>Stuck? WhatsApp us and we&apos;ll set it up with you.</h2>
            </div>
            <a className="ap-help-button" href={WHATSAPP} target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 11.4a8.3 8.3 0 0 1-12.1 7.4L3.5 20l1.2-4.3A8.3 8.3 0 1 1 20 11.4z" />
              </svg>
              Chat on WhatsApp
            </a>
          </div>
        </section>
      </main>

      <footer className="ap-container ap-footer">
        <a href="/">goproxe.com</a>
        <span>PROXe, AI for lead management</span>
      </footer>
    </div>
  )
}
