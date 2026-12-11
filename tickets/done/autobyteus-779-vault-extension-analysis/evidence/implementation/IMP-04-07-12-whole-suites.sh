#!/bin/bash
# Whole suites once per ticket (TESTING.md "Cheap gates and whole suites"), one after another, workers capped.
set -u
W=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-extension-analysis
E=$W/tickets/in-progress/autobyteus-779-vault-extension-analysis/evidence/implementation
cd "$W" || exit 1
H="$(cd "$(mktemp -d)" && pwd -P)"
run() { # id label dir command...
  local id="$1" label="$2" dir="$3"; shift 3
  local log="$E/$id-$label.log"
  { echo "# $id $label"; echo "# command: (cd $dir) $*"; echo "# commit: $(git rev-parse --short HEAD) (IR-002 code committed; uncommitted: ticket docs only)"; echo "# env: env -i PATH HOME=<scratch> TMPDIR, $(node --version), macOS"; echo "# date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"; echo "# load before: $(sysctl -n vm.loadavg)"; } > "$log"
  (cd "$dir" && env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$H" TMPDIR="$TMPDIR" "$@") >> "$log" 2>&1
  local code=$?
  { echo "# load after: $(sysctl -n vm.loadavg)"; echo "# exit $code"; } >> "$log"
  echo "$id $label exit $code"
}
run IMP-04 server-typecheck autobyteus-server-ts pnpm typecheck
run IMP-07 web-guards autobyteus-web sh -c 'pnpm guard:web-boundary && pnpm guard:localization-boundary && pnpm audit:localization-literals'
run IMP-08 server-test-unit autobyteus-server-ts pnpm test:unit --maxWorkers=2
run IMP-09 server-test-integration autobyteus-server-ts sh -c 'pnpm test:integration:prepare && pnpm test:integration --maxWorkers=2'
run IMP-10 autobyteus-ts-test autobyteus-ts pnpm exec vitest run --maxWorkers=2
run IMP-11 web-test-electron autobyteus-web pnpm exec vitest run --config ./electron/vitest.config.ts --maxWorkers=2
run IMP-12 web-test-nuxt autobyteus-web env NUXT_TEST=true pnpm exec vitest run --maxWorkers=2
echo ALL DONE
