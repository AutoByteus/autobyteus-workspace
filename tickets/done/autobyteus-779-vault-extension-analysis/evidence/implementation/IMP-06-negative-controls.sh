#!/bin/bash
# Breaks one guard at a time, runs the test that should catch it, expects a failure, restores the file.
set -u
W=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-extension-analysis
cd "$W" || exit 1
ENVI=(env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR")
results=()
control() { # name file python-old python-new kind testpath...
  local name="$1" file="$2" old="$3" new="$4" kind="$5"; shift 5
  cp "$file" /tmp/ie779/backup
  python3 - "$file" "$old" "$new" <<'PY'
import sys
p,a,b=sys.argv[1:]
s=open(p).read()
assert s.count(a)==1, ("pattern", a)
open(p,'w').write(s.replace(a,b))
PY
  if [ $? -ne 0 ]; then results+=("$name: PATTERN NOT FOUND"); cp /tmp/ie779/backup "$file"; return; fi
  local out=/tmp/ie779/nc-$name.log
  if [ "$kind" = server ]; then
    (cd autobyteus-server-ts && "${ENVI[@]}" pnpm exec vitest run "$@" --no-watch --maxWorkers=2) > "$out" 2>&1
  elif [ "$kind" = electron ]; then
    (cd autobyteus-web && "${ENVI[@]}" pnpm exec vitest run --config electron/vitest.config.ts "$@" --maxWorkers=2) > "$out" 2>&1
  else
    (cd autobyteus-web && "${ENVI[@]}" node --test "$@") > "$out" 2>&1
  fi
  local code=$?
  cp /tmp/ie779/backup "$file"
  if [ $code -ne 0 ]; then results+=("$name: caught (exit $code)"); else results+=("$name: NOT CAUGHT"); fi
}
S=autobyteus-server-ts/src/secret-management
control known-id-save $S/test-vault/editable-test-vault.ts \
  "    if (!providerCredentialCatalog.isKnownSecretId(record.secretId)) throw readOnly();" "" \
  server tests/unit/secret-management/editable-test-vault.test.ts
control known-id-remove $S/test-vault/editable-test-vault.ts \
  "    if (!providerCredentialCatalog.isKnownSecretId(id)) throw readOnly();" "" \
  server tests/unit/secret-management/editable-test-vault.test.ts
control real-data-first $S/secret-vault-source.ts \
  "  if (isRealAppServerDataDir(input.appDataDir, policy)) {" "  if (false) {" \
  server tests/unit/secret-management/test-vault-read-path.test.ts
control edit-without-selector $S/secret-vault-source.ts \
  "  if (!setting) {
    throw new SecretVaultError(\"TEST_VAULT_EDIT_WITHOUT_SELECTOR\"" "  if (false) {
    throw new SecretVaultError(\"TEST_VAULT_EDIT_WITHOUT_SELECTOR\"" \
  server tests/unit/secret-management/test-vault-read-path.test.ts
control runtime-branch $S/secret-vault-runtime.ts \
  "      const editable = source.access === \"editable\";" "      const editable = false;" \
  server tests/unit/secret-management/editable-test-vault.test.ts
control refusal-hint test-support/test-vault/live-provider-test.ts \
  "  return KEY_REPLACING_REFUSALS.has(refusal) ? \`\${reason}; \${testVaultReplaceHint(provider)}\` : reason;" "  return reason;" \
  server tests/unit/secret-management/test-vault-policy.test.ts
control launch-drops-inherited autobyteus-web/scripts/electron-launch/launchEnvironment.mjs \
  "  delete output[TEST_VAULT_EDIT_SETTING_ENV]
" "" node scripts/electron-launch/__tests__/launchEnvironment.node-test.mjs
control pick-baseline-forward autobyteus-web/electron/server/serverRuntimeEnv.ts \
  "  for (const name of [TEST_VAULT_SETTING_NAME, TEST_VAULT_EDIT_SETTING_NAME]) {" "  for (const name of [TEST_VAULT_SETTING_NAME]) {" \
  electron electron/server/__tests__/serverRuntimeEnv.spec.ts
L=autobyteus-web/scripts/isolated-app/instanceLifecycle.mjs
control restart-replay $L \
  "      testUpdateFeedUrl: record.testUpdateFeedUrl ?? null,
      editTestVault,
    }, {" "      testUpdateFeedUrl: record.testUpdateFeedUrl ?? null,
      editTestVault: false,
    }, {" node scripts/isolated-app/__tests__/instanceLifecycle.node-test.mjs
control restart-contract $L \
  "    await assertIsolatedLaunchSupported(record.executablePath, { editTestVault })" "    await assertIsolatedLaunchSupported(record.executablePath, { editTestVault: false })" \
  node scripts/isolated-app/__tests__/instanceLifecycle.node-test.mjs
control start-selector $L \
  "    assertTestVaultSelectedForEdit(editTestVault, '--edit-test-vault')
" "" node scripts/isolated-app/__tests__/instanceLifecycle.node-test.mjs
control start-contract $L \
  "    await assertIsolatedLaunchSupported(executablePath, { editTestVault })" "    await assertIsolatedLaunchSupported(executablePath, { editTestVault: false })" \
  node scripts/isolated-app/__tests__/instanceLifecycle.node-test.mjs
control isolation-strips autobyteus-server-ts/tests/setup/test-environment-isolation.ts \
  "  /^AUTOBYTEUS_TEST_/," "  /^AUTOBYTEUS_TEST_/, /^AUTOBYTEUS_EDIT_TEST_VAULT\$/," \
  server tests/unit/setup/test-environment-isolation.test.ts
printf '%s\n' "${results[@]}"
git -C "$W" status --short | grep -v '^??' | head -50 > /tmp/ie779/status-after.txt
