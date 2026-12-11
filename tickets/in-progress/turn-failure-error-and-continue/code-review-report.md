# Code Review Report — autobyteus-83 `turn-failure-error-and-continue`

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (REQ-001..REQ-011, UC-001..UC-015, AC-001..AC-017, DEC-001..DEC-020)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-001..SR-011, all sections)
- Supplemental Task Artifacts Reviewed As Context: Product UI/UX spec `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (UXJ-003, UXJ-005, TR-007, TR-008); `follow-ups.md` (FU-001..FU-005); `product-design-request.md`
- Relevant Solution Revision IDs: `SR-009`, `SR-010`, `SR-011` (over `SR-001`..`SR-008`)
- Design Review Report Reviewed As Context: `design-review-report.md` (`ARCH-REV-008` Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-001`..`ARCH-REV-008`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`, `IR-002`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`. No earlier code-review result exists. The handoff message says earlier rounds were reviewed, but no `code-review-report.md` exists, and `IR-002` says this is the "first handoff of the ticket to review".
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation handoff `IR-002` from `/implementation_engineer`; worktree `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`, branch `codex/turn-failure-error-and-continue`, HEAD `4b86a3293a`, base `origin/personal` `5fb7eccc55`
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: `1`
- Coverage Investigation / Execution Coverage / API/E2E Revision Record / Delivery Revision Record: N/A (implementation review)
- Failing Case IDs / Exact Failing Commands / Failure Evidence Paths: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The change touches 188 web files and the server's run, memory, stream and collaboration modules, and it changes persisted raw traces (`turn_failure`). Large/High is right.

## Review Scope

- Changed implementation and behavior reviewed:
  - The failed turn as a `turn_failure` raw trace: the writer (`AgentRunMemoryRecorder`, accumulator, `ExternalRuntimeMemoryWriter.appendTurnFailure`, the native failure listener) and the backward reader (`turn-failure-records.ts` over `scanJsonlRecordsFromEnd`, `scanActiveRawTracesFromEnd`, `scanCompleteArchiveSegmentFromEnd`).
  - Claims (`TurnFailureClaims`) and the continuation (`FailedTurnContinuation`, `continue-notice`, `LiveAgentRoots`).
  - `CONTINUE_TURN` / `CONTINUE_TURN_RESULT` on the agent, Team and Org streams.
  - `AgentTurnFailures` / lifecycle state and the status `error`.
  - The `last_turn_failed` carriers, including the Task root's `lastTurnFailed`.
  - Replay placement.
  - The Model Routing listener's claim.
  - The preface rule.
  - Web: the fold (`turnFailureHandler`), the card, picker and button, `continueFailedTurn`, `displayedRunStatus`, `FullMessageToggle`, `handleError`.
- Files / areas reviewed:
  - `autobyteus-ts/src/memory/**` (jsonl scan, run-memory-file-store, raw-trace-item, turn-failure-trace)
  - `autobyteus-server-ts/src/agent-execution/{turn-failures,domain,events/processors/lifecycle-status,services,runtime}`
  - `agent-memory/services/agent-run-memory-recorder.ts`, the runtime-memory accumulator and writer
  - `services/agent-streaming/*` (continue-turn-command, team, org and collaboration handlers)
  - `agent-team-execution/domain/{root-team-run,team-member-memory-dirs}.ts`
  - `agent-collaboration/execution/*` (handle, overlay, event, run-status-service)
  - `projects/services/{project-task-service,task-root-view-builder}.ts`
  - `run-history/projection/**`
  - `run-events/listeners/usage-limit-switch-listener.ts`
  - `compositions/*`
  - web `services/agentStreaming/**`, `services/runContinuation/**`, `components/conversation/**`, `utils/runStatusDisplay.ts`, stores
  - test structure of the changed specs
- Explicit exclusions: generated GraphQL and contract `dist` files (they are tracked by design and checked for consistency only); locale catalogs beyond the keys the card uses.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. A failed turn is one card with Error status, live and after reload/restart. Continue and Switch-and-continue work for a run that is live or stopped, standalone, Team member or Org unit (REQ-005, REQ-009). There is one claim per failure (DEC-016). The record lives in the run's raw traces (DEC-020).
- Design spec's use cases and production paths verified against the implementation: DS-002..DS-008 traced in the code. Every SR-010 walk row was traced by hand in `turn-failure-records.ts` `walkTurn`: open; not failed; late classification after T2; claim(T) continued; UC-012 in both orders; two switches; late classification after a switch; the R-18 notice under T. All are correct.
- Design review report and round confirmed: `ARCH-REV-008` Pass on `SR-011`.
- Behavior-basis status: `Confirmed`. The approved behavior is clear; two paths in the code contradict it (CR-001, CR-005), and those are implementation defects, not basis gaps.
- Changed or newly discovered behavior, if any: none.
- Remaining material ambiguity, if any: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence (Only When Applicable) |
| --- | --- | --- | --- |
| UC-001, UC-002 | Confirmed | `AgentTurnFailures` → `TURN_FAILED` before the triggering event (`lifecycle-status-event-transformer.ts`); accumulator flushes the turn's segments then `appendTurnFailure`; native: `llm-phase.ts settleFailed` restore → error notify → `isError` final, and `llm-response-pipeline.ts:38` skips processors on `isError`, so the listener's record is last | — |
| UC-003 (reload / restart shows the card) | Confirmed | `TurnFailureReplayPlacement` folds by turn id and places after the turn's last row; `agent-run-resource-manager` `openTurnFailureOf` → `restoreOpenTurnFailure` on attach | — |
| UC-004, UC-005 (Continue on a live or stopped run) | Confirmed for a standalone agent; **Contradicted for a Team member / Org unit that is not live** | standalone: `continue-turn-command.ts` → `resolveRootAndEnsureAgent` (recorder attached) → claim. Team: `agent-team-stream-handler.ts:265-271` restores the root only; `TurnFailureClaims.claim` reads `recorder.memoryDirOf` (`turn-failure-claims.ts:42-43`), which is null for a member that has not started | CR-001 |
| UC-009, UC-010 (Model Routing claim) | Confirmed | `usage-limit-switch-listener.ts` `claimOpen` → choose/switch → `markContinued` or `release` (the run is live when the event fires, so the recorder is attached) | — |
| UC-011 (two clicks / two screens) | Confirmed | claims are keyed per run+turn; `already_continued` from `turnFailureStateOf` | — |
| UC-012 (late classification) | Confirmed | walk rows; web `handleTurnFailed` updates the existing card | — |
| UC-013 (Switch and continue) | Confirmed for a standalone agent; **Contradicted for a not-live member** (same as CR-001); **a refused switch contradicts TR-008** | `FailedTurnContinuation.continueTurn` → `LiveAgentRoots.switchAgentRuntime`; web `TurnFailureSegment.vue:146` closes the form on any `switch → null` | CR-001, CR-005 |
| UC-014 (nothing can run) | Confirmed | `TurnFailureSwitchPicker.vue` empty state | — |
| UC-015 (full message) | Confirmed | `prefaceShownWithInput`; `FullMessageToggle` on user, notice and inter-agent rows | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Entry Surface | Shape | Forward Production Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-01 | REQ-005, REQ-009, UC-004, UC-005, UC-013, AC-013 | User | the user | continue a Team member's failed turn after the Team was stopped or the server restarted (the user's own PRB-002 case: a stopped member hit a usage limit) | card Continue / Switch and continue in the Team view | Normal | `CONTINUE_TURN` → `continueMemberTurn` → `restoreForInput` (members start lazily: `configured-agent-execution-handle.ts:147-157`, `team-run-member-authority.ts`) → `continueTurn` → `claim` → `memoryDirOf` null | the turn continues | requirements REQ-005 ("live or stopped"), REQ-009 (standalone/member/unit); PRB-002 probe | Supported Normal Scenario | Use |
| SC-02 | REQ-009, UC-013; UI spec UXJ-005, TR-008, VIS-014 | User | the user | pick another model after the node refused the first pick | Switch form → Switch and continue | Normal | `CONTINUE_TURN` (switch) → `switch_refused` → web `handleContinueTurnResult` → `pending = null` → watcher closes the form | "Couldn't switch: … Nothing changed." and the form stays open | approved UI spec TR-008 ("the form stays open") | Supported Normal Scenario | Use |
| SC-03 | design-spec Dependency Rules, design-spec.md:365 | Contract | — | "a new two-way module pair is a Design Impact" | — | — | module graph | no new pair | design-spec.md:365 | Contract | Use |
| SC-04 | engineering contract: the `>500` source limit | Contract | — | file size | — | — | — | ≤ 500 effective lines | skill rule | Contract | Use |
| SC-05 | DESIGN.md rule 11, Principle 17 | Contract | — | no dead code in touched files | — | — | — | — | DESIGN.md | Contract | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Claim reads the memory dir from the recorder, which knows only attached runs; Team/Org Continue does not make the member ready | SC-01 | user clicks Continue on a stopped member's card | claim → `not_continuable` → "This turn can no longer be continued." while the card offered Continue; the failure can never be continued from the card | `turn-failure-claims.ts:42-43`; `agent-run-memory-recorder.ts:95,107`; `agent-team-stream-handler.ts:265-271` (no `ensureAgentReady`, which exists at `root-team-run.ts:380`); `agent-org-stream-handler.ts:250-254`; scratch run with a real `AgentRunMemoryRecorder` (nothing attached) + `RunTraceFixture` user/failure: `{"open":"t1","claim":{"kind":"not_continuable"}}` (`evidence/code-review/CRR-001-claim-not-attached.json`); the handler unit tests mock `continueTurn` | Promote | This ticket | CR-001 |
| C-02 | New depth-2 module pairs `agent-execution/domain ↔ agent-execution/turn-failures` and `agent-collaboration/execution ↔ agent-execution/turn-failures` | SC-03 | — | the low-level reader shares a module with the orchestrator that imports `domain` and `agent-collaboration`, so `turn-failures` enters a cycle | `evidence/code-review/CRR-001-module-graph-result.txt` (depth 2: pairs 114 → 116, SCC 240 → 241, `agent-execution/turn-failures` enters a cycle; depth 1 unchanged 82/82) | Promote | This ticket | CR-002 |
| C-03 | `root-team-run.ts` 500 → 503 effective non-empty lines | SC-04 | — | the change takes the file over the limit | count below | Promote | This ticket | CR-003 |
| C-04 | Dead code in touched files: `FailedTurnContinuation` dependency `failureOf?` (no caller passes it); `AgentTurnLifecycleState.openTurnFailureId` (test-only); `AgentMemoryService.getRunDir` (no caller); unused `TaskRootStatus` import | SC-05 | — | — | grep and `tsc --noUnusedLocals` (base 2 → head 1 occurrence of `TaskRootStatus`) | Promote | This ticket | CR-004 |
| C-05 | A refused switch closes the Switch form | SC-02 | node answers `switch_refused` | the user must reopen the form to pick another model; contradicts TR-008; the handler's own comment says the form is kept | `TurnFailureSegment.vue:146`; `turnFailureHandler.ts:68`; `TurnFailureSegment.spec.ts:147-160` asserts the closing | Promote | This ticket | CR-005 |
| C-06 | `scanJsonlRecordsFromEnd` stops at damage before the last line (the old reader skipped any bad line) | DESIGN.md rule 7 | — | needs a corrupted middle line; the last-line case (a torn write) is handled | code | Reject | — | Contrived: only a torn final write is a supported damage case |
| C-07 | `last_turn_failed` getters do file I/O on snapshots (Team tail reads) | — | — | lazy (`flagOnFirstRead`), only on paths a client asks; ~0.56 ms per read (design measure) | code | Reject | — | Speculative performance concern without a supported large-Team measurement showing harm |
| C-08 | Native record `seq` may repeat a native `seq` | — | — | nothing reads `seq` as unique (ordering by `ts`, identity by `id`) | grep | Reject | — | Accepted residual (handoff note 7) |
| C-09 | R-18 refusal text after a restart reads "Already continued." instead of "can no longer be continued." | SR-011 | — | both refuse; accepted residual in SR-011 | design | Reject | — | Recorded residual whose reason holds |
| C-10 | Journal line `Record (turn_failure): <message>` | SR-009 | — | designed and accepted | `work-journal-file-renderer.test.ts` | Reject | — | Approved by the design |
| C-11 | `mobile-demo` crawl "can't" findings (IMP-21) | — | — | the banned word comes from base demo text (`demo/world/conversations.ts`, `workPacketOf`) and the unchanged probe regex (`mobile-demo-probe-support.mjs:27`); `FullMessageToggle` shows only with a preface, and the demo packet has none | `git show 5fb7eccc55:…` | Promote | Follow-up | FU-006 (urgent: a gate red on the base commit) |
| C-12 | `api/graphql ↔ compositions` and the other kept module cycles | — | — | not created or grown at depth 1 | graph result | Reject (already FU-005) | Follow-up | FU-005 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | CR-001 (a not-live Team member / Org unit cannot be continued); CR-005 (a refused switch closes the form). Everything else traced correct: SR-010 walk rows, native order, the replay fold, Model Routing claim/release, `displayedRunStatus`, `handleError` suppression, `continueFailedTurn` | CR-001, CR-005 |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Fail | UI spec TR-008 / UXJ-005 (VIS-014): "the form stays open" on `switch_refused`; the code closes it (CR-005) | CR-005 |
| Data contract followed | 2 | Pass | `turn_failure` fields only on that trace type (`raw-trace-item.ts`); one shape builder (`appendTurnFailure`); `preface` on user/notice traces; `CONTINUE_TURN_RESULT` outcomes match design-spec:137 | — |
| Persisted-data transition decision followed | 2 | Pass | DEC-020: no migration. Readers treat "no record" and "no preface" as none; old `turn_failures.jsonl` code removed | — |
| Reusable owned structures | 2 | Pass | one `TURN_FAILURE_TRACE_TYPE`; one `CONTINUE_TEXT` moved into `agent-execution/domain/continue-notice-text.ts` | — |
| Shared-structure tightness | 2 | Pass | `TaskRootLiveStatus` adds one flag; no parallel shapes | — |
| Data-flow spine preserved | 3 | Pass | DS-003 writer → recorder only; DS-007 handler → continuation → claim → switch/post → `markContinued` in design order | — |
| Off-spine concern clarity | 3 | Pass | native failure listener is failure-only, writer created lazily | — |
| Task design health | 4 | Pass | design-spec health assessment kept | — |
| Ownership boundary preservation | 4 | Pass | one decider (`AgentTurnFailures`), one writer (recorder), one reader (`turn-failure-records.ts`), one continuation owner. The memory-dir double source in `continueTurn` (the handler's dir vs the recorder's) is CR-001's cause and is scored there | fixed with CR-001 |
| Existing capability reuse | 4 | Pass | reuses `RunMemoryFileStore`, `ExternalRuntimeMemoryWriter`, `LiveAgentRoots`, `ChatModelMenu` | — |
| Repeated coordination ownership | 4 | Pass | three stream facades call one `FailedTurnContinuation` | — |
| No unjustified duplication | 4 | Pass | `markConversationComplete` extracted to `conversationCompletion.ts`, not copied | — |
| Empty indirection | 4 | Pass | `team-member-memory-dirs.ts` resolves a placement (not pass-through) | — |
| Authoritative Boundary Rule | 4 | Pass | no caller uses both `TurnFailureClaims` and the recorder's internals | — |
| Dependency graph check | 5 | Fail | AST module graph, base `5fb7eccc55` vs HEAD (type-only and dynamic imports counted). Depth 1: no new pair (82/82), SCC 88/88. Depth 2: two new pairs (see C-02). Pair 1's only back edge is `domain/agent-run.ts:40 → turn-failure-records.ts` (`turnFailedOf`). Pair 2's back edge is `failed-turn-continuation.ts:1` (type import of `LiveAgentRoots`); its forward edges are `configured-agent-execution-handle.ts:52`, `configured-agent-status-overlay`, `run-status-service`, and `collaboration-agent-execution-event.ts:13` (`flagOnFirstRead`). The handoff's note 12 says the pairs "lie inside" the existing depth-1 pair `agent-execution ↔ agent-collaboration`. That does not hold for pair 1, which is inside `agent-execution`. Neither pair was accepted by an architecture review: ARCH-REV-001 checked depth 1 only. design-spec.md:365 makes a new pair a Design Impact | CR-002 |
| Visible dependencies | 5 | Pass | recorder passed into `ProcessRunSupervisor`, claims and listener by constructor | — |
| Interface clarity | 6 | Pass | `CONTINUE_TURN` one subject (agent run + turn); `claim` / `claimOpen` distinct | — |
| Separation of concerns / file responsibility | 7 | Fail | `root-team-run.ts` taken over 500 (CR-003) | CR-003 |
| File placement | 7 | Pass (placement of the reader scored under CR-002) | — | — |
| Flat-vs-over-split | 7 | Pass | `turn-failures/` has four files with one owner each | — |
| Naming | 8 | Pass | `turnFailedOf`, `openTurnFailureOf`, `FailedTurnContinuation`, `displayedRunStatus` read as their responsibility | — |
| Patch-on-patch | 9 | Pass | the SR-008 file store was removed, not wrapped | — |
| Test scenarios clear and requirement-aligned | 11 | Pass, except the case scored under CR-005 (`TurnFailureSegment.spec.ts:147-160` asserts the closing that TR-008 forbids), and CR-001's missing case (no test drives a not-attached member through the claim). Both are part of those findings' required actions | — |
| Test fixtures reusable / coherent | 11 | Pass | `RunTraceFixture` reused across reader, claims and replay tests | — |
| No stale / compat-only tests | 11 | Pass | old-format tests deleted or rewritten (handoff note 13) | — |
| API/E2E readiness | 11 | Pass after the fixes | real-stack Team-member Continue (AC-016 b, PRB-002) is left to API/E2E; CR-001 must be fixed first | — |

## Source File Size And Structure Audit (If Applicable)

Effective lines are non-empty lines (`grep -cv '^\s*$'`), as in earlier reviews. The handoff's "433 effective" leaves out comment lines too, which this audit does not. The table lists changed source files above 400 lines, or with more than 150 added lines.

| Source File | Before | After | `>500` Check | `>220` Delta | SoC | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/agent-team-execution/domain/root-team-run.ts` | 500 | 503 | Fail — this change takes it over or grows it | Pass (+5/−1) | Pass | Pass | Local Fix | CR-003 |
| `autobyteus-server-ts/src/agent-execution/runtime/process-run-supervisor.ts` | 500 | 499 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/services/standalone-agent-run-lifecycle-service.ts` | 499 | 499 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/services/agent-streaming/agent-stream-handler.ts` | 492 | 498 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/stores/agentTeamRunStore.ts` | 477 | 488 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/stores/agentOrgContextsStore.ts` | 479 | 487 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/domain/agent-run.ts` | 472 | 475 | Pass | Pass | Pass | Pass (its import is CR-002) | — | — |
| `autobyteus-server-ts/src/projects/services/project-task-service.ts` | 469 | 474 | Pass | Pass | Pass | Pass | — | CR-004 (import) |
| `autobyteus-server-ts/src/agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | 461 | 472 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/components/chat/ChatModelMenu.vue` | 428 | 456 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/store/run-memory-file-store.ts` | 432 | 448 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-collaboration/execution/run-status-service.ts` | 398 | 420 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/turn-failures/turn-failure-records.ts` | 0 | 189 | Pass | Pass | Pass | see CR-002 | — | — |

All other changed source files are under 400 effective lines, with small deltas.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Old runs read as "no failure" through the general reader; no dual read of `turn_failures.jsonl` |
| No legacy old-behavior retention in changed scope | Pass | `TurnFailureRecorder` / `TurnFailureStore` / `turn_failures.jsonl` removed |
| Dead code removed in the touched files and modules | Fail | CR-004 |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `failureOf?` dependency, `autobyteus-server-ts/src/agent-execution/turn-failures/failed-turn-continuation.ts:42,75` | DeadCode (UnusedFlag-like seam) | no product or test caller passes `failureOf` | DESIGN.md rule 11: a seam no caller uses | remove; call `turnFailureOf` directly |
| `get openTurnFailureId()`, `autobyteus-server-ts/src/agent-execution/events/processors/lifecycle-status/agent-turn-lifecycle-state.ts:312` | UnusedHelper | only `tests/unit/agent-execution/events/turn-failures.test.ts:74,88,99` read it | DESIGN.md rule 11: a member only tests read | remove; assert through `status` / `failableTurnId` or the emitted events |
| `AgentMemoryService.getRunDir`, `autobyteus-server-ts/src/agent-memory/services/agent-memory-service.ts:29-31` (added by `aafe61050b`) | UnusedHelper | no `src` caller; every `.getRunDir(` call goes to the store | dead code added by this change | remove |
| `TaskRootStatus` import, `autobyteus-server-ts/src/projects/services/project-task-service.ts:10` | DeadCode | `tsc --noUnusedLocals`; this change replaced its only use with `TaskRootLiveStatus` | dead import left by this change | remove |

## Docs-Impact Verdict

- Docs impact: `Yes`, already done: `run_events.md`, `agent_memory.md`, `agent_execution.md`, `model_routing.md`, `run_history.md`, `autobyteus-ts/docs/agent_memory_design.md`, `GLOSSARY.md`.
- Why: a new trace type, a new command and result, and a new status rule.
- Files or areas likely affected by the fixes: `agent_memory.md` / `run_events.md`, if CR-002 moves the reader or CR-001 changes where the claim gets the memory dir.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| ARCH-REV-001..008 premises | Confirmed | — |

None new.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 7 | CR-001 (High), CR-005 (High) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 8 | CR-002 (Medium) |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 8 | CR-003 (Medium) |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 8 | CR-004 (Medium) |
| 11 | Tests And API/E2E Readiness | 10 | — (the test corrections are part of CR-001 and CR-005) |

Overall: 9.2 / 10 (101 / 11). The review fails: there are open High and Medium findings.

## Findings

### CR-001 — A not-live Team member's or Org unit's failed turn cannot be continued

- Severity / category: `High`, category 1.
- Protects:
  - REQ-005 ("live or stopped")
  - REQ-009 (standalone, member, unit)
  - UC-004, UC-005, UC-013, AC-012 (b), AC-013
  - candidate C-01, scenario SC-01
- Problem:
  - `TurnFailureClaims.claim` gets the run's memory directory from `AgentRunMemoryRecorder.memoryDirOf` (`turn-failure-claims.ts:42-43`). That is null for a run the recorder has not attached, or has detached after its queue drained (`agent-run-memory-recorder.ts:95,107`).
  - The Team stream's `continueMemberTurn` restores only the Team root (`agent-team-stream-handler.ts:265-271`). Members start lazily, on their first input (`configured-agent-execution-handle.ts:147-157`), and the handler never calls `ensureAgentReady` (`root-team-run.ts:380`).
  - The Org handler does the same (`agent-org-stream-handler.ts:250-254`).
  - So after a Team is stopped, the server restarts, or a member is stopped, the card offers Continue, and the click answers "This turn can no longer be continued." The failure stays open for good. This is the user's own PRB-002 case.
  - Reproduced with a real recorder (nothing attached) and a `RunTraceFixture` user/failure: the record is open (`t1`), and `claim` answers `not_continuable` (`evidence/code-review/CRR-001-claim-not-attached.json`).
  - No test catches it: the handler tests mock `continueTurn`.
  - The root cause is ownership. `continueTurn` takes `memoryDir` from the handler (used only for `failureOf`), while the claim reads it again from the recorder. There are two sources for one fact.
- Required action:
  - Use one source for the run's memory directory along the continuation. Either the claim receives the directory the handler already resolved, or the Team and Org handlers make the member ready (`ensureAgentReady`) before claiming, so the recorder knows it.
  - Pick whichever keeps the design's admission order, and say which in the handoff.
  - Add a test that drives a not-live member through the real claim. Unit level is enough: real `TurnFailureClaims` and recorder, not attached.
  - Proportionate: this is the ticket's core use case.
- Classification / owner: `Local Fix`, implementation.

### CR-002 — The reader and the continuation share `agent-execution/turn-failures`, creating two new module cycles

- Severity / category: `Medium`, category 5.
- Protects: design-spec.md:365 ("a new two-way module pair is a Design Impact"), Principle 11; candidate C-02.
- Problem:
  - The module graph at depth 2 gains `agent-execution/domain ↔ agent-execution/turn-failures` and `agent-collaboration/execution ↔ agent-execution/turn-failures`, and `turn-failures` enters a cycle. Evidence: `evidence/code-review/CRR-001-module-graph-result.txt`, built by `CRR-001-module-graph.cjs` and `CRR-001-module-graph-compare.cjs`.
  - The cause is placement. The low-level, stateless reader (`turn-failure-records.ts`: `turnFailedOf`, `openTurnFailureOf`, `flagOnFirstRead`) imports only `autobyteus-ts` and `agent-execution/domain` constants, and `domain` and `agent-collaboration` both read it. It sits in the same module as the high-level orchestrator (`FailedTurnContinuation`), which imports `domain` and `agent-collaboration` (`LiveAgentRoots`).
  - The design's own Dependency Rules plan both directions (`turn-failures/* → live-agent-roots.ts`, and the producers in agent-collaboration → `turn-failure-records.ts`), so the plan itself creates pair 2. Pair 1 comes from `AgentRun` importing the reader (`agent-run.ts:40`), which the plan's "producers: agent-execution" allows only loosely.
- Required action:
  - The Solution Designer decides where the reader lives so that neither pair forms, for example beside its constants in `agent-execution/domain`, or in a leaf module the orchestrator, `domain` and the producers all depend on. The Dependency Rules are then updated.
  - The implementation moves it, and checks the module graph at depth 2.
  - Proportionate: it is a file move with import updates, and it keeps a new cycle out of the core modules.
- Classification / owner: `Design Impact` (the design's own rule; the planned graph creates the pair), Solution Designer.

### CR-003 — `root-team-run.ts` is taken over the 500-line limit

- Severity / category: `Medium`, category 7.
- Protects: the `>500` source limit; candidate C-03.
- Problem:
  - 500 → 503 effective non-empty lines: an import, plus `memberMemoryDirOf` with its comment (`root-team-run.ts:20,507-508`).
  - The handoff counts 433 "effective" by also leaving out comments. This review counts non-empty lines, as earlier reviews of this repository did (for example `segmentHandler.ts`, 512 raw / 466 effective).
- Required action:
  - Bring the file back to ≤ 500. The CR-001 fix may move or remove `memberMemoryDirOf`; if not, put the member-dir lookup in its owned file (`team-member-memory-dirs.ts`, already added) and resolve it without growing `RootTeamRun`.
  - Proportionate: a few lines.
- Classification / owner: `Local Fix`, implementation.

### CR-004 — Dead code left by this change in touched files

- Severity / category: `Medium`, category 10.
- Protects: DESIGN.md rule 11, Principle 17; candidate C-04.
- Problem: four items, listed in the Dead / Obsolete table:
  - `failureOf?` (`failed-turn-continuation.ts:42,75`)
  - `openTurnFailureId` (`agent-turn-lifecycle-state.ts:312`, read only by tests)
  - `AgentMemoryService.getRunDir` (`agent-memory-service.ts:29-31`)
  - the `TaskRootStatus` import (`project-task-service.ts:10`)
- Required action: remove them, and assert through behavior where a test read the getter.
- Classification / owner: `Local Fix`, implementation.

### CR-005 — A refused switch closes the Switch form

- Severity / category: `High`, category 1.
- Protects: REQ-009, UC-013, and the approved UI spec UXJ-005 / TR-008 / VIS-014 ("Couldn't switch: … Nothing changed." — "the form stays open"; next: "choose another model, Cancel, Continue"); candidate C-05, scenario SC-02.
- Problem:
  - `TurnFailureSegment.vue:146` closes the picker whenever `pending` goes from `switch` to `null`. That happens on a refusal too (`handleContinueTurnResult` sets `pending = null` for every outcome).
  - The handler's own comment says "a refused switch keeps its form" (`turnFailureHandler.ts:68`), and the spec test asserts the opposite of TR-008 (`TurnFailureSegment.spec.ts:147-160`, "a refusal closes the form").
  - The user loses the form and must reopen it to pick another model.
  - No deviation is recorded.
- Required action:
  - Close the form only when the switch is accepted, that is when the card becomes `continued`, which the existing `watch(open)` already does. Keep it open on a refusal.
  - Correct the spec case to assert TR-008.
  - Proportionate: a one-line condition and one test.
- Classification / owner: `Local Fix`, implementation.

## Follow-ups

- Follow-ups this review added: `FU-006` (urgent). The default `test:e2e:mobile-demo` crawl fails on the base commit: base demo text contains "can't", and the probe bans that word. See C-11.
- Kept: `FU-005` (pre-existing depth-1 module cycles, including `api/graphql ↔ compositions`).

## Classification

- The review fails. Classifications: `Design Impact` (CR-002); `Local Fix`, implementation-owned (CR-001, CR-003, CR-004, CR-005).

## Recommended Recipient

- `/solution_designer` (rule: "review identifies a Design Impact … that requires upstream … design revision"). CR-002 needs the design's placement and Dependency Rules updated. The Solution Designer then hands the revised package and the four Local Fixes to implementation in one round.
- The same message carries urgent follow-up FU-006.

Routing note: after the fixes, the work returns through implementation review (expected `Targeted Delta Review` unless the reader move spreads) and then API/E2E.

## Residual Risks

- The R-18 refusal text after a restart: accepted in SR-011; both texts refuse.
- The native record's `seq` may repeat a native `seq`: nothing reads `seq` as unique.
- The journal line `Record (turn_failure): <message>`: designed.
- Tail reads on Team snapshots: lazy, not measured on a large Team. API/E2E may measure one large Team if cheap.
- Real-stack Team-member Continue (PRB-002, AC-016 b) has not run. It is the case CR-001 breaks, so API/E2E must cover it after the fix.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.2/10`; categories below 10:
  - 1 = 7 (CR-001, CR-005)
  - 5 = 8 (CR-002)
  - 7 = 8 (CR-003)
  - 10 = 8 (CR-004)
- Failure Origin: N/A
- Recommended Recipient: `/solution_designer`
- Notes:
  - The storage rework itself (writer, backward reader, walk rows, replay, claims for live runs, Model Routing claim) is sound and well tested.
  - The failures are one lifecycle gap on the Team and Org paths, one UI deviation, one placement cycle, one file over the size limit and leftover dead code.
