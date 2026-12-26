import type { Metadata } from 'next'
import NewHome from './NewHome'
import './new.css'

/**
 * The new homepage look, on trial at /new (Z, 27 Dec 2026: "take it live on
 * goproxe.com/new so I can see how it is"). The homepage at / is untouched.
 * Not indexed and not in the sitemap while / is still the main page.
 */
export const metadata: Metadata = {
  title: { absolute: 'PROXe. Never miss a lead. Ever again.' },
  description: 'PROXe answers every lead, scores it and follows up until it’s booked.',
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://goproxe.com' },
}

export const dynamic = 'force-static'

export default function Page() {
  return <NewHome />
}
