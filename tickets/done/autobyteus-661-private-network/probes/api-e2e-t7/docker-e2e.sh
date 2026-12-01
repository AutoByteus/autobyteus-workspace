#!/bin/bash
# API/E2E (autobyteus-661 T-7): the Docker e2e suites that create a node's owner credential through `access-code`,
# with this branch's server package (025024419c, linux/arm64) mounted over the released image / in a test image.
set -u
T=/tmp/661-api/t7; C=$T/clone; PKG=$T/img/server-package; OUT=$T/docker-e2e; mkdir -p $OUT
H() { cd "$(mktemp -d)" && pwd -P; }
run() { local name=$1; shift; echo "## $name $(date +%T)"; ( cd $C && env -i PATH="$PATH" HOME="$(H)" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" "$@" ) > $OUT/$name.log 2>&1; echo "$name exit $? $(date +%T)"; sed -i '' 's/\x1b\[[0-9;]*m//g' $OUT/$name.log; grep -E "Tests  |Test Files  |✓|×" $OUT/$name.log | head -20; }
V="pnpm -C autobyteus-server-ts exec vitest run --no-watch"
run running-runs RUN_RUNNING_RUNS_DOCKER_E2E=1 RUNNING_RUNS_DOCKER_SERVER_PACKAGE=$PKG RUNNING_RUNS_DOCKER_E2E_EVIDENCE_DIR=$OUT/running-runs-evidence $V tests/e2e/restart-resume/running-runs-docker-node.e2e.test.ts
run github-private AUTOBYTEUS_TEST_VAULT=$HOME/.autobyteus-test/vault RUN_GITHUB_PRIVATE_REPOSITORY_DOCKER_E2E=1 GITHUB_PRIVATE_DOCKER_SERVER_PACKAGE=$PKG $V tests/e2e/integrations/github-private-repository-docker-node.e2e.test.ts
run sandbox-live AUTOBYTEUS_TEST_VAULT=$HOME/.autobyteus-test/vault RUN_SANDBOX_LIVE_E2E=1 SANDBOX_LIVE_E2E_IMAGE=abx661-t7:local SANDBOX_LIVE_E2E_EVIDENCE_DIR=$OUT/sandbox-live-evidence $V tests/e2e/sandboxes/sandbox-live.e2e.test.ts
echo "## after: sandbox containers left: $(docker ps -aq --filter label=autobyteus.sandbox | wc -l | tr -d ' ')"
docker ps -a --format '{{.Names}} {{.ID}} {{.Status}}' | grep -E '^autobyteus-server-[0-2] '
