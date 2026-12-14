set -u
# negative controls for my journey: the BUILT module edited one way at a time; the journey must report FAIL for the case the edit breaks. Each edit restored from a backup; sha256 checked at the end.
F=autobyteus-server-ts/dist/private-network/node-visibility.js
ORIG=d7c9d3d76950cfb1dc616e5f0b9c1b36976b59752505d563aac58071ad26bacd
cp $F $TMPDIR/nv.js.orig; echo "original sha256: $(sha256sum $F | cut -c1-64) (expected $ORIG)"
restore() { cp $TMPDIR/nv.js.orig $F; }
trap restore EXIT
run() { bash /tmp/api106r11/probes/journey-run.sh "$1" > $TMPDIR/j.out 2>&1; local rc=$?; echo "   journey exit $rc; $(grep -c '^OK' $TMPDIR/j.out) OK, $(grep -c '^FAIL' $TMPDIR/j.out) FAIL; failing: $(grep '^FAIL' $TMPDIR/j.out | sed -E 's/^FAIL (J[0-9]+).*/\1/' | tr '\n' ' ')"; grep -E "^leftover" $TMPDIR/j.out; }
mut() { echo; echo "=== $1: $2"; restore; python3 /tmp/api106r11/probes/mutate.py "$F" "$3" "$4" || { echo "   (not applied)"; return; }; echo "   edited line(s): $(diff $TMPDIR/nv.js.orig $F | grep -E '^>' | tr '\n' ' ' | cut -c1-260)"; run "$1"; restore; echo "   restored; sha256 $(sha256sum $F | cut -c1-16)"; }
echo "=== control: unedited built module"; run control
mut Y1 "a null or missing private switch is written (not only booleans)" 'typeof change.privateNetwork === "boolean"' 'change.privateNetwork !== undefined'
mut Y2 "the local-network refusal is dropped" "if (change.localNetwork === true && !await this.dependencies.localNetworkAllowed()) {" "if (false) {"
mut Y3 "the private switch is written before the refusal" "if (change.localNetwork === true && !await this.dependencies.localNetworkAllowed()) {" 'if (typeof change.privateNetwork === "boolean") this.dependencies.settings.setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, change.privateNetwork);
        if (change.localNetwork === true && !await this.dependencies.localNetworkAllowed()) {'
mut Y4 "the private key name is changed (stored key)" 'PRIVATE_NETWORK_VISIBLE_SETTING = "PRIVATE_NETWORK_VISIBLE"' 'PRIVATE_NETWORK_VISIBLE_SETTING = "PRIVATE_NETWORK_VISIBLE_X"'
mut Y5 "the local key name is changed (stored key)" 'LOCAL_NETWORK_VISIBLE_SETTING = "LOCAL_NETWORK_VISIBLE"' 'LOCAL_NETWORK_VISIBLE_SETTING = "LOCAL_NETWORK_VISIBLE_X"'
mut Y6 "a stored null reads the private switch as on" "getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING) === true" "getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING) !== false"
restore; echo; echo "=== final: sha256 $(sha256sum $F | cut -c1-64): $(test "$(sha256sum $F | cut -c1-64)" = "$ORIG" && echo restored || echo NOT-RESTORED)"
