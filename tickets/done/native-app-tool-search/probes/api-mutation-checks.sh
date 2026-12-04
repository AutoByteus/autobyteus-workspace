#!/bin/bash
# Negative controls for API-10 (native-application-tool-search.e2e.test.ts) on the BUILT output of this worktree.
# Each mutation edits one line of one file under dist/, runs the E2E, and restores the file from a backup (cmp proves it).
# Usage: probes/api-mutation-checks.sh <worktree> <output log>      (a mutation the test does not catch is printed as NOT CAUGHT)
set -u
WT=${1:?worktree}; OUT=${2:?log}
TS="$WT/autobyteus-ts/dist"; SRV="$WT/autobyteus-server-ts/dist"
PHASE="$TS/agent/loop/tool-phase.js"
APPT="$SRV/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.js"
SEARCH="$TS/agent/tool-search/agent-tool-search.js"
BK=$(mktemp -d /tmp/a54-mut-XXXXXX)
CUR_FILE=""; CUR_BK=""
# an interrupted run must not leave a mutated dist behind
trap '[ -n "$CUR_FILE" ] && cp "$CUR_BK" "$CUR_FILE"' EXIT
env_run() { env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR=/tmp NO_COLOR=1 RUN_NATIVE_APP_TOOL_SEARCH_E2E=1 \
  pnpm -C "$WT/autobyteus-server-ts" exec vitest run tests/e2e/applications/native-application-tool-search.e2e.test.ts --no-watch 2>&1; }
mutate() { # id file python-replace-old python-replace-new
  local id=$1 file=$2 old=$3 new=$4
  cp "$file" "$BK/$(basename "$file").$id"; CUR_FILE=$file; CUR_BK="$BK/$(basename "$file").$id"
  python3 -I - "$file" "$old" "$new" <<'PY'
import sys
p, old, new = sys.argv[1:4]
s = open(p).read()
assert s.count(old) == 1, f"pattern found {s.count(old)} times in {p}"
open(p, 'w').write(s.replace(old, new))
PY
  echo "=== $id: mutated ${file#$WT/}  ($old  ->  $new)"
  local result; result=$(env_run); echo "$result" | grep -E "✓|×|✗|Tests |Test Files |FAIL |AssertionError" | head -20
  if echo "$result" | grep -q "Tests .*failed"; then echo "$id: CAUGHT"; else echo "$id: NOT CAUGHT"; fi
  cp "$BK/$(basename "$file").$id" "$file"; cmp "$BK/$(basename "$file").$id" "$file" && echo "$id: restored identical"; CUR_FILE=""
}
{
echo "== baseline (no mutation)"; env_run | grep -E "Tests |Test Files "
mutate M-A "$PHASE" "if (toolInvocation.calledThrough !== CALL_TOOL_NAME || !(error instanceof ToolArgumentsError)) {" "if (true) {"
mutate M-B "$PHASE" "if (toolInvocation.calledThrough !== CALL_TOOL_NAME || !(error instanceof ToolArgumentsError)) {" "if (!(error instanceof ToolArgumentsError)) {"
mutate M-C "$APPT" "this.definition = new ToolDefinition(" "this.definition = null; void new ToolDefinition("
mutate M-D "$APPT" 'error.code === "APPLICATION_TOOL_INVALID_INPUT"' 'error.code === "NEVER"'
mutate M-E "$SEARCH" "const definition = tools[name]?.definition ?? defaultToolRegistry.getToolDefinition(name);" "const definition = defaultToolRegistry.getToolDefinition(name);"
echo "== after restore"; env_run | grep -E "Tests |Test Files "
} > "$OUT" 2>&1
rm -rf "$BK"
