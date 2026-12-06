import { looksLikeJunkText } from './junkLead'

/**
 * What counts as a real business name and a real website on the site's lead
 * forms (Z, 6 Dec 2026). The fields were required but took anything: one
 * Deploy form came in with the person's own name as the business and
 * "Chintan" as the website, another with "link". Both client and server use
 * these, so the AI never calls and nothing is saved as complete on filler.
 */

const FILLER = new Set(['xyz', 'abc', 'na', 'n a', 'none', 'nil', 'no', 'nothing', 'test', 'testing', 'business', 'company', 'my business', 'own business', 'self', 'self employed', 'individual', 'freelancer', 'freelance', 'student', 'job', 'personal', 'home', 'shop', 'owner', 'brand', 'link', 'website', 'na na'])

const norm = (v: unknown) => String(v ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()

/** A reason the business name is not usable, or null when it is. */
export function businessProblem(business: unknown, personName?: unknown): string | null {
  const b = norm(business)
  if (!b) return 'Your business name, so PROXe knows what to talk about.'
  if ((b.match(/[\p{L}\p{N}]/gu) || []).length < 3 || /^[\d\s]+$/.test(b) || FILLER.has(b) || looksLikeJunkText(String(business))) {
    return 'Enter your real business or brand name.'
  }
  const p = norm(personName)
  if (p && b.replace(/\s/g, '') === p.replace(/\s/g, '')) return 'That is your name. What is your business called?'
  return null
}

/** A reason the website / link is not usable, or null when it is. */
export function websiteProblem(site: unknown): string | null {
  const s = String(site ?? '').trim().toLowerCase()
  if (!s) return 'Your website or Instagram link.'
  // An @handle (Instagram), a social or maps link, or anything shaped like a domain.
  if (/^@[a-z0-9._]{3,}$/.test(s)) return null
  if (/(instagram\.com|facebook\.com|fb\.com|wa\.me|linkedin\.com|youtube\.com|g\.page|maps\.app\.goo\.gl|google\.com\/maps|justdial\.com|indiamart\.com)/.test(s)) return null
  if (/[a-z0-9-]{2,}\.[a-z]{2,}(\/|$|\?)/.test(s.replace(/^https?:\/\//, '').replace(/^www\./, '') + '/')) return null
  return 'Enter your website (yourbusiness.com) or Instagram (@yourbusiness).'
}
