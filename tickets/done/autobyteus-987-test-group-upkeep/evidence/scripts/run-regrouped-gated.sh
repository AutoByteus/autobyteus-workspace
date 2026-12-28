out=$1; wt=$2; cd $wt; f() { git ls-files | grep "/$1.test.ts" ; }
step() { local n=$1; shift; h=$(cd "$(mktemp -d)" && pwd -P); env -i PATH="$PATH" HOME="$h" USER=$USER TMPDIR=$TMPDIR "$@" --reporter=default --reporter=json --outputFile.json=$out/$n.json > $out/$n.log 2>&1; echo "$n $?"; rm -rf "$h"; }
x=$(f message-references-every-view.e2e); step mrv RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$wt/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs pnpm -C autobyteus-server-ts exec vitest run ${x#*/} --no-watch
x=$(f github-private-repository-built-server.e2e); step gh RUN_GITHUB_PRIVATE_REPOSITORY_E2E=1 pnpm -C autobyteus-server-ts exec vitest run ${x#*/} -t emulated --no-watch
x=$(f private-network-one-click-pair.integration); step pn RUN_PRIVATE_NETWORK_E2E=1 pnpm -C autobyteus-web test:nuxt ${x#*/} --run
