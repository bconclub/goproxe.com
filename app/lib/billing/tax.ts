import { countryName } from './countries'

/**
 * What tax the buyer's country means for our bill (Z, 2 Jan 2027: tax follows
 * the country). India: PROXe is the seller there and adds 18% GST. Anywhere
 * else PROXe is not registered, so it adds nothing: a VAT-registered business
 * records the VAT on an imported service in its own return (reverse charge).
 * Never add a foreign tax here before PROXe is registered to collect it.
 *
 * Rates only where a source was read (2 Jan 2027): PwC tax summaries for the
 * Gulf. Everywhere else the page names no rate.
 */
const GULF_VAT: Record<string, number> = { AE: 5, SA: 15, BH: 10, OM: 5 }
const NO_VAT = new Set(['QA', 'KW'])
const EU = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' '))

export interface CountryTax {
  /** Under the amount on the sign-up page. India shows its own GST amount instead. */
  note: string
  /** Name of the optional tax number field; null hides it. */
  idLabel: string | null
}

export function taxFor(country: string): CountryTax {
  if (country === 'IN') return { note: '', idLabel: 'GSTIN' }
  if (NO_VAT.has(country)) return { note: `There is no VAT in ${countryName(country)}, so nothing is added.`, idLabel: null }
  if (country in GULF_VAT) {
    return {
      note: `No VAT added to your bill. A VAT-registered business records the ${GULF_VAT[country]}% in its own VAT return.`,
      idLabel: country === 'AE' ? 'TRN' : 'VAT number',
    }
  }
  if (country === 'GB' || EU.has(country)) {
    return { note: 'No VAT added to your bill. A VAT-registered business records it in its own VAT return.', idLabel: 'VAT number' }
  }
  return { note: 'No tax added to your bill.', idLabel: 'Tax number' }
}
