#!/bin/bash
# API/E2E autobyteus-789: the phone probe on the production phone bundle, under env -i.
#   phone-probe.sh build            -> pnpm -C autobyteus-web build:mobile-web
#   phone-probe.sh [--cases=...]    -> pnpm -C autobyteus-web test:e2e:mobile-shell (whole when no --cases)
A=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e
mkdir -p /private/tmp/api789/phone/home /private/tmp/api789/phone/tmp
cd "$A"
run() {
  env -i PATH="$PATH" HOME=/private/tmp/api789/phone/home TMPDIR=/private/tmp/api789/phone/tmp LANG=en_US.UTF-8 \
    PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright "$@"
}
echo "[phone] $(date) commit $(git rev-parse --short HEAD) args: $*"
if [ "$1" = "build" ]; then run pnpm -C autobyteus-web build:mobile-web; else run pnpm -C autobyteus-web test:e2e:mobile-shell -- "$@"; fi
rc=$?; echo "[phone] exit $rc $(date)"; exit $rc
