import type { Metadata } from 'next'
import Aura from '../trial/Aura'
import '../trial/trial.css'
import './app.css'

/**
 * /app - download the PROXe Android app (Z, 11 Dec 2026: "like goproxe.com/trial,
 * an app page where they can download the app"). One app for every company:
 * the user signs in with their work email and their company appears.
 * The button points at the latest GitHub release of bconclub/proxe-app, so a new
 * build published with `build-app --publish` is live here with no site change.
 */
export const metadata: Metadata = {
  title: 'Get the PROXe app',
  description: 'Download the PROXe app for Android. Your leads, chats and calls in your pocket.',
  robots: { index: false, follow: true },
}

const APK = 'https://github.com/bconclub/proxe-app/releases/latest/download/PROXe.apk'

const STEPS = [
  { t: 'Download', d: 'Tap the button below on your Android phone. The file is about 27 MB.' },
  { t: 'Install', d: 'Open the downloaded file. If Android asks, allow installs from this source, then tap Install.' },
  { t: 'Sign in', d: 'Open PROXe, type your work email. Your company appears; enter your password.' },
  { t: 'Allow access', d: 'Allow notifications, and call recordings if your team saves phone calls in PROXe.' },
]

export default function AppPage() {
  return (
    <main className="tp ap">
      <Aura />
      <section className="ap-wrap">
        <img src="/proxe/icon-192.png" alt="" className="ap-icon" width={64} height={64} />
        <h1 className="ap-h1">Get the PROXe app</h1>
        <p className="ap-sub">Your leads, chats and calls in your pocket. Android.</p>
        <a className="ap-btn" href={APK} download>Download for Android</a>
        <p className="ap-note">iPhone: use your PROXe dashboard in Safari for now.</p>
        <ol className="ap-steps">
          {STEPS.map((s, i) => (
            <li key={s.t}>
              <span className="ap-n">{i + 1}</span>
              <div>
                <b>{s.t}</b>
                <p>{s.d}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="ap-help">Stuck? WhatsApp your PROXe contact and we will help you set it up.</p>
      </section>
    </main>
  )
}
