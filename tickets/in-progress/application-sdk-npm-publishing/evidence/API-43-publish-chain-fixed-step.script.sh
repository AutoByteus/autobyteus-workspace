#!/usr/bin/env bash
# API-43: the rest of the publish chain, with the real npm 11.21.3 (and 10.9.9 for the verify job's situation) and the four real packed
# tarballs of API-40's fresh clone, now against the FIXED publish step, extracted verbatim (no edit: the round-5 run applied a candidate
# fix to a scratch copy; this run needs none). The artifact is only where the job downloads it: ${RUNNER_TEMP}/application-sdk-tarballs.
# The one scratch variant is the step without --provenance, for the real PUT (outside GitHub npm cannot sign), as in API-38.
# git and ssh are failing recording stubs; each case prints how often npm called them.
# args: <API-40 scratch root> <registry port> <oidc port>
set -uo pipefail
ROOT=$1 PORT=$2 OIDC=$3
S=/root/.autobyteus-e2e/ab45-api6/scripts
W=$ROOT/chain; rm -rf "$W"; mkdir -p "$W/work" "$W/home" "$W/rt/application-sdk-tarballs"
cp "$ROOT/application-sdk-tarballs"/*.tgz "$W/rt/application-sdk-tarballs/"
cp "$ROOT/publish-step.sh" "$W/step-verbatim.sh"
sed 's| --provenance||' "$W/step-verbatim.sh" > "$W/step-no-provenance.sh"
echo "--- the variant without --provenance (diff against the verbatim step):"; diff "$W/step-verbatim.sh" "$W/step-no-provenance.sh"
printf 'registry=http://127.0.0.1:%s/\n//127.0.0.1:%s/:_authToken=${NODE_AUTH_TOKEN}\n' "$PORT" "$PORT" > "$W/npmrc"
: > "$W/registry.log"; : > "$W/oidc.log"; : > "$W/stub-calls.log"
mkdir -p "$W/stubbin"
for tool in git ssh; do
  printf '#!/usr/bin/env bash\necho "%s $*" >> %s/stub-calls.log\necho "stub %s refused: $*" >&2\nexit 128\n' "$tool" "$W" "$tool" > "$W/stubbin/$tool"; chmod +x "$W/stubbin/$tool"
done
node "$S/probe-registry.mjs" "$PORT" "$W/registry.log" > "$W/registry.out" 2>&1 & REG=$!
node "$S/probe-oidc.mjs" "$OIDC" "$W/oidc.log" request-token-never-real > "$W/oidc.out" 2>&1 & OID=$!
trap 'kill $REG $OID 2>/dev/null' EXIT
sleep 1
ORIG_PATH="$W/stubbin:$PATH"
BASE_ENV=(HOME="$W/home" PATH="$ROOT/npm11bin:$ORIG_PATH" NPM_CONFIG_USERCONFIG="$W/npmrc" NODE_AUTH_TOKEN=test-token-never-real npm_config_update_notifier=false RUNNER_TEMP="$W/rt" GITHUB_WORKSPACE="$W/work")
run() { # run LABEL STEP [NAME=value ...]
  local label=$1 step=$2; shift 2; local extras=("$@")
  echo; echo "=== $label ($(date -u +%H:%M:%S))"
  : > "$W/registry.log"; : > "$W/oidc.log"; : > "$W/stub-calls.log"
  ( cd "$W/work" && env "${BASE_ENV[@]}" "${extras[@]}" bash -e "$step" 2>&1 | grep -v "Unknown user config" | grep -E "^npm error|^npm notice Publishing|^\+|already published|^npm warn|^npm http" | cut -c1-230; echo "step exit ${PIPESTATUS[0]}" )
  echo "git/ssh calls npm made: $(wc -l < "$W/stub-calls.log")"
  echo "registry requests (method, name, access/versions for a PUT):"; python3 - "$W/registry.log" <<'PY'
import json,sys
for line in open(sys.argv[1]):
    e=json.loads(line); extra = f" access={e.get('access')} tags={e.get('tags')} versions={e.get('versions')} attachments={e.get('attachments')}" if e['method']=='PUT' else ''
    print(f"  {e['method']} {e['name']} auth={e['authorization']}{extra}")
PY
  echo "oidc endpoint requests:"; sed 's/^/  /' "$W/oidc.log"
}
echo "node $(node -v); publish job's npm $(env "${BASE_ENV[@]}" npm --version); repository visibility: $(gh repo view AutoByteus/autobyteus-workspace --json visibility,isPrivate -q '.visibility + " private=" + (.isPrivate|tostring)')"
echo "work folder has a ./tarballs: $([ -e "$W/work/tarballs" ] && echo yes || echo no)"
run "1. the fixed step verbatim, real publish, outside GitHub (no CI variables): --provenance" "$W/step-verbatim.sh"
run "2. as 1, GITHUB_ACTIONS=true and no ACTIONS_ID_TOKEN_* variables (a job without 'id-token: write')" "$W/step-verbatim.sh" GITHUB_ACTIONS=true
run "3. as 1, GITHUB_ACTIONS=true and the ID-token variables a job with 'id-token: write' has, pointing at a stand-in that refuses" "$W/step-verbatim.sh" GITHUB_ACTIONS=true ACTIONS_ID_TOKEN_REQUEST_URL="http://127.0.0.1:$OIDC/token?api-version=2.0" ACTIONS_ID_TOKEN_REQUEST_TOKEN=request-token-never-real
run "4. the step's own command with GITHUB_ACTIONS=true, no ID-token variables and NPM_CONFIG_DRY_RUN=true, npm 11.21.3 (the registry is still empty)" "$W/step-verbatim.sh" GITHUB_ACTIONS=true NPM_CONFIG_DRY_RUN=true
run "5. the same with npm 10.9.9, the npm of the verify job" "$W/step-verbatim.sh" GITHUB_ACTIONS=true NPM_CONFIG_DRY_RUN=true PATH="$ORIG_PATH"
run "6. the step without --provenance, real publish to the stand-in registry (first run)" "$W/step-no-provenance.sh"
run "7. the same step again: a rerun after a complete or partial publish" "$W/step-no-provenance.sh"
echo; echo "CHAIN PROBES DONE"
