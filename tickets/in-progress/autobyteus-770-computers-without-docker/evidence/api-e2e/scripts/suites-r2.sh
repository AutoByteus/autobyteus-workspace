#!/bin/bash
# Round 2: the 739/752 suites on the shared test engine, one after another.
EV=/private/tmp/ab770w/tickets/in-progress/autobyteus-770-computers-without-docker/evidence/api-e2e
S=$EV/scripts/suite.sh
run() { N=$1; shift; "$S" "$N" "$@"; echo "$N: $(grep -E 'Tests ' "$EV/$N/run.log" | tail -1) $(tail -1 "$EV/$N/run.log")"; }
run PLC-r2 tests/e2e/computers/plain-computer-live.e2e.test.ts
run RDC-r2 tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts
run CFA-r2 tests/e2e/applications/application-computers-live.e2e.test.ts
run CMP-r2 tests/e2e/computers/computer-live.e2e.test.ts AUTOBYTEUS_TEST_VAULT=/Users/normy/.autobyteus-test/vault COMPUTER_LIVE_E2E_IMAGE=ab770/autobyteus-server:t1
