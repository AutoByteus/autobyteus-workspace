set -u
K=autobyteus-application-devkit; T=$TMPDIR
echo "HEAD $(git rev-parse HEAD)"
rm -rf $K/dist
pnpm -C $K build > $T/h.out 2>&1; echo "devkit build at HEAD from a clean dist exit $?"
bash /tmp/api103r9/probes/emit-hash.sh $T/emit-head.txt
echo "base emit hashes: js $(grep -c '\.js$' $T/emit-base.keep), d.ts $(grep -c '\.d\.ts$' $T/emit-base.keep)"
echo "=== compare every emitted .js file (path + sha256), base vs HEAD"
grep '\.js$' $T/emit-base.keep > $T/jsb.txt; grep '\.js$' $T/emit-head.txt > $T/jsh.txt
if diff $T/jsb.txt $T/jsh.txt > $T/js.diff; then echo "PASS  all $(wc -l < $T/jsh.txt) emitted .js files are identical (path and sha256)"; else echo "FAIL  .js differences:"; cat $T/js.diff; fi
echo "=== compare every emitted .d.ts file"
grep '\.d\.ts$' $T/emit-base.keep > $T/dtb.txt; grep '\.d\.ts$' $T/emit-head.txt > $T/dth.txt
echo "d.ts files: base $(wc -l < $T/dtb.txt), HEAD $(wc -l < $T/dth.txt)"
echo "paths whose hash differs:"; join -j 2 <(sort -k2 $T/dtb.txt) <(sort -k2 $T/dth.txt) | awk '$2 != $3 {print $1}'
echo "paths only on one side:"; comm -3 <(awk '{print $2}' $T/dtb.txt | sort) <(awk '{print $2}' $T/dth.txt | sort); echo "(end)"
echo "=== source maps (their mappings follow the source lines, so only the resolver's pair may differ)"
echo "map files: base $(wc -l < $T/emit-base.maps.keep), HEAD $(wc -l < $T/emit-head.txt.maps)"
echo "maps whose hash differs:"; join -j 2 <(sort -k2 $T/emit-base.maps.keep) <(sort -k2 $T/emit-head.txt.maps) | awk '$2 != $3 {print $1}'
echo "=== the resolver's .d.ts, base vs HEAD (the whole difference)"
echo "(base d.ts was not kept as text; HEAD's is printed by API-05a; the base d.ts imports the development type:)"
echo "HEAD d.ts mentions development: $(grep -c development $K/dist/standalone/standalone-application-target.d.ts) (0 = none)"
echo "HEAD js mentions development: $(grep -c development $K/dist/standalone/standalone-application-target.js) (0 = none)"
rm -f $T/jsb.txt $T/jsh.txt $T/dtb.txt $T/dth.txt $T/js.diff
