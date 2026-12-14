#!/bin/bash
# E-07 recheck (with E-01 and E-06 for the merge): the website at 634860b in a fresh clone.
S="$1"
C="$S/scripts/clean-env.sh"
T=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere
P="$T/api-e2e-test-progress.md"; row="$S/scripts/progress-row.sh"
E="$T/evidence/api-e2e"
SRC=/Users/normy/autobyteus_org/autobyteus-com-workspace-worktrees/autobyteus-839-testing
W="$S/work/web"
cd "$W" || exit 2
"$row" "$P" E-07 Started "" "round 2 recheck: merged website 634860b"
{
  echo "# E-07 (round 2) merged website — $(git rev-parse --short HEAD), merge 3e0fb1d of main 6346051 — fresh clone, frozen install, DATABASE_URL unset — $(date -u '+%Y-%m-%d %H:%M:%S') UTC"
  git -C "$SRC" fetch -q origin main
  echo "origin/main now: $(git -C "$SRC" rev-parse --short origin/main); contained in the branch: $(git -C "$SRC" merge-base --is-ancestor origin/main 634860b && echo yes || echo NO)"
  echo "command: env -u DATABASE_URL yarn test --maxWorkers=2 (plus a JSON reporter for the name comparison)"
  "$C" env -u DATABASE_URL yarn test --maxWorkers=2 --reporter=default --reporter=json "--outputFile.json=$S/logs/r2-web-unit.json" > "$S/logs/r2-web-unit.log" 2>&1
  echo "yarn test exit $?; load $(uptime | sed 's/.*averages: //')"
  sed $'s/\x1b\\[[0-9;]*m//g' "$S/logs/r2-web-unit.log" | grep -E 'Test Files|^ +Tests |FAIL|✗|×' | head -20
  node "$S/scripts/r2_names.mjs" "$S/logs/r2-web-unit.json" "$T/evidence/IMP-34-website-merge-vs-main/merged-3e0fb1d/unit.json"
  echo "names comparison exit $?"
} > "$E/E-07-r2-merged-website.txt" 2>&1
"$row" "$P" E-01 Started "" "catalog oracle, merged website"
{ echo "# E-01 (round 2) catalog oracle, website 634860b (main product's parseCatalog/resolve; design tables with SR-003's apps-page, items 2 and 11) — $(date -u '+%Y-%m-%d %H:%M:%S') UTC"
  node "$S/scripts/r2_oracle.mjs" "$S/work"; echo "exit $?"; } > "$E/E-01-r2-website-catalog-oracle.txt" 2>&1
"$row" "$P" E-06 Started "" "moved files of the merged website against main"
{ echo "# E-06 (round 2) moved files, website main 6346051 → 634860b: a changed line passes only if its relative paths resolve to the same target — $(date -u '+%Y-%m-%d %H:%M:%S') UTC"
  node "$S/scripts/r2_moves.mjs" "$S/work"
  echo "-- the 5 Apps-page files:"; git diff -M30% --stat=110 6346051 634860b -- tests/server/apps-page tests/server/applications tests/built/apps-page tests/built/applications.test.ts tests/browser/apps-page tests/browser/apps-page.test.ts | cat
} > "$E/E-06-r2-website-merge-moves.txt" 2>&1
{ echo "-- DESIGN.md, README.md, TESTING.md against both merge parents (base 5827380, ticket 5705a4f, main 6346051)"
  node "$S/scripts/r2_docs.mjs" "$W"; } >> "$E/E-07-r2-merged-website.txt" 2>&1
cat "$E/E-07-r2-merged-website.txt"; echo ----; cat "$E/E-01-r2-website-catalog-oracle.txt"; echo ----; cat "$E/E-06-r2-website-merge-moves.txt"
