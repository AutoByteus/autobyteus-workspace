set -e
R=/private/tmp/a801
cd /private/tmp/a801w
uptime | tee -a $R/ev/agent-load.txt
env -i HOME=$R/home USER="$USER" LOGNAME="$LOGNAME" PATH="$PATH" TMPDIR=$R/tmp AUTOBYTEUS_TEST_VAULT="$HOME/.autobyteus-test/vault" RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=$R/pkg pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/probe801.e2e.test.ts --no-watch --maxWorkers=1 --reporter=verbose >$R/logs/agent.log 2>&1
