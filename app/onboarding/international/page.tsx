import type { Metadata } from 'next'
import TrialForm from '../TrialForm'

/** The 7-day free trial for clients outside India: USD on Razorpay (Z, 29 Dec 2026). */
export const metadata: Metadata = {
  title: 'PROXe International: start your 7-day free trial',
  description:
    'Try PROXe free for 7 days. One AI that answers, follows up and manages every lead on WhatsApp, website, Instagram and voice.',
  robots: { index: false, follow: true },
}

export default function InternationalTrialPage() {
  return <TrialForm market="usd" />
}
