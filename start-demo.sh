#!/usr/bin/env bash
# One-command demo startup: loads .env, resets data, starts server + listener.
# Usage: ./start-demo.sh          (full reset + start)
#        ./start-demo.sh --no-reset   (just start services)
set -euo pipefail
cd "$(dirname "$0")"

if [[ -f .env ]]; then
  set -a; source .env; set +a
fi

if [[ "${1:-}" != "--no-reset" ]]; then
  ./demo-reset.sh
fi

pkill -f "node src/server.js" 2>/dev/null || true
pkill -f "node src/listener.js" 2>/dev/null || true
sleep 1

node src/server.js &
SERVER_PID=$!
node src/listener.js &
LISTENER_PID=$!
sleep 2

if ! kill -0 "$SERVER_PID" 2>/dev/null; then echo "ERROR: src/server.js died on startup"; exit 1; fi
if ! kill -0 "$LISTENER_PID" 2>/dev/null; then echo "ERROR: src/listener.js died on startup (check .env tokens)"; exit 1; fi

echo ""
echo "==> src/server.js  (pid $SERVER_PID) + src/listener.js (pid $LISTENER_PID) running"
echo "==> dashboard: http://localhost:4310/dashboard"
echo "==> smoke test: node src/send-ticket.js exp_102 \"no data showing, is it broken?\""
echo "==> stop: pkill -f 'node src/server.js'; pkill -f 'node src/listener.js'"
wait
