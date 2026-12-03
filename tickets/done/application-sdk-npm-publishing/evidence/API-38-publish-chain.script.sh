#!/usr/bin/env bash
# API-38: the rest of the publish chain, with the real npm 11.21.3 and the four real packed tarballs of the fresh clone (API-35's keep folder).
# The step is the workflow's own publish step with the one-line fix C1 (./ before the tarball path), applied to a scratch copy of the extracted script.
# args: <API-35 scratch root> <registry port> <oidc port>
set -uo pipefail
ROOT=$1 PORT=$2 OIDC=$3
S=/root/.autobyteus-e2e/ab45-api5/scripts
W=$ROOT/chain; rm -rf "$W"; mkdir -p "$W/work/tarballs" "$W/home"
cp "$ROOT/application-sdk-tarballs"/*.tgz "$W/work/tarballs/"
sed 's|tarball="\$(ls tarballs/|tarball="./$(ls tarballs/|' "$ROOT/publish-step.sh" > "$W/step-fixed.sh"
sed 's| --provenance||' "$W/step-fixed.sh" > "$W/step-fixed-no-provenance.sh"
echo "--- the extracted step with the fix C1 (diff against the verbatim step):"; diff "$ROOT/publish-step.sh" "$W/step-fixed.sh"
echo "--- and the variant without --provenance (diff against C1):"; diff "$W/step-fixed.sh" "$W/step-fixed-no-provenance.sh"
printf 'registry=http://127.0.0.1:%s/\n//127.0.0.1:%s/:_authToken=${NODE_AUTH_TOKEN}\n' "$PORT" "$PORT" > "$W/npmrc"
: > "$W/registry.log"; : > "$W/oidc.log"
node $S/probe-registry.mjs "$PORT" "$W/registry.log" > "$W/registry.out" 2>&1 & REG=$!
node $S/probe-oidc.mjs "$OIDC" "$W/oidc.log" request-token-never-real > "$W/oidc.out" 2>&1 & OID=$!
trap 'kill $REG $OID 2>/dev/null' EXIT
sleep 1
BASE_ENV=(HOME="$W/home" PATH="$ROOT/npm11bin:$PATH" NPM_CONFIG_USERCONFIG="$W/npmrc" NODE_AUTH_TOKEN=test-token-never-real npm_config_update_notifier=false RUNNER_TEMP="$W/rt" GITHUB_WORKSPACE="$W/work")
run() { # run LABEL STEP [NAME=value ...]
  local label=$1 step=$2; shift 2; local extras=("$@")
  echo; echo "=== $label ($(date -u +%H:%M:%S))"
  : > "$W/registry.log"; : > "$W/oidc.log"
  ( cd "$W/work" && env "${BASE_ENV[@]}" "${extras[@]}" bash -e "$step" 2>&1 | grep -v "Unknown user config" | grep -E "^npm error|^npm notice Publishing|^\+|already published|^npm warn|^npm http" | cut -c1-230; echo "step exit ${PIPESTATUS[0]}" )
  echo "registry requests (method, name, access/versions for a PUT):"; python3 - "$W/registry.log" <<'PY'
import json,sys
for line in open(sys.argv[1]):
    e=json.loads(line); extra = f" access={e.get('access')} tags={e.get('tags')} versions={e.get('versions')} attachments={e.get('attachments')}" if e['method']=='PUT' else ''
    print(f"  {e['method']} {e['name']} auth={e['authorization']}{extra}")
PY
  echo "oidc endpoint requests:"; cat "$W/oidc.log" | sed 's/^/  /'
}
echo "node $(node -v); npm $(env "${BASE_ENV[@]}" npm --version); repository visibility: $(gh repo view AutoByteus/autobyteus-workspace --json visibility,isPrivate -q '.visibility + " private=" + (.isPrivate|tostring)')"
run "1. the fixed step, real publish, outside GitHub (no CI variables): --provenance" "$W/step-fixed.sh"
run "2. as 1, GITHUB_ACTIONS=true and no ACTIONS_ID_TOKEN_* variables (a job without 'id-token: write')" "$W/step-fixed.sh" GITHUB_ACTIONS=true
run "3. as 1, GITHUB_ACTIONS=true and the ID-token variables a job with 'id-token: write' has, pointing at a stand-in that refuses" "$W/step-fixed.sh" GITHUB_ACTIONS=true ACTIONS_ID_TOKEN_REQUEST_URL="http://127.0.0.1:$OIDC/token?api-version=2.0" ACTIONS_ID_TOKEN_REQUEST_TOKEN=request-token-never-real
ORIG_PATH=$PATH
run "4. the verify job's situation with the step's own command: GITHUB_ACTIONS=true, no ID-token variables, --provenance and NPM_CONFIG_DRY_RUN=true, npm 11.21.3 (the registry is still empty)" "$W/step-fixed.sh" GITHUB_ACTIONS=true NPM_CONFIG_DRY_RUN=true
run "5. the same with npm 10.9.9, the npm of the verify job" "$W/step-fixed.sh" GITHUB_ACTIONS=true NPM_CONFIG_DRY_RUN=true PATH="$ORIG_PATH"
run "6. the fixed step without --provenance, real publish to the stand-in registry (first run)" "$W/step-fixed-no-provenance.sh"
run "7. the same step again: a rerun after a complete or partial publish" "$W/step-fixed-no-provenance.sh"
echo; echo "CHAIN PROBES DONE"
