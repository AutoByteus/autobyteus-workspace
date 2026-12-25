#!/bin/bash
# API-13: the server typecheck and the `others` test-catalog group, by layer, on the fresh clone.
W="$1"; cd "$W/fresh" || exit 1
one() { local name="$1"; shift; echo "\$ $*" > "$W/others/$name.log"; "$@" >> "$W/others/$name.log" 2>&1; local rc=$?; echo "-> exit $rc" >> "$W/others/$name.log"; echo "$name exit=$rc ($(date '+%H:%M:%S'))"; }
one 1-server-typecheck pnpm -C autobyteus-server-ts typecheck
one 2-scripts-node bash -c 'node --test scripts/module-cycles/*.test.mjs scripts/test-catalog/*.test.mjs'
one 3-ts-package pnpm -C autobyteus-ts exec vitest run tests/unit/others --maxWorkers=2
one 4-server pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others tests/unit/e2e-helpers tests/unit/secret-management/others tests/unit/setup tests/unit/test-setup tests/integration/others --no-watch --maxWorkers=2
one 5-web pnpm -C autobyteus-web test:nuxt scripts/__tests__/others tests/integration/others --run --maxWorkers=2
one 6-conversation-order pnpm test:conversation-order
one 7-native-input-history pnpm test:native-input-history
