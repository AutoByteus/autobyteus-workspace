# Design Review Report — compaction-card-placement-60 (autobyteus-60)

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/autobyteus-60/tickets/in-progress/compaction-card-placement-60/requirements-doc.md` (Approved, SR-001)
- Upstream Investigation Notes: `…/compaction-card-placement-60/investigation-notes.md`
- Upstream Solution Revision Record: `…/compaction-card-placement-60/solution-revision-record.md` (SR-001)
- Reviewed Design Spec: `…/compaction-card-placement-60/design-spec.md` (SR-001, commit `a9fead068b`)
- Supplemental Task Artifacts Reviewed: `probes/ab68CompactionOrder.probe.spec.ts.txt`, `probes/ab60ReloadOrder.probe.spec.ts.txt`, `follow-ups.md`, `handoff-architecture-review.md`
- Relevant Solution Revision IDs: `SR-001`
- Architecture Review Revision Record: `…/compaction-card-placement-60/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Solution Designer handoff, 2026-12-06 (`architectural_risk=High`)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree `/home/autobyteus/workspace/autobyteus-60` at `a9fead068b` (base `db4d07c775`). I opened every cited line below and ran one probe of my own (premise AP-001), which I then deleted. The worktree is unchanged apart from these two review files.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `High`
- Classification rationale reviewed: three production files, one field, one helper, one condition (`Small`). The changed rule decides block boundaries for live and reload on every runtime, has seven continuing callers, and its last change (681) caused this regression (`High`). The Task also forbids the shortened route.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: **not confirmed**. Five rows are Confirmed; BEH-002 Needs Correction (AR-001). The approved intent itself is clear and consistent. What is missing is one supported production path of BEH-002 in the design's map.
- Approved requirements / intended behavior understood: Yes. The card sits between the output before and after a provider compaction, live and after a reload, for one or several compactions (REQ-001, REQ-002). 681's one-block-per-response across a load stays (REQ-003). Codex and replay of old runs are unchanged (REQ-004). DEC-001 lets a compaction split a response again; this is the tested contract from June.
- Relevant existing behavior and evidence confirmed: Yes. Checked against the code:
  - `findOrCreateAIMessage` continues a complete block of the same turn (`segmentHandler.ts:289-311`).
  - The compaction close is `Boolean(payload.provider) && shouldClose… && markConversationComplete` (`agentStatusHandler.ts:109-112`).
  - `shouldCloseCurrentAIMessageForCenterCompaction` compares against `previousStatus` (`:256-267`).
  - Cards are placed by strict `<` time (`recentEventMonitorWindow.ts:127-142`).
  - Segments take their block's time (`:76-90`).
  - Stored frames carry `provider` whenever a boundary key exists (`history-run-events.ts:89-99`). Claude, Grok, DeepSeek Harness and Antigravity all set boundary keys.
- Scope guardrail confirmed: Yes. UC-001 and UC-002 are in scope. The card's look, the tool-error close (B6), the server, the wire and `agentRunStreamReconnection.ts` are out of scope.
- Approved change, preserved behavior and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: Yes. AR-001 traces to REQ-002, BEH-002 and AC-003, and also to REQ-001 for a live view that reconnects.
- Remaining material ambiguity: None in the requirements.
- Statements about existing code, opened at their cited lines: all cited lines are accurate. One statement is incomplete: Section D says "live and reload use the same path". Reload has two folds:
  - the first open, into a fresh context;
  - a reconnect snapshot, into the **existing** context, which keeps `context.state.compactionStatus`.

  The design traces only the first (AR-001).

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Pass | Pass (E-1, P1/P2) | Pass for an uninterrupted live view | Confirmed | — |
| BEH-002 | User | Pass | Pass for the first open (E-3); **Fail** for a reconnect snapshot (AP-001) | **Fail**: DS-001 does not close the block during a snapshot fold into the existing context | Needs Correction | AR-001 |
| BEH-003 | User | Pass | Pass (E-3 R3, E-7) | Pass | Confirmed | — |
| BEH-004 | User | Pass | Pass (E-2, P3) | Pass (new execution turn id) | Confirmed | — |
| BEH-005 | User | Pass | Pass (E-4) | Pass (the continue branch is kept when no compaction ended the block) | Confirmed | — |
| BEH-006 | System | Pass | Pass (E-5) | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked To Core Artifacts? | Internally Complete? | Consistent With Core Artifacts? | Status / Approval Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/ab68CompactionOrder.probe.spec.ts.txt` | Pass | Pass | Pass | Pass | Pass | — |
| `probes/ab60ReloadOrder.probe.spec.ts.txt` | Pass | Pass | Pass | Pass, with a caveat | Pass | Its stored frame sets `provider_event_id` to the boundary key. The server writes the live operation id there (`raw-trace-to-historical-replay-events.ts:127`; Claude `provider_event_id = operationId`, `claude-compaction-status-payload.ts:46`), so the stored and live activity ids are equal. The probe's shape hides that collision. Correct it in the durable spec under AR-001. |
| `follow-ups.md` (FU-001) | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Bug Fix | — |
| Root-cause classification is explicit and evidence-backed | Pass | `Missing Invariant`: `isComplete` carries two meanings for continuation (E-0, E-6, E-7) | — |
| Refactor needed now / no / deferred is explicit | Pass | No refactor; the owners are right | — |
| Refactor decision is supported by the design sections | Pass | D-1..D-3; five alternatives rejected with reasons | — |

## Data Contract Verdict

N/A. `endedAtCompaction` lives only on the web's in-memory view model. It is never stored or sent, and every fold rebuilds it. No stored or exchanged shape changes.

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner? | Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Bounded Local | Pass | Pass | N/A | Pass | Pass | Pass | Pass for the fold it shows. Its input `compactionStatus` and the snapshot fold are missing (counted under AR-001, category 1). |
| DS-002 | Bounded Local | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-003 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Public Entry Clear? | Internals Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `findOrCreateAIMessage` | Pass | Pass | Pass | Pass | The field is read only here; no caller checks it itself |
| `handleCompactionStatus` / `endBlockAtCompaction` | Pass | Pass (private helper) | Pass | Pass | `markConversationComplete` stays the one completer |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Clear? | Forbidden Explicit? | Coherent? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| handlers | Pass | Pass | Pass | Pass | No new imports |

Principle 16: `Pass`. The design adds no binding, registry or singleton.

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `findOrCreateAIMessage(context, occurredAt, turnId?)` | Pass | Pass | Pass | Low | Pass |
| `AIMessage.endedAtCompaction?: true` | Pass | Pass | N/A | Low | Pass |

Empty indirection check: `N/A`. `endBlockAtCompaction` is a private helper that combines two state writes. It is not a port or wrapper.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| complete a block | Pass | Pass (reuse `markConversationComplete`) | Pass | Pass | — |
| card placement | Pass | Pass (unchanged) | N/A | Pass | — |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear? | Decision Sound? | Supports Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `services/agentStreaming/handlers` | Pass | Pass | Pass | Pass | — |
| `types/conversation.ts` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

N/A. The design repeats no structure.

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Controlled? | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `AIMessage` | Pass | Pass | Pass | N/A | Pass | `isComplete` = closed; `endedAtCompaction` = closed by a compaction, so never continued. This removes the double meaning the root cause names. |

Derived consumers listed with a decision each (Principle 11): `Pass` (census C1–C10). I checked C4, C5, C7 and C8 against the code, and their decisions hold.

One vocabulary (Principle 15): `Pass`.

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `types/conversation.ts` | Pass | Pass | N/A | Pass | — |
| `handlers/agentStatusHandler.ts` | Pass | Pass | N/A | Pass | — |
| `handlers/segmentHandler.ts` | Pass | Pass | N/A | Pass | — |
| `eventMonitor/__tests__/compactionCardPlacement.spec.ts` (new) | Pass | Pass | N/A | Pass | AR-001 adds a reconnect case |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear? | Folder Matches Owner? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `services/agentStreaming/handlers` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| inline `&& markConversationComplete(context)` | Pass | Pass (`endBlockAtCompaction`) | Pass | Pass | I found no dead code in the touched files |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Retention Exists? | Clean-Cut Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| block continue rule | No | Pass | Pass | Old runs fold through the same rule |

## Persisted-Data Transition Verdict

`Not Affected`: no stored shape changes. Pass.

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Temporary Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–5 | Pass | N/A | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| R3 (set the field on an already-complete block) | Yes | Pass | Pass | Pass | — |
| continue condition | Yes | Pass | Pass | Pass | — |

## Material Premise Validation

### AP-001 — a reconnect snapshot folds stored compactions into the existing context, whose `compactionStatus` already holds the same compaction

- Related approved requirement: REQ-002 / AC-003 ("the same placement holds after a reload"), and REQ-001 for a live view that reconnects.
- Relevant behavior IDs: BEH-002 (and BEH-001).
- Initiating basis kind: `System`.
- Initiating trigger: the stream reconnects on its own in three supported cases (`agentRunStreamReconnection.ts`):
  - the page was hidden for 30 s or more (`:107-111`, `resynchronize`);
  - the connection was lost (`:41`, `connectionLost`, then a scheduler attempt "its snapshot catches up", `:55`, `:95`);
  - the view asks for a new snapshot because its earlier-history cursor expired (`:81-82`).
- Support evidence: these are the product's reconnection rules (autobyteus-461 SR-087, autobyteus-688 C-4). A person watching a long Claude run who switches tabs or puts the laptop to sleep after the compaction reaches the first one.
- Forward production path:
  1. Live: Claude `compacting` then `compacted` frames reach `handleCompactionStatus`. They set `context.state.compactionStatus = { activityId: "compaction:provider:claude:sess:op:turn", phase: "completed" }` (`agentStatusHandler.ts:97-102`; id from `compactionActivityProjection.ts` `getProviderOperationActivityId`).
  2. The reconnect calls `applyAgentStreamSnapshot` with the **same** context (`agentStreamSnapshotApplication.ts:26-36`). It clears activities, resets the baseline, replaces the conversation, then calls `foldAgentFrames`. `compactionStatus` is **not** reset; nothing else assigns it apart from `agentStatusHandler.ts:102` and the stores' native termination (grep).
  3. The stored compaction frames carry `provider_event_id` = the live operation id (`raw-trace-to-historical-replay-events.ts:127`, `history-run-events.ts:96`). The server derives the same activity id itself (`raw-trace-to-historical-replay-events.ts:52-54`). The client therefore computes the **same** `activityId`, and `previousStatus.phase` is a center phase.
  4. `shouldCloseCurrentAIMessageForCenterCompaction` returns `false` (`agentStatusHandler.ts:262-266`). The existing close does not fire, so under D-2 `endedAtCompaction` is not set. Under D-3, the stored "after" output continues the "before" block.
- Lifecycle preconditions and consequence:
  - Precondition: the first compaction frame in the snapshot is the compaction the live view saw last, which is the common case of one compaction per turn.
  - Consequence: after the reconnect the rows are `AGENT[before | after], CARD`. The card is at the end again, which is the bug this ticket fixes.
- Probe (mine; run on base, then deleted):
  - A fresh context folding the stored frames closes the block at the compaction (`completeRightAfterCompaction: true`).
  - The same frames folded after a live compaction into the same context do not (`false`; the stale status was `compaction:provider:claude:sess-1:op-1:turn-T`, `completed`).
  - The real `applyAgentStreamSnapshot` gives `[USER, [before, after]]`.

  D-2 runs only when the existing condition holds, so the fix as designed leaves this path red.
- Reachability: `Reachable`.
- Review consequence: AR-001.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| The census has no row for the close rule's input `context.state.compactionStatus` (writers and resets), and no row for the reconnect snapshot fold into an existing context | DS-001 depends on fold state that a snapshot does not replace | Add both to the investigation census (AR-001) | Open |

## Review Decision

`Fail`.

## Findings

### AR-001 — after a reconnect, the stored compaction does not end the block, so the card falls to the end again

- Type: `Design Impact`
- Severity: `High`, lowering category 1 (Behavior Basis And Product Reality). The BEH-002 target path fails on a supported path.
- Protects: REQ-002 / AC-003 / BEH-002, and REQ-001 / BEH-001 for a live view that reconnects.
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`. The fix makes the approved behavior hold on one more path.
- Affected behavior: a person watching a Claude-shaped run (Claude, Grok, DeepSeek Harness, Antigravity) after a compaction. The stream reconnects: the page was hidden for 30 s or more, the connection dropped, or the history cursor expired. The run then shows the card after the whole response, live and in every later live output of that turn.
- Concrete problem: D-2 sets `endedAtCompaction` only when the existing close condition holds. That condition compares against `context.state.compactionStatus`, which a snapshot fold inherits from the live view, because `applyAgentStreamSnapshot` replaces the conversation and activities but not `compactionStatus`. The stored compaction has the same activity id as the live one, so the close does not fire and the block is continued. The design's R1–R3 probes use `foldHistory` (a fresh context), and their stored frame uses a `provider_event_id` the server never writes, so they cannot show this.
- Evidence: AP-001 (code path and probe).
- Required update. The Solution Designer chooses the mechanism. The design must state it, together with who drives the order:
  1. Census: add the close rule's input state (`context.state.compactionStatus`: its writers at `agentStatusHandler.ts:102` and the stores' `applyConfirmedNativeTermination`, and its resets: none in the snapshot) and the reconnect snapshot fold (`agentStreamSnapshotApplication.ts:26-36`) to investigation §B–D, and BEH-002's path to the behavior map.
  2. Design: make a snapshot fold close the block at each stored compaction exactly as a first open does. One shape that follows the existing ownership:
     - `applyAgentStreamSnapshot` already owns "the view is replaced by the fold of its frames" and drives clear activities → reset baseline → replace conversation → fold.
     - It would also reset the fold's compaction state before folding, so the fold starts from the same state as a first open.

     Whatever the mechanism, the design records its effect on the other readers of `compactionStatus`. In particular, the token meter's "compaction completed" mark (`agentStatusHandler.ts:103-108`) fires on a fold that starts from `null`, as it does on a first open today; the design states whether that is acceptable or how it is kept unchanged. The fix needs nothing in `agentRunStreamReconnection.ts`.
  3. Specs: add a durable case. A live Claude compaction, then a snapshot applied to the same context (stored frames with `provider_event_id` = the live operation id, as the server writes them), then live output, expecting `AGENT[before], CARD, AGENT[after …]`. Also correct the R-frames' `provider_event_id` in the new spec.
- Why proportionate: the consequence is the ticket's own bug on an ordinary path (tab switch, sleep, network drop). The response is one reset at the fold owner plus a spec. It adds no new mechanism.
- Recommended recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 7 | AR-001 |
| 2 | Data Contract And Persisted-Data Transition | N/A (no stored or exchanged shape changes) | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — |

Overall: 9.7/10 (nine applicable categories). Below the bar: category 1 (7, AR-001).

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- ASM-001 (equal millisecond times): accepted, with the rendered check by API/E2E. The Claude, Grok, DeepSeek Harness and Antigravity payloads set `provider_timestamp: null`, so the stored card time is the node's event time (`provider-compaction-boundary-recorder.ts:46`), from the same clock as the output after it. That supports the assumption.
- C8, the tools of the "before" block at an interrupt: accepted as the pre-681 behavior; a compaction runs between model calls.
- Grok stores `started` and `completed` under different boundary keys. Its second stored frame closes the already-ended block again, which is harmless: no output comes between them.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (AP-001 is Reachable and drives AR-001)
- Score: overall 9.7/10; below 9: category 1 = 7 (AR-001)
- Notes: Apart from AR-001, the design is sound: one fact, one writer, one reader, and the census decisions hold. Once AR-001 is resolved and verified, I expect the next round to be short.
