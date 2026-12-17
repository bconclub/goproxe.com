/**
 * Daily bank-tier debits (eNACH), run by .github/workflows/bank-charges.yml.
 *   npx tsx scripts/bank-charges.ts          charge what is due
 *   npx tsx scripts/bank-charges.ts --dry    only report
 * Needs RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET. BANK_CHARGES=off stops all debits.
 * Prints mandate ids, brands, dates and amounts only; never keys or customer details.
 */
import { chargeDueMandates } from '../app/lib/billing/bank'

async function main() {
  const dry = process.argv.includes('--dry') || process.env.BANK_CHARGES === 'off'
  const report = await chargeDueMandates({ dryRun: dry })
  console.log(`bank charges${dry ? ' (dry run)' : ''}: ${report.length} mandate(s)`)
  for (const r of report) console.log(`- ${r.mandate} ${r.brand || ''}: ${r.action}${r.detail ? ` (${r.detail})` : ''}`)
  if (report.some((r) => r.action === 'error')) process.exitCode = 1
}

main().catch((e) => { console.error('bank charges failed:', e?.message || e); process.exit(1) })
