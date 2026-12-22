#!/usr/bin/env bash
# bash run.sh <copy root> <server test files...>: clean home, stand-in programs only
set -eu; root=$1; shift
h=$(cd "$(mktemp -d)" && pwd -P); mkdir "$h/bin"; trap 'rm -rf "$h"' EXIT
for c in claude agy grok codex dsh; do ln -s /usr/bin/false "$h/bin/$c"; done
cd "$root/autobyteus-server-ts"
env -i HOME="$h" TMPDIR="$h" PATH="$h/bin:$PATH" NODE_ENV=test CI=true node_modules/.bin/vitest run --no-watch --reporter=verbose "$@" 2>&1
