#!/usr/bin/env bash
# Usage: imp-unit-suite.sh NAME   (needs D and the scratch lib). Runs the server unit suite in the private namespace;
# the per-case result goes to $D/NAME.json (vitest json reporter), the console output to $D/NAME.log.
set -u
source "$D/lib"
cd "$W"
NAME=$1
run "$NAME" iso pnpm -C autobyteus-server-ts test:unit -- --reporter=default --reporter=json --outputFile.json="$D/$NAME.json"
touch "$D/$NAME.done"
