# Implementation Handoff — autobyteus-695 (`claude-self-turn-input`)

- Folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-self-turn-input/tickets/in-progress/claude-self-turn-input/`
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-self-turn-input`
- Branch: `codex/claude-self-turn-input`, base `origin/personal` @ `45d6be03be` (the design documents are at `81a6cfbd7a` / `cc7f17cfce`)
- Commits: IR-001 the fix `4ee91427f6` and the test-event fix `9974d1381a`; IR-002 (SR-003: the wait removed) `1c5bb8da07`; then the ticket documents and evidence.
- Not pushed. No release.

## Review Status

- Code review: **Pass**, CRR-002 (round 2, IR-002). CR-001 resolved, no findings. Report: `code-review-report.md`. Next: `/api_e2e_engineer` (the code reviewer delivered the handoff).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected and passed: ARCH-REV-002 at SR-002, then ARCH-REV-003 at SR-003, 10/10, no open findings; `Medium`/`High`.
- Requirements doc: `requirements-doc.md` (SR-002)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-003: Data Contract, DS-001/DS-002, Removal plan, Final File Responsibility Mapping)
- Supplemental task artifacts: `probe/claude-self-started-turn-input.repro.test.ts`, `evidence/repro-run-base-45d6be03be.txt`
- Design review report: `design-review-report.md` (ARCH-REV-003)
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `code-review-report.md` CRR-001 (round 1, Fail: `Design Impact` CR-001), resolved by SR-003 / ARCH-REV-003

## Current Implementation Summary

- **Contract.**
  - `AgentRunTurnStartOrigin = "input" | "provider"` and `resolveAgentRunTurnStartOrigin(event)` live in `domain/agent-run-event-turn-id.ts`, next to `resolveAgentRunEventTurnId`. The reader throws on a missing or unknown `origin`.
  - `ClaudeTurnOrigin` is removed; the tracker and session use the domain type.
- **Producers.** Each sets `origin` on `TURN_STARTED`:
  - Claude converter: from the session params (the tracker's origin, already on `handleTurnStarted`);
  - ACP: `converter.startTurn(turnId, origin)`, which the session calls with its `ActivePrompt.origin`;
  - Codex, Antigravity and native AutoByteus: `"input"`.
- **Admission** (`agent-run-input-admission-state.ts`):
  - `observeTurnStarted(turnId, origin)` returns at once for `provider`; the rest is unchanged. The lifecycle observer passes the origin.
  - `applyDispatchResult`:
    - the undelivered path covers both kinds; append keeps `notInto`;
    - an undelivered start is requeued at its FIFO place only when `observedTurnId === null` (R-1); otherwise the existing protocol-violation failure applies.
  - IR-002 (SR-003) removed SR-002's wait: `blockingTurnId`, `waitsForTerminalOf`, `claimTerminalsSeen`, `observeTurnEnd`, the head-of-line stop in `claimNext`, and the missing-field failure. What holds a refused start until the agent's turn ends is AgentRun's lifecycle: `claimNextInput` reconciles it from the backend's snapshot before every claim, and the ACP snapshot reports the session's active turn. The file is at 480 non-empty lines.
- **ACP backend** (`acp-agent-run-backend.ts`):
  - when the run is active and the session's active turn has `activeTurnOrigin === "provider"`, the start is refused with `{forwarded:false, code:"AGENT_RUN_NOT_ACCEPTING_INPUT", message:"The agent is running a turn it started on its own.", turnId:null, undeliveredRetryAsStart:true}`;
  - every other refusal is as before;
  - the session exposes `activeTurnOrigin`.
- **Contract doc** (`agent-run-input-contract.ts`): `undeliveredRetryAsStart` documented for both kinds (no `blockingTurnId`).
- **Docs:** `docs/modules/agent_execution.md` (input admission: the origin rule, the refused start held by the lifecycle; the Claude turn tracker's origin) and `docs/modules/grok_build_runtime.md` (provider turn origin; held input refused undelivered).
- Implementation cycle: `Rework`. Revision record: `implementation-revision-record.md`. Current revision: `IR-002`. Solution: `SR-003`. Architecture review: `ARCH-REV-003`. Code review: `CRR-001`. API-REV, DR: `N/A`. Triggering findings: CR-001.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification reference: `design-spec.md` "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence:
  - 13 source files, all within the existing owners. IR-002 made the change smaller.
  - The change is the shared event contract plus the admission's concurrency, as the design classified it.
  - No escalation trigger fired: no other runtime starts turns on its own, and no other reader needed `origin`. The AC-005 test shows no re-dispatch loop.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`. Code review follows. I still read the full diff against the Data Contract rules and the Examples.
- New design impact or escalation trigger: `None`. IR-001's AC-005 finding became CR-001 and is resolved by SR-003.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | Claude self-started turn ended before the message arrives: delivered into the backend's new turn | Tracker origin → Claude converter `origin` → `observeAgentRunInputEvents` → `observeTurnStarted(.., "provider")` ignored → result `turnId` decides | Repro case 1: red on the base, green now (IMP-01, IMP-02) |
| BEH-002 | A second self-started turn open: delivered into it | Same | Repro case 3: red on the base, green now |
| BEH-003 | Self-started turn still open: joins it (preserved) | Same | Repro case 2: green on the base and now |
| BEH-004 | Grok: a refused start waits and starts after the agent's turn; FIFO kept | ACP session `activeTurnOrigin` → backend refusal (`undeliveredRetryAsStart`) → admission requeue (R-1) → AgentRun lifecycle reconciled from the snapshot holds it → drain after the turn's terminal | AC-005 integration over the fake Grok agent, both variants (IMP-09); the requeue's mutation fails it (IMP-11) |
| BEH-005 | Input-caused start ≠ result still fails (preserved) | Unchanged branch, now reached only by input-origin starts | AC-004 unit cases: mismatch, two input starts |
| BEH-006 | Codex, agy, native as today | Converters set `origin: "input"` | Converter cases; the existing suites pass (IMP-04, IMP-07, IMP-08) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. Untouched: the wake behaviour of handed-off agents (agents-137), the notice wording, and Codex re-adoption.

## Key Files Or Areas

- `autobyteus-server-ts/src/agent-execution/domain/agent-run-event-turn-id.ts`
- `.../input/agent-run-input-admission-state.ts`, `agent-run-input-lifecycle.ts`, `agent-run-input-contract.ts`
- `.../backends/claude/events/claude-session-event-converter.ts`, `claude/session/claude-turn-tracker.ts`, `claude-session.ts`
- `.../backends/acp/events/acp-session-update-converter.ts`, `acp/session/acp-agent-session.ts`, `acp/backend/acp-agent-run-backend.ts`
- `.../backends/codex/events/codex-turn-event-converter.ts`, `antigravity/stream/agy-stream-event-converter.ts`, `autobyteus/events/autobyteus-stream-event-converter.ts`
- New tests:
  - `tests/unit/agent-execution/input/claude-self-started-turn-input.test.ts` (the reproduction, wired with the tracker's origin);
  - `tests/unit/agent-execution/backends/acp/acp-self-started-turn-input.test.ts` (AC-005).
- Docs: `docs/modules/agent_execution.md`, `docs/modules/grok_build_runtime.md`

## Important Assumptions

- **The reproduction's wiring.** The ticket's probe passed only `turnId` to `observeTurnStarted`. The copy passes the tracker listener's `(turnId, origin)`, as `ClaudeSession` emits it and the converter now carries it. Its assertions are unchanged.
- **The AC-005 finding of IR-001 (now CR-001), resolved by SR-003.** The AC-005 integration test passed with the wait disabled, because AgentRun reconciles its lifecycle from the backend's snapshot before every claim. SR-003 therefore removed the wait. The test now proves the hold that remains: without the start requeue it fails (IMP-11).
- **The integration test's timing.** The agent's own turn is opened inside the wrapped `dispatchUserInput`, after AgentRun claimed the message and before the backend sees it: the window in which Grok wakes while AgentRun awaits the message's preface. The fake agent opens and ends that turn only on `_test/*` requests, so the test needs no timers. The recorded `load` fixture is cut before its own prompt exchange.
- **Hand-built test events.** `TURN_STARTED` events built by hand in tests that feed AgentRun gain `origin: "input"`, since every producer must set it (AC-007): in `agent-run.test.ts`, `secret-management/live-e2e-harness.test.ts`, four integration tests, one e2e test and the `session-renewal-wiring` helper. Those that only record events (run history) are unchanged.
- **Recovery dispatch (not changed).** AgentRun treats an unforwarded result of a compaction-recovery dispatch as uncertain, before the admission's undelivered path. Recovery dispatch is native-only as far as I can tell, so the ACP refusal does not reach it.

## Known Risks

- A missing `origin` now throws inside AgentRun's event processing. That is the designed loud failure for a producer bug: AgentRun logs `failed to publish runtime events`. All five producers set it, and the whole server unit suite (IMP-08) shows no such log.
- AC-006, the live Claude run and its Team member variant, is left to API/E2E (ARCH-REV-002 R-3).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix`
- Reviewed root-cause classification: `Missing Invariant`
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the origin rides the existing event, and the admission holds no runtime knowledge.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. `origin` is required, with no default.
- Legacy old-behavior retained in scope: `No`. Removed: the attribution of any start to a start claim, the append-only condition on the undelivered path, and `ClaudeTurnOrigin`.
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source files within the size guardrails: `Yes`.
  - `agent-run-input-admission-state.ts` went from 465 to **499** non-empty lines. I kept it under 500 by merging my own comment lines; no other code moved.
  - Every other touched source file stays well under 500 (largest: `claude-session.ts` 483 → 484).

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`. Stored traces are not read by the admission; readers of stored events ignore the field.

## Environment Or Dependency Notes

- Fresh worktree setup: `pnpm install --frozen-lockfile`, then `pnpm -C autobyteus-server-ts prepare:source`.
- `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are untracked build leftovers, not staged.
- From 13:25 CET on 2026-12-02 the PM set a quiet window on this machine (688's API/E2E timing probes). Every check below, IR-002's included (last at 13:16), finished before it.

## Checks Run

Evidence is in `evidence/impl/`. Environment: macOS arm64, Node, on 2026-12-02. Unit and integration tests use vitest's defaults; no live runtime.

| Check ID | Command Or Steps | Commit | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | The reproduction copied to `tests/unit/agent-execution/input/`, on the base source | base `45d6be03be` + the test | Real `ClaudeTurnTracker` + admission | AC-001..AC-003 | Fails as expected, 2 of 3 | `IMP-01-repro-base.txt` | `Tests  2 failed \| 1 passed (3)` |
| IMP-02 | The same test, wired with `(turnId, origin)` | `4ee91427f6` | Same, with origin | AC-001..AC-003 | Pass | `IMP-02-repro-green.txt` | `Tests  3 passed (3)` |
| IMP-04 | `vitest run tests/unit/agent-execution tests/unit/agent-team-execution tests/unit/agent-collaboration tests/unit/services/agent-streaming tests/unit/agent-memory tests/unit/restart-resume tests/unit/application-agent-streaming` | `4ee91427f6` (same source) | Every `TURN_STARTED` reader and producer unit | AC-007 | Pass | `IMP-04-unit-affected.txt` | `Test Files  350 passed`, `Tests  3300 passed`, no "has no valid turn origin" |
| IMP-05 | (IR-001, superseded by IMP-09) `vitest run …/acp/acp-self-started-turn-input.test.ts …/input/agent-run-input-admission-state.test.ts` | `4ee91427f6` | AgentRun + ACP backend + session over the fake Grok agent; admission (with the wait) | AC-005, AC-004, R-1 | Pass | `IMP-05-ac005-and-admission.txt` | `Tests  24 passed (24)` |
| IMP-05b | (IR-001; mutation B's finding became CR-001) Mutations, each restored afterwards: (A) ACP refusal back to a failure; (B) `claimNext` ignores the wait; (C) provider starts attributed again | `4ee91427f6` source, mutated in place | The tests' power | AC-001, AC-002, AC-005 | As expected | `IMP-05b-ac005-mutations.txt` | A: AC-005 `2 failed`; B: AC-005 passes, admission `2 failed`; C: `5 failed` (incl. the reproduction) |
| IMP-06 | `pnpm -C autobyteus-server-ts typecheck` | `4ee91427f6` | All server source and tests | AC-007 | Pass | `IMP-06-server-typecheck.txt` | `production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)`, `PASS` |
| IMP-07 | The integration and e2e tests whose hand-built `TURN_STARTED` feeds AgentRun, plus the users of `session-renewal-wiring` | `4ee91427f6` | AgentRun with fake backends | AC-007 | Pass | `IMP-07-integration-turn-started.txt` | `Test Files  8 passed (8)`, `Tests  31 passed (31)` |
| IMP-08 | Full server unit suite `vitest run tests/unit` (the shared runtime event contract changed) | `4ee91427f6` | All server unit tests | AC-007 | Pass after one test fix: the first run found `live-e2e-harness.test.ts` hand-building a `TURN_STARTED` for AgentRun without `origin` (2 cases timed out; "TURN_STARTED has no valid turn origin"). It gained `origin: 'input'` (`9974d1381a`) and passes on rerun; the server typecheck reran too | `IMP-08-server-unit-full.txt`, `IMP-08b-live-e2e-harness-rerun.txt`, `IMP-06-server-typecheck.txt` | First run: `Test Files  1 failed \| 1038 passed \| 4 skipped (1043)`, `Tests  2 failed \| 8564 passed`; rerun: `Tests  17 passed (17)`, 0 "has no valid turn origin" |
| IMP-09 | IR-002: `vitest run tests/unit/agent-execution/input tests/unit/agent-execution/backends/acp tests/unit/agent-execution/agent-run.test.ts` | `1c5bb8da07` | The reproduction, admission, AC-005 (both variants), ACP backend, session and converter, AgentRun | AC-001..AC-005, R-1 | Pass | `IMP-09-ir002-targeted.txt` | `Test Files  14 passed (14)`, `Tests  163 passed (163)` |
| IMP-10 | IR-002: `pnpm -C autobyteus-server-ts typecheck` | `1c5bb8da07` (same source) | All server source and tests | AC-007 | Pass | `IMP-10-ir002-typecheck.txt` | `test-file errors: 969 in 298 files (baseline 969 in 298 files)`, `PASS` |
| IMP-11 | IR-002 mutation: an undelivered start not requeued (restored afterwards) | `1c5bb8da07` source, mutated in place | AC-005's power over the kept requeue | AC-005 | As expected: AC-005 fails | `IMP-11-ir002-mutation.txt` | `Tests  2 failed (2)` |
| IMP-12 | IR-002: `vitest run tests/unit/agent-execution tests/unit/agent-team-execution tests/unit/agent-collaboration` | `1c5bb8da07` (same source) | Every unit test of AgentRun, the admission and the backends | AC-007 | Pass | `IMP-12-ir002-unit-affected.txt` | `Test Files  288 passed \| 4 skipped (292)`, `Tests  2761 passed \| 6 skipped` |

- Base merged this round: `No`.
- IR-002 rerun plan (reusing-test-results.md): IR-002 changed `agent-run-input-admission-state.ts`, `agent-run-input-contract.ts` and `acp-agent-run-backend.ts`, plus the two tests and docs.
  - Rerun: IMP-09 (supersedes IMP-01..02 green and IMP-05), IMP-10 (supersedes IMP-06), IMP-12 (the AgentRun, admission and backend units of IMP-04), and IMP-07 (integration tests through AgentRun's admission; rerun at `1c5bb8da07`: `Test Files  8 passed (8)`, `Tests  31 passed (31)`, `IMP-07b-ir002-integration.txt`).
  - Stand: IMP-08 (the full unit run; the one later test fix it led to is unaffected by IR-002) and the converter cases (no converter changed).
- Not run:
  - AC-006, the live Claude run with a background-task or Monitor wake, then a message, plus the Team member variant. This is API/E2E's (ARCH-REV-002 R-3).
  - The live Grok run.
  - The full server integration suite (IMP-07 covers the integration tests that build `TURN_STARTED` for AgentRun).

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: server only. The single-run web stream receives `origin` through the existing payload spread and no web code reads it (ARCH-REV-002 R-2).

## Downstream Coverage Hints / Suggested Scenarios

- AC-006 live, per the TESTING.md Claude live gate and an `env -i` allowlist, with test data only:
  - a Claude run starts a background task, or uses Monitor (offered since autobyteus-622), and ends its turn;
  - the wake turn runs;
  - a message is sent during it and right after it;
  - expect a reply and no failed input fact or error card;
  - repeat for a Team member.
- The founder's case: frequent Monitor events while messages are sent.
- A Grok Build run with a background command whose completion wakes it while a message is sent.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- AC-006, and independent validation of AC-001..AC-005 and AC-007 after code review.
