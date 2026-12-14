#!/bin/bash
# AC-001: the new module is the base's lines 1-27 verbatim and import-free; development-process-lifetime.ts is
# the one-line import plus the base's lines 29-66 verbatim; the controller changes only its import path.
# Usage: imp-verbatim.sh <base-commit>   (run inside the worktree)
set -u
BASE=$1
K=autobyteus-application-devkit/src
OLD=$K/development/development-process-lifetime.ts
NEW=$K/engine/close-within-timeout.ts
CTL=$K/engine/autobyteus-engine-controller.ts
fail=0
check() { if [ "$2" = ok ]; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
echo "base: $BASE   HEAD: $(git rev-parse --short=10 HEAD)"
echo
if cmp -s <(git show "$BASE:$OLD" | sed -n '1,27p') "$NEW"; then r=ok; else r=no; fi
check "new module == base $OLD lines 1-27, byte for byte ($(wc -l < $NEW) lines, sha256 $(sha256sum < $NEW | cut -c1-16)...)" $r
n=$(grep -c -E "^\s*(import|export .* from)\b|\brequire\(" "$NEW")
[ "$n" = 0 ] && r=ok || r=no
check "new module has no import statement ($n found)" $r
echo
head -2 "$OLD" | sed 's/^/      dev file line: /'
[ "$(sed -n '1p' $OLD)" = "import { closeWithinTimeout, ProcessShutdownTimeoutError } from '../engine/close-within-timeout.js';" ] && r=ok || r=no
check "development-process-lifetime.ts line 1 is the single import from '../engine/close-within-timeout.js'" $r
[ -z "$(sed -n '2p' $OLD)" ] && r=ok || r=no
check "development-process-lifetime.ts line 2 is blank" $r
if diff -q <(git show "$BASE:$OLD" | sed -n '29,$p') <(sed -n '3,$p' "$OLD") >/dev/null; then r=ok; else r=no; fi
check "development-process-lifetime.ts from line 3 == base lines 29-66 (waitForDevelopmentShutdown and ignoreOutputErrors untouched)" $r
echo
echo "--- controller diff (only the import path may change)"
git diff "$BASE" HEAD -- "$CTL"
d=$(git diff "$BASE" HEAD --numstat -- "$CTL" | awk '{print $1" "$2}')
[ "$d" = "1 1" ] && r=ok || r=no
check "controller: exactly 1 line added and 1 removed ($d)" $r
if git diff "$BASE" HEAD -- "$CTL" | grep -E '^[-+][^-+]' | grep -v "development-process-lifetime.js\|close-within-timeout.js" >/dev/null; then r=no; else r=ok; fi
check "controller: the only changed lines are the module specifier" $r
echo
echo "--- no engine -> development import, one definition of each name"
if git grep -n "from '\.\./development/" -- autobyteus-application-devkit/src/engine; then r=no; else r=ok; fi
check "engine/ imports nothing from development/" $r
for name in "export class ProcessShutdownTimeoutError" "export const closeWithinTimeout"; do
  c=$(git grep -c -F "$name" -- autobyteus-application-devkit/src | awk -F: '{s+=$2} END {print s+0}')
  [ "$c" = 1 ] && r=ok || r=no
  check "'$name' defined once ($c)" $r
done
echo
echo "--- package.json and exports untouched"
if git diff --quiet "$BASE" HEAD -- autobyteus-application-devkit/package.json package.json DESIGN.md autobyteus-application-devkit/src/index.ts; then r=ok; else r=no; fi
check "devkit package.json, root package.json, DESIGN.md and src/index.ts unchanged" $r
if git diff --quiet "$BASE" HEAD -- autobyteus-application-devkit/package.json; then r=ok; else r=no; fi
check "no devkit version change" $r
echo
[ $fail = 0 ] && echo "verbatim check: PASS" || echo "verbatim check: FAIL"
exit $fail
