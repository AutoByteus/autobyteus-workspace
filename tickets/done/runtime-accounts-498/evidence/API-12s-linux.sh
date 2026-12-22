#!/usr/bin/env bash
# API-12s: the account suites on Linux (container, glibc), on a clean copy of the commit. From the repository root:
#   bash tickets/in-progress/runtime-accounts-498/evidence/API-12s-linux.sh [commit]
# Install and build have the network; the suites run with --network none, so only loopback exists. Stand-in vendor programs,
# synthetic sign-ins. Its own volume and containers only, removed at the end (KEEP=1 keeps the volume for another run).
set -eu
commit=$(git rev-parse --short "${1:-HEAD}")
image=autobyteus/autobyteus-server:beta # for its Node 22, Python and compiler; the product code comes from the commit
volume=api498-linux
trap 'test "${KEEP:-}" = 1 || docker volume rm -f $volume >/dev/null' EXIT
echo "API-12s | $(date) | $commit | $(docker image inspect $image --format '{{.Id}} {{.Architecture}}')"
if ! docker volume inspect $volume >/dev/null 2>&1; then
  docker volume create $volume >/dev/null
  git archive "$commit" -- . ':!tickets' | docker run -i --rm --network none -v $volume:/w --entrypoint sh $image -c 'mkdir /w/repo && tar -x -C /w/repo'
  docker run --rm --init -v $volume:/w --entrypoint sh $image -ec '
    export NODE_ENV= HOME=/w/home CI=true npm_config_prefix=/w/npm PATH=/w/npm/bin:$PATH
    mkdir -p $HOME; npm install -g pnpm@10.28.2 >/dev/null; cd /w/repo
    pnpm install --frozen-lockfile --filter "autobyteus-server-ts..." 2>&1 | tail -3
    pnpm -C autobyteus-server-ts build 2>&1 | tail -3'
fi
docker run --rm --init --network none -v $volume:/w --entrypoint sh $image -ec '
  node -e "require(\"net\").connect(443,\"192.0.2.1\").on(\"connect\",()=>process.exit(3)).on(\"error\",e=>console.log(\"outside address:\",e.code))"
  echo "$(uname -sm) node $(node -v) $(. /etc/os-release; echo $PRETTY_NAME)"
  h=$(mktemp -d); mkdir $h/bin; for c in claude agy grok codex dsh; do ln -s /bin/false $h/bin/$c; done
  cd /w/repo/autobyteus-server-ts; r=tests/e2e/runtime/runtime-management
  env -i HOME=$h TMPDIR=$h PATH=$h/bin:/usr/local/bin:/usr/bin:/bin NODE_ENV=test CI=true LANG=en_US.UTF-8 node_modules/.bin/vitest run --no-watch --reporter=verbose \
    $r/runtime-account-first-sign-in.e2e.test.ts $r/runtime-account-switch-every-runtime.e2e.test.ts $r/runtime-account-switch-org-units.e2e.test.ts \
    $r/runtime-account-switch-agents.e2e.test.ts $r/runtime-accounts-graphql.e2e.test.ts $r/runtime-account-switch-restart-built-server.e2e.test.ts'
