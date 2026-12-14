set -u
# my own mutants of node-visibility.ts; each: one exact single-occurrence edit, the private-network unit folder + the settings service test, the failing tests (the two known NAS-08 container failures are filtered out and counted), then revert.
N=autobyteus-server-ts/src/private-network/node-visibility.ts
FILES="tests/unit/private-network tests/unit/services/settings/server-settings-service.test.ts"
git checkout -q -- autobyteus-server-ts/src
PV='PRIVATE_NETWORK_VISIBLE_SETTING'; LV='LOCAL_NETWORK_VISIBLE_SETTING'
run() {
  pnpm -C autobyteus-server-ts exec vitest run $FILES --no-watch --reporter=verbose > $TMPDIR/mt.out 2>&1; local rc=$?
  echo "   result: exit $rc; $(grep -E '^\s*(Test Files|Tests)\s' $TMPDIR/mt.out | sed -E 's/^\s+//' | tr '\n' ' ')"
  grep -E "^\s*×" $TMPDIR/mt.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | sort -u > $TMPDIR/mt.fail
  local known; known=$(grep -c -E "NAS-08" $TMPDIR/mt.fail)
  echo "   failing cases: $(wc -l < $TMPDIR/mt.fail) (of which the two known NAS-08 container failures: $known)"
  grep -v "NAS-08" $TMPDIR/mt.fail | sed -E 's/^/   KILLED BY: /' | cut -c1-230 | head -8
  if [ "$(grep -vc NAS-08 $TMPDIR/mt.fail)" -eq 0 ]; then echo "   SURVIVED (no case other than the two known failures failed)"; fi
}
mut() { # id desc old new
  echo; echo "=== $1: $2"
  python3 /tmp/api106r11/probes/mutate.py "$N" "$3" "$4" || { echo "   (not applied)"; return; }
  echo "   diff: $(git diff -U0 -- $N | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-330)"
  run
  git checkout -q -- autobyteus-server-ts/src; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
}
echo "=== control: unmutated, same command"; run
mut A1 "read: the private switch reads a stored null as on (!== false)" "getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING) === true" "getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING) !== false"
mut A2 "read: the local switch reads a stored null as on (!== false)" "getBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING) === true" "getBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING) !== false"
mut A3 "read: the private switch reads the local key" "privateNetwork: this.dependencies.settings.getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING)" "privateNetwork: this.dependencies.settings.getBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING)"
mut A4 "read: the local switch reads the private key" "localNetwork: this.dependencies.settings.getBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING)" "localNetwork: this.dependencies.settings.getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING)"
mut A5 "read: the returned state is not frozen" "return Object.freeze({" "return ({"
mut A6 "read: the private switch is always off" "privateNetwork: this.dependencies.settings.getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING) === true" "privateNetwork: false"
mut B1 "write: a null private switch is written (loose != undefined)" 'if (typeof change.privateNetwork === "boolean") this.dependencies.settings.setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, change.privateNetwork);' 'if (change.privateNetwork !== undefined) this.dependencies.settings.setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, change.privateNetwork as boolean);'
mut B2 "write: a null local switch is written (loose != undefined)" 'if (typeof change.localNetwork === "boolean") this.dependencies.settings.setBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING, change.localNetwork);' 'if (change.localNetwork !== undefined) this.dependencies.settings.setBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING, change.localNetwork as boolean);'
mut B3 "write: the private switch is stored under the local key" "setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, change.privateNetwork)" "setBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING, change.privateNetwork)"
mut B4 "write: the local switch is stored under the private key" "setBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING, change.localNetwork)" "setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, change.localNetwork)"
mut B5 "write: the local switch is stored inverted" "setBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING, change.localNetwork)" "setBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING, !change.localNetwork)"
mut B6 "write: the private write is dropped" 'if (typeof change.privateNetwork === "boolean") this.dependencies.settings.setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, change.privateNetwork);' ''
mut C1 "refusal: asked for every change (not only local on)" "if (change.localNetwork === true && !await this.dependencies.localNetworkAllowed())" "if (!await this.dependencies.localNetworkAllowed())"
mut C2 "refusal: asked also when the local switch is absent (!== false)" "change.localNetwork === true && !await" "change.localNetwork !== false && !await"
mut C3 "refusal: inverted (refused when allowed)" "!await this.dependencies.localNetworkAllowed()" "await this.dependencies.localNetworkAllowed()"
mut C4 "refusal: the private switch is written before the check" 'if (change.localNetwork === true && !await this.dependencies.localNetworkAllowed()) {' 'if (typeof change.privateNetwork === "boolean") this.dependencies.settings.setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, change.privateNetwork);
    if (change.localNetwork === true && !await this.dependencies.localNetworkAllowed()) {'
mut C5 "refusal: the announcement is made before the refusal" 'if (change.localNetwork === true && !await this.dependencies.localNetworkAllowed()) {' 'this.dependencies.changed?.(this.state());
    if (change.localNetwork === true && !await this.dependencies.localNetworkAllowed()) {'
mut C6 "refusal: a plain Error instead of NodeVisibilityError" 'throw new NodeVisibilityError("LOCAL_NETWORK_NOT_ALLOWED",' 'throw new Error('
mut C7 "refusal: the refusal is dropped" 'throw new NodeVisibilityError("LOCAL_NETWORK_NOT_ALLOWED",
        "To be visible on the local network, this node must accept connections from this local network first.");' 'void 0;'
mut D1 "announce: not told after a change" "this.dependencies.changed?.(state);" ""
mut D2 "announce: told only when something was written" "this.dependencies.changed?.(state);" "if (change.privateNetwork != null || change.localNetwork != null) this.dependencies.changed?.(state);"
mut D3 "announce: told a fixed state instead of the new state" "this.dependencies.changed?.(state);" "this.dependencies.changed?.({ privateNetwork: false, localNetwork: false });"
mut D5 "result: the returned state is not the new state" "    return state;" "    return Object.freeze({ privateNetwork: false, localNetwork: false });"
mut E1 "key constant: the private key renamed" 'PRIVATE_NETWORK_VISIBLE_SETTING = "PRIVATE_NETWORK_VISIBLE"' 'PRIVATE_NETWORK_VISIBLE_SETTING = "PRIVATE_NETWORK_VISIBLE_X"'
mut E2 "key constant: the local key renamed" 'LOCAL_NETWORK_VISIBLE_SETTING = "LOCAL_NETWORK_VISIBLE"' 'LOCAL_NETWORK_VISIBLE_SETTING = "LOCAL_NETWORK_VISIBLE_X"'
echo; echo "=== restore: the unmutated control again"; git checkout -q -- autobyteus-server-ts/src; run
echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
