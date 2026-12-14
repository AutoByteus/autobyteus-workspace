#!/bin/bash
# Live E2E preflight gate (design step 9) under env -i with a temporary HOME; real keys only through the test vault.
# Usage: live_preflight.sh <worktree> <evidence-file>
set -u
root=$(cd "$1" && pwd); out=$2
home=$(mktemp -d /tmp/ab823-preflight-home.XXXXXX)
E=(env -i PATH="$PATH" HOME="$home" TMPDIR="${TMPDIR:-/tmp}" LANG=en_US.UTF-8
   COREPACK_HOME="$HOME/.cache/node/corepack" AUTOBYTEUS_TEST_VAULT="$HOME/.autobyteus-test/vault")
cd "$root" || exit 2
{
  echo "# live preflight at $(git rev-parse --short HEAD), $(date -u +%FT%TZ), load: $(uptime | sed 's/.*averages: //')"
  echo "# env -i, temporary HOME, AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault"
  echo "## pnpm test-vault status"
  "${E[@]}" pnpm test-vault status 2>&1 | tail -n 15
  echo "exit ${PIPESTATUS[0]}"
  echo "## pnpm test:e2e:real:preflight"
  "${E[@]}" pnpm test:e2e:real:preflight > "$out.full.log" 2>&1
  rc=$?
  tail -n 40 "$out.full.log"
  echo "exit $rc"
} > "$out" 2>&1
rm -rf "$home"
cat "$out"
