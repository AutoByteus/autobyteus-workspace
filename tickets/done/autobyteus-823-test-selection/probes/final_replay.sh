#!/bin/bash
# AC-011 (design step 12): the blind replay on the finished TEST-CATALOG.md. Two independent picks (the two engineers who
# plan) over the 17 held-out tickets and the 4 incidents, their union (union_score.py), and the search step over the
# union's misses (removed_names_search.py). The model reads the catalog through the test vault.
# usage: probes/final_replay.sh <repo> <out-dir>     (writes <out-dir>/{a,b,union}/ and <out-dir>/report.txt)
set -euo pipefail
repo=$(cd "$1" && pwd)
out=$2
here=$(cd "$(dirname "$0")" && pwd)
cat="$here/../catalog"
model=claude-sonnet-5-5
incidents=incident-587,incident-628,incident-669,incident-673
mkdir -p "$out"
report="$out/report.txt"
{
  echo "# AC-011 final replay; catalog $repo/TEST-CATALOG.md ($(wc -c < "$repo/TEST-CATALOG.md" | tr -d ' ') bytes, commit $(git -C "$repo" log -1 --format=%h -- TEST-CATALOG.md)); model $model through AUTOBYTEUS_TEST_VAULT"
  echo "# $(date -u +%FT%TZ); load1 $(sysctl -n vm.loadavg | awk '{print $2}')"
  for run in a b; do
    echo "## pick $run: held-out tickets"
    python3 -I "$here/catalog_replay.py" "$repo" "$cat/holdout-cases.tsv" "$out/$run" "$model" --catalog "$repo/TEST-CATALOG.md"
    echo "## pick $run: incidents"
    python3 -I "$here/catalog_replay.py" "$repo" "$cat/replay-cases.tsv" "$out/$run" "$model" --catalog "$repo/TEST-CATALOG.md" --only "$incidents"
  done
  echo "## union of the two picks: held-out tickets"
  python3 -I "$here/union_score.py" "$repo" "$cat/holdout-cases.tsv" "$out/a" "$out/b"
  echo "## union of the two picks: incidents"
  grep -E "^(# name|incident-)" "$cat/replay-cases.tsv" > "$out/incident-cases.tsv"
  python3 -I "$here/union_score.py" "$repo" "$out/incident-cases.tsv" "$out/a" "$out/b"
  # the union's misses: a file is missed by the union when both picks missed it
  mkdir -p "$out/union"
  python3 -I - "$out" <<'EOF'
import json, os, sys
out = sys.argv[1]
for f in sorted(os.listdir(os.path.join(out, "a"))):
    a = json.load(open(os.path.join(out, "a", f))); b = json.load(open(os.path.join(out, "b", f)))
    missed_b = {p for p, _ in b["missed"]}
    u = dict(a, picked=sorted(set(a["picked"]) | set(b["picked"])), missed=[m for m in a["missed"] if m[0] in missed_b])
    json.dump(u, open(os.path.join(out, "union", f), "w"), indent=1)
EOF
  echo "## the search step over the union's misses: held-out tickets"
  python3 -I "$here/removed_names_search.py" "$repo" "$cat/holdout-cases.tsv" "$out/union"
  echo "## the search step over the union's misses: incidents"
  python3 -I "$here/removed_names_search.py" "$repo" "$out/incident-cases.tsv" "$out/union"
} > "$report" 2>&1
cat "$report"
