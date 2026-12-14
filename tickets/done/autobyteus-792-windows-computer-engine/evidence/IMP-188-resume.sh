#!/bin/bash
# Fresh-start build (TESTING.md): a fresh clone of one commit, then each job's commands in order.
# usage: fresh.sh <commit>   — logs go to <root>/logs, the summary to <root>/summary.txt
set -u
W=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine
SHA=$(git -C "$W" rev-parse "$1")
R=$(cat /private/tmp/i792tool.cLrANM/fresh-root.txt)
rm -rf "$R/tarballs"; mkdir -p "$R/tarballs"
SUM="$R/summary.txt"
say() { echo "$*" | tee -a "$SUM"; }

say "# resumed at step 11 $(date -u +%Y-%m-%dT%H:%M:%SZ): step 11 ran pnpm through my PATH's corepack shim; the runner has a real pnpm 10.28.2"
env -i PATH="/Users/normy/.local/bin:/usr/bin:/bin" HOME="$R/home" TMPDIR="$R/tmp" npm install --prefix "$R/pnpm10" --no-audit --no-fund pnpm@10.28.2 >"$R/logs/pnpm10-install.log" 2>&1 || { say "pnpm install failed"; exit 1; }
say "# real pnpm $(env -i PATH="$R/pnpm10/node_modules/.bin:/Users/normy/.local/bin:/usr/bin:/bin" HOME="$R/home" pnpm --version) from $R/pnpm10"
n=10
step() { # step <name> <dir relative to clone> <command>
  n=$((n + 1)); local log="$R/logs/$n-$1.log" start=$SECONDS
  (cd "$R/repo/$2" && env -i PATH="$R/pnpm10/node_modules/.bin:/Users/normy/.local/bin:/Users/normy/.nvm/versions/node/v22.21.1/bin:/usr/bin:/bin:/usr/sbin:/sbin" \
      HOME="$R/home" TMPDIR="$R/tmp" RUNNER_TEMP="$R/tmp" NO_COLOR=1 bash -c "set -o pipefail; $3") >"$log" 2>&1
  local rc=$?
  say "STEP $n $1: exit $rc ($((SECONDS - start))s)"
  say "  \$ [$2] $3"
  if [ $rc -ne 0 ]; then say "FAILED at step $n; log $log"; exit $rc; fi
}

step sdk-verify-packed . "pnpm application-sdk:verify-packed --keep \"$R/tarballs\""
step sdk-publish-dry-run . "for t in \"$R/tarballs\"/*.tgz; do npm publish \"\$t\" --access public --dry-run || exit 1; done"
step install-from-lockfile-test . 'python3 -B -m unittest scripts/tests/test_install_from_lockfile.py -v'
# Desktop Release, Build macOS ARM64 job (unsigned)
step desktop-mac-arm64 autobyteus-web 'NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64'
step verify-prisma . 'E=$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path "*/@prisma/engines" | head -n1); test -n "$E" && test -f "$E/schema-engine-darwin-arm64" && C=$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path "*/node_modules/.prisma/client" | head -n1); test -n "$C" && test -f "$C/libquery_engine-darwin-arm64.dylib.node" && echo "engines $E client $C"'
step verify-terminal . 'node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root autobyteus-web/resources/server --platform darwin --arch arm64 && S=$(find autobyteus-web/electron-dist -path "*/AutoByteus.app/Contents/Resources/server" -type d -print -quit) && test -n "$S" && node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$S" --platform darwin --arch arm64 && ELECTRON_RUN_AS_NODE=1 "${S%/Contents/Resources/server}/Contents/MacOS/AutoByteus" autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$S" --platform darwin --arch arm64 --spawn-probe'
say "ALL STEPS PASSED $(date -u +%Y-%m-%dT%H:%M:%SZ)"
say "# artifacts: $(cd "$R/repo/autobyteus-web/electron-dist" && ls -1 *.dmg *.zip latest-mac.yml 2>/dev/null | tr '\n' ' ')"
say "# tracked files changed by the build: $(git -C "$R/repo" status --short --untracked-files=no | wc -l | tr -d ' ')"
