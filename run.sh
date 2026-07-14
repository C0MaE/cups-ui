#!/usr/bin/env bash
# Start Druckzentrum and open it in the browser.
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

HOST="${DZ_HOST:-127.0.0.1}"
PORT="${DZ_PORT:-8091}"
URL="http://${HOST}:${PORT}"

# Open the browser shortly after startup (unless headless / disabled).
if [ -z "${DZ_NO_BROWSER:-}" ] && command -v xdg-open >/dev/null 2>&1; then
  ( sleep 1.2; xdg-open "$URL" >/dev/null 2>&1 || true ) &
fi

exec python3 "$DIR/backend/server.py" --host="$HOST" --port="$PORT" "$@"
