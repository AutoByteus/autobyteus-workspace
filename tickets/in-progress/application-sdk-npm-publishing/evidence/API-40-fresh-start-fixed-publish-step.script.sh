#!/usr/bin/env bash
# API-40: the application SDK workflow's publish step with the fix (CR-008), run with the REAL npm from a fresh start.
#   fresh clone of the commit; the verify job's install, builds, versions check and pack (keep) in its order;
#   then the verify job's dry-run step (npm 10.9.9, the verify job's npm) and the publish step (npm 11.21.3, the publish job's npm),
#   both extracted verbatim from the workflow, each in a work folder with NO ./tarballs (the artifact is only where the job downloads it:
#   ${RUNNER_TEMP}/application-sdk-tarballs), through a stand-in registry and an .npmrc like the one actions/setup-node writes.
#   git and ssh are failing recording stubs on PATH: any call npm makes to them is counted and printed.
#   The publish step runs with NPM_CONFIG_DRY_RUN=true: outside GitHub npm cannot create a provenance statement (API-38), and a dry run
#   does everything up to the final PUT. The real PUT is API-43.
# args: <source worktree> <commit> <scratch root> <registry port>
set -uo pipefail
SRC=$1 COMMIT=$2 ROOT=$3 PORT=$4
TOOLS=/root/.autobyteus-e2e/ab45-api6   # npm 11.21.3 install, the stand-in registry and ID-token endpoint scripts
S=$TOOLS/scripts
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
from pathlib import Path
print("artifact directory the publish job downloads to (the test module's reading of the download-artifact step, work=/W, runner.temp=/RT):", t.artifact_directory(Path("/W"), Path("/RT")))
EOF
echo; echo "--- the verify job's dry-run step (verbatim):"; cat "$ROOT/dry-run-step.sh"
echo "--- the publish step (verbatim):"; cat "$ROOT/publish-step.sh"

# the two jobs' npm, the stand-in registry, failing git and ssh stubs, and setup-node's .npmrc
NPM11=$TOOLS/npm11/node_modules/npm/bin/npm-cli.js
mkdir -p "$ROOT/npm11bin" "$ROOT/stubbin" "$ROOT/home" "$ROOT/work" "$ROOT/runner-temp/application-sdk-tarballs"
printf '#!/usr/bin/env bash\nexec node %s "$@"\n' "$NPM11" > "$ROOT/npm11bin/npm"; chmod +x "$ROOT/npm11bin/npm"
for tool in git ssh; do
  printf '#!/usr/bin/env bash\necho "%s $*" >> %s/stub-calls.log\necho "stub %s refused: $*" >&2\nexit 128\n' "$tool" "$ROOT" "$tool" > "$ROOT/stubbin/$tool"; chmod +x "$ROOT/stubbin/$tool"
done
: > "$ROOT/stub-calls.log"
printf 'registry=http://127.0.0.1:%s/\n//127.0.0.1:%s/:_authToken=${NODE_AUTH_TOKEN}\nalways-auth=false\n' "$PORT" "$PORT" > "$ROOT/npmrc"
rm -f "$ROOT/registry.log"
node "$S/probe-registry.mjs" "$PORT" "$ROOT/registry.log" > "$ROOT/registry.out" 2>&1 &
REG=$!
sleep 1
trap 'kill $REG 2>/dev/null' EXIT
cp "$KEEP"/*.tgz "$ROOT/runner-temp/application-sdk-tarballs/"
echo; echo "work folder has a ./tarballs: $([ -e "$ROOT/work/tarballs" ] && echo yes || echo no) (no: the step must find the artifact where the job downloaded it)"
BASE=(HOME="$ROOT/home" NPM_CONFIG_USERCONFIG="$ROOT/npmrc" NODE_AUTH_TOKEN=test-token-never-real RUNNER_TEMP="$ROOT/runner-temp" GITHUB_WORKSPACE="$ROOT/work" npm_config_update_notifier=false)

step "the verify job's dry-run step, real npm 10.9.9 (the verify job's), dry-run, as the job runs it"
: > "$ROOT/stub-calls.log"
( cd "$ROOT/work" && env "${BASE[@]}" PATH="$ROOT/stubbin:$PATH" bash -e "$ROOT/dry-run-step.sh" 2>&1 | grep -E "^\+|Publishing|npm error|npm warn Unknown" ; echo "exit ${PIPESTATUS[0]}" )
echo "git/ssh calls: $(wc -l < "$ROOT/stub-calls.log")"

step "the publish step, real npm 11.21.3 (the publish job's), bash -e, token in the environment, NPM_CONFIG_DRY_RUN=true"
: > "$ROOT/stub-calls.log"; : > "$ROOT/registry.log"
( cd "$ROOT/work" && env "${BASE[@]}" PATH="$ROOT/npm11bin:$ROOT/stubbin:$PATH" NPM_CONFIG_DRY_RUN=true bash -e "$ROOT/publish-step.sh" 2>&1 | grep -v "Unknown user config" | cut -c1-230; echo "exit ${PIPESTATUS[0]}" )
echo "git/ssh calls: $(wc -l < "$ROOT/stub-calls.log")"
echo "--- requests the stand-in registry saw"; cut -c1-200 "$ROOT/registry.log"
echo; echo "JOB STEPS DONE"
