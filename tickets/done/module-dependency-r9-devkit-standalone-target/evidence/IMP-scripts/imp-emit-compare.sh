#!/bin/bash
# Compare two emit-hash logs (see imp-emit-hash.sh): every emitted .js must be identical; the only emitted .d.ts that
# may differ is the resolver's. Usage: imp-emit-compare.sh <before.log> <after.log> <expected-changed-d.ts path>
set -u
BEFORE=$1; AFTER=$2; EXPECTED=$3
strip() { grep -E '^[0-9a-f]{64}  \./' "$1" | LC_ALL=C sort -k2; }
fail=0
check() { if [ "$2" = ok ]; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
echo "before: $BEFORE"; echo "after:  $AFTER"; echo
nb=$(strip "$BEFORE" | wc -l); na=$(strip "$AFTER" | wc -l)
js=$(strip "$BEFORE" | grep -c '\.js$')
echo "files hashed: $nb before, $na after ($js .js files)"
[ "$nb" = "$na" ] && r=ok || r=no
check "the same set of emitted files ($nb)" $r
changed=$(diff <(strip "$BEFORE") <(strip "$AFTER") | grep '^>' | awk '{print $3}' | LC_ALL=C sort)
echo "files whose hash changed:"; echo "${changed:-(none)}" | sed 's/^/  /'
[ -z "$(echo "$changed" | grep '\.js$')" ] && r=ok || r=no
check "no emitted .js file changed (the change is type-only)" $r
[ "$changed" = "$EXPECTED" ] && r=ok || r=no
check "the only changed file is $EXPECTED" $r
echo
[ $fail = 0 ] && echo "emit comparison: PASS" || echo "emit comparison: FAIL"
exit $fail
