#!/bin/bash
# The scripted AGY CLI, ending 1.5 s after it is asked to, as a real CLI on a busy computer does. For ANTIGRAVITY_CLI_COMMAND.
export AGY_FAKE_SIGTERM_EXIT_DELAY_MS=1500
exec node "$(cd "$(dirname "$0")/../../../.." && pwd -P)/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs" "$@"
