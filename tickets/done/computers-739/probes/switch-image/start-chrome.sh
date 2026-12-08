#!/usr/bin/env bash
set -euo pipefail

chrome_args=(
  --no-first-run
  --disable-gpu
  --disable-dev-shm-usage
  --remote-debugging-port=9222
)

# Chromium's own sandbox needs kernel features a default Docker container does not allow.
if [[ "${CHROMIUM_NO_SANDBOX:-}" == "1" ]]; then
  chrome_args=(--no-sandbox "${chrome_args[@]}")
fi

exec /usr/bin/chromium "${chrome_args[@]}"
