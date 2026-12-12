#!/bin/bash
# DELEGATION | 38db0eeebc | macOS ARM64 2026-12-12 | bash DELEGATION.sh; command and environment in DELEGATION.log
# API-REV-005. Source trace only; runtime evidence is in CMP/DSK and IMP-69.
set -eu
test "$(git rev-parse --short=10 HEAD)" = 0dda869e97
cd autobyteus-server-ts
echo '1. Changes in computer runtime, E2Es, and remote collaboration since beta.7 validation'
git diff --stat c69052d922 38db0eeebc -- src/computers tests/e2e/computers src/remote-collaboration
echo '2. Test arguments at beta.8 integration'
for f in tests/e2e/computers/{computer-live,computer-desktop-live}.e2e.test.ts; do
  echo "$f"
  rg -n -A3 'const delegated = await callTool\(.*"delegate_task"' "$f"
  rg -n 'defaultLaunchConfig: \{|packageDir = writePackage' "$f"
done
echo '3. Server input and dispatch'
rg -n 'hasOwn.*runtime_model|if .*node.*refused|subject: "new_copy", input:' src/agent-tools/task-delegation/task-delegation-tool-input-parsers.ts
rg -n 'spawn.node|toNewRun|runtimeChoice' src/agent-tools/task-delegation/task-delegation-tool-service.ts
echo '4. Remote acceptance and resolver'
git diff -U1 c69052d922 38db0eeebc -- src/remote-collaboration/inbound/remote-delegation-receiver.ts
rg -n 'source.kind === "agent"|starter.startAgent' src/remote-collaboration/inbound/remote-delegation-receiver.ts
rg -n 'launches.resolve\(' src/agent-collaboration/collaborators/collaborator-admission.ts
rg -n 'const routing = choice|choiceCheck.check|launches: new Map|planSlot\(verdictOf\(plan\)' src/agent-collaboration/collaborators/collaborator-launch-resolver.ts
echo '5. Impact suites included in IMP-69 (see source command and totals in that log)'
for f in tests/unit/agent-tools/task-delegation/task-delegation-work-source.test.ts tests/unit/remote-collaboration/{remote-delegation-receiver,standalone-remote-delegation}.test.ts tests/unit/agent-collaboration/collaborators/collaborator-launch-resolver-defaults-only.test.ts; do
  echo "$f"
  rg -n 'it\(.+(trimmed node|refuses on a peer|prepares a run of the Agent|A delegates to B|files go with the delegation|runs an Agent on its own default)' "$f"
done
