# Code Review Report — compaction-card-placement-60 (autobyteus-60)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved, SR-002)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (E-0..E-14, census A–E)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-002, D-1..D-4)
- Supplemental Task Artifacts Reviewed As Context: `probes/*.probe.spec.ts.txt`, `follow-ups.md`, `evidence/IMP-*` (rows JSON, rendered screenshot, mutation log)
- Relevant Solution Revision IDs: `SR-001`, `SR-002`
- Design Review Report Reviewed As Context: `design-review-report.md` (round 2, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation engineer, IR-001 ready for source review (Small / High; the Task forbids the shortened route)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Coverage Investigation / Execution Coverage / API/E2E Revision Record / Delivery: N/A (implementation review)
- Failing Scenario IDs / Commands / Evidence: N/A

Reviewed diff: `db4d07c775..f089860e40` (commits `cd09098aec`, `530d849db3`, `f089860e40`); later commits up to `e6726a6c3f` hold only ticket documents and evidence (checked with `git log` and `git diff --stat`). No `dist/` path is committed (`git diff --name-status db4d07c775..HEAD | grep /dist/` is empty; the two `dist/` folders are untracked).

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes` (and the Task forbids the shortened route)
- Classification evidence or correction required: none. Four production files, +34/−13. `High` holds: the changed rule (`findOrCreateAIMessage`) decides block boundaries for live and reload on every runtime, and the previous change to it (681) caused this regression.

## Review Scope

- Changed implementation and behavior reviewed: D-1 `AIMessage.endedAtCompaction`; D-2 `endBlockAtCompaction` in `handleCompactionStatus`; D-3 the continue condition in `findOrCreateAIMessage`; D-4 `compactionStatus = null` in `applyAgentStreamSnapshot`; removal of `AIMessage.imageUrls/audioUrls/videoUrls`.
- Files / areas reviewed: `autobyteus-web/types/conversation.ts`, `services/agentStreaming/handlers/{agentStatusHandler,segmentHandler}.ts`, `services/agentStreaming/agentStreamSnapshotApplication.ts`; specs `services/eventMonitor/__tests__/compactionCardPlacement.spec.ts` (new), `handlers/__tests__/{agentStatusHandler,turnBlockContinuation}.spec.ts`. Traced beyond the diff: `agentStreamMessageProjector.ts` (`foldAgentFrames`, `applyLiveAgentFrame`, the `COMPACTION_STATUS` case), `historyWindow.ts` (`turnOfSegment`, `putEarlierPageFirst`), `earlierHistory.ts`, `recentEventMonitorWindow.ts` (`buildRetainedAIMessage`, placement), `agentContextsStore.upsertProjectionContext` and its two callers, the server's stored compaction frame (`history-run-events.ts:89-99`), and native compaction timing in `autobyteus-ts`.
- Explicit exclusions: `agentRunStreamReconnection.ts` and its spec (another ticket's work; untouched, confirmed); the card's look (FU-001).

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: REQ-001..REQ-004, AC-001..AC-009; DEC-001 (a compaction ends the block, as from June until 681).
- Design-spec behavior map verified against the implementation: yes, each row traced in code (table below).
- Design review report and round confirmed: ARCH-REV-002 Pass (AR-001 resolved by D-4).
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none. ASM-001 (equal millisecond) stays a residual for API/E2E, as designed.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting / New Evidence |
| --- | --- | --- | --- |
| BEH-001 | Confirmed | Live `COMPACTION_STATUS` → `foldAgentFrame` → `handleCompactionStatus` (`agentStatusHandler.ts:96-124`): with `provider` and a center-feed phase whose activity differs from the previous status, `endBlockAtCompaction` (`:261-268`) completes the last agent block and sets `endedAtCompaction`. The next output (A1–A7) → `findOrCreateAIMessage` (`segmentHandler.ts:290-311`): same turn but `endedAtCompaction`, so a new block stamped with its own time → the card, placed before the first later block time (`recentEventMonitorWindow.ts` merge), sits between. The `compacted` frame of the same activity does not close again (`shouldCloseCurrentAIMessageForCenterCompaction`, previous phase is center-feed). Spec P1/P2. | — |
| BEH-002 | Confirmed | First open: both stored frames (`started`/`compacted`, `history-run-events.ts:89-99`, `provider` present with a boundary key) fold through the same handler. Reconnect: `AgentStreamingService.ts:317-321` → `applyAgentStreamSnapshot` resets `compactionStatus` before `foldAgentFrames` (`agentStreamSnapshotApplication.ts:36-38`), so the stored `started` frame differs from `null` and closes the block. The other existing-context replacement, `upsertProjectionContext`, is called only with an empty conversation by `agentRunOpenCoordinator.ts:88` and `runContextHydrationService.ts:122`, and the stream's snapshot then folds through the same `applyAgentStreamSnapshot`, so it is covered too. Earlier pages fold into a fresh context (`earlierHistory.ts:42-45`). Spec R1, R2, S1. | — |
| BEH-003 | Confirmed | The loaded block is complete (synthetic `TURN_COMPLETED`); `endBlockAtCompaction` sets the field regardless of `isComplete` (E-7), returns `true`. Spec R3; `agentStatusHandler.spec.ts` new case. | — |
| BEH-004 | Confirmed | Codex: new execution turn id, so the turn check already fails; unchanged. Spec P3 passes on base and head. | — |
| BEH-005 | Confirmed | The continue branch is kept when `endedAtCompaction` is absent; 681's five cases unchanged in `turnBlockContinuation.spec.ts`. | — |
| BEH-006 | Confirmed | No stored or wire change; old runs fold through the same handlers (IMP-09 conversation-order 52 pass). | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface / Event | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | BEH-001, AC-001 | User | Person watching a Claude run | See where the context was compacted | Live agent stream, Claude `status_compacting`/`compact_boundary` | Normal | DS-001 → DS-002 → DS-003 | `AGENT[before], CARD, AGENT[after]` | autobyteus-68 screenshots; E-1; IMP-07 | Supported Normal Scenario | Use |
| SCN-002 | BEH-001, AC-002 | User | Same | Same, two compactions | Same | Normal | Same, twice | Each card between its parts | E-1 (P2); IMP-07 | Supported Normal Scenario | Use |
| SCN-003 | BEH-002, AC-003 | User | Person opening a run | Read back what happened | Open from history (first open) | Normal | stored frames → same handlers | Same as live | E-3; IMP-07 "Opened from history" | Supported Normal Scenario | Use |
| SCN-004 | BEH-003, AC-004 | User | Same | Same, running turn then compaction | Open a running run | Normal | load (synthetic end) → live compaction → live output | Card between | E-3 R3, E-7; IMP-07 "mid-turn" | Supported Normal Scenario | Use |
| SCN-007 | BEH-002, AC-009 | User | Person keeping a run open | Card stays after a reconnect | Page hidden ≥30 s / lost connection → `AGENT_STREAM_SNAPSHOT` | Normal | DS-004 → DS-001/002 | Card between | E-11, E-12; IMP-07 "reconnected" | Supported Normal Scenario | Use |
| SCN-005 | BEH-004, AC-005 | User | Person watching a Codex run | Same | Codex compaction | Normal | new turn id | Unchanged | E-2 | Supported Normal Scenario | Use |
| SCN-006 | BEH-005, AC-006 | User | Person reopening a running run | One response, one block | Open a running run, no compaction | Normal | load → same-turn live output | One block | E-4 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | A compaction at the start of a turn whose last row is the previous turn's agent block (e.g. a team member's turn opened by an inter-agent message held in an agent block, A7) now marks that block `endedAtCompaction` and returns `conversationChanged: true`, where the base returned `false`. | SCN-001 | Claude compaction before the turn's first output | The block's turn differs, so it was never continued anyway; `conversationChanged` only calls `refreshConversationUpdatedAt` (derived from the latest row's server time, idempotent) and a STRUCTURAL monitor refresh the activity upsert already triggers in a center phase. When the inter-agent row is in the same turn's block, ending it there is the correct placement (card between the message and the reply). | `agentStreamMessageProjector.ts:166-172, 218-240`; `conversationRowTimes.ts:8` | Reject | — | No observable consequence. |
| C-2 | Native AutoByteus compaction frames carry no `provider`, so they never end a block. | REQ-004, Preserved Behavior Boundary | Native compaction | `llm-request-assembler.ts:57-59`: "Compaction runs only on a turn's first LLM call" (`isTurnContinuation ? null : executor`), plus after the final response; never between a turn's outputs, so no card is misplaced. The requirements freeze "a compaction ends the block only where it does today". | code read | Reject | — | Handoff claim verified; unchanged behavior inside the scope guardrail. |
| C-3 | `upsertProjectionContext` replaces the conversation of an existing context without resetting `compactionStatus`. | SCN-007, SCN-003 | Re-open of a run whose stream is not subscribed | Both callers pass an empty conversation, and the run's stream snapshot then folds through `applyAgentStreamSnapshot`, which resets it (D-4). | `agentRunOpenCoordinator.ts:86-96`; `runContextHydrationService.ts:121-127` | Reject | — | Covered by D-4. |
| C-4 | `segmentHandler.ts` is 512 raw lines (510 on base). | Size rule | — | Effective non-empty 464 → 466, under 500; +2. | line counts below | Reject | — | Template measures effective lines; not grown materially. |
| C-5 | Removal of `AIMessage.imageUrls/audioUrls/videoUrls` beyond the design's removal plan. | Principle 7 (touched file) | — | No writer or reader of these `AIMessage` fields: the web hits for `imageUrls` are send parameters of `AgentStreamingService`/`TeamStreamingService`/`teamClientMessageFactory`, not the message type; no `type: 'ai'` literal sets them (`segmentHandler.ts:301`, `localUserSubmission.ts:234`, one fixture page). Typecheck baseline unchanged (IMP-04). | `git grep` over `autobyteus-web` | Reject (as a finding) | — | Correct Principle 7 cleanup in a touched file. |
| C-6 | FU-002: `AIMessage.reasoning` is declared in the touched `conversation.ts` and written only by `buildRetainedAIMessage` (`recentEventMonitorWindow.ts:121`); nothing reads it. Challenged as a possible design sacrifice. | Principle 7 | — | Removing it requires a production edit in `recentEventMonitorWindow.ts`, the placement module the design's Change Scope deliberately leaves alone; the delivered fix is exactly as good without it. | grep of `reasoning` over web production code | Promote | Follow-up (FU-002, already recorded by implementation) | Kept as a follow-up; no new entry needed. |
| C-7 | A tool segment begun before the compaction and finished after it. | SCN-001 | Tool result after a compaction | `findStreamSegment`/`ensureToolLifecycleSegment` search all blocks, so the update lands in the "before" block; no new block is opened for it (census C7). | census C7; code read | Reject | — | Correct behavior. |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved by the implementation | Pass | `Missing Invariant`, no refactor; implementation is exactly D-1..D-4; IMP-03 shows each decision is load-bearing (0 survivors). | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | Probes P1–P3, R1–R3, S1 became assertions with the exact rows of E-6/E-12; stored frames match `history-run-events.ts:89-99` (`started` with `status: started`, then `compacted`, both `provider_event_id` = operation id). | — |
| Data-flow spine inventory clarity and preservation under shared principles | Pass | DS-001, DS-002, DS-004, DS-003 as designed; traced from the WebSocket handler (`AgentStreamingService.ts:317`) and the live frame path to the shown rows. | — |
| Ownership boundary preservation and clarity | Pass | The compaction close writes the fact; only `findOrCreateAIMessage` reads it (`git grep endedAtCompaction`: one write, one read). `markConversationComplete` stays the one completer. `applyAgentStreamSnapshot` owns the reset. | — |
| Off-spine concern clarity | Pass | Token meter mark unchanged; activity upsert unchanged. | — |
| Existing capability/subsystem reuse check | Pass | Reuses `markConversationComplete` and the time-based placement. | — |
| Reusable owned structures check | Pass | No repeated structure. | — |
| Shared-structure/data-model tightness check | Pass | `isComplete` (closed) and `endedAtCompaction` (closed by a compaction, so not continued) each have one meaning; type `true` only; three dead fields removed. | — |
| Repeated coordination ownership check | Pass | The continue rule stays in one function; no caller checks the field. | — |
| Empty indirection check (Core Principle 13) | Pass | `endBlockAtCompaction` is a private helper that owns the D-2 invariant (set even when already complete), not a forwarder. | — |
| Scope-appropriate separation of concerns and file responsibility clarity | Pass | Each change sits in its owner's file. | — |
| Ownership-driven dependency check | Pass | No new imports in production files. | — |
| Visible dependencies check (Core Principle 16) | Pass | No binding, registry or lookup added. | — |
| Authoritative Boundary Rule check | Pass | No caller reaches past `findOrCreateAIMessage`. | — |
| File placement check | Pass | Unchanged placement; new spec beside the presentation it reads. | — |
| Flat-vs-over-split layout judgment | Pass | No new files in production. | — |
| Interface/API/query/command/service-method boundary clarity | Pass | `findOrCreateAIMessage` signature unchanged. | — |
| Naming quality and naming-to-responsibility alignment check (Principle 15) | Pass | `endedAtCompaction` / `endBlockAtCompaction` use "compaction" as the card and activity do; doc comments state the fact, its writer and that it is never stored. | — |
| No unjustified duplication of code / repeated structures in changed scope | Pass | — | — |
| Patch-on-patch complexity control | Pass | One field, one helper, one condition, one reset line. | — |
| Dead code removed in the touched files and modules (Core Principle 7) | Pass | Three unused `AIMessage` fields removed (C-5); `reasoning` is FU-002 with reason (C-6). | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | Seven cases name AC shapes and assert full row lists through the production presentation builder; reconnect case uses the real `applyAgentStreamSnapshot`. 6 of 7 fail on base (IMP-01). | — |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | Pass | Reuses `foldHistory`/`historyFrame`; small local builders for Claude frames. | — |
| No stale, duplicated, or compatibility-only tests are retained in changed scope | Pass | Probe files not committed as specs. | — |
| API/E2E readiness for the next workflow stage | Pass | Handoff names AC-007/AC-009 on a real node, ASM-001, phone probe, Team/Org member views. | — |

## Source File Size And Structure Audit (If Applicable)

| Source File | Before (effective) | After (effective) | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `services/agentStreaming/handlers/segmentHandler.ts` | 464 (510 raw) | 466 (512 raw) | Pass | Pass (+2) | Pass | Pass | — | — |
| `services/agentStreaming/handlers/agentStatusHandler.ts` | 301 | 314 | Pass | Pass (+13) | Pass | Pass | — | — |
| `types/conversation.ts` | 109 | 112 | Pass | Pass (+3) | Pass | Pass | — | — |
| `services/agentStreaming/agentStreamSnapshotApplication.ts` | 53 | 55 | Pass | Pass (+2) | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | — |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules (Core Principle 7) | Pass | C-5; FU-002 |
| Approved persisted-data transition decision is followed without unnecessary migration work | Pass | `Not Affected`; field is in-memory only |
| No version-specific dual reads/writes or request-time old-shape fallback exists | Pass | — |
| Approved transition mechanics match the reviewed design | Pass | N/A (no migration) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None in this ticket's scope. `AIMessage.reasoning` is FU-002 (C-6).

## Docs-Impact Verdict

- Docs impact: `Yes`, already done.
- Why: the design case belongs in the project's design cases.
- Files or areas likely affected: `docs/design-cases.md` (Case 34 addition and Case 41, added by the Solution Designer in `2c2663cd11`; accurate against the code reviewed here).

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| AP-001 (reconnect snapshot fold) | Confirmed | D-4 implemented at `agentStreamSnapshotApplication.ts:36`; S1 green; IMP-03 M-03 caught its removal. |

No new or reclassified premises.

## Review Scorecard (Mandatory)

- Overall score: 9.6 / 10
- Score calculation note: simple average; the decision follows the checks and findings. Bar applied: every category ≥ 9.4 (the user's standing rule).

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| `1` | `Data-Flow Spine Inventory and Clarity` | 9.6 | All four spines hold in code; the reconnect and open-coordinator entries both reach D-4. | Nothing material. | — |
| `2` | `Ownership Clarity and Boundary Encapsulation` | 9.7 | One writer, one reader of the new fact; one completer kept. | — | — |
| `3` | `API / Interface / Query / Command Clarity` | 9.6 | No signature change; return value of the close now means "block changed", which includes the field. | — | — |
| `4` | `Separation of Concerns and File Placement` | 9.6 | Each line sits in its owner. | — | — |
| `5` | `Shared-Structure / Data-Model Tightness and Reusable Owned Structures` | 9.5 | New field has one meaning; three dead fields removed. | `reasoning` stays write-only (FU-002, outside the Change Scope). | Remove via FU-002. |
| `6` | `Naming Quality and Local Readability` | 9.6 | Clear names and exact doc comments (D-4 comment tightened in `530d849db3`). | — | — |
| `7` | `API/E2E Readiness` | 9.5 | Specs and rendered fixture cover all four views; residuals handed on precisely. | Real runtime frames and ASM-001 not exercised yet (API/E2E's stage). | API/E2E runs AC-007/AC-009 on a node. |
| `8` | `Runtime Correctness And Behavioral Fidelity` | 9.6 | Every AC traced; mutations prove each decision; screenshot matches the rows. | ASM-001 residual. | Confirm with real frames. |
| `9` | `No Backward-Compatibility / No Legacy Retention` | 9.8 | None added. | — | — |
| `10` | `Cleanup Completeness` | 9.5 | Dead fields removed with evidence; follow-up recorded. | FU-002 deferred. | — |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-002 (implementation's) was challenged and kept as a follow-up (C-6).

## Classification

N/A — Pass.

## Recommended Recipient

- Pass: API/E2E (primary), implementation informational, per `get_handoff_rules`.

## Residual Risks

- ASM-001: a card at the same millisecond as the next block's first output goes after it. Not seen; API/E2E checks with real frames.
- Grok, DeepSeek Harness and Antigravity are covered by the Claude shape (E-8); only the Claude shape is exercised.
- Not yet run: a real node and runtime, the phone probe, Team/Org member views (API/E2E).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.6 average; lowest categories 9.5 (all ≥ 9.4)
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer
- Notes: reviewed code head `f089860e40`; branch head at review `e6726a6c3f` (documents only after the code head).
