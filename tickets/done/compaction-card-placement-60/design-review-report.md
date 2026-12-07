# Design Review Report — compaction-card-placement-60 (autobyteus-60)

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/autobyteus-60/tickets/in-progress/compaction-card-placement-60/requirements-doc.md` (Approved, SR-001)
- Upstream Investigation Notes: `…/compaction-card-placement-60/investigation-notes.md`
- Upstream Solution Revision Record: `…/compaction-card-placement-60/solution-revision-record.md` (SR-001)
- Reviewed Design Spec: `…/compaction-card-placement-60/design-spec.md` (SR-002, commit `2c2663cd11`)
- Supplemental Task Artifacts Reviewed: `probes/ab68CompactionOrder.probe.spec.ts.txt`, `probes/ab60ReloadOrder.probe.spec.ts.txt` (frames corrected in SR-002), `probes/ab60SnapshotOrder.probe.spec.ts.txt` (S1, new), `follow-ups.md`, `handoff-architecture-review.md` (SR-002 section), `docs/design-cases.md` (Case 34 addition, Case 41)
- Relevant Solution Revision IDs: `SR-001`, `SR-002`
- Architecture Review Revision Record: `…/compaction-card-placement-60/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-002 re-review request from the Solution Designer, 2026-12-06 (answers AR-001)
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`, Fail, AR-001)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree `/home/autobyteus/workspace/autobyteus-60` at `2c2663cd11` (base `db4d07c775`). Round 1: I opened every cited line and ran one probe of my own (premise AP-001), then deleted it. Round 2: I checked the SR-002 diff against the code: `applyAgentStreamSnapshot` (`agentStreamSnapshotApplication.ts:26-36`), every `compactionStatus` writer and reader (grep; no `.vue` reads it), `applyConfirmedNativeTermination` (`agentActivityStore.ts:329-349`), and the meter mark (`agentStatusHandler.ts:103-108`). The worktree is unchanged apart from these two review files.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `High`
- Classification rationale reviewed: three production files, one field, one helper, one condition (`Small`). The changed rule decides block boundaries for live and reload on every runtime, has seven continuing callers, and its last change (681) caused this regression (`High`). The Task also forbids the shortened route.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed` (round 2). BEH-002 now traces both reload forms, first open and reconnect snapshot (DS-004, D-4, SCN-007/AC-009). In round 1 it was Needs Correction (AR-001).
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
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: Yes; none is open (AR-001 traced to REQ-002/AC-003/BEH-002 and is resolved).
- Remaining material ambiguity: None in the requirements.
- Statements about existing code, opened at their cited lines: all accurate. SR-002 adds census §E and E-11..E-14; I checked each:
  - E1–E5: the declaration, the handler read and write, the projection's lifecycle match, the stores' native termination, and the missing reset in the snapshot.
  - The three fold entries: `foldHistory`; `earlierHistory.ts:45` into a fresh context; `applyAgentStreamSnapshot` into the existing one.
  - E-13: two stored traces per Claude compaction, because the source surface is part of the boundary key (`claude-compaction-status-payload.ts:32-38`).
  - E-14: today a reconnect already re-fires the meter mark for Claude, because the stored `started` frame replaces the stale `completed` status before the stored `completed` frame arrives.

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Pass | Pass (E-1, P1/P2) | Pass for an uninterrupted live view | Confirmed | — |
| BEH-002 | User | Pass | Pass: first open (E-3) and reconnect snapshot (E-11, E-12, AP-001) | Pass: DS-004 (`applyAgentStreamSnapshot` resets `compactionStatus` to `null` before the fold, D-4), then DS-001/DS-002 as on a first open | Confirmed | — (AR-001 resolved) |
| BEH-003 | User | Pass | Pass (E-3 R3, E-7) | Pass | Confirmed | — |
| BEH-004 | User | Pass | Pass (E-2, P3) | Pass (new execution turn id) | Confirmed | — |
| BEH-005 | User | Pass | Pass (E-4) | Pass (the continue branch is kept when no compaction ended the block) | Confirmed | — |
| BEH-006 | System | Pass | Pass (E-5) | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked To Core Artifacts? | Internally Complete? | Consistent With Core Artifacts? | Status / Approval Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/ab68CompactionOrder.probe.spec.ts.txt` | Pass | Pass | Pass | Pass | Pass | — |
| `probes/ab60ReloadOrder.probe.spec.ts.txt` | Pass | Pass | Pass | Pass (SR-002: two frames per Claude compaction, `provider_event_id` = the operation id, as the server writes it) | Pass | — |
| `probes/ab60SnapshotOrder.probe.spec.ts.txt` (S1) | Pass | Pass (AC-009, E-12) | Pass | Pass: the real `applyAgentStreamSnapshot` into the same context, with stored frames in the server's shape | Pass | — |
| `docs/design-cases.md` (Case 34 addition, Case 41) | Pass | Pass | Pass | Pass | Pass | — |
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
| DS-001 | Bounded Local | Pass | Pass | N/A | Pass | Pass | Pass | Pass (its input `compactionStatus` is now in census §E) |
| DS-004 | Bounded Local | Pass | Pass | N/A | Pass | Pass (`applyAgentStreamSnapshot`: clear activities → reset baseline → replace conversation → `compactionStatus = null` → fold) | Pass | Pass |
| DS-002 | Bounded Local | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-003 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Public Entry Clear? | Internals Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `findOrCreateAIMessage` | Pass | Pass | Pass | Pass | The field is read only here; no caller checks it itself |
| `handleCompactionStatus` / `endBlockAtCompaction` | Pass | Pass (private helper) | Pass | Pass | `markConversationComplete` stays the one completer |
| `applyAgentStreamSnapshot` | Pass | Pass | Pass | Pass | It already owns the rebuild order of the view; D-4 adds the compaction state to what it resets, so the handler needs no snapshot mode (the rejected alternative) |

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
| `agentStreaming/agentStreamSnapshotApplication.ts` | Pass | Pass | N/A | Pass | one reset line and the doc comment (D-4) |
| `eventMonitor/__tests__/compactionCardPlacement.spec.ts` (new) | Pass | Pass | N/A | Pass | P1–P3, R1–R3 and S1 |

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
| Steps 1–5, including 3a (D-4) | Pass | N/A | Pass | Pass |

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
| The census had no row for the close rule's input `context.state.compactionStatus`, and no row for the reconnect snapshot fold | DS-001 depends on fold state that a snapshot did not replace | Census §E and E-11..E-14 added in SR-002 | Resolved |

## Review Decision

`Pass` (round 2).

## Findings

No open findings. AR-001 is resolved in SR-002 (verification in `architecture-review-revision-record.md`, ARCH-REV-002). Its round-1 text is kept below for reference.

### AR-001 (resolved in SR-002) — after a reconnect, the stored compaction does not end the block, so the card falls to the end again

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
| 1 | Behavior Basis And Product Reality | 10 | — (AR-001 resolved) |
| 2 | Data Contract And Persisted-Data Transition | N/A (no stored or exchanged shape changes) | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 (re-scored with DS-004) | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 (re-scored with D-4) | — |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — |

Overall: 10/10 (nine applicable categories). Categories 2 and 5–10 carried from ARCH-REV-001, since SR-002 did not change their sections, apart from one added file row in 7 and one step in 10, both checked.

## Classification

N/A (Pass). Round 1: `Design Impact`.

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`). Solution Designer informed.

## Residual Risks

- ASM-001 (equal millisecond times): accepted, with the rendered check by API/E2E. The Claude, Grok, DeepSeek Harness and Antigravity payloads set `provider_timestamp: null`, so the stored card time is the node's event time (`provider-compaction-boundary-recorder.ts:46`), from the same clock as the output after it. That supports the assumption.
- C8, the tools of the "before" block at an interrupt: accepted as the pre-681 behavior; a compaction runs between model calls.
- D-4's effect on the other readers of `compactionStatus` is as stated:
  - native termination returns the status unchanged when it is `null`, and the activities it would match were cleared by the same snapshot anyway (`agentActivityStore.ts:329-349`);
  - the meter mark already re-fires on today's Claude reconnect (E-14);
  - no component reads the status.
- Suggestion, not a finding: in the design spec, D-4 sits between D-2 and D-3. Reading order only.
- Grok stores `started` and `completed` under different boundary keys. Its second stored frame closes the already-ended block again, which is harmless: no output comes between them.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-002)
- Material-Premise Gate: `Pass` (AP-001 Reachable; addressed by D-4 and S1)
- Score: overall 10/10; no category below 9
- Notes: implementation follows design-spec Change Sequence 1–5 (with 3a). Do not touch `agentRunStreamReconnection.ts` or its spec. S1 must use the real `applyAgentStreamSnapshot` with stored frames in the server's shape.
