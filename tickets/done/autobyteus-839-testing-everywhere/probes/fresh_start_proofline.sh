#!/bin/bash
# Proofline's Fresh-Start Build (its TESTING.md; design Change Sequence step 7): clone the commit into a new folder and
# run ci.yml's verify steps in order under env -i with a temporary HOME and npm cache. The design's rule for this Mac
# (R7): never run npm test under a scratch HOME while a browser is reachable. So no CHROME_BIN, and the script stops
# before anything runs if a browser name the helper looks for (test/helpers/browser.js findBrowser) is on PATH: the page
# tests then skip with their reason (CI unset). The engine step needs the Linux AppImage and is not run here.
# usage: fresh_start_proofline.sh <repo> <out-file>
repo="$1"; out="$2"
for name in chromium chromium-browser google-chrome google-chrome-stable; do
  if env -i PATH="$PATH" which "$name" > /dev/null 2>&1; then echo "refusing: $name is on PATH" >&2; exit 3; fi
done
home=$(mktemp -d /tmp/ab839-pl-fresh-home.XXXXXX); clone=$(mktemp -d /tmp/ab839-pl-fresh.XXXXXX); tmp=$(mktemp -d /tmp/ab839-plt.XXXXXX)
commit=$(git -C "$repo" rev-parse HEAD)
run() { env -i HOME="$home" PATH="$PATH" TMPDIR="$tmp" npm_config_cache="$home/.npm" "$@"; }
{
  echo "# Proofline fresh-start build of $(git -C "$repo" rev-parse --short HEAD) (clone --no-local, then ci.yml verify's steps)"
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ); load: $(sysctl -n vm.loadavg); node $(node --version)"
  echo "env: env -i HOME=<temp> PATH TMPDIR=<short temp> npm_config_cache=<temp>; no CHROME_BIN; no browser name on PATH (checked)"
  git clone -q --no-local "$repo" "$clone/pl" && git -C "$clone/pl" checkout -q "$commit" && echo "cloned at $(git -C "$clone/pl" rev-parse --short HEAD)"
  cd "$clone/pl" || exit 2
  for step in "npm ci --include=dev" "npm test" "node scripts/check-secrets.mjs --tree" "npm run build"; do
    s=$(date +%s); run bash -e -c "$step" > "$clone/step.log" 2>&1; code=$?
    echo "STEP $step: exit $code; $(( $(date +%s) - s ))s"
    grep -E "^ℹ (tests|pass|fail|skipped)|SKIP|LEAK|No |clean|importable-package|Error|added [0-9]+ packages" "$clone/step.log" | head -12 | sed 's/^/  /'
    [ "$step" = "npm test" ] && cp "$clone/step.log" "${out%.txt}-npm-test.log"
    [ $code -eq 0 ] || break
  done
  echo "STEP npm ls (registry packages only):"
  run npm ls --all 2>&1 | grep -c -E "workspace:|file:|link:" | sed 's/^/  workspace or file links: /'
  echo "STEP git status after the steps (build output is ignored):"
  git status --short | sed 's/^/  /'; echo "  ($(git status --short | wc -l | tr -d ' ') paths)"
  echo "NOT RUN: 'Check the package with the AutoByteus engine' (downloads the linux-x64 AppImage; the branch's ci run on GitHub is the Linux proof)"
} > "$out" 2>&1
cd / && rm -rf "$clone" "$home" "$tmp"
cat "$out"
