#!/bin/bash
# The scripted Antigravity CLI used by API-03 (and offered to the isolated instance): the repository fixture run as `agy`.
export FAKE_RUNTIME_STATE_DIR=/private/tmp/ab810-api/fake-state   # holds agy-account = signedIn
exec node /private/tmp/ab810-api/fakelink/agy "$@"   # fakelink/agy -> autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs
