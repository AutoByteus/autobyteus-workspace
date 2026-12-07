# Design Spec — a compaction ends the agent's block (autobyteus-60)

## Solution And Approval Basis

- Current solution revision ID: `SR-002` (ARCH-REV-001 AR-001: the reconnect snapshot fold, D-4)
- Approved requirements baseline: `requirements-doc.md` at SR-002, approved by the Solution Designer within the Task's direction (user informed)
- Behavior-defining supplements: None
- User approval of the design: `Not required` (no product decision; DEC-001 restores the contract that existed before 681)
- Design status: `Ready`
- Canonical investigation notes: `investigation-notes.md` (this folder)
- Authorities read (2026-12-06): `references/architecture-design.md`, `references/design-principles.md`, `/home/autobyteus/workspace/autobyteus-60/DESIGN.md`; `docs/design-cases.md` searched (no compaction or block case)
- Project design-principle conflicts: None

## Current-State Read

A run's conversation is a list of user messages and agent blocks (`AIMessage`). Live frames and a reload's stored frames are folded by the same handlers (E-5). `findOrCreateAIMessage` (`segmentHandler.ts:289-311`) decides whether output continues the last block. Since 681 it continues a block that is open, *or complete and of the same turn*. The second branch exists so that a block a load closed with its synthetic turn end keeps the rest of its turn (E-4, E-5).

A provider compaction closes the current block mid-turn (`handleCompactionStatus`, `agentStatusHandler.ts:110-113`, census B5). This is the only mid-turn close that has a card. The card is placed by time: before the first row whose block time is later (`recentEventMonitorWindow.ts:129-142`). Every segment carries its block's time (`:76-90`).

When the runtime keeps the turn id across the compaction (Claude, Grok, DeepSeek Harness, Antigravity; E-8), the second branch continues the closed block. The rows after the compaction then carry the "before" time, and the card falls after the whole block (E-1, E-3). Codex continues in a new turn id, so it is unaffected (E-2).

The close rule reads the fold's `context.state.compactionStatus` as its "previous status" (census §E). A first open starts it at `null`. A reconnect folds its snapshot into the **same** context (`applyAgentStreamSnapshot`, E-11): it replaces the conversation and the activities but keeps that status. A compaction the view saw live therefore looks "already seen", and the snapshot fold does not close the block at it (E-12).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`
- Size rationale: four production files: `services/agentStreaming/handlers/{segmentHandler,agentStatusHandler}.ts`, `services/agentStreaming/agentStreamSnapshotApplication.ts` and `types/conversation.ts`. The changes are one field, one close helper, one condition and one reset line, plus one new spec file, added spec cases and a rendered check.
- Architectural risk: `High`
- Risk rationale:
  - The changed rule (`findOrCreateAIMessage`) has seven callers (census A1–A7) and decides block boundaries for live and reload on every runtime.
  - The last change to this rule (681) caused this regression.
  - The Task says: "This change is not 'low risk': take an independent code review; do not use the shortened route."
- Escalation trigger: any spec outside the compaction and turn-block specs changing its expected output, or the rendered check showing a card that is not between its two parts. Either returns to the Solution Designer.

## Architecture Investigation Evidence

| Source | Path | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Probes P1–P3 | `probes/ab68CompactionOrder.probe.spec.ts.txt` | E-1, E-2 | Fix in the block rule, not in placement | — |
| Probes R1–R3 | `probes/ab60ReloadOrder.probe.spec.ts.txt` | E-3 | Reload needs no separate path | — |
| Prototype | investigation E-6, E-7 | All green; the field must be set even when the block is already complete | D-2 | — |
| Census | investigation §A–C | One mid-turn close with a card (B5); seven continuers (A1–A7); readers C1–C10 unaffected or improved | Change only B5 and the continue rule | — |
| Server frames | `history-run-events.ts:89-99`; `provider-compaction-boundary-recorder.ts:33-76` | Reload already carries `provider` and the turn id | No server change | — |
| Reconnect fold (SR-002) | investigation E-11..E-14, census §E | The snapshot fold keeps `compactionStatus`; a stored Claude compaction is two frames with the live operation id; resetting the status makes a reconnect fold equal a first open (meter included) | D-4 | — |

## Intended Change

Let a block remember that a compaction ended it, and never continue such a block. The rest of the turn starts a new block after the card, live and after a reload. A reconnect's snapshot fold starts its compaction state as a first open does, so the snapshot fold closes the block at each stored compaction. Every other close and continue rule stays as it is.

## Change Scope (Mandatory)

- In scope:
  - UC-001 and UC-002;
  - the agent-block rule in `services/agentStreaming/handlers` (`segmentHandler.ts`, `agentStatusHandler.ts`) and the `AIMessage` view type (`types/conversation.ts`);
  - the reconnect snapshot fold's starting state (`services/agentStreaming/agentStreamSnapshotApplication.ts`, D-4);
  - durable specs for P1–P3, R1–R3 and S1;
  - one existing spec's expectations, if it asserts on the compaction close's return value (see Change Sequence 4).
- Derived consumers (Principle 11): the readers C1–C10 in the investigation census. Decision for each:
  - C1, C2, C3, C6: unchanged code; they now get the correct block times.
  - C4, C5, C7, C8, C9: unchanged code and unchanged behavior for every case except a compaction split, where they behave as they did before 681.
  - C10: not a reader of agent blocks.
  - `compactionStatus` readers E2–E4 (census §E): after D-4 a snapshot fold rebuilds the status from the snapshot's frames, exactly as a first open does.
    - E2: the close rule now closes at each stored compaction. The token meter's mark fires as on a first open, which is also what today's reconnect already does for Claude (E-14).
    - E3: activity ids are matched within the snapshot's own frames.
    - E4: native termination reads the status the fold rebuilt; a running native compaction's frames are in the snapshot's unconfirmed turn.
- Deliberately left alone:
  - the tool-error close (B6), with no card involved;
  - card placement by time (`mergeCompactionsIntoConversation`);
  - the card's look;
  - the server and the wire;
  - `agentRunStreamReconnection.ts` and its spec (autobyteus-738's uncommitted work; not needed by this fix: the reset sits in the snapshot application it calls);
  - the token meter's mark rule (`tokenUsageCompactionMarks.ts`), which is unchanged; D-4 only makes a reconnect equal a first open.
- Follow-ups:
  - FU-001: the card's look, for the user.
  - The process lessons behind the regression (for example, guard tests that covered only the Codex shape) are autobyteus-68's follow-ups, not this ticket's. This ticket adds the same-turn shapes as specs.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Requirement / AC | Trigger | Existing Behavior And Evidence | Change Or Preserved | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-001 / AC-001, AC-002 | live `COMPACTION_STATUS` with `provider`, same turn | E-1 | Change | DS-001 then DS-002 |
| BEH-002 | User | REQ-002 / AC-003, AC-009 | reload: first open (fresh context) or reconnect (`AGENT_STREAM_SNAPSHOT` → `applyAgentStreamSnapshot` into the open context) | E-3 R1, R2; E-11, E-12 S1 | Change | DS-004 (reconnect) → DS-001 then DS-002 (history fold) |
| BEH-003 | User | REQ-002 / AC-004 | reload, then a live compaction | E-3 R3, E-7 | Change | DS-001 on an already-complete block |
| BEH-004 | User | REQ-004 / AC-005 | Codex compaction, new turn id | E-2 | Preserved | DS-001 then DS-002 (the turn differs anyway) |
| BEH-005 | User | REQ-003 / AC-006 | load, then same-turn live output, no compaction | E-4 | Preserved | DS-002 continue branch |
| BEH-006 | System | REQ-004 / AC-008 | old runs replay | E-5 | Preserved (and corrected placement) | history fold |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `probes/*.probe.spec.ts.txt` | reproductions | AC-001..AC-005 | become the durable spec (Guidance) | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`.
- Current design issue found: `Yes`. 681 made `isComplete` carry two meanings for continuation:
  - "the turn ended (perhaps only the load's synthetic end), its turn may continue";
  - "a compaction ended it, the turn must not continue it".

  The block did not record which one applied.
- Structural triggers:
  - Principle 11 (derived data with readers) fires: the block boundary is read by C1–C10. The census lists each reader with a decision.
  - Missing invariant fires: "a compaction ends the block" was a contract since 2026-06-02 (`AgentCompactionLiveFlow.spec.ts`), with no guard of the same-turn shape. Response: the invariant gets a named field and specs of both shapes.
  - Ruled out: a new owner or subsystem (the existing handlers own the rule); a data-contract change (the field is view-only, never stored or sent; Principle 17 not applicable).
- Deliberate deviations: None.
- Root cause classification: `Missing Invariant`.
- Refactor needed now: `No`. The owner (`findOrCreateAIMessage` plus the compaction handler) is right. The fix gives the missing fact a name.
- Evidence: investigation E-0, E-6, E-7, census.
- Design response: D-1 to D-3 below.
- Refactor rationale: none needed. The rejected alternatives are below.
- Intentional deferrals and residual risk: ASM-001 (equal times). See Risks.

## Terminology

- **Agent block**: one `AIMessage` in the conversation (`types/conversation.ts:95-111`).
- **Ended at a compaction**: the block was the last message when a provider compaction entered a center-feed phase (the existing close rule B5).

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths in scope: None.
- Compatibility wrappers or dual paths kept: `None`.

## Data Contract

`Not Affected`. The new field lives on the web's in-memory view model only. It is never stored, never sent, and is rebuilt by every fold (live and reload) from frames that already exist (E-5, E-9).

## Persisted Data / State Transition Decision

`Not Affected`. No stored shape changes. Stored compactions of old runs replay through the same rule and now place their card correctly.

## Decisions

- **D-1. The block records the fact.** `AIMessage` gets an optional field `endedAtCompaction?: true`, with the doc comment: "This block ended where a provider compaction happened (autobyteus-60). The rest of its turn opens a new block after the compaction's card. In-memory only, set by the compaction close, never stored or sent." It sits next to `turnId`, whose comment gains: "…continues the block with more output of the same turn, unless a compaction ended it."
- **D-2. The compaction close sets it whenever it applies.** In `handleCompactionStatus`, when the existing condition holds (`payload.provider` and `shouldCloseCurrentAIMessageForCenterCompaction`) and the last message is an agent block:
  - mark the block complete (`markConversationComplete`, unchanged);
  - set `endedAtCompaction = true`;
  - report `conversationChanged = true` if either changed.

  The field is set **even when the block was already complete** (E-7: a load's synthetic turn end closed it, then a live compaction arrived). One small private helper in `agentStatusHandler.ts`, `endBlockAtCompaction(context): boolean`, does this and replaces the inline `&& markConversationComplete(context)`.
- **D-4. A snapshot fold starts like a first open (SR-002, AR-001).** `applyAgentStreamSnapshot` already drives the rebuild of the view: it clears the activities, resets the view baseline, replaces the conversation and folds. It also sets `context.state.compactionStatus = null` before the fold, next to the conversation reset, and its doc comment adds: "…and the fold's compaction state, so the fold places every stored compaction as a first open does (autobyteus-60)". The fold then rebuilds the status from the snapshot's frames, and the close rule (B5, D-2) closes the block at each stored compaction. Readers of the status (census §E) see what a first open gives them (Change Scope). No change in `agentRunStreamReconnection.ts`.
- **D-3. The continue rule honours it.** In `findOrCreateAIMessage` the condition becomes: open, **or** (complete **and** same turn **and not** `endedAtCompaction`). The doc comment adds: "A block a compaction ended is never continued: the rest of its turn opens a new block after the card." No caller changes (A1–A8 keep their calls).

### Rejected alternatives

| Alternative | Why rejected |
| --- | --- |
| Place the card between a block's segments by segment time | Segments have no time of their own (C1). This would need a new per-segment time from every frame kind, a bigger data change, while the existing tested contract (compaction ends the block, `AgentCompactionLiveFlow.spec.ts`) already gives the right result. |
| Clear the block's `turnId` when a compaction closes it | Gives `turnId` a second meaning; `historyWindow.turnOfSegment` (C5) falls back to it. |
| Mark blocks closed by a turn end as "continuable" instead | Touches five closers (B1–B4, B7) instead of one, for the same result. |
| Close at a stored compaction even when its activity id equals the previous status (skip the identity check during a snapshot) | Needs the handler to know it is in a snapshot fold, a second mode for one rule. D-4 gives the fold the same start as a first open instead. |
| Look up the activity store's compactions from `findOrCreateAIMessage` | Couples the block rule to another store and to times. The block itself is the owner of the fact. |
| Revert 681's continuation | Breaks REQ-003 (one block per response across a load). |

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Bounded Local | BEH-001..004 | `COMPACTION_STATUS` frame (live or history fold) | last agent block ended at the compaction; card activity upserted | `handleCompactionStatus` | the only mid-turn close with a card |
| DS-002 | Bounded Local | BEH-001..005 | any output frame (A1–A7) | output appended to the continued or a new block | `findOrCreateAIMessage` | decides the block, hence the time the card is placed against |
| DS-004 | Bounded Local | BEH-002 | `AGENT_STREAM_SNAPSHOT` on a reconnect | the open view rebuilt from the snapshot's frames | `applyAgentStreamSnapshot` | the reconnect's reload; must start like a first open (D-4) |
| DS-003 | Primary End-to-End | all | conversation + compaction activities | shown rows | `buildRecentEventMonitorPresentation` | unchanged; consumes the corrected blocks |

## Primary Execution Spine(s)

`frame → foldAgentFrame → handleCompactionStatus → endBlockAtCompaction (complete + endedAtCompaction) → agentActivityStore.upsertCompactionActivity`

`frame → handleSegmentStart / tool / error / team handler → findOrCreateAIMessage (not continued: new block, time = this output) → segments`

`AGENT_STREAM_SNAPSHOT → AgentStreamingService.handleMessage → applyAgentStreamSnapshot (clear activities → reset baseline → replace conversation → compactionStatus = null → foldAgentFrames) → DS-001/DS-002 per frame`

`conversation + getCompactionActivities → buildRecentEventMonitorPresentation → flattenConversation → mergeCompactionsIntoConversation → rows`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Nodes | Governing Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | A provider compaction entering a center-feed phase ends the current agent block: it is closed and marked as ended there, and its card is recorded with the compaction's time. | compaction frame, last block, card activity | `handleCompactionStatus` | token meter mark (unchanged) |
| DS-002 | The next output of the same turn finds the last block ended at a compaction and opens a new block stamped with its own time. Output of the same turn after a load (no compaction) still continues the loaded block. | output frame, last block | `findOrCreateAIMessage` | segment identity, activity rows (unchanged) |
| DS-004 | On a reconnect the open view is rebuilt from the snapshot. Everything the fold builds starts empty, including the compaction state, so every stored compaction ends its block as on a first open. | snapshot, view, compaction state | `applyAgentStreamSnapshot` | file changes re-read (unchanged) |
| DS-003 | The view places each card before the first row whose block time is later, which is now the first block after the compaction. | rows, cards | `buildRecentEventMonitorPresentation` | none |

## Spine Actors / Main-Line Nodes

`applyAgentStreamSnapshot`, `handleCompactionStatus`, `findOrCreateAIMessage`, `buildRecentEventMonitorPresentation`.

## Ownership Map

- `handleCompactionStatus` owns when a compaction ends a block (the existing rule) and now records it on the block.
- `findOrCreateAIMessage` owns whether output continues the last block.
- `AIMessage.endedAtCompaction` is written only by the compaction close and read only by `findOrCreateAIMessage`.
- `applyAgentStreamSnapshot` owns the reconnect rebuild's order and starting state, including the fold's compaction state.

## Thin Entry Facades / Public Wrappers

N/A.

## Removal / Decommission Plan (Mandatory)

| Item | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| The inline `&& markConversationComplete(context)` in `handleCompactionStatus` | Replaced, not dead | `endBlockAtCompaction` | No dead code found in the touched files |

## Return Or Event Spine(s)

N/A.

## Bounded Local / Internal Spines

DS-001 and DS-002 above (parent: the agent stream fold).

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| Token meter "compaction completed" mark | DS-001 | token meter | unchanged | existing | none |

## Ownership Boundaries

The field is part of the block's own state. No other module writes it. `markConversationComplete` stays the one place that completes a block.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | Fix If Too Thin |
| --- | --- | --- | --- | --- |
| `findOrCreateAIMessage` | the continue rule, including `endedAtCompaction` | A1–A8 | a caller reading `endedAtCompaction` or pushing blocks itself | extend the function |

## Dependency Rules

- No new imports. `endBlockAtCompaction` is private to `agentStatusHandler.ts`.
- Principle 16: None (no binding, registry or singleton added).

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `findOrCreateAIMessage(context, occurredAt, turnId?)` | agent block | unchanged signature | turn id | condition extended |
| `AIMessage.endedAtCompaction?: true` | agent block | the fact D-1 | — | adds a fact the block lacked |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Action |
| --- | --- | --- | --- | --- |
| `findOrCreateAIMessage` | Yes | Yes | Low | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| block ended by a compaction | `endedAtCompaction` | Yes | Yes ("compaction" as in the card and the activity; GLOSSARY has no block term) | Low | — |
| close helper | `endBlockAtCompaction` | Yes | Yes | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision | Why |
| --- | --- | --- | --- |
| complete a block | `markConversationComplete` | Reuse | one completer |
| card placement | `mergeCompactionsIntoConversation` | Reuse unchanged | correct once blocks are right |

## Subsystem / Capability-Area Allocation

| Area | Concerns | Spine | Owner | Decision |
| --- | --- | --- | --- | --- |
| `services/agentStreaming/handlers` | block close and continue | DS-001, DS-002 | handlers | Extend |
| `types/conversation.ts` | view model field | — | — | Extend |

## Draft File Responsibility Mapping

See Final.

## Reusable Owned Structures Check

N/A: no repeated structure.

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| `AIMessage` | Yes (`isComplete` = closed; `endedAtCompaction` = closed by a compaction, so not continued) | Yes | Low | — |

## Final File Responsibility Mapping

| File | Area | Owner | Concern |
| --- | --- | --- | --- |
| `autobyteus-web/types/conversation.ts` | view model | — | add `endedAtCompaction?: true` with its comment; amend `turnId`'s comment |
| `autobyteus-web/services/agentStreaming/handlers/agentStatusHandler.ts` | handlers | `handleCompactionStatus` | `endBlockAtCompaction` (D-2) |
| `autobyteus-web/services/agentStreaming/handlers/segmentHandler.ts` | handlers | `findOrCreateAIMessage` | condition and doc comment (D-3) |
| `autobyteus-web/services/agentStreaming/agentStreamSnapshotApplication.ts` | stream | `applyAgentStreamSnapshot` | reset `compactionStatus` before the fold; doc comment (D-4) |
| `autobyteus-web/services/eventMonitor/__tests__/compactionCardPlacement.spec.ts` (new) | tests | — | durable P1–P3, R1–R3 and S1 with assertions on the shown rows |

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

As in the Final mapping. No folders are created or moved.

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Note |
| --- | --- | --- | --- | --- |
| `services/agentStreaming/handlers` | Main-Line Domain-Control | Yes | Low | existing |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| R3 | `endBlockAtCompaction` sets the field when the last message is an agent block, whatever `isComplete` was | setting it only if `markConversationComplete` returned `true` | E-7: after a load the block is already complete |
| condition | `!last.isComplete \|\| (turn !== undefined && last.turnId === turn && !last.endedAtCompaction)` | a second function or a caller-side check | one rule, one owner |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Plan |
| --- | --- | --- | --- |
| Keep a path that continues a compaction-ended block for "old" runs | old runs replay | Rejected / N/A | old runs fold through the same rule; nothing to keep |

## Change / Refactor Sequence

1. Add the field and comments to `AIMessage`.
2. Add `endBlockAtCompaction` and use it in `handleCompactionStatus`. `eventMonitor` stays `STRUCTURAL` when the block changed or the activity changed in a center phase, as today.
3. Extend the condition in `findOrCreateAIMessage`.
3a. In `applyAgentStreamSnapshot`, reset `context.state.compactionStatus` to `null` before `foldAgentFrames` (D-4).
4. Specs:
   - add `compactionCardPlacement.spec.ts`. It turns the three probes into assertions:
     - exact row lists as in E-6 and E-12;
     - `foldHistory`/`historyFrame` for R1–R3; the live handlers for P1–P3 and the live parts of R2, R3 and S1; the real `applyAgentStreamSnapshot` into the same context for S1;
     - stored Claude compactions as the server writes them: two frames (compacting, then the boundary), each with its own boundary key and both with `provider_event_id` = the live operation id (E-13);
   - in `agentStatusHandler.spec.ts`, keep the compaction-close cases (around lines 250-285) green; add one case: a complete block of the same turn gets `endedAtCompaction` and `conversationChanged: true`;
   - in `turnBlockContinuation.spec.ts`, add one case: a loaded block that a compaction ended is not continued by its turn's output.
   - the snapshot application has no spec of its own (it is exercised by `pendingTray.spec.ts` and `earlierHistory.spec.ts`); S1 in the new spec covers D-4 through the real function.
5. Run the guard specs named in the requirements, then the whole web suite (AC-008). Known failures on the base that are not ours, all recorded in autobyteus-16 (`/project_task_manager`, 2026-12-06):
   - the three tests that fail when run as root;
   - `autobyteus-web/stores/__tests__/projectRunsStore.spec.ts`, "keeps one read per Project in flight and one queued; an older answer never replaces a newer one". It is flaky: expected 2 calls, got 3 or 4; it failed 3 of 6 runs alone on `origin/personal` `e787c3a0dd`.

   Do not fix them here. Any other red test is checked against the base.

## Key Tradeoffs

- A compaction splits one response into two blocks, so usage shows on each block's last row (C4). This is the behavior from June until 681, and it is the place the card needs.

## Risks

- **ASM-001, equal times.** If a card's time equals the next block's time to the millisecond, the card goes after that block's rows (628's "message first at an equal time"). Live, the model writes after the boundary event. On reload, the stored trace times differ. API/E2E confirms with real frames in the rendered check. If it is seen, it returns to the Solution Designer; it is not changed speculatively.
- **A compaction without `provider`** (none found today) does not close the block. That is today's behavior and unchanged.

## Guidance For Implementation

- Reproduction to start from:
  - `tickets/in-progress/compaction-card-placement-60/probes/ab68CompactionOrder.probe.spec.ts.txt` (P1–P3), `…/ab60ReloadOrder.probe.spec.ts.txt` (R1–R3) and `…/ab60SnapshotOrder.probe.spec.ts.txt` (S1). Copy them to `autobyteus-web/services/eventMonitor/__tests__/` as `.spec.ts`, then run `NUXT_TEST=true npx vitest run <file>`. Today P1, P2, R1–R3 and S1 print the wrong order; the fix must give the order in investigation E-6 and E-12.
  - The durable spec asserts instead of printing. Do not commit the probe files themselves.
- Environment: see the head of `investigation-notes.md` (contracts must be built; do not commit `autobyteus-application-sdk-contracts/dist/`).
- Do not touch `services/agentStreaming/agentRunStreamReconnection.ts` or its spec.
- Rendered check (API/E2E, AC-007): a live conversation and the same run reloaded, with text and a tool call before, between and after two Claude-shaped compactions; screenshots of both. Include a reconnect of the live view after a compaction (AC-009), for example by a lost connection.
