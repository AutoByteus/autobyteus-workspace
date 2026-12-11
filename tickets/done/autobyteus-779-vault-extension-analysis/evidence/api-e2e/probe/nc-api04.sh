#!/bin/bash
# API-04 negative controls: break one guard in the built server (dist), run the case that must catch it, restore.
set -u
cd /private/tmp/a779/repo/autobyteus-server-ts
H="$(cd "$(mktemp -d)" && pwd -P)"
run_case() { env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$H" TMPDIR="$TMPDIR" USER="$USER" LOGNAME="$USER" ./node_modules/.bin/vitest run tests/e2e/secret-management/test-vault-editing.e2e.test.ts --no-watch -t "$1" 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "^ (✓|×)|Tests  |AssertionError" ; }
control() { # id file perl-substitution case
  local id="$1" file="dist/$2" sub="$3" case="$4"
  cp "$file" "$file.nc-backup"
  perl -0pi -e "$sub" "$file"
  if cmp -s "$file" "$file.nc-backup"; then echo "$id: PATCH DID NOT APPLY"; mv "$file.nc-backup" "$file"; return; fi
  echo "== $id: $2 broken; running $case"
  out="$(run_case "$case")"; echo "$out"
  if echo "$out" | grep -Eq "Tests +1 failed"; then echo "$id: caught"; else echo "$id: NOT CAUGHT"; fi
  mv "$file.nc-backup" "$file"
  git status --porcelain --ignored -- "$file" | grep -q . && echo "$id restored (dist is untracked build output)"
}
echo "# API-04 negative controls; commit $(git rev-parse --short HEAD); $(date -u +%FT%TZ); env -i"
control NC-1 secret-management/test-vault/editable-test-vault.js 's/if \(!providerCredentialCatalog\.isKnownSecretId\(record\.secretId\)\)\n\s*throw readOnly\(\);//' "TVE-03"
control NC-2 server-runtime.js 's/testVaultEditSetting: launchTestVaultEditSetting\(\),/testVaultEditSetting: config.get("AUTOBYTEUS_EDIT_TEST_VAULT"),/' "TVE-06"
control NC-3 secret-management/secret-vault-runtime.js 's/const editable = source\.access === "editable";/const editable = false;/' "TVE-01"
control NC-4 secret-management/test-vault/editable-test-vault.js 's/(async removeEntry\(id\) \{)/$1 return;/' "TVE-04"
echo "== final: all dist files restored?"; ls dist/secret-management/test-vault/*.nc-backup dist/*.nc-backup dist/secret-management/*.nc-backup 2>/dev/null || echo "no backups left"
