#!/bin/bash
# Shared test engine for the 739/752 suites (DEC-012): the real package, plain node, test-owned folders only.
cd /private/tmp/ab770w
exec env -i PATH="$PATH" HOME=/private/tmp/ab770t/home-engine TMPDIR=/private/tmp/ab770t \
  AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=/private/tmp/ab770d \
  node autobyteus-server-ts/tests/e2e/computers/helpers/test-engine-host.mjs \
    --package /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-api-e2e-extensions/computer-engine \
    --dir /private/tmp/ab770e/data --short-dir /private/tmp/ab770e/vm \
    --share-ro /Users --share-ro /Volumes --share-ro /private \
    --share-rw /private/tmp/ab770w/autobyteus-server-ts/tests/.tmp --share-rw /private/tmp/ab770t "$@"
