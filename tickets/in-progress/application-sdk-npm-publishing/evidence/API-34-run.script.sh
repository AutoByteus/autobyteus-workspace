#!/usr/bin/env bash
S=/root/.autobyteus-e2e/ab45-api4; export PATH=/root/.autobyteus-e2e/bin:$PATH; unset NODE_ENV
node $S/scripts/scoped-registry.mjs $S/tarballs 18874 > $S/logs/api34-registry.log 2>&1 &
REG=$!; trap 'kill $REG 2>/dev/null' EXIT
for _ in $(seq 1 50); do curl -s -o /dev/null -m 1 http://127.0.0.1:18874/@autobyteus%2fapplication-devkit && break; sleep 0.2; done
bash $S/scripts/api15-16-lifecycle-beta8.sh
