#!/usr/bin/env bash
# Usage: imp-unit-suite.sh NAME   (needs D, W and the scratch lib). Runs the server unit suite in the private namespace;
# the console output goes to $D/NAME.log (the json reporter option has no effect through `pnpm test:unit --`: Round 12).
set -u
source "$D/lib"
cd "$W"
NAME=$1
run "$NAME" iso pnpm -C autobyteus-server-ts test:unit
touch "$D/$NAME.done"
