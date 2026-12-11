# Delivery / Release / Deployment Report

## Release / Publication / Deployment Scope

Ticket `native-long-turn-compaction-and-intake-90` (Project Task `autobyteus-90`), `task_size` `Large`, `architectural_risk` `High`, reviewed route. Delivery rounds: `DR-001` (base refresh, rerun plan, docs sync; `Blocked` by ESC-001, a defect of this ticket that the rerun found) and `DR-002` (ESC-001 fixed in IR-004 and revalidated; verification, archive and finalization into `personal`). No release, publication or deployment.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` on `origin/personal` `526161cb80` (last changed in `f40cb87d18`, 2026-12-07)
- Deviations from the guide and why:
  - The guide names the main checkout as `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`; on this node it is `/home/autobyteus/workspace/autobyteus-workspace` (`git worktree list` shows it first). Finalization will run from the ticket worktree, as the guide says.
  - The raw request-body dumps API/E2E kept uncommitted (`evidence/API-04-cache-reuse/calls-full.json` 7.3 MB, `evidence/API-04-cache-reuse/opus-ccr-002/calls-full.json` 1.7 MB, `evidence/API-07-server-e2e-suite/API-07-run.log` 1.8 MB, and from round 3 `evidence/API-11-server-e2e-suite-r3/API-11-run.log` 1.8 MB) stay out of git, as the execution report says. Removing the worktree would delete them, so in DR-002 delivery copied all four, keeping their paths under `evidence/`, to `/home/autobyteus/workspace/.codex/delivery-packages/native-long-turn-compaction-and-intake-90-raw-evidence/` (sizes checked equal).
- Proposed guide fixes, and whether the user agreed: `None`

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md` (this folder)
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`
- Notes: written after the integrated state was checked; updated in DR-002 after the fix.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `3c3c1dc497`; base already merged on the branch before delivery (merge-base): `0d5ff8db68`
- Latest tracked remote base reference checked: `origin/personal` `526161cb80` (fetched 2026-12-11 01:2x UTC)
- Base advanced since bootstrap or previous refresh: `Yes` (17 commits, autobyteus-88 "JSON text for list and object tool arguments, plain refusals" and its records)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed`: `8fbf75e9b1` commits the uncommitted FU-006 receipt row in `follow-ups.md` ("`/project_task_manager`, 2026-12-11: added to existing Task autobyteus-16") verbatim, before the merge
- Integration method: `Merge` (`git merge --no-ff origin/personal`), merge commit `479c19d9c0`
- Integration result: `Completed`, no conflict
- Rerun plan for the integrated base commits (TESTING.md "Rerun by impact", reusing-test-results.md):
  - Merged commit `479c19d9c0`; commit validated before it `55e8e97a78` (API/E2E at code `c13e437d99` plus tests `a923442636`; CRR-005 at `55e8e97a78`).
  - Sets (`git diff --name-only`, tickets excluded): own `0d5ff8db68..55e8e97a78` = 140 files; incoming `0d5ff8db68..526161cb80` = 30 files (`autobyteus-ts/src/agent/loop/tool-phase.ts`, `src/tools/base-tool.ts`, `tool-argument-feedback.ts`, `tool-argument-json-text.ts`, `src/utils/parameter-schema.ts`; server `send-message-to-tool-contract.ts`, `agent-communication-reference-files.ts`, `computer-tool-contract.ts`, `project-task-tool-contract.ts`; their tests; four docs); both = none; no file resolved by hand.
  - Where they meet: the incoming change answers a native tool's argument refusal with the tool's own message (`tool-phase.ts` +3/-1) and accepts lists/objects written as JSON text in `BaseTool` and the server parsers. The ticket's native loop, intake and live Team tests run tools through `ToolPhase`/`BaseTool`, and LT90-E2E-002's scripted lead calls the real `send_message_to`.
  - Machine: Linux arm64 container, root, Node 22; pnpm 10.28.2 via corepack; `NODE_ENV` unset; one serial script `/tmp/ab90-del/run-plan.sh`, logs copied to `evidence/DEL-*.log`.

| Step | Group | Command (from the worktree root unless noted) | Result | Evidence |
| --- | --- | --- | --- | --- |
| 01 | 1 cheap gate | `pnpm -C autobyteus-server-ts typecheck` | Pass: `production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)` | `evidence/DEL-01-typecheck-server.log` |
| 02 | 1 cheap gate | `pnpm -C autobyteus-web typecheck` | Pass (`exit=0`) | `DEL-02-typecheck-web.log` |
| 03 | 1 cheap gate (contract package changed) | `pnpm check:contract-dist` | Pass: `the tracked dist/ of 3 contract packages matches their source` | `DEL-03-contract-dist.log` |
| 04-06 | 1 (TESTING.md contract row, as the hand-off asked) | `pnpm -C autobyteus-agent-presentation-contracts test`, `… -collaboration-stream-contracts test`, `… -team-stream-contracts test` | Pass: `# pass 24`, `# pass 38`, `# pass 11`, `# fail 0` each | `DEL-04/05/06-*.log` |
| 07 | 3 ticket's own `autobyteus-ts` tests (all 44 own spec files, as TESTING.md step 3 allows) + 4 incoming tests reaching ticket files (`agent-runtime.test.ts`, `tool-phase-arguments-mismatch.test.ts`, `agent-tool-search.test.ts`) | `cd autobyteus-ts && ./node_modules/.bin/vitest run --no-watch <files>` | **Fail**: `Tests 3 failed \| 444 passed \| 6 skipped (453)`. (a) `agent-loop-event-sequence.test.ts` "a size refusal keeps both with their images for the resend": the turn did not end in 20 s: **a defect of this ticket, see Escalation**. (b) `memory-llm-flow`, `memory-tool-call-flow` (LM Studio): 20 s timeouts in the batch, pass alone (DEL-07c `Tests 2 passed`), as IMP-23b recorded: environment, not the change | `DEL-07-ts-own-and-incoming.log`, `DEL-07b-size-refusal-alone.log` (alone: `1 passed`), `DEL-07c-lmstudio-flows-alone.log` |
| 08-09 | build for the E2E cases | `pnpm -C autobyteus-server-ts build` (prebuild builds `autobyteus-ts`), `test:integration:prepare` | Pass | `DEL-08-server-build.log`, `DEL-09-server-integration-prepare.log` |
| 10 | 3 + 4 server: the ticket's 13 own unit/integration files + incoming `send-message-to.test.ts` | `cd autobyteus-server-ts && ./node_modules/.bin/vitest run --no-watch <files>` | Pass: `Test Files 14 passed (14)`, `Tests 105 passed (105)` | `DEL-10-server-own-and-incoming.log` |
| 11 | standing pre-merge check | `vitest run tests/architecture --testTimeout=60000` (server) | Pass: `17 passed (17)` files, `86 passed (86)` tests | `DEL-11-server-architecture.log` |
| 12 | 3 ticket's built-server suite (LT90-E2E-002's scripted lead calls the real `send_message_to`, whose contract the base changed) | `env -i PATH HOME=<mktemp> TMPDIR AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault RUN_NATIVE_LONG_TURN_LIVE_E2E=1 ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` (live Anthropic, Haiku 5.5) | Pass: `3 passed (3)`: LT90-E2E-001, -002, -003 | `DEL-12-e2e-lt90-live.log`, `DEL-12-lt90-receipts/LT90-receipts.json` |
| 13 | 4 incoming built-node E2E through the native loop and admission | `env -i … vitest run tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts` | Pass: `4 passed (4)` (AJT-E2E-001..004) | `DEL-13-e2e-send-message-json-text-built.log` |
| 14 | 4 incoming native tool-search E2E | `env -i … RUN_NATIVE_APP_TOOL_SEARCH_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/native-application-tool-search.e2e.test.ts` | Pass: `4 passed (4)` (NAT-1..4) | `DEL-14-e2e-native-app-tool-search.log` |
| 15 | standing pre-merge check | `python3 -m unittest discover -s scripts/tests` | 278 tests, 1 failure: `test_targeted_destroy_reports_partial_cleanup_when_state_delete_fails` (`chmod`, uid 0; the known root-container failure, not reached by the ticket) | `DEL-15-scripts-tests.log` |
| 16 | triage of step 07 (a) | `/tmp/ab90-del/diag/repro.sh`: the step-07 batch 3× and the seeded tests alone 15× under 10 CPU churners, with a scratch copy of the test that dumps the agent state | Stall reproduced once (churn 5): status `error`, `recovery.state awaiting_user`, `heldTurnId turn_0004`, error `Memory compaction failed [execution_failure]: Active raw traces contain duplicate ID 'rt_1796953407594'.` | `DEL-16-seeded-test-stall/` |
| 17 | triage: deterministic | the same AC-012 case with `Date.now()` frozen while the boundary ingests the two inputs | Fails 3 of 3: both user traces `rt_<same ms>`; with a temporary unique suffix on that ID (reverted) it passes, 2 distinct IDs, no error | `DEL-17-same-millisecond-repro/` |

  - What stands, and why: the whole-suite results of implementation (IMP-23 `autobyteus-ts`, IMP-27 server unit, IMP-28 server integration) and API/E2E (API-07 server E2E, API-08 fresh start) outside the cases above: the incoming change touches no file they exercise other than the tool path rerun here, and it changes no layer setup, lockfile, `tsconfig`, vitest config or Prisma schema (TESTING.md step 5). API-04 (CCR live cache reuse) and API-05 (OLR-E2E-007) stand: their tool calls (`read_file`, `write_file`) take string arguments, which the incoming change leaves as they were (autobyteus-88's UC-003 "real values as before"), and the ticket's own loop tests through the same tools were rerun in step 07. The three web spec files of the ticket stand: the incoming change has no web file. Under TESTING.md, a live compaction run is not a required gate; step 12 reruns the ticket's live suite because it is the one place the incoming `send_message_to` contract meets the ticket's intake end to end.
- Post-integration verification result: `Blocked`: step 07 found a defect of this ticket (Local Fix, see Escalation). Every other step passed or failed only for the recorded environment causes
- Delivery edits started only after integrated state was current: `Yes` (the docs sync edits and these reports were written after the merge `479c19d9c0`; both doc edits are Markdown, which no test reads)
- Handoff state current with latest tracked remote base: `Yes` at `479c19d9c0` (`origin/personal` `526161cb80`); the next round refreshes again
- Blocker (if applicable): None

### DR-002 refresh (after the ESC-001 fix)

- Latest tracked remote base checked: `origin/personal` `526161cb80` (fetched again at the start of DR-002), unchanged since the DR-001 merge `479c19d9c0`. No new base commits, so no new merge and no new rerun plan.
- What changed since DR-001 (`git diff --name-only 479c19d9c0 9f523c80e8`, tickets excluded): the fix `a3afdbeb06` (`autobyteus-ts/src/memory/models/raw-trace-item.ts` with the new `createRawTraceId()`, `raw-trace-ingestion.ts`, `memory-manager.ts`, `store/run-memory-file-store.ts`); tests `autobyteus-ts/tests/unit/memory/raw-trace-id.test.ts` (new), `tests/integration/agent/agent-loop-event-sequence.test.ts` (the ESC-001 case; the seeded waits back to 10 s) and the LT90 E2E file (LT90-E2E-004, stored-trace-ID checks); plus my two doc edits.
- Reran for the fix by implementation and API/E2E: IMP-35 (mutations M21/M22 caught), IMP-36 (the step-07 batch, `Tests 451 passed | 6 skipped (457)` twice), IMP-37 (loop file 5×, `41 passed` each at 10 s waits), IMP-38 (typechecks), IMP-39 (server readers of native traces, `925 passed`), API-09 (LT90 4/4 live on a rebuilt `dist/`), API-10 (OLR-E2E-007), API-11 (whole server E2E, `4 failed | 680 passed`, the same FU-006 machine failures).
- Reran by delivery: step 18, the whole server architecture folder (some of its tests read `autobyteus-ts` source, which the fix changed): `17 passed (17)` files, `86 passed (86)` tests (`DEL-18-architecture-r2.log`); licensing (`DEL-19`) and hygiene (`DEL-20`) before the archive.
- What stands from DR-001: steps 01-06 (the fix touches no contract package and no web file; IMP-38 reran both typechecks), 08-10 (superseded by IMP-36/IMP-39 and API-09's rebuild), 12 (superseded by API-09), 13 (the AJT file ran in API-11's whole suite), 14 (native tool search: the fix changes only how trace IDs are built, which NAT does not assert; its gate keeps it out of API-11), 15 (`scripts/tests`: no file the fix touches).

## Verification

- Evidence judged: `Sufficient` (DR-002). In DR-001 the upstream evidence proved every criterion as written, but the rerun on the merged state found ESC-001 (step 07 (a), steps 16-17): two inputs ingested at one boundary in the same millisecond got the same raw-trace ID, and every later compaction failed. IR-004 fixed it, and its evidence (row ESC-001 below) proves the fix: a deterministic test with a frozen clock, mutations caught, the batch that stalled passing twice, the loop file five times at normal waits, and live stored traces with unique IDs.
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-003 in DR-002; API-REV-002 before; Acceptance-Criteria Proof, Cases API-01..API-08, final confidence 95.5 %, no category under 94 %), the implementation handoff's Checks Run for the reused cases (IMP-21, IMP-28, IMP-30, IMP-31, IMP-34), the code review CRR-003/CRR-005, and this delivery's rerun plan on the merged state.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (in-turn compaction, scripted) | API-01 → `evidence/IMP-21-loop-and-intake-final.log`, `IMP-31-autobyteus-ts-focused-r2.log`, `IMP-34-…-r3.log`; `IMP-30-mutation-checks-r2.log` M3 | `Tests 41 passed (41)`; `Tests 1576 passed (1576)`; `969 passed`; M3 "no compaction at the request boundary" `exit=1` (3 tests fail when the boundary compaction is removed) | Proven |
| AC-002 (built server, live Claude) | API-02 → `API-02-03-06-long-turn-suite/final/run.log`, `final/LT90-receipts.json` `LT90_E2E_001` | `✓ LT90-E2E-001`; `trigger 16289`, crossing `prompt 17336`, `hadThinking true`; `COMPACTION_STATUS` `requested`/`started`/`completed`, all `turn_id: turn_0002`; summary `summaryMode cached`; six calls all `200`; final text `LT90-P1-37 LT90-P2-74 LT90-P3-10 LT90-P4-47` | Proven (stored-history card pre-existing absent: FU-005) |
| AC-003 (budget pre-check; size refusal resend) | API-01 (IMP-21, IMP-30 M7/M9/M18/M19); API-05 `API-05-output-limit-olr-007/run.log`; API-06 `LT90_E2E_003` | Mutations caught (`exit=1`); OLR-E2E-007 recorded in the report as call 4 rewritten `model_context_window_exceeded`, then summary 200, resend 200; `LT90_E2E_003` `refusedRequests: 1`, code `LLM_CONTEXT_WINDOW_EXCEEDED` with the plain message | Proven |
| AC-004 (designer's shape plans) | API-01 planner tests; `autobyteus-ts/tests/unit/memory/working-context-message-window-planner.test.ts` holds the 697,395 / 305,110 shape; IMP-30 M4 | M4 "no calibration (scale 1)" `exit=1` | Proven |
| AC-005 (no-recent plan; cannot fit) | API-01; IMP-30 M1, M15 | M1 "planner never reports cannot_fit" and M15 "partial plan disabled" `exit=1` | Proven |
| AC-006 (failure that fits continues) | API-01; `memory-manager-compaction-coordinator.test.ts` "(AC-006)"; IMP-30 M2, M5 | M2/M5 `exit=1` | Proven |
| AC-007 (hold at hard cap; retry with fresh plan) | API-01; coordinator test "(AC-007)"; IMP-28 `Tests 598 passed \| 73 skipped`; IMP-30 M6 | M6 "server dispatches while a block holds the turn" `exit=1` | Proven |
| AC-008 (messages taken during a tool call, order, after the summary) | API-01 (IMP-21, IMP-28); IMP-30 M10..M14, S2, S3; API-03 | M14 "inputs taken before the compaction step" `exit=1` (28 tests fail); S2 "native backend declares append unsupported" `exit=1` | Proven |
| AC-009 (built server, Team, live) | API-03 → `final/LT90-receipts.json` `LT90_E2E_002` | `noteCounts` at calls 7..10 `[0,0,0]`, `[1,0,0]`, `[1,1,0]`, `[1,1,1]`; `usageTurns` `turn_0001` ×3 then `turn_0002` | Proven |
| AC-010 (late message, Stop) | API-01 (IMP-21, IMP-28); IMP-30 S1; API-03 (note 3 during the final answer starts `turn_0002`) | as above | Proven |
| AC-011 (preserved behavior) | API-01 (IMP-23, IMP-27, IMP-28), API-07 | API-07 `Tests 4 failed \| 673 passed \| 938 skipped`: the 4 failures are machine causes in files the ticket does not touch (FU-006) | Proven |
| AC-012 (inputs kept on failure) | API-01 (IMP-21, IMP-31); IMP-30 M8, M16, M17; API-06 | M8/M16/M17 `exit=1`; `LT90_E2E_003` next request keeps the refused text | Proven |
| ESC-001 fix (AC-008, AC-012, REQ-006/REQ-007), DR-002 | `a3afdbeb06` diff; `IMP-35-mutation-checks-r4.log`; `IMP-36-ts-own-batch-r4-run1.log`/`-run2.log`; `IMP-37-loop-file-5x-r4.log`; new test "both inputs recorded in the same millisecond keep distinct trace ids, so the compaction that selects them runs (ESC-001)" (frozen `Date.now`); `raw-trace-id.test.ts` (3 cases); API-09 `API-09-long-turn-suite-r3/run.log`, `LT90-receipts.json` | one builder `createRawTraceId()` = `rt_<ms>_<uuid>` used by the user trace and by `appendRawTrace`'s default; `== M21 … exit=1`, `== M22 … exit=1`; `Tests 451 passed \| 6 skipped (457)` twice; `run 1..5: Tests 41 passed (41)`; `Tests 4 passed (4)` with LT90-E2E-004; every stored trace ID in `LT90_E2E_002`/`_004` is `rt_<ms>_<uuid>` or a tool-call ID | Proven |

- Accepted unverified risk: **DEC-009** (requirements Decisions): live checks only on Anthropic (the test vault's only key); every other native provider is covered by deterministic converter tests. The report's Dependencies table lists the other providers' live mid-turn shapes as "Not run … Residual risk accepted by DEC-009". The decision covers exactly what was not run.
- More evidence requested (from whom, what, result): `None`
- User check needed: `No`. Every criterion is proven by the evidence; nothing needs the user's accounts or nodes.
- User check reference, when needed: N/A
- Re-verification after later re-integration: none needed in DR-002 (`origin/personal` did not move after the DR-001 merge); the final pre-push check is in Repository Finalization

## Release Decision

- Decision: `No release`
- Decided by: the release guide's default (RELEASE.md "Release Decision": no release when the user does not ask for one). Neither the hand-off nor the requirements ask for a release. `release-notes.md` is written for the next release.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: by delivery, `autobyteus-ts/docs/agent_runtime_loop_and_interrupt.md` and `autobyteus-web/docs/agent_execution_architecture.md`; by the ticket upstream, `autobyteus-ts/docs/agent_memory_design.md`, server `agent_execution.md`, `agent_memory.md`, `skill_update_notices.md`, `TESTING.md`
- No-impact rationale (if applicable): N/A

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes` (DR-002)
- Archived ticket path: `tickets/done/native-long-turn-compaction-and-intake-90/`

## Version / Tag / Release Commit

None (no release).

## Repository Finalization

- Bootstrap context source: the hand-off from `/code_reviewer` (worktree, branch `codex/compaction-target-unattainable-recovery`, base `3c3c1dc497`) and RELEASE.md "Finalization Target"
- Ticket branch: `codex/compaction-target-unattainable-recovery`
- Ticket branch commit result: `Completed`: `dc2c2d17ea` (DR-002 records and archive) on `b22790cb1a` (DR-001) and the IR-004/API-REV-003/CRR-007 commits
- Ticket branch push result: `Completed`: first push of `codex/compaction-target-unattainable-recovery` at `dc2c2d17ea`, after the Secret Gate `origin/personal..HEAD` (63 commits, PASS, `DEL-22`); the record commit was pushed to it afterwards
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No`: `origin/personal` was `526161cb80` at the DR-001 merge, at the start of DR-002 and right before the push
- Delivery-owned edits protected before re-integration: `Not needed` (committed on the ticket branch)
- Re-integration before final merge result: `Not needed`
- Target branch update result: `Completed`: `finalize/native-long-turn-compaction-and-intake-90` created from `origin/personal` `526161cb80`
- Merge into target result: `Completed`: `git merge --no-ff` → `b8bd6d6a35`; its tree equals the ticket branch (`git diff --stat` empty); Secret Gate on the merged state PASS (`DEL-23`)
- Push target branch result: `Completed`: `git push origin HEAD:personal` `526161cb80..b8bd6d6a35` after `git merge-base --is-ancestor origin/personal HEAD`; the record commit followed with the same guard
- User's checkout of the target branch (path): `/home/autobyteus/workspace/autobyteus-workspace`; the terminal message gives the result (this report is committed before that step)
- Repository finalization status: `Completed`
- Blocker (if applicable): None

## Release / Publication / Deployment

- Applicable: `No`
- Method: N/A
- Method reference / command: N/A
- Pipelines triggered and their results: None. `gh run list --branch personal` shows no run for `b8bd6d6a35`: no workflow path filter matches (no Application SDK package, release workflow or lockfile changed)

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| None | — | — | — | — |

- Published artifacts checked against what the release should produce: N/A
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (kept in the archived ticket for the next release)
- Blocker (if applicable): None

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/home/autobyteus/workspace/.codex/worktrees/compaction-target-unattainable-recovery`
- Worktree cleanup result, prune, local and remote branch cleanup: after the record commit; the terminal message gives the results (raw dumps already copied, see Project Release Guide)
- Blocker (if applicable): None

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

### ESC-001: native user-message raw traces of one turn can share an ID; every later compaction then fails and the turn is held

- **Status: resolved** (DR-002): IR-004 `a3afdbeb06`, CRR-006 Pass 10/10, API-REV-003 Pass, CRR-007 Pass. New follow-ups from the fix's review: FU-007 (the server's external-runtime writer keeps its own copy of the ID format) and FU-008 (an unused parameter in `tool-phase.ts:350` that came in from `personal`); neither is urgent.

- Classification: `Local Fix` (code of this ticket's behavior; no requirement or design change)
- Recommended recipient: `/implementation_engineer` (handoff rule: "a code or packaging Local Fix that must be corrected by implementation before finalization can continue")
- What fails: `buildNativeUserMessageTrace` (`autobyteus-ts/src/memory/raw-trace-ingestion.ts:155`) gives every native user trace `id: rt_${Date.now()}`, with no unique part (line 23 uses `rt_${observedAtMs}_${randomUUID()}`; the tool traces add turn and tool-call ids). The line dates from `1cf011588d` (2026-09-12) and was harmless while a turn ingested one user input. This ticket's in-turn intake ingests several inputs at one request boundary (the turn input and the taken messages; AC-008: messages offered together during a tool call; AC-012: a message taken with the turn input), so two user traces can be created in the same millisecond. Then `RunMemoryFileStore.prepareCompactionArchive` (`run-memory-file-store.ts:368`) throws `Active raw traces contain duplicate ID 'rt_<ms>'` for every compaction that selects them. On a request that cannot be sent without compaction (the size-refusal resend, the hard cap), the turn is held with "Compaction failed — send a message to retry", and each retry fails the same way while both traces stay active. That is the stuck state REQ-006/REQ-007 rule out.
- Evidence:
  - Step 07 (`DEL-07-ts-own-and-incoming.log`): `agent-loop-event-sequence.test.ts` "a size refusal keeps both with their images for the resend" did not end in 20 s; alone it passes in 225 ms (`DEL-07b`). Implementation saw the same test time out once in a loaded batch and raised its wait from 10 s to 20 s (`5a76876c70`); the code review and the execution report list "two seeded loop tests wait up to 20 s" as a residual risk. The wait was not the cause.
  - `DEL-16-seeded-test-stall/churn-5-dump.json`: under load the turn ends in `status: error`, `recovery: {state: awaiting_user, code: execution_failure, heldTurnId: turn_0004}`, error `Memory compaction failed [execution_failure]: Active raw traces contain duplicate ID 'rt_1796953407594'.` The dump's tail shows turn_0004's two `memory.ingestUserMessage` entries (the turn input and the taken message) before `llm.request 4`, with only a status event between them.
  - `DEL-17-same-millisecond-repro/`: the same case with `Date.now()` frozen while the boundary ingests the two inputs fails 3 of 3 (`userTraceIds` `["rt_1796953700237","rt_1796953700237"]`). With a unique suffix on that one ID (a temporary change, reverted) it passes, with two distinct IDs and no error.
- Suggested fix shape (implementation decides): give native user traces a unique ID (as line 23 does). Check the other ID writers built from `Date.now()` alone or with repeatable parts, for example `memory-manager.ts:424` `rt_${Date.now()}_${turnId}_${traceType}` for two traces of one type in one turn. Add a durable deterministic test: two inputs ingested at one boundary in the same millisecond, followed by a compaction that succeeds (the `DEL-90 deterministic` case in `DEL-16-seeded-test-stall/diag-copy.diff` is a starting point). Then the 20 s waits of the seeded tests can return to normal.
- Rerun plan for the next round (reusing-test-results.md): the merge `479c19d9c0` is in the branch, and steps 01-06 and 08-15 above stand for every file the fix does not touch. After the fix: the cheap gates (both typechecks), the ticket's own `autobyteus-ts` spec files (step 07), the server steps whose code the fix reaches, and the new deterministic test. Steps 12-14 rerun only if the fix reaches code they exercise.
- Why final handoff could not complete: finalizing would ship a native runtime whose compaction can stop working for the rest of a run after two inputs arrive at one boundary.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `release-notes.md` (written during delivery, before finalization)
- Archived release notes artifact used for release/publication: N/A (no release)
- Release notes status: `Updated`

## Deployment Steps

None.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: none needed; the recovery block and the threshold episode are runtime state, not persisted (code review, persisted-data row: Pass)
- Delivery action required: `None`
- Result and evidence: N/A

## Verification Checks

Before the merge into `personal`: the rerun plan above (including the standing pre-merge checks: the whole `autobyteus-server-ts/tests/architecture` folder and the `scripts/tests` Python family), the Secret Gate on the ticket branch and on the merged state, `check_licensing.py` and `check_repository_artifact_hygiene.py`: architecture folder (steps 11 and 18), `scripts/tests` (step 15), licensing (`DEL-19`), hygiene (`DEL-20`, and again after the archive move: PASS (`DEL-21`)), Secret Gate on the ticket branch (PASS, 63 commits (`DEL-22`)) and on the merged state (PASS (`DEL-23`)).

## Rollback Criteria

Revert the merge commit on `personal` (`git revert -m 1 <merge>`) if native runs show compaction or in-turn intake defects: for example a turn that loops on compaction, a message delivered twice or lost, or a provider rejecting the mid-turn shape. The contract field rename (`position` → `heldTurnId`) is reverted with it, since the web and server ship together. No data migration is involved.

## Final Status

- Verification complete (from the evidence): `Yes` (DR-002)
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: the terminal message gives the result
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: the terminal message itself
- Terminal message/reference: `send_message_to` `/solution_designer` after the record commit
