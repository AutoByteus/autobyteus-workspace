#!/bin/bash
# autobyteus-27 API-05 runner: one vitest run of the journey probe per host state (API-05-states.json), each inside
# host-state-ns.sh. Usage: run-API-05.sh <core worktree> <extensions worktree> <evidence dir> [label…]
set -uo pipefail
P="$(cd "$(dirname "$0")" && pwd)"; CORE="$1"; EXT="$2"; EV="$3"; shift 3
N="$HOME/.nvm/versions/node/v22.23.2/bin"
PROBE="$CORE/autobyteus-server-ts/tests/e2e/computers/ab27-api05-probe.e2e.test.ts"
# This host's Prisma engines for the node (a namespaced os-release must not change them).
QE="$CORE/node_modules/.pnpm/@prisma+engines@5.22.0/node_modules/@prisma/engines/libquery_engine-debian-openssl-3.0.x.so.node"
SE="$CORE/node_modules/.pnpm/@prisma+engines@5.22.0/node_modules/@prisma/engines/schema-engine-debian-openssl-3.0.x"
cp "$P/API-05-host-check-journey.e2e.test.ts" "$PROBE"
trap 'rm -f "$PROBE"' EXIT
mkdir -p "$EV"
labels="${*:-$(python3 -c 'import json,sys; print(" ".join(s["label"] for s in json.load(open(sys.argv[1]))))' "$P/API-05-states.json")}"
for label in $labels; do
  facts=$(python3 -c 'import json,sys; print(next(s["facts"] for s in json.load(open(sys.argv[1])) if s["label"]==sys.argv[2]).replace("@", sys.argv[3]))' "$P/API-05-states.json" "$label" "$P")
  expected=$(python3 -c 'import json,sys; print(next(s["expected"] for s in json.load(open(sys.argv[1])) if s["label"]==sys.argv[2]))' "$P/API-05-states.json" "$label")
  H="$(cd "$(mktemp -d)" && pwd -P)"
  log="$EV/API-05-$label.log"
  { echo "# API-05 $label | facts: $facts | core $(git -C "$CORE" rev-parse --short HEAD) | ext $(git -C "$EXT" rev-parse --short HEAD) | Node $("$N/node" -v) | $(date -Is) | $(uname -srm)"
    echo "# host-state-ns.sh <facts> -- env -i … AB27_STATE=$label AB27_EXPECTED=<expected> pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/ab27-api05-probe.e2e.test.ts --no-watch"
    echo "# expected: $expected"; } > "$log"
  ( cd "$CORE" && "$P/host-state-ns.sh" "$facts" -- env -i PATH="/tmp/ab27-bin:$N:/usr/bin:/bin" HOME="$H" TMPDIR=/tmp USER="$USER" LOGNAME="$USER" \
      COREPACK_ENABLE_DOWNLOAD_PROMPT=0 AB27_STATE="$label" AB27_EXPECTED="$expected" AB27_EVIDENCE_DIR="$EV" \
      COMPUTER_ENGINE_LIVE_E2E_PACKAGE="$EXT/computer-engine" AB27_PRISMA_QUERY_ENGINE_LIBRARY="$QE" AB27_PRISMA_SCHEMA_ENGINE_BINARY="$SE" \
      pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/ab27-api05-probe.e2e.test.ts --no-watch ) >> "$log" 2>&1
  code=$?
  echo "exit $code" >> "$log"
  rm -rf "$H"
  echo "$(date '+%H:%M:%S') $label exit $code $(grep -E 'Tests +[0-9]' "$log" | sed 's/\x1b\[[0-9;]*m//g' | tr -s ' ')"
done
