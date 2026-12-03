# API/E2E Execution Coverage Report — agy-lost-conversation-718

## Round

- Investigation: `api-e2e-coverage-investigation.md`; revision record: `api-e2e-revision-record.md` (`API-REV-001`); progress log: `api-e2e-test-progress.md`.
- Round 1; trigger IR-001 (direct route, Small/Low; a product fix, red first). Base: 706's held branch `156d677c8e`. Base merged since the prior round: `No`.
- Evidence: `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-lost-conversation-718/tickets/in-progress/agy-lost-conversation-718/evidence/` (`API-*.log`, `API-*-receipts/`, `API-summary.log`).
- The beta.8 smoke window ended before my runs (relayed from the Solution Designer). The merge freeze still holds: nothing is pushed.

## Routing Classification

- `Small` / `Low`, `Direct Low-Risk`. Output: `Delivery`. Test-code review: `Not Required — direct low-risk route`.

## Tested Builds And Environments

| Env ID | Commit | Platform | Runtime | Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `a8deb3315d` (code `9402a94e93`; `dist` built 07:28 from it, holding `AgyStartupRefusedError`) | macOS Darwin 25.5.0, node 22.21.1, agy 1.5.22 | unit; built server with the scripted AGY (`agy-failure-cli.mjs`, its `gone:<id>` = the measured 1.5.22 answer); real agy on `gemini-4-hydrogen-medium` (host login) | `env -i PATH HOME USER LOGNAME TMPDIR AUTOBYTEUS_TEST_VAULT=…` + gates; scripted run with a throwaway HOME; each run refused above load 40 (loads 33.4–41.4; LC-04 was refused once, then started at 37.46) |

## Cases

| Case ID | Criteria | Command | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, AC-002, AC-003, AC-009 | `vitest run tests/unit/agent-execution/backends/antigravity/agy-stream-process.test.ts …/agy-agent-run-backend-factory.test.ts` | Pass | `API-01-unit.log` | `Tests  56 passed (56)` | the files that hold the red-first cases |
| API-02 | AC-004, AC-005 | `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<fixture> vitest run tests/e2e/runtime/lost-session-renewal-built-server.e2e.test.ts` (built server) | Pass | `API-02-scripted-LS.log`, `-receipts/` | `Tests  5 passed (5)`: LS-01, LS-02, LS-03 (the 1.5.14 shape, unchanged) and LS-04, LS-05 (1.5.22 refusal, standalone and Team member) | the suite asserts the 599 marker text, one marker, the hand-over notice first, and a restart resume |
| API-03 | AC-006 | `AGY_LIVE=1 vitest run tests/unit/agent-execution/backends/antigravity/agy-restore-live.test.ts` | Pass | `API-03-restore-live.log`, `-receipts/factory-restore-live.json` | `Tests  1 passed (1)`; the last step (the unknown ID) now gets the missing-session error | the step that was 706's API-04 red (`AGY_STREAM_BEFORE_INIT`) is green |
| API-04 | AC-007 | `RUN_AGY_E2E=1 vitest run tests/e2e/runtime/lost-session-renewal-live.e2e.test.ts -t LC-04` (built server, real agy) | Pass | `API-04-LC-04.log` | `✓ LC-04: a conversation agy no longer has continues in a new conversation with the line and the notice` | the suite's own receipt variable (`LOST_SESSION_LIVE_E2E_EVIDENCE_DIR`) was not set; its assertions name each fact |
| API-R1 | AC-001..005 red on the base, AC-009, AC-008 drift probes | IMP-01..03 (red first), IMP-05 typecheck, IMP-07 unit 417, IMP-09 probes | Reused | (handoff) | (handoff) | the code is unchanged since `9402a94e93` |
| API-05 | AC-008 | review | Pass | handoff "What The Person Sees", "Other CLI Drift", "Release-Note Line" | before: `ACTIVATION_FAILED` / `AGY_STREAM_BEFORE_INIT` and status `error`; after: the 599 line and an answer; the drift probes show only pre-init `result` refusals | — |

Review notes:
- The fix is narrow. Only a pre-init `result` becomes `AgyStartupRefusedError`. Only the exact reason for the restored ID maps to `SavedRuntimeSessionMissingError`. The 1.5.14 branch is unchanged, and LS-03 keeps the conflict a failure (REQ-004).
- The fixture copies the measured 1.5.22 answer byte for byte (`evidence/IMP-agy-unknown-conversation-probe-706.txt`).

## Acceptance-Criteria Proof

| Criterion | Critical | Proven By | Result |
| --- | --- | --- | --- |
| AC-001, AC-002, AC-003 | Yes | API-01; red on the base IMP-01 | Proven |
| AC-004 | Yes | API-02 (LS-04, LS-05); red on the base IMP-03 | Proven |
| AC-005 | Yes | API-02 (LS-01..03) | Proven |
| AC-006 | Yes | API-03 (+ IMP-10) | Proven |
| AC-007 | Yes | API-04 (+ IMP-11) | Proven |
| AC-008 | Yes | API-05 | Proven |
| AC-009 | Yes | API-01, IMP-05, IMP-07 | Proven |

## Validation Confidence Scorecard (Mandatory)

| Category | Final |
| --- | --- |
| requirement and AC proof | 96% |
| changed-boundary directness | 96% |
| integration realism | 95% (the scripted 1.5.22 shape copies the measured CLI output; live on the real CLI) |
| environment fidelity | 95% |
| failure and recovery | 95% (REQ-004 negative LS-03; the restart resume) |
| user surface | N/A (the chat line is asserted in the stored records; no UI change) |
| durable regression quality | 95% |

- Overall: **95.3%**. No category is below 90%, and every critical criterion is proven directly.

## Broader Validation Decision

- `Not Required`: the built server and the real CLI were exercised at the changed boundary.

## Durable Coverage Changed In The Codebase

- None by API/E2E.

## Temporary Methods And Cleanup

- Runner scripts and the throwaway HOMEs were removed. The live runs added about three conversations to the user's agy history (the requirements allow it); the user's agy folder was not touched.

## Latest Authoritative Result

- Result: `Pass`. Next recipient: `/delivery_engineer`.
- Notes: the branch sits on 706's held branch, so it merges after 706. Merge freeze: push nothing until the Solution Designer relays that the release is done. Release only on the founder's word.
