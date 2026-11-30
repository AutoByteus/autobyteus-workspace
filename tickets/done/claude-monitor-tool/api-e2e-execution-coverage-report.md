# API/E2E Execution Coverage Report — autobyteus-622 (`claude-monitor-tool`)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`; revision record `api-e2e-revision-record.md` (API-REV-001); progress `api-e2e-test-progress.md`.
- Trigger: IR-001, direct route (Small / Low). Tested at `395fb1d2fa` (code `fdcb4ab620`). First round.
- Evidence: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-monitor-tool/tickets/in-progress/claude-monitor-tool/evidence/api-e2e/` (the implementer's in `evidence/impl/`).
- Stale tests: none.
- Environment: macOS, the machine's signed-in Claude CLI (`path-claude`) and the SDK-bundled CLI, haiku. Load was 210–290 during the runs.

## Routing Classification

- Task size: `Small`. Architectural risk: `Low`. Input route: `Direct`.
- Test-code review: `Not Required — direct low-risk route`.

## Cases

| Case | Criteria | Surface | Command | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- | --- |
| V-01 | AC-001, AC-006 | Claude unit tests; server typecheck | `vitest run tests/unit/agent-execution/backends/claude tests/unit/runtime-management/claude`; `pnpm -C autobyteus-server-ts typecheck` | Pass | `unit-and-typecheck.txt` | `37 passed`, `378 passed`; `972 in 299 files (baseline 972 in 299 files)`, `PASS` |
| V-02 | AC-002, AC-003, AC-004 (count), REQ-001..004 | live: real CLI → session → registry → AgentRun → agent WebSocket | `env -i … RUN_CLAUDE_E2E=1 … claude-monitor-tool.e2e.test.ts` (MON-01, MON-02 × 2 CLIs) | Pass | `live-monitor/MON-01-*.json`, `MON-02-*.json`, `vitest-results.log` | Monitor and TaskStop offered. MON-01: task `running` with the script as command, then `completed`; counts `0 … 1 … 0`; 4 CLI-started turn notices, 5 turns, the replies show the ticks, no tool failure, no "No such tool available". MON-02: `running` → `stopped` after TaskStop |
| V-03 | AC-002 alternate (auto-execute off), REQ-005 | live, `autoExecuteTools: false` | MON-03 × 2 CLIs | Pass | `live-monitor/MON-03-*.json`, `MON-03-*-approvals.json`, `MON-03-approval-probes.txt` | `TOOL_APPROVAL_REQUESTED` for Monitor; no task and no output file before the approval; after `TOOL_APPROVED` the monitor runs; TaskStop then stops it (`stopped`) |
| V-04 | before | MON-01 with Monitor and TaskStop removed from the list (temporary, restored) | `-t "MON-01.*path-claude"` | Pass (fails as required) | `before-mutation.txt` | `Monitor is not among this Claude session's tools (Bash, Edit, …)` |
| V-05 | AC-006, preserved | live `claude-agent-background-task.e2e.test.ts` (uses the harness I extended; its default unchanged) | vitest | Pass | `background-task-regression.txt` | `Tests  12 passed (12)` |
| V-06 | web view; a Team or Org member | analysis | — | Not run (reasoned) | — | A monitor reaches the app as a `shell` background task (DEC-002) through the same frames as a background Bash, including the later frame that adds its command (handled as for UNK-001). Its event turns use the existing "Claude started a turn on its own." notice. No new frame, kind or UI path. The tool list comes from one options builder, `claude-sdk-client.ts` L349, for every Claude session, Team and Org members included |

### What MON-03 found about approval (Notes)

- The Claude CLI applies its own permission rules before it asks AutoByteus (`canUseTool`). Commands made only of read-only programs, such as `sleep` and `echo`, run without asking, for Bash and Monitor alike: a Bash `echo` and a monitor on `sleep 60; echo …` ran with auto-execute off. Commands that write ask for both: a Bash `touch` and a monitor writing a file each raised `TOOL_APPROVAL_REQUESTED`, and nothing ran before approval.
- So Monitor goes through exactly Bash's approval path, which is REQ-005's requirement. That read-only commands skip it is the CLI's existing behavior for Bash, not this change's.
- The CLI never asks permission for TaskStop, as for `Read`, `Glob` and `Grep`. It stopped the task without an approval request. AutoByteus adds no bypass. REQ-005's wording, "Monitor and TaskStop calls go through the same approval as Bash", holds in the sense that they go through the same path; the CLI asks only for Monitor. The implementation handoff's sentence "Monitor and TaskStop reach `canUseTool`" is true only for Monitor.

## Acceptance-Criteria Proof

| AC | Critical | Proven By | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | V-01, V-02 (offered tools from the CLI's init frame), V-04 | Proven | — |
| AC-002 | Yes | V-02 (MON-01), V-03 (auto-execute off) | Proven | — |
| AC-003 | No | V-02 (MON-02), V-03 | Proven | — |
| AC-004 | No | V-01 (registry end `stopped`/`run_ended`), V-02 (running count) | Proven | — |
| AC-005 | No | `agent_execution.md` read | Proven | — |
| AC-006 | No | V-01, V-05 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Category | Final | Supports | Residual |
| --- | --- | --- | --- |
| Requirement and AC proof | 96% | every AC live on both CLIs, with a "before" | — |
| Changed-boundary directness | 97% | the real CLI's offered tools and its frames | — |
| Integration realism | 95% | real model and CLI | haiku only |
| Environment fidelity | 93% | macOS, two CLIs | Monitor depends on Anthropic's account flag (RSK-001); a case fails, with that reason, where it is off |
| Durable regression coverage | 96% | MON-01..03 | gated live suite |
| User surface | 90% | stream frames and existing render paths | no desktop run (V-06) |

- Overall: 95%. Every critical AC is directly proven, and no category is below 90%.

## Broader Validation Decision (Mandatory)

- `Not Required` beyond the live suites. The change is a server-side tool list. Every client-visible effect reaches the app through frames and kinds the app already renders for background Bash. The live suites read those frames from the real CLI.

## Durable Coverage Changed In The Codebase

| Path | Change |
| --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/claude-monitor-tool.e2e.test.ts` | MON-03 added (auto-execute off: Monitor asks for approval; TaskStop then stops it) |
| `autobyteus-server-ts/tests/e2e/helpers/claude-live-agent-harness.ts` | optional `autoExecuteTools`, default `true` (unchanged for every other suite) |

## Temporary Methods And Cleanup

- The diagnostic and control cases: removed.
- The enabled-list mutation: restored; `git diff` of the source is clean.
- Monitor processes: killed by the cases' cleanup.

## Latest Authoritative Result

- Result: `Pass`.
- Criteria not proven, user-only, or accepted as unverified risk: `None`.
- Evidence decisions requested: `None`.
- Next recipient: delivery engineer.
- Notes:
  - FU-001 (the implementer's, urgent) is seen again in my final MON-01 run: the session offered `mcp__claude_ai_Claude_Docs__*`, delete included. It did not in the "before" run, so it is intermittent. `live-monitor/MON-01-path-claude.json` `offeredTools`.
  - The approval findings above are for the docs and REQ-005's reader. They are not a failure.
