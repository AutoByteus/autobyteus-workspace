#!/bin/bash
# Fresh-start build (TESTING.md): a fresh clone of one commit, then each job's commands in order.
# usage: fresh.sh <commit>   — logs go to <root>/logs, the summary to <root>/summary.txt
set -u
W=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine
SHA=$(git -C "$W" rev-parse "$1")
R=$(mktemp -d /private/tmp/i792fresh.XXXXXX)
mkdir -p "$R/home" "$R/tmp" "$R/logs" "$R/tarballs"
echo "$R" > /private/tmp/i792tool.cLrANM/fresh-root.txt
SUM="$R/summary.txt"
say() { echo "$*" | tee -a "$SUM"; }

say "# fresh-start build $(date -u +%Y-%m-%dT%H:%M:%SZ) macOS $(sw_vers -productVersion) $(uname -m) Node $(node -v) load $(sysctl -n vm.loadavg)"
say "# commit $SHA; root $R; env -i with scratch HOME and TMPDIR (empty pnpm store); no signing identity"

git clone --quiet --no-local "$W" "$R/repo" && git -C "$R/repo" checkout --quiet --detach "$SHA" || { say "clone failed"; exit 1; }
say "# clone at $(git -C "$R/repo" rev-parse HEAD), $(git -C "$R/repo" status --short | wc -l | tr -d ' ') dirty paths"

n=0
step() { # step <name> <dir relative to clone> <command>
  n=$((n + 1)); local log="$R/logs/$n-$1.log" start=$SECONDS
  (cd "$R/repo/$2" && env -i PATH="/Users/normy/.local/bin:/Users/normy/.nvm/versions/node/v22.21.1/bin:/usr/bin:/bin:/usr/sbin:/sbin" \
      HOME="$R/home" TMPDIR="$R/tmp" RUNNER_TEMP="$R/tmp" NO_COLOR=1 bash -c "set -o pipefail; $3") >"$log" 2>&1
  local rc=$?
  say "STEP $n $1: exit $rc ($((SECONDS - start))s)"
  say "  \$ [$2] $3"
  if [ $rc -ne 0 ]; then say "FAILED at step $n; log $log"; exit $rc; fi
}

# Resolve Release Metadata job
step hygiene . 'python3 scripts/check_repository_artifact_hygiene.py'
step licensing . 'python3 scripts/check_licensing.py'
step install . 'pnpm install --frozen-lockfile'
# Before desktop CI, on any host
step signing-witness . 'node --test scripts/desktop-package/desktop-signing-witness.test.mjs'
# Application SDK workflow, verify job (includes the devkit tests)
step sdk-build . 'pnpm -C autobyteus-application-sdk-contracts build && pnpm -C autobyteus-application-frontend-sdk build && pnpm -C autobyteus-application-backend-sdk build && pnpm -C autobyteus-application-devkit build'
step sdk-test-contracts . 'pnpm -C autobyteus-application-sdk-contracts test'
step sdk-test-frontend . 'pnpm -C autobyteus-application-frontend-sdk test'
step sdk-test-backend . 'pnpm -C autobyteus-application-backend-sdk test'
step sdk-test-devkit . 'pnpm -C autobyteus-application-devkit test'
step sdk-verify . 'pnpm application-sdk:verify'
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
