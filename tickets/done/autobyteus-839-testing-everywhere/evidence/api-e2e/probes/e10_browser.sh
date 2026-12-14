#!/bin/bash
# E-10: the website's browser layer by the picked groups' folders, as TESTING.md "What Runs" says (all groups picked).
S=/private/tmp/api839.6Qy2FV
C="$S/scripts/clean-env.sh"
T=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere
E="$T/evidence/api-e2e"
cd "$S/work/web" || exit 2
"$S/scripts/progress-row.sh" "$T/api-e2e-test-progress.md" E-10 Started "" "yarn build then browser folders; log $S/logs/e10-browser.log"
folders=$(cd tests/browser && ls -d */ | sed 's|^|tests/browser/|' | tr '\n' ' ')
{
  echo "# E-10 website browser layer by group folders — WEB $(git rev-parse --short HEAD), $(git status --short | wc -l | tr -d ' ') changed path(s)"
  echo "# env -i, temp HOME, DATABASE_URL unset, GITHUB_API_BASE_URL=http://127.0.0.1:9 — Node $(node --version)"
  echo "# command: env -u DATABASE_URL yarn test:browser $folders--maxWorkers=2"
  echo "# start $(date -u '+%Y-%m-%d %H:%M:%S') UTC; load $(uptime | sed 's/.*averages: //')"
} > "$E/E-10-browser-layer.txt"
"$C" env -u DATABASE_URL yarn build > "$S/logs/e10-build.log" 2>&1; echo "yarn build exit $?" >> "$E/E-10-browser-layer.txt"
# shellcheck disable=SC2086
"$C" env -u DATABASE_URL GITHUB_API_BASE_URL=http://127.0.0.1:9 yarn test:browser $folders --maxWorkers=2 --reporter=verbose --reporter=json --outputFile.json="$S/logs/e10.json" > "$S/logs/e10-browser.log" 2>&1
code=$?
{
  echo "yarn test:browser exit $code"
  echo "# end $(date -u '+%Y-%m-%d %H:%M:%S') UTC; load $(uptime | sed 's/.*averages: //')"
  sed $'s/\x1b\\[[0-9;]*m//g' "$S/logs/e10-browser.log" | grep -E '^ *(✓|✗|×|↓) |Test Files|^ +Tests |Duration|FAIL'
} >> "$E/E-10-browser-layer.txt"
r=Pass; [ $code = 0 ] || r=Fail
"$S/scripts/progress-row.sh" "$T/api-e2e-test-progress.md" E-10 Completed "$r" "exit $code"
tail -15 "$E/E-10-browser-layer.txt"
