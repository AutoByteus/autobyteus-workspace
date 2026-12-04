#!/bin/bash
set -uo pipefail
# The scripted (no provider) suites that open a Team or Org socket and read conversation frames, outside 688's list:
# each alone, its documented gate, env -i, a scratch HOME. Grok never runs (scripted fakes only).
C=/tmp/730-api/clone/autobyteus-server-ts; L=/tmp/730-api/logs/suspects; mkdir -p "$L"
FIX="$C/tests/fixtures/agy-failure-cli.mjs"
run() { local name=$1; shift; local file=$1; shift
  ( cd "$C"; env -i PATH="$PATH" TMPDIR="$(cd "$TMPDIR" && pwd -P)/" HOME="$(cd "$(mktemp -d)" && pwd -P)" LANG=en_US.UTF-8 "$@" \
    node_modules/.bin/vitest run --no-watch --maxWorkers=1 "$file" > "$L/$name.log" 2>&1; echo "exit $?" >> "$L/$name.log" )
  sed -i '' 's/\x1b\[[0-9;]*m//g' "$L/$name.log"
  echo "$name: $(grep -a -E '^ *Tests  ' "$L/$name.log" | tr -s ' ') $(tail -1 "$L/$name.log")"; }
A="RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$FIX"
run agy-interrupt-resend tests/e2e/runtime/agy-interrupt-resend-transport.e2e.test.ts $A
run agy-native-image tests/e2e/runtime/agy-native-image-multi-artifact-preview.e2e.test.ts $A
run agy-switch-back-built tests/e2e/runtime/agy-switch-back-built-server.e2e.test.ts $A
run delegated-run-own-attachment tests/e2e/app-data-migrations/delegated-run-own-attachment-links-startup.e2e.test.ts $A
run lost-session-renewal-built tests/e2e/runtime/lost-session-renewal-built-server.e2e.test.ts $A
run on-demand-stored-models tests/e2e/llm-management/on-demand-stored-models-startup.e2e.test.ts $A
run runtime-switch-members-extended tests/e2e/runtime/runtime-switch-members-extended-built-server.e2e.test.ts $A
run stopped-run-edit-root tests/e2e/runtime/stopped-run-edit-root-built-server.e2e.test.ts $A
run running-runs-built tests/e2e/restart-resume/running-runs-built-server.e2e.test.ts RUN_RUNNING_RUNS_E2E=1
run read-file-large-built tests/e2e/tools/read-file-large-built-server.e2e.test.ts RUN_READ_FILE_E2E=1
run background-task-status-scripted tests/e2e/runtime/background-task-status-count.e2e.test.ts RUN_BACKGROUND_TASK_STATUS_E2E=1 ANTIGRAVITY_CLI_COMMAND=$FIX AGY_FAKE_CASE=linked_skills
echo done
