set -u
# negative controls for the real-server evidence: the BUILT module (dist/private-network/node-visibility.js) edited one way at a time, then the two-server e2e (no AGY: PN-08/PN-10 skip). Each edit restored from a backup; the sha256 is checked at the end.
F=autobyteus-server-ts/dist/private-network/node-visibility.js
ORIG=d7c9d3d76950cfb1dc616e5f0b9c1b36976b59752505d563aac58071ad26bacd
cp $F $TMPDIR/nv.js.orig; echo "original sha256: $(sha256sum $F | cut -c1-64) (expected $ORIG)"
restore() { cp $TMPDIR/nv.js.orig $F; }
trap restore EXIT
run() {
  pnpm -C autobyteus-server-ts exec vitest run tests/e2e/private-network/private-network-two-server.e2e.test.ts --no-watch --reporter=verbose > $TMPDIR/e2e.out 2>&1; local rc=$?
  echo "   result: exit $rc; $(grep -E '^\s*(Test Files|Tests)\s' $TMPDIR/e2e.out | sed -E 's/^\s+//' | tr '\n' ' ')"
  grep -E "^\s*(×|↓) " $TMPDIR/e2e.out | sed -E 's/^\s*//; s/ [0-9]+ms$//; s/^(.).*> (PN-[0-9]+) .*/\1 \2/' | sort -u | tr '\n' ';'; echo
  grep -E "^\s*→|AssertionError|Error:" $TMPDIR/e2e.out | head -4 | cut -c1-220
}
mut() { # id desc old new
  echo; echo "=== $1: $2"
  restore
  python3 /tmp/api106r11/probes/mutate.py "$F" "$3" "$4" || { echo "   (not applied)"; return; }
  echo "   edited line(s): $(diff $TMPDIR/nv.js.orig $F | grep -E '^>' | tr '\n' ' ' | cut -c1-240)"
  run
  restore; echo "   restored; sha256 $(sha256sum $F | cut -c1-16)"
}
echo "=== control: unedited built module, same command"; run
mut X1 "built module: the refusal is dropped" "if (change.localNetwork === true && !await this.dependencies.localNetworkAllowed()) {" "if (false) {"
mut X2 "built module: a stored null reads the private switch as on" "getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING) === true" "getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING) !== false"
mut X3 "built module: the private switch is never written" "this.dependencies.settings.setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, change.privateNetwork);" "void 0;"
mut X4 "built module: the private switch is written inverted" "setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, change.privateNetwork)" "setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, !change.privateNetwork)"
restore; echo; echo "=== final: sha256 $(sha256sum $F | cut -c1-64) (expected $ORIG): $(test "$(sha256sum $F | cut -c1-64)" = "$ORIG" && echo restored || echo NOT-RESTORED)"
