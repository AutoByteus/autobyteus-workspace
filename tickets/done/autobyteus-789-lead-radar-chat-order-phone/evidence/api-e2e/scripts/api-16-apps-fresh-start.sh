#!/bin/bash
# API-16: contract 7 rebuild of the in-repository applications, and Lead Radar's CI job from a fresh clone, under env -i.
# $1 = the AutoByteus worktree (server and devkit built there). $3 = lr or builtin to run just that half.
# $2 = the Lead Radar commit to clone (from the Lead Radar API/E2E worktree).
# Lead Radar's package.json names `file:.local-sdk/*.tgz` (gitignored) until the SDK publication step replaces them
# (implementation handoff R-001); the runner would have npm's packages instead, so this run supplies the tarballs that
# API-14 packed from the same fresh clone, and the result proves the build with this ticket's SDK, not the publication.
C=${1:?AutoByteus fresh clone}; LRC=${2:?Lead Radar commit}
LRW=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-api-e2e
R=/private/tmp/api789/fresh-home; mkdir -p "$R/home" "$R/tmp"
E() { env -i PATH="$PATH" HOME="$R/home" TMPDIR="$R/tmp" LANG=en_US.UTF-8 "$@"; }
step() { echo "[api-16] == $1"; shift; E bash -c "$*" || { echo "[api-16] FAILED: $*"; exit 1; }; }
if [ "$3" != lr ]; then
cd "$C" || exit 1
echo "[api-16] $(date) AutoByteus $C commit $(git rev-parse --short HEAD)"
test -f autobyteus-server-ts/dist/app.js || { echo "[api-16] FAILED: server not built in the clone"; exit 1; }
test -d autobyteus-application-devkit/dist || { echo "[api-16] FAILED: devkit not built in the clone"; exit 1; }
test -x applications/computer-desk/node_modules/.bin/autobyteus-app || step "relink bins after the devkit build" 'pnpm install --frozen-lockfile --offline'
for app in brief-studio socratic-math-teacher computer-desk; do
  step "$app build" "pnpm -C applications/$app build"
  step "$app validate" "pnpm -C applications/$app validate"
done
fi
if [ "$3" != builtin ]; then
L=/private/tmp/api789/lr-fresh
git clone -q --no-local "$LRW" "$L" && cd "$L" && git checkout -q "$LRC" || exit 1
echo "[api-16] Lead Radar $L commit $(git rev-parse --short HEAD); tree before: $(ls -a | tr '\n' ' ')"
mkdir .local-sdk && cp /private/tmp/api789/sdk/packed/*.tgz .local-sdk/ && ls .local-sdk
step "npm ci --include=dev" 'npm ci --include=dev'
step "npm run typecheck" 'npm run typecheck'
step "npm test" 'npm test'
step "npm run build" 'npm run build'
step "npm run validate -- --target package" 'npm run validate -- --target package'
step "npm run package:release" 'COPYFILE_DISABLE=1 npm run package:release'
step "scripts/check_secrets.sh" 'scripts/check_secrets.sh'
ls -la release 2>/dev/null | awk 'NR>1{print "[api-16] release", $5, $NF}'
step "sha256 + actual tar entries (FU-005)" 'cd release && sha256sum -c *.sha256 && python3 -c "import glob,tarfile; names=tarfile.open(glob.glob(\"*.tar.gz\")[0]).getnames();print(names);assert not any(\"/._\" in n for n in names)"'
fi
echo "[api-16] exit 0 $(date)"
