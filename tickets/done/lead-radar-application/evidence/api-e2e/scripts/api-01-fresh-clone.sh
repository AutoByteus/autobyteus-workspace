#!/usr/bin/env bash
# API-01: the application's CI job (.github/workflows/check.yml) from a fresh clone of the pushed branch.
# Steps in the workflow's order: npm ci --include=dev, typecheck, test, build, validate --target package, package:release, gate.
set -u
ROOT=${1:?root folder}
COMMIT=${2:?commit}
export PATH=/root/.local/bin:$PATH
rm -rf "$ROOT"; mkdir -p "$ROOT"
echo "== STEP clone"; date -u +%FT%TZ; node -v; npm -v; echo "NODE_ENV=${NODE_ENV:-<unset>}"
git clone --quiet https://github.com/AutoByteus/autobyteus-lead-radar.git "$ROOT/repo" || exit 11
cd "$ROOT/repo" || exit 12
git checkout --quiet "$COMMIT" || exit 13
echo "HEAD $(git rev-parse HEAD)"
for step in "npm ci --include=dev" "npm run typecheck" "npm test" "npm run build" "npm run validate -- --target package" "npm run package:release" "scripts/check_secrets.sh" "(cd release && sha256sum -c lead-radar-1.0.0.tar.gz.sha256)" "tar -tzf release/lead-radar-1.0.0.tar.gz" ; do
  echo "== STEP $step"
  bash -c "$step"; rc=$?
  echo "== EXIT $rc ($step)"
  if [ $rc -ne 0 ]; then echo "STEP FAILED: $step"; exit $rc; fi
done
echo "== STEP gitleaks (history)"
gitleaks detect --source . --no-banner --redact 2>&1 | tail -5; echo "== EXIT ${PIPESTATUS[0]} (gitleaks)"
echo FRESH_CLONE_DONE
