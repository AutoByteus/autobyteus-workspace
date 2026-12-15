# Architecture Design Complete · autobyteus-108 (Task 98 Round 13) · agent-runtime-node-installs-tests

2026-12-15 UTC · SR-002 · task_size **Small**, architectural_risk **Low**.

## Request and approval
- Standing user rule "urgent first": 14 of 26 cases of `agent-runtime-node-installs.test.ts` red on the base in the build container (Round 12 FU-001). Project Task Manager created **autobyteus-108** (part of 98, IN_PROGRESS); done-when and constraints adopted verbatim (investigation-notes "Initial Request"). The user was told and may say no.
- Requirements SR-001 approved by the Solution Designer within that rule.
- **Standing user rules:** architecture review before implementation and an independent code review before merge (DEC-004); finalize without asking once reviews and validation pass, no release (DEC-005). Task 108 adds: re-fetch before the merge; tell the Project Task Manager the merge commit (autobyteus-16 is updated).

## Workspace
- Worktree /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests, branch codex/agent-runtime-node-installs-tests, base origin/personal e6a31694c938ad2eb11b6416fc85313342c0f71c.
- Ticket folder /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests.

## Scope
- Cause: the harness (`tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts:78`) searches `[imageBin, "/usr/bin", "/bin"]` for image copies; this machine (an AutoByteus image) has real codex, claude and grok there, so the store records copies the cases never made.
- Change: the harness's `startPath` becomes `[imageBin, systemBin]`, `systemBin` an empty test-owned folder standing in for the system folders. No src change; no case changes.
- Feasibility (evidence/SD-01): base 14 failed | 12 passed; with the change 26/26; `node-installs-files.test.ts` 12/12 both ways.
- The real lookup keeps its tests: `findCommandOnPath` cases in node-installs-files.test.ts (~85–96), the gated container e2e, the policy test's PATH order.

## Expected output
- Architecture Reviewer: independent review of design-spec.md (DEC-002 fix point, DEC-003 coverage of the real case).
- Then, on pass: implementation with proofs AC-001–004, independent code review, API/E2E validation, delivery. Finalize per DEC-005. No release, publish, version or tag; no user nodes or real data.

## Package
- /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/solution-handoff.md
- /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/requirements-doc.md
- /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/investigation-notes.md
- /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/design-spec.md
- /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/solution-revision-record.md
- /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/evidence/SD-01-harness-path-feasibility.log

## Route
get_handoff_rules: Architecture Design Complete, Small / Low matches the direct rule (→ /implementation_engineer). The user explicitly requires the Architecture Reviewer before implementation, so the package goes to /architecture_reviewer now, and implementation starts from its pass handoff.
