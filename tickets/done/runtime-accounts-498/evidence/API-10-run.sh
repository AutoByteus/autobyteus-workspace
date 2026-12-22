#!/usr/bin/env bash
# API-10: a real vendor program through Switch and back, behind a fence that allows loopback only (DEC-004, DEC-010).
# From the repository root, after a frozen install and the shared build:
#   bash tickets/in-progress/runtime-accounts-498/evidence/API-10-run.sh <codex|claude|grok2|grok1> [program]
# grok1 installs the 1.x line into its own disposable folder before the fence. No sign-in, folder or keychain of the person is readable.
set -eu
e=$(cd "$(dirname "$0")" && pwd -P)
which=$1
d=$(cd "$(mktemp -d)" && pwd -P)
probe=$PWD/autobyteus-server-ts/account-real-498.e2e.test.ts
config=$PWD/autobyteus-server-ts/vitest.real-498.config.ts
test ! -e "$probe" && test ! -e "$config"
trap 'rm -f "$probe" "$config"; rm -rf "$d"' EXIT
case $which in
  codex|claude) part=codex-claude; kind=codex_app_server; test "$which" = codex || kind=claude_agent_sdk; bin=${2:-$(command -v "$which")} ;;
  grok2) part=grok2; kind=grok_build; bin=${2:-$(command -v grok)} ;;
  grok1) part=grok1; kind=grok_build; mkdir "$d/grok1"
    (cd "$d/grok1" && env -i HOME="$PWD" TMPDIR="$PWD" PATH=/usr/bin:/bin:/usr/sbin:/sbin bash -ec 'curl -fsSL https://x.ai/cli/install.sh -o install.sh; bash install.sh') >/dev/null
    bin=$(realpath "$d/grok1/.grok/bin/grok") ;;
esac
bin=$(realpath "$bin")
{ cat "$e/API-probe-prelude.ts"; echo "kinds.push('$kind');"; cat "$e/API-10-journey.ts" "$e/API-10-$part.ts"; case $part in grok*) cat "$e/API-10-grok-model.ts";; esac; } >"$probe"
echo 'import base from "./vitest.config"; export default { ...base, test: { ...base.test, include: ["account-real-498.e2e.test.ts"] } };' >"$config"
{ cat "$e/architecture-review-007/no-network.sb"; cat <<PROFILE

(deny file-read* file-write* (subpath "$HOME/.claude") (literal "$HOME/.claude.json") (literal "$HOME/.codex/auth.json") (literal "$HOME/.codex/config.toml") (subpath "$HOME/Library/Keychains") (subpath "$HOME/.autobyteus"))
(deny file-read-data file-write* (literal "$HOME/.grok/auth.json"))
(deny process-exec (literal "/usr/bin/security") (literal "/usr/bin/open"))
(deny mach-lookup (global-name "com.apple.securityd") (global-name "com.apple.SecurityServer") (global-name "com.apple.coreservices.launchservicesd"))
PROFILE
} >"$d/fence.sb"
h=$d/home; mkdir -p "$h/bin"
for c in claude agy grok codex dsh; do ln -s /usr/bin/false "$h/bin/$c"; done
echo "API-10 $which | $(date) | Darwin $(uname -m) $(node -v) | $(git rev-parse --short HEAD) + working tests"
cd autobyteus-server-ts
env -i HOME="$h" TMPDIR="$h" PATH="$h/bin:$PATH" DOTENV_CONFIG_PATH=/dev/null NODE_ENV=test CI=true RUN_GROK_VERSIONS_E2E=1 PROBE_CLI="$which" PROBE_EXECUTABLE="$bin" sandbox-exec -f "$d/fence.sb" bash -ec '
node -e "require(\"net\").connect(443,\"192.0.2.1\").on(\"connect\",()=>process.exit(3)).on(\"error\",e=>{console.log(\"API-10 outside address:\",e.code);if(e.code!==\"EPERM\")process.exit(4)})"
node_modules/.bin/vitest run --config vitest.real-498.config.ts --no-watch --reporter=verbose account-real-498.e2e.test.ts'
