# Implementation Handoff — autobyteus-90

State: **Change Sequence Steps 1-3 implemented and checked; Steps 4-5 not started.** Steps 4-5 start after
autobyteus-83 is merged into `personal` and this branch is updated (design-spec.md, Change / Refactor
Sequence, AR-009). This document is not yet a review handoff: it becomes one when Steps 4-5 are done.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High → architecture review selected; it passed (ARCH-REV-003, 10/10) and `/architecture_reviewer` sent the package to implementation.
- Requirements doc: `/home/autobyteus/workspace/.codex/worktrees/compaction-target-unattainable-recovery/tickets/in-progress/native-long-turn-compaction-and-intake-90/requirements-doc.md` (SR-002)
- Investigation notes: `.../native-long-turn-compaction-and-intake-90/investigation-notes.md`
- Solution revision record: `.../native-long-turn-compaction-and-intake-90/solution-revision-record.md` (SR-004)
- Design spec (required on every route): `.../native-long-turn-compaction-and-intake-90/design-spec.md` (SR-004)
- Supplemental task artifacts: `probes/` (plan-at-failure, calibrated-plan), `follow-ups.md`
- Design review report: `.../native-long-turn-compaction-and-intake-90/design-review-report.md`
- Architecture review revision record: `.../native-long-turn-compaction-and-intake-90/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: N/A (initial implementation)

## Current Implementation Summary

- Implementation cycle: `Initial`
- Implementation revision record: `.../native-long-turn-compaction-and-intake-90/implementation-revision-record.md`
- Current implementation revision ID: `IR-001` (in progress: Steps 1-3)
- Related solution revision IDs: SR-002 (requirements), SR-004 (design)
- Related architecture-review revision IDs: ARCH-REV-003
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: N/A

Commits on `codex/compaction-target-unattainable-recovery` (base `3c3c1dc497`):

| Commit | What |
| --- | --- |
| `12f8bcf506` | Steps 1-3 in `autobyteus-ts`: calibrated estimate owner, planner shapes and `cannot_fit`, coordinator failure policy and latest budget, growth gate, request boundary in `LlmPhase`, split assembler, next-turn removal in the native runtime |
| `61e4cd1342` | Fix found by the server tests: a Stop interrupts the boundary compaction step at once and releases its attempt |
| `74afc5942d` | Next-turn removal in contracts, server and web fixtures; docs |
| `12516feb7f` | AC-005 loop test (cannot-fit ends the turn) |

What the code does now:

- **Estimate owner (Step 1).** `message-budget-strategy.ts` owns one request-size estimate: image units count
  1,600 tokens; the request overhead is the tool-schema estimate; the calibration scale is
  `max(1, (observed − overhead) / observed message estimate)` from the latest observation. The threshold
  evaluation records `observed_message_estimate_tokens` / `request_overhead_tokens`; the planner, builder,
  validator and summary-fit check all use the calibrated estimate. The planner computes
  `mandatory = system + protected + overhead + reserve`: `≥ input budget` → `CompactionCannotFitError`
  (`cannot_fit`); `≥ target` → plan shape `no_recent`; otherwise `normal`. The validator checks `normal`
  against the target and `no_recent` against the input budget (`post_compaction_input_budget_exceeded`).
- **Failure policy (Step 2).** The coordinator keeps the latest budget on every observation and hard-cap
  request; an operation is planned from the latest budget when it runs. `settleFailedAttempt` returns
  `cannot_fit` (operation dropped), `held` (only `before_parent_request` with projected ≥ input budget:
  block `{heldTurnId, failureEpoch, state, code, message}`) or `failed_continue` (operation cleared, threshold
  episode `failed_awaiting_growth`: the next automatic attempt waits for growth ≥ `ceil(0.10 × trigger)` or the
  hard cap, QR-002). A Stop is not a failure: the attempt is abandoned and the operation stays pending.
  `retireTurn` drops the block and operation of the held turn when it ends. The next-turn position, the
  turn-admission policy, `bindRetryTurn`/`revokeUnusedRetry`/`revokeRetry` and the shutdown revoke are removed.
- **Request boundary (Step 3).** `LlmPhase.runRequestBoundary`: `prepareForRequest` (system prompt,
  protocol-safe, prefix bind) → `LlmCallCompaction.executeBeforeRequest` (projects the next request from the
  stored context plus the turn input; at or above the input budget requests a hard-cap compaction; runs a
  pending operation inside the turn's abortable scope) → `assembleRequest`. Outcomes: `failed_continue` →
  diagnostic `LLM_COMPACTION_FAILED`, request continues; `held` → `LLM_REQUEST_PREPARATION_FAILED` and
  `compaction_blocked`; `cannot_fit` → `LLM_COMPACTION_CANNOT_FIT` and a final error answer with the REQ-007
  text (`turn-failure-messages.ts`). The boundary runs before every request, tool continuations included;
  `isTurnContinuation`/`beginContinuation` are removed. After-final compaction reports any failure as
  `LLM_IMMEDIATE_COMPACTION_FAILED` and never holds.
- **Server/contracts/web (Step 2 removal list).** `CompactionRecoveryBlockDto.position` → `heldTurnId`.
  `AgentRunCompactionRecovery.canDispatch = !block`; the admission claim keeps only its retry request;
  `bindDispatch`, `revokeUndelivered`, `uncertainInputDispatch`/`reconcileUncertainDispatch`, the recovery
  argument of `canCarryPreface`, the no-turn recovery interrupt, `recoveryShutdownFenced`/`gateWithoutTurn`/
  `isFencedRecoveryWithoutTurn`, `settleUndeterminedDispatchAfterTermination`, `observedClaimTurnId`, the
  backend's `revokeUnused` and the `delivery` result field are removed. Termination keeps the `blocked` branch
  (fence + interrupt of the held turn).

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: design-spec.md "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed` (for Steps 1-3)
- Evidence and rationale for confirmation or change: the change spans the native loop, memory, server dispatch and a contract.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`, once Steps 4-5 are done
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` (see Known Risks for one boundary case to watch)

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Threshold compaction runs at the next request boundary of the same turn | `llm-phase.ts` `runRequestBoundary` → `llm-phase-compaction.ts` `executeBeforeRequest` → `pending-compaction-executor.ts` `execute` | Done. AC-001 test: `execution_turn_id` = `requested_turn_id` |
| UC-002 | A tool step that would exceed the input budget compacts first | `llm-phase-compaction.ts` `projectNextRequest` → `memory-manager.ts` `requestHardCapCompaction` | Done (projection from stored context + turn input; in-turn inputs join in Step 5) |
| UC-003 | Plans use numbers consistent with the provider count | `message-budget-strategy.ts`, `compaction-planning-budget.ts`, planner, builder, validator, `conversation-summary-port.ts`, `llm-phase-summary-port.ts` | Done. AC-004 test at 697,395 and 800,000: plan `normal`, ≤ 305,110 |
| UC-004 | A failure whose next request fits continues the turn | coordinator `settleFailedAttempt` → `failed_continue`; `compaction-threshold-gate.ts` `failed_awaiting_growth` | Done. AC-006 tests (coordinator, executor, loop, server) |
| UC-005 | A failure whose next request does not fit holds the turn; the user's message retries from the latest numbers; `cannot_fit` ends the turn | coordinator `held`/`cannot_fit`; `compaction-recovery-controller.ts` (held turn only); server `canDispatch = !block`; `turn-failure-messages.ts` | Done. AC-005 (planner + loop), AC-007 (coordinator, runtime, server) |
| UC-006 | Provider size refusal → hard-cap compaction and one resend | — | **Step 4, not started** (after 83) |
| UC-007..UC-011 | In-turn intake | — | **Step 5, not started** (after 83) |
| UC-012 | Stop during a mid-turn compaction: stopped, nothing half-applied | `llm-phase-compaction.ts` (abortable step), executor `onAbort` abandon | Done for the compaction half; the waiting-message half is Step 5 |
| UC-013..UC-016 | Passing through | — | Existing suites (see Checks Run) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-ts/src/memory/compaction/` (estimate, budget, planner, builder, validator, executor, gate, recovery)
- `autobyteus-ts/src/memory/memory-manager.ts`, `memory-manager-compaction-coordinator.ts`
- `autobyteus-ts/src/agent/loop/llm-phase.ts`, `llm-phase-compaction.ts`, `llm-phase-summary-port.ts`, `turn-failure-messages.ts` (new)
- `autobyteus-ts/src/agent/llm-request-assembler.ts` (`prepareForRequest` / `assembleRequest`)
- `autobyteus-server-ts/src/agent-execution/` (recovery gate, `agent-run.ts`, termination, admission state, backend)
- `autobyteus-agent-presentation-contracts/src/agent-input-state-dto.ts` (+ rebuilt dist of the three contract packages)
- `autobyteus-ts/docs/agent_memory_design.md` §3, §4, §6, §8; `autobyteus-server-ts/docs/modules/agent_memory.md`

## Important Assumptions

- **Finalized size excludes the overhead.** The design text says the builder computes
  `projectRequestTokens(finalized, budget)` and the validator adds `requestOverheadTokens`; that counts the
  tool schemas twice. The builder computes `calibratedMessagesTokens(finalized, budget)` (messages only) and
  the validator adds the overhead once. Same rule, counted once.
- **Summary-fit overhead.** The summary port adds `estimateToolSchemaTokens` of the tools it actually sends,
  not the budget's `requestOverheadTokens` (the observed request's tools may differ).
- **No disabled gate on `requestHardCapCompaction`.** Only `LlmCallCompaction` calls it, and it exists only when
  compaction is enabled.
- **`cannot_fit` ends the turn as a final error answer** (`isError`, REQ-007 text) instead of a thrown error, so
  the conversation shows the text and the turn completes through the normal final path.

## Known Risks

- **Large turn input at the hard cap.** The boundary projection includes the turn input, but the planner plans
  the stored context only (the input is appended after compaction), so an input that alone exceeds the input
  budget compacts and is then sent too large; the provider refuses it. Step 4's refusal classifier gives that
  case its message. Separately, when the compactable history itself exceeds the input budget, the transcript
  fallback fails retryably and an identical retry fails the same way; `maxItemChars` does not shorten user
  messages. Observed in the held-retry test; both are outside Steps 1-3's acceptance criteria. To recheck in
  Step 4.
- The after-final compaction (`executeAfterFinalResponse`) is not wrapped in the turn's abortable scope (as on
  the base); a Stop then waits for the summary request to honour the abort signal, which real providers do.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: refactor + behavior change
- Reviewed root-cause classification: `Missing Invariant` and `Ownership Overlap`
- Reviewed refactor decision: `Refactor Needed Now`
- Implementation matched the reviewed assessment: `Yes` (one estimate owner; one boundary owner)
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the local tool-schema estimate in `llm-phase-summary-port.ts` was removed in favour of the shared one.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (next-turn recovery, turn-admission policy, `claimFirstMatching`, `didCompact`, `isTurnContinuation`, `minRecentNaturalUnits`, `delivery`, uncertain recovery dispatch)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: None
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`. Effective non-empty lines: `memory-manager.ts` 496 (base 499), `llm-phase.ts` 423, `memory-manager-compaction-coordinator.ts` 394, server `agent-run.ts` 472 (base 500), `agent-run-input-admission-state.ts` 481 (base 491). Largest delta: the coordinator, 170 changed lines.
- Notes: FU-001 counted total lines; by the 500 effective-line rule both files are now under the limit.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes` (stored shapes unchanged; recovery block and compaction state are live only)

## Environment Or Dependency Notes

- pnpm from `/tmp/sm-bin`; `NODE_ENV=production` in the shell (install with `env -u NODE_ENV`).
- Server tests need `pnpm -C autobyteus-server-ts prepare:source` first.
- No real provider keys were used.

## Checks Run

Steps 1-3. Evidence in `evidence/` of the ticket folder. Environment for all: Linux container (root), pnpm
10.28.2, scripted LLMs, no provider keys. Steps 4-5 will change autobyteus-ts and the server again, so the
whole suites (IMP-02, IMP-05, IMP-06) run again after them.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `npx tsc --noEmit -p tsconfig.json` in `autobyteus-ts`, base vs head | `12516feb7f` / base `3c3c1dc497` | as above | all of `autobyteus-ts` | — | Pass | `IMP-01-autobyteus-ts-tsc-head.txt`, `IMP-01-autobyteus-ts-tsc-base.txt` | 202 errors vs 204 on base, all in `tests/`; none in `src/` |
| IMP-02 | `pnpm -C autobyteus-ts test` | `74afc5942d` | as above | whole library | AC-011 | Pass (9 failures not caused: IMP-02b, IMP-08) | `IMP-02-autobyteus-ts-suite.log`, `IMP-02b-lmstudio-rerun-alone.log` | `Tests  9 failed \| 2555 passed`; alone: memory-llm-flow and memory-tool-call-flow pass |
| IMP-03 | `pnpm -C autobyteus-server-ts typecheck` (baseline shrunk 871 → 870 by `typecheck:update-baseline`) | `12516feb7f` | as above | server `src` + tests | — | Pass | `IMP-03-server-typecheck.log` | `[typecheck] PASS`, `production errors: 0` |
| IMP-04 | server compaction files: recovery, races, terminal drain, root recovery command, preface, AutoByteus backend, tool-list apply, background-task status | `74afc5942d` | as above | recovery gate, `agent-run.ts`, termination, backend with the real native runtime | AC-007, UC-005, UC-012 | Pass | `IMP-04-server-focused-compaction.log` | `Tests  142 passed (142)` |
| IMP-05 | `pnpm -C autobyteus-server-ts test:unit` | `74afc5942d` | as above | whole server unit suite | AC-011 | Pass (6 failing files fail the same on base: IMP-08b) | `IMP-05-server-unit-suite.log` | `Tests  9 failed \| 10203 passed` |
| IMP-06 | `pnpm -C autobyteus-server-ts test:integration:prepare` then `test:integration` | `74afc5942d` | as above | server integration | AC-011 | Pass | `IMP-06-server-integration-suite.log` | `Tests  595 passed \| 73 skipped` |
| IMP-07 | `pnpm -C autobyteus-web typecheck`; the 3 changed web specs (`NUXT_TEST=true`, 24 pass); web guards | `74afc5942d` | as above | web fixtures (`heldTurnId`) | — | Pass | `IMP-07-web-typecheck.log`, `IMP-07b-web-guards.log` | `[typecheck] PASS`; `Passed with zero unresolved findings.` |
| IMP-08 | the failing autobyteus-ts and server files run on a base worktree | `3c3c1dc497` | as above | — | — | Same failures on base | `IMP-08-base-autobyteus-ts-failures.log`, `IMP-08b-base-server-unit-failures.log` | `Tests  5 failed` (ts); `Test Files  6 failed (6)` (server) |
| IMP-09 | mutations: M1 no `cannot_fit`; M2 every failure holds; M3 no boundary compaction; M4 no calibration; M5 no growth gate; M6 server dispatches while blocked; plus the Stop-abandon mutation | `12516feb7f` | as above | planner, coordinator, `llm-phase.ts`, estimate, server gate, executor | AC-001, AC-004..AC-007, UC-012 | Pass (every mutation caught) | `IMP-09-mutation-checks.log` | each `== M*` line `exit=1`; e.g. `× plans the designer-shaped context under the target at observed 697395 (AC-004)` |
| IMP-10 | `scripts/check_secrets.sh 3c3c1dc497..HEAD` | `12516feb7f` | as above | branch commits | — | Pass | `IMP-10-secrets-scan.log` | `secret gate: PASS (no secrets found)` |
| IMP-11 | `pnpm -C autobyteus-agent-presentation-contracts test`; `pnpm check:contract-dist` | `12516feb7f` | as above | contract + 3 dists | — | Pass | `IMP-11-contracts.log` | `# pass 24`; `PASS: the tracked dist/ of 3 contract packages matches their source.` |
| IMP-12 | `npx vitest run tests/unit/memory tests/unit/agent/loop` + the two compaction integration files | `12516feb7f` | as above | memory compaction, loop, runtime | AC-001, AC-004..AC-007 | Pass | `IMP-12-autobyteus-ts-compaction-focused.log` | `Tests  469 passed (469)` |

The Stop-abandon mutation (executor `onAbort` without `abandonCompactionAttempt`) failed 2 executor tests; it was run by hand before IMP-09 and is not in that log.

- Base merged this round: `No` (`personal` has moved on with autobyteus-88; the branch is updated when 83 is merged)
- Not run, and why: AC-002, AC-009 (built server, live provider: API/E2E); AC-003, AC-008, AC-010 (Steps 4-5); `test:conversation-order` and `test:nuxt` (no web source changed, only fixtures)

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: the web change is test fixtures only (`position` → `heldTurnId`); the rendered input hint reads `state` only and is unchanged.

## Downstream Coverage Hints / Suggested Scenarios

To be completed with Steps 4-5.

## API / E2E / Executable Coverage Investigation And Execution Still Required

AC-002 and AC-009 (built server, live) are left to API/E2E; AC-003, AC-008, AC-010 come with Steps 4-5.
