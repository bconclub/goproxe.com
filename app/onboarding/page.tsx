import type { Metadata } from 'next'
import TrialForm from './TrialForm'

/**
 * /onboarding (was /trial until 16 Dec 2026) - the 7-day free trial page (Z, 9 Dec 2026).
 *
 * The buyer picks a term (monthly, 3 months, 12 months), types their business
 * and billing details (GSTIN optional) and authorises the Razorpay mandate.
 * Razorpay's authorisation is a small refundable check; the first real charge
 * lands on day 8 (`trial: true` on /api/checkout sets the subscription's
 * start_at). Design from ChatGPT, built to match it.
 */

export const metadata: Metadata = {
  title: 'Start your 7-day free trial | PROXe',
  description:
    'Try PROXe free for 7 days. One AI that answers, follows up and manages every lead on WhatsApp, website, Instagram and voice.',
  robots: { index: false, follow: true },
}

export default function TrialPage() {
  return <TrialForm />
}
