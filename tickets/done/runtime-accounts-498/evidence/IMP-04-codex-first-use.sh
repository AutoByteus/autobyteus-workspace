#!/bin/bash
# IMP-04 | bash tickets/in-progress/runtime-accounts-498/evidence/IMP-04-codex-first-use.sh | 4e001802ed | Darwin arm64 | 2026-12-21
set -eu
evidence=$(cd "$(dirname "$0")" && pwd -P)
tmp=$(cd "$(mktemp -d)" && pwd -P)
trap 'python3 -c "import shutil,sys;shutil.rmtree(sys.argv[1])" "$tmp"' EXIT
(
  cd autobyteus-server-ts
  node_modules/.bin/tsc --module commonjs --target ES2022 --types node --esModuleInterop --strict --skipLibCheck \
    --outDir "$tmp" src/runtime-management/runtime-accounts/runtime-accounts.ts
)
# Same session driver, changing only the constructor, preparation and account API to the production ones.
python3 - "$evidence/IMP-01-first-conversation.mjs" "$tmp/driver.mjs" <<'PY'
from pathlib import Path
import sys
s = Path(sys.argv[1]).read_text()
s = s[:s.index('  const prototype =')] + s[s.index('  console.log(execFileSync'):]
s = s[:s.index('    const { RuntimeAccounts')] + """    const { RuntimeAccounts } = await import('./runtime-accounts/runtime-accounts.js');
    const root = path.join(home, 'data');
""" + s[s.index('    try {\n      const kind ='):]
s = s.replace('new RuntimeAccounts()', 'new RuntimeAccounts(root, home)')
s = s.replace('(await accounts.activeEnv(kind))', 'accounts.launchFor(kind).build({})')
s = s.replace('      await strategies[kind].prepare(work); // DS-004','')
s = s.replace('accounts.use(kind, id, true)', 'accounts.use(kind, id)').replace("accounts.use(kind, 'default', true)", "accounts.use(kind, 'default')")
Path(sys.argv[2]).write_text(s)
PY
env -i HOME="$tmp" TMPDIR="$tmp" PATH="$PATH" node "$tmp/driver.mjs" "$(command -v codex)"
