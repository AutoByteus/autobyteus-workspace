set -u
S=autobyteus-server-ts
echo "HEAD $(git rev-parse HEAD); dist/app.js present: $(test -f $S/dist/app.js && echo yes || echo NO); dist-base kept from API-08: $(test -d $S/dist-base && echo yes || echo NO)"
cd $S/dist-base
total=0; same=0; diffl=""; missing=0
while IFS= read -r f; do
  total=$((total+1))
  if [ ! -f "../dist/$f" ]; then missing=$((missing+1)); echo "missing in dist: $f"; continue; fi
  if cmp -s "$f" "../dist/$f"; then same=$((same+1)); else diffl="$diffl $f"; fi
done < <(find . -name '*.js' -type f | sort)
echo "base-emit .js files: $total; identical in the HEAD full build (dist/): $same; different: $(echo $diffl | wc -w); missing in dist: $missing"
echo "different:$diffl"
echo "--- the same for .d.ts (HEAD full build vs base emit): "
t2=0; s2=0; d2=""
while IFS= read -r f; do t2=$((t2+1)); if cmp -s "$f" "../dist/$f"; then s2=$((s2+1)); else d2="$d2 $f"; fi; done < <(find . -name '*.d.ts' -type f | sort)
echo "base-emit .d.ts files: $t2; identical: $s2; different:$d2"
echo "--- dist/private-network/node-visibility.js sha256: $(sha256sum ../dist/private-network/node-visibility.js | cut -c1-64) (API-08 base and HEAD emit: d7c9d3d76950cfb1dc616e5f0b9c1b36976b59752505d563aac58071ad26bacd)"
