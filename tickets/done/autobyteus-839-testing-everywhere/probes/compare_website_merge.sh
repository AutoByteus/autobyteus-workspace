#!/bin/bash
# The website's tests on origin/main against the merged branch (SR-003, CR-001: rerun where the two sides meet).
# usage: compare_website_merge.sh <branch worktree> <main worktree> <main out-dir> <merged out-dir> <moves> <probes>
# Main was measured in a temporary worktree; its absolute test paths are rewritten to the branch worktree's root so
# compare_tests.py maps them through the moves like any before-path. Unit compares names and statuses (both ran);
# built and browser compare names (vitest list: main's build cannot run in the temporary worktree, see the summary).
wt="$1"; mainwt="$2"; mo="$3"; me="$4"; moves="$5"; probes="$6"
tmp=$(mktemp -d /tmp/ab839-cmp.XXXXXX)
for f in unit.json built-list.json browser-list.json; do
  python3 -I - "$mo/$f" "$tmp/$f" "$mainwt" "$wt" <<'EOF'
import os, sys
src, dst, old, new = sys.argv[1:5]
s = open(src, encoding="utf-8").read()
for o in (os.path.realpath(old), old):
    s = s.replace(o + "/", new + "/")
open(dst, "w", encoding="utf-8").write(s)
EOF
done
echo "## unit (vitest-json: names and statuses), origin/main unit.json vs merged unit.json"
python3 -I "$probes/compare_tests.py" vitest-json "$wt" "$moves" "$tmp/unit.json" "$me/unit.json" --added tests/others/test-catalog.test.ts; echo "exit $?"
echo
echo "## built (vitest-list: names), origin/main built-list.json vs merged built-list.json"
python3 -I "$probes/compare_tests.py" vitest-list "$wt" "$moves" "$tmp/built-list.json" "$me/built-list.json"; echo "exit $?"
echo
echo "## built statuses on the merge (vitest-json)"
python3 -I -c 'import json,sys,collections; d=json.load(open(sys.argv[1])); print(dict(collections.Counter(a["status"] for f in d["testResults"] for a in f["assertionResults"])))' "$me/built.json"
echo
echo "## browser (vitest-list: names), origin/main browser-list.json vs merged browser-list.json"
python3 -I "$probes/compare_tests.py" vitest-list "$wt" "$moves" "$tmp/browser-list.json" "$me/browser-list.json"; echo "exit $?"
rm -rf "$tmp"
