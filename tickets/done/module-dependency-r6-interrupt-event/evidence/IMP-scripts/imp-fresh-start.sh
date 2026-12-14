#!/usr/bin/env bash
# DESIGN.md rule 12 fresh start for Round 6 (autobyteus-99): a clean clone, `pnpm install --frozen-lockfile` only, then the
# server typecheck, the server build (it runs the sanitized bootstrap smoke) and the web typecheck. Needs D and W exported
# (D = scratch dir with `lib`, which defines `iso` and `run`; see imp-mutations.sh).
set -u
source "$D/lib"
git clone --no-local -q "$W" "$D/fresh"
export CW=$D/fresh
cd "$D/fresh"
echo "fresh clone at $(git rev-parse --short=10 HEAD) on $(git rev-parse --abbrev-ref HEAD)" > "$D/fresh-head.txt"
run IMP-12a-fresh-install iso pnpm install --offline --frozen-lockfile --store-dir /root/.local/share/pnpm/store
run IMP-12b-fresh-server-typecheck iso pnpm -C autobyteus-server-ts typecheck
run IMP-12c-fresh-server-build iso pnpm -C autobyteus-server-ts build
run IMP-12d-fresh-built-path-check iso node "$W/tickets/in-progress/module-dependency-r6-interrupt-event/evidence/IMP-scripts/imp-built-rule-check.mjs" "$D/fresh"
run IMP-12e-fresh-probe-built-core iso node "$W/tickets/in-progress/module-dependency-r6-interrupt-event/evidence/IMP-scripts/imp-probe-interrupted-records.mjs" "$D/fresh/autobyteus-ts/dist" "$D/probe-fresh.json"
run IMP-12f-fresh-web-typecheck iso pnpm -C autobyteus-web typecheck
echo DONE > "$D/fresh.done"
