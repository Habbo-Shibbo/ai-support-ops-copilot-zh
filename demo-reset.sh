#!/usr/bin/env bash
# One-command demo reset: schema upgrades, fresh experiments (exp_102's
# launched_at resets to "25 minutes ago" via seed.sql's now()-based insert),
# 7 days of ticket history for the dashboard, and a clean reply cache.
set -euo pipefail
cd "$(dirname "$0")"

DB="${PGDATABASE:-experimentops_support}"

echo "==> applying schema (idempotent) ..."
psql -q "$DB" -f src/db/schema.sql

echo "==> reseeding experiments (exp_102 launched_at -> now-25min) ..."
psql -q "$DB" -f src/db/seed.sql

echo "==> seeding 7 days of ticket history for the dashboard ..."
psql -q "$DB" -f src/db/seed-history.sql

if command -v redis-cli >/dev/null 2>&1; then
  echo "==> flushing redis reply cache ..."
  redis-cli FLUSHDB >/dev/null || true
fi

echo "==> sanity check ..."
psql -tA "$DB" -c "SELECT 'experiments: ' || count(*) FROM experiments;
SELECT 'tickets: ' || count(*) FROM support_tickets;
SELECT 'deflection: ' || round(100.0 * count(*) FILTER (WHERE NOT escalated) / count(*), 1) || '%' FROM support_tickets;"

echo
echo "Ready. Start with:  node src/server.js  +  node src/listener.js"
echo "Dashboard:          http://localhost:${PORT:-4310}/dashboard"
