#!/bin/bash
# goproxe.com: bank tier (eNACH) debits, run ON the VPS by cron.
#
# Z, 18 Dec 2026: money must come in from our own system, not from GitHub's
# scheduler (its 08:30 run on 18 Dec never fired and Windchasers wasn't
# debited). deploy-vps.sh installs this script and its crontab line on every
# deploy, so it can't go missing:
#   17 * * * * /var/www/goproxe/bank-charges-cron.sh >> /var/log/goproxe-bank-charges.log 2>&1
#
# Hourly is safe: each run makes at most one debit per mandate per cycle, and a
# debit already with the bank blocks another (app/lib/billing/bank.ts nextCharge).
# BANK_CHARGES=off in .env.local stops all debits (dry run only).
set -uo pipefail

CURRENT=/var/www/goproxe-current
LOCK=/tmp/goproxe-bank-charges.lock

exec 9>"$LOCK"
flock -n 9 || exit 0

cd "$CURRENT" || exit 1
for k in RAZORPAY_KEY_ID RAZORPAY_KEY_SECRET BANK_CHARGES; do
  v=$(grep -m1 "^$k=" .env.local 2>/dev/null | cut -d= -f2- | tr -d '"'"'"'\r')
  [ -n "$v" ] && export "$k=$v"
done

echo "== $(date -u +%FT%TZ)"
if [ -x node_modules/.bin/tsx ]; then
  node_modules/.bin/tsx scripts/bank-charges.ts
else
  npx --yes tsx@4 scripts/bank-charges.ts
fi
