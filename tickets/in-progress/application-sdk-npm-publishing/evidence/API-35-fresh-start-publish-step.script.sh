#!/usr/bin/env bash
# API-35: the application SDK workflow's publish step, run with the REAL npm from a fresh start (the release failure delivery handed over).
#   fresh clone of the commit; the verify job's install, builds, versions check, pack (keep) and dry-run loop in its order;
#   then the publish step's script, extracted verbatim from the workflow, run with npm 11.21.3 (the version the failed job installed)
#   in a work folder that holds the four tarballs under ./tarballs (the artifact's download path), through a stand-in registry and
#   an .npmrc like the one actions/setup-node writes.
# args: <source worktree> <commit> <scratch root> <registry port>
set -uo pipefail
SRC=$1 COMMIT=$2 ROOT=$3 PORT=$4
export PATH=/root/.autobyteus-e2e/bin:$PATH
unset NODE_ENV
step() { echo; echo "=== STEP: $1 ($(date -u +%H:%M:%S); load $(cut -d' ' -f1 /proc/loadavg))"; }
CLONE=$ROOT/clone
step "checkout (git clone --no-local, full history and tags like fetch-depth: 0)"
rm -rf "$CLONE"; git clone -q --no-local "$SRC" "$CLONE" || exit 1
cd "$CLONE"; git checkout -q "$COMMIT" || exit 1
echo "HEAD $(git rev-parse HEAD); untracked build output: $(git status --porcelain | wc -l); node $(node -v); pnpm $(pnpm -v); verify-job npm $(npm -v)"
step "Install dependencies: pnpm install --frozen-lockfile"
pnpm install --frozen-lockfile 2>&1 | tail -3; echo "exit ${PIPESTATUS[0]}"
step "Build the four packages"
set -e
pnpm -C autobyteus-application-sdk-contracts build >/dev/null
pnpm -C autobyteus-application-frontend-sdk build >/dev/null
pnpm -C autobyteus-application-backend-sdk build >/dev/null
pnpm -C autobyteus-application-devkit build >/dev/null
echo "four packages built"
set +e
step "Check the versions and the tag: pnpm application-sdk:verify --tag application-sdk-v0.1.0"
pnpm application-sdk:verify --tag application-sdk-v0.1.0 2>&1 | tail -4; echo "exit ${PIPESTATUS[0]}"
step "Pack, inspect and install the packed packages from an empty folder (the job's keep folder; the corepack legs skipped: they do not change the tarballs)"
KEEP=$ROOT/application-sdk-tarballs
rm -rf "$KEEP"
pnpm application-sdk:verify-packed --keep "$KEEP" --installed-pnpm-only 2>&1 | tail -6; echo "exit ${PIPESTATUS[0]}"
ls -l "$KEEP"
# the workflow's own steps, extracted verbatim by the test module's helper
python3 - "$CLONE" "$ROOT" <<'EOF'
import sys
clone, root = sys.argv[1:3]
sys.path.insert(0, clone + "/scripts/tests")
import test_application_sdk_release_workflow as t
open(root + "/dry-run-step.sh", "w").write(t.step_run("verify", "Dry-run npm publish for each tarball"))
open(root + "/publish-step.sh", "w").write(t.step_run("publish", "Publish the four packages in dependency order"))
EOF
echo; echo "--- the verify job's dry-run step (verbatim):"; cat "$ROOT/dry-run-step.sh"
echo "--- the publish step (verbatim):"; cat "$ROOT/publish-step.sh"

# the job's npm, the stand-in registry and setup-node's .npmrc
NPM11=/root/.autobyteus-e2e/ab45-api5/npm11/node_modules/npm/bin/npm-cli.js
mkdir -p "$ROOT/npm11bin" "$ROOT/home" "$ROOT/work/tarballs" "$ROOT/runner-temp"
printf '#!/usr/bin/env bash\nexec node %s "$@"\n' "$NPM11" > "$ROOT/npm11bin/npm"; chmod +x "$ROOT/npm11bin/npm"
printf 'registry=http://127.0.0.1:%s/\n//127.0.0.1:%s/:_authToken=${NODE_AUTH_TOKEN}\nalways-auth=false\n' "$PORT" "$PORT" > "$ROOT/npmrc"
rm -f "$ROOT/registry.log"
node /root/.autobyteus-e2e/ab45-api5/scripts/probe-registry.mjs "$PORT" "$ROOT/registry.log" > "$ROOT/registry.out" 2>&1 &
REG=$!
sleep 1
trap 'kill $REG 2>/dev/null' EXIT
cp "$KEEP"/*.tgz "$ROOT/work/tarballs/"
mkdir -p "$ROOT/runner-temp/application-sdk-tarballs"; cp "$KEEP"/*.tgz "$ROOT/runner-temp/application-sdk-tarballs/"
RUNENV=(env HOME="$ROOT/home" PATH="$ROOT/npm11bin:$PATH" NPM_CONFIG_USERCONFIG="$ROOT/npmrc" NODE_AUTH_TOKEN=test-token-never-real RUNNER_TEMP="$ROOT/runner-temp" GITHUB_WORKSPACE="$ROOT/work" npm_config_update_notifier=false)

step "the verify job's dry-run step, real npm $("${RUNENV[@]}" npm --version), dry-run (the step that passed on the runner)"
( cd "$ROOT/work" && "${RUNENV[@]}" bash -e "$ROOT/dry-run-step.sh" 2>&1 | grep -E "^\+|Publishing|npm error|npm warn Unknown" ; echo "exit ${PIPESTATUS[0]}" )

step "the publish step, real npm $("${RUNENV[@]}" npm --version), exactly as the job runs it (bash -e, ./tarballs, token in the environment)"
( cd "$ROOT/work" && "${RUNENV[@]}" bash -e "$ROOT/publish-step.sh" 2>&1 ; echo "exit $?" )
echo "--- requests the stand-in registry saw"; cut -c1-260 "$ROOT/registry.log"
echo; echo "JOB STEPS DONE"
