#!/bin/bash
# Runs inside the throwaway Ubuntu VM: Proofline's ci.yml steps (without the engine check) at the ticket head, then the
# normal test command on the other Node versions `engines` allows. /tmp/pl.bundle holds the branch.
set -u
cd "$HOME" || exit 2
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq >/dev/null && sudo apt-get install -y -qq git xz-utils >/dev/null
node_for() { # <line> -> folder with that Node's bin, checksum verified
  local base="https://nodejs.org/dist/$1" name
  mkdir -p "$HOME/dl/$1" "$HOME/node/$1"
  curl -fsSL -o "$HOME/dl/$1/SHASUMS256.txt" "$base/SHASUMS256.txt" || return 1
  name=$(grep -oE 'node-v[0-9.]+-linux-arm64\.tar\.xz' "$HOME/dl/$1/SHASUMS256.txt" | head -1)
  curl -fsSL -o "$HOME/dl/$1/$name" "$base/$name" || return 1
  (cd "$HOME/dl/$1" && grep " $name\$" SHASUMS256.txt | sha256sum -c - >/dev/null) || return 1
  tar -xJf "$HOME/dl/$1/$name" -C "$HOME/node/$1" --strip-components=1
}
for v in latest-v22.x latest-v24.x v22.0.0; do node_for "$v" || echo "could not get Node $v"; done
rm -rf "$HOME/pl" && git clone -q /tmp/pl.bundle "$HOME/pl" && cd "$HOME/pl" && git checkout -q 8197053 || exit 2
export PATH="$HOME/node/latest-v22.x/bin:$PATH"
echo "== system: $(. /etc/os-release; echo "$PRETTY_NAME") $(uname -m); node $(node --version); $(tar --version | head -1); $(sha256sum --version | head -1); commit $(git rev-parse --short HEAD)"
echo "== npm ci --include=dev"; npm ci --include=dev --no-audit --no-fund 2>&1 | tail -2
# A Chromium for the page tests. Ubuntu 24.04 blocks its sandbox without a profile; this VM is thrown away, so lift it.
(mkdir -p "$HOME/pw" && cd "$HOME/pw" && npm init -y >/dev/null && npm install -q playwright@1 --no-audit --no-fund >/dev/null 2>&1 && sudo env "PATH=$PATH" npx playwright install-deps chromium >/dev/null 2>&1 && npx playwright install chromium >/dev/null 2>&1) || echo "chromium install failed"
sudo sysctl -q kernel.apparmor_restrict_unprivileged_userns=0
CHROME=$(ls -d "$HOME"/.cache/ms-playwright/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)
echo "chromium: $("$CHROME" --version 2>/dev/null)"
echo "== CI=true CHROME_BIN=... npm test (as ci.yml)"
CI=true CHROME_BIN="$CHROME" npm test > "$HOME/npm-test.log" 2>&1; echo "exit $?"
grep -E '^ℹ (tests|suites|pass|fail|cancelled|skipped|todo)' "$HOME/npm-test.log" | tr '\n' ' '; echo
echo "-- GNU tar tests:"; grep -E 'tar|release runner|workflow' "$HOME/npm-test.log" | grep -E '✔|✖|﹣|SKIP' | head -20
echo "-- failures:"; grep -E '✖' "$HOME/npm-test.log" | head -10
echo "== node scripts/check-secrets.mjs --tree"; node scripts/check-secrets.mjs --tree 2>&1 | tail -3; echo "exit ${PIPESTATUS[0]}"
echo "== npm run build"; npm run build 2>&1 | tail -4; echo "exit ${PIPESTATUS[0]}"
for v in latest-v24.x v22.0.0; do
  export PATH="$HOME/node/$v/bin:$PATH"
  echo "== Node $(node --version): npm test"
  CI=true CHROME_BIN="$CHROME" npm test > "$HOME/npm-test-$v.log" 2>&1; echo "exit $?"
  grep -E '^ℹ (tests|pass|fail|cancelled|skipped)' "$HOME/npm-test-$v.log" | tr '\n' ' '; echo
  grep -E '✖' "$HOME/npm-test-$v.log" | head -5
  [ -s "$HOME/npm-test-$v.log" ] && grep -E 'Could not find|no such file|Error:' "$HOME/npm-test-$v.log" | head -3
done
