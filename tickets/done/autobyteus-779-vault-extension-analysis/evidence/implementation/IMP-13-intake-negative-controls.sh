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
T=tests/unit/secret-management/test-vault-edit-intake.test.ts
I=$S/test-vault/test-vault-edit-intake.ts
control intake-delete $I \
  "delete process.env[TEST_VAULT_EDIT_SETTING_NAME];" "" server $T
control intake-trim $I \
  "process.env[TEST_VAULT_EDIT_SETTING_NAME]?.trim() || undefined" "process.env[TEST_VAULT_EDIT_SETTING_NAME] || undefined" server $T
control intake-lazy $I \
  "export const launchTestVaultEditSetting = (): string | undefined => held;" "export const launchTestVaultEditSetting = (): string | undefined => process.env[TEST_VAULT_EDIT_SETTING_NAME]?.trim() || held;" server $T
control app-import-order autobyteus-server-ts/src/app.ts \
  'import "./secret-management/test-vault/test-vault-edit-intake.js";' "" server $T
control runtime-reads-env autobyteus-server-ts/src/server-runtime.ts \
  "      testVaultEditSetting: launchTestVaultEditSetting()," "      testVaultEditSetting: process.env.AUTOBYTEUS_EDIT_TEST_VAULT ?? launchTestVaultEditSetting()," server $T
control source-reads-env $S/secret-vault-source.ts \
  "  const editSetting = input.testVaultEditSetting?.trim();" "  const editSetting = (process.env[TEST_VAULT_EDIT_SETTING_NAME] ?? input.testVaultEditSetting)?.trim();" server $T
printf '%s\n' "${results[@]}"
