# Design Review Report — autobyteus-688 Part B: one owner per fact, every agent conversation folded from its own run's events

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/conversation-order-688/requirements-doc.md` (Approved)
- Upstream Investigation Notes: `tickets/in-progress/conversation-order-688/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/conversation-order-688/solution-revision-record.md` (SR-010)
- Reviewed Design Spec: `tickets/in-progress/conversation-order-688/design-spec.md`, **Part B** (SR-010: the C-3 input-kind table, the delivery/row split, the fold assignment table)
- Supplemental Task Artifacts Reviewed: `evidence/contract-prototype/` (unchanged); `handoff-part-b.md`
- Relevant Solution Revision IDs: SR-003, SR-005 … SR-010
- Architecture Review Revision Record: `tickets/in-progress/conversation-order-688/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004` (a narrow check of SR-020 / DEC-018, below; ARCH-REV-003's review stands)
- Current Review Round: 4 (narrow)
- Trigger: Solution Designer's revised package SR-010, commit `1c04813c0f`, 2026-12-01.
- Bar: the user's 9-out-of-10 bar for architecture.
- Prior Review Round Reviewed: 2 (`ARCH-REV-002`, Fail, AR-006, AR-007)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: read only (load 34 to 37). Rounds 1 and 2 cover the full basis. This round re-checked:
  - `agent-execution/input/post-as-notice.ts:10-37`;
  - `run-events/listeners/usage-limit-switch-listener.ts:133`;
  - `autobyteus-ts/src/agent/pipelines/agent-input-pipeline.ts:134-160`;
  - `autobyteus-ts/src/agent/agent.ts:88-96` (`postInterAgentMessage` and its callers);
  - `backends/autobyteus/events/autobyteus-stream-event-converter.ts:84-94`;
  - `agent-collaboration/execution/events/collaboration-agent-presentation-adapter.ts:268, 395`.

## Routing Classification Review

- `Large` / `High`. Correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`. The requirements are unchanged.
- Preserved Behavior holds: the Team tab still lists a message at its delivery, including one that never enters a turn.
- Statements about existing code: SR-010's new citations match.

| Behavior / Item | Kind | Design Alignment With Approved Intent | Current-State Evidence | Target Outcome / Path Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| C-3 input kinds (AR-006b) | Contract, writer | Pass | Pass | Pass | Confirmed | — |
| The delivery/row split: `AGENT_MESSAGE_DELIVERED` and `INTER_AGENT_MESSAGE` (AR-006a) | Contract, ownership | Pass | Pass | Pass | Confirmed | Notes N-1, N-2 |
| Fold assignment (AR-007) | Boundary | Pass | Pass | Pass | Confirmed | — |
| Everything confirmed in ARCH-REV-002 | — | Pass | Pass | Pass | Confirmed | Rulings hold |

## Prior Findings Resolution Check (Mandatory On Round >1)

| Prior Round | Finding ID | Prior Type | Previous Required Action | Current Resolution Status | Evidence | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | AR-001 … AR-005, S-1 | Design Impact | — | Resolved (ARCH-REV-002) | — | Rulings hold |
| 2 | AR-006 | Design Impact | A table of input kinds with the published event and its fields; each `INTER_AGENT_MESSAGE` producer named; when `TEAM_COMMUNICATION_MESSAGE` is derived; the order gate | Resolved | See below | N-1, N-2 |
| 2 | AR-007 | Design Impact | Assign every non-row handler to the fold or to the live-only effects | Resolved | The assignment table. The rule is principled: the fold writes the run's own view state, and live-only effects reach outside it. `FILE_CHANGE` and `BACKGROUND_TASK_UPDATED` upsert per run; history carries neither, and the read at open covers file changes | — |

AR-006's evidence:
- **The table of input kinds** covers a person, a person with a preface, a notice-only input, present-as-notice, and an agent's message (direct, Team, Org, standalone root).
- **Present-as-notice:** the `forwarded` observer is retired into the step (`post-as-notice.ts:15-28`; its caller is `usage-limit-switch-listener.ts:133`).
- **Two facts, two events:**
  - `AGENT_MESSAGE_DELIVERED` is published at delivery and is not a client frame. Its producers are the router (`:177`) and the standalone root delivery (`:213`).
  - `TEAM_COMMUNICATION_MESSAGE` is derived from it, so a message that never enters a turn is still listed.
  - The row is the step's `INTER_AGENT_MESSAGE` in its turn. Both events share `message_id`.
- **The order gate** covers every input kind, the delivery event, one Team message and no duplicate row.

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1, C-2, C-4, C-5, C-6, C-7, C-8 | Pass | Pass | Pass | Pass | Pass | Pass (ARCH-REV-002) |
| C-3 `USER_MESSAGE` and the input-kind table | Pass | Pass | Pass | Pass | Pass | Pass |
| `INTER_AGENT_MESSAGE` (row, in its turn) | Pass (one producer: the step) | Pass (shares `message_id` with the delivery) | Pass | Pass | Pass | Pass |
| `AGENT_MESSAGE_DELIVERED` (delivery; a run event, not a client frame) | Pass (writers: router, standalone root delivery; reader: the Team processor and the message lists) | Pass | Pass | Pass | Pass | Pass |

## Spine Inventory Verdict

`Pass`, for S-1 … S-5 and C-8. S-5 now covers every input kind, and the delivery fact is its own spine (delivery → `AGENT_MESSAGE_DELIVERED` → `TEAM_COMMUNICATION_MESSAGE`).

## Boundary Encapsulation Verdict

`Pass`. Each event has one producer, and the fold boundary is a stated rule.

## Dependency Direction / Forbidden Shortcut Verdict

`Pass`.

## Interface Boundary Verdict

`Pass`.

## Existing Capability / Subsystem Reuse Verdict

`Pass`.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`Pass`.

## Shared Structure Tightness Verdict

`Pass`. Splitting one event with two meanings into two events, each with one meaning, is the Principle 11/15 fix. Derived consumers: `Pass`.

## File Responsibility Mapping Verdict

`Pass`.

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Web and server removal lists | Pass | Pass | Pass | Pass | — |
| Today's `INTER_AGENT_MESSAGE` publishers; the present-as-notice observer | Pass | Pass | Pass | Pass | N-1 |

## Legacy / Backward-Compatibility Verdict

`Pass`.

## Persisted-Data Transition Verdict (When Applicable)

`Pass` (`Directly Usable — No Migration`).

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1 to 4, each accepted by Part A's test; the Step 1 gates | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`: the input-kind table, the C-6 table, the fold assignment table, and the per-runtime walks.

## Material Premise Validation (Only When Needed)

| Premise | Status |
| --- | --- |
| MP-001 (input order against the turn start and the preface) | Resolved by C-3 (ARCH-REV-002) |
| MP-002 (history re-running live effects) | Resolved by the fold (ARCH-REV-002) |
| MP-003 (a Team's activity time) | Resolved by C-8 (ARCH-REV-002) |
| MP-004 (`INTER_AGENT_MESSAGE` producers and the Team tab) | Resolved by the delivery/row split |

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`, about 9.

Part B now holds the rule throughout. Every agent conversation is its own run's events, in the run's order, folded once. Every fact has one owner:

- the input row: AgentRun's step at the turn start;
- the delivery fact: the delivering side;
- the frame shape: the one mapper;
- envelope reading: the one node reader;
- activity: `RunStatusService`;
- view state: the pure fold.

The contract was validated by execution. What it couldn't execute is listed and gated in Step 1.

## Findings

None blocking.

### Note N-1 (non-blocking) — The native `INTER_AGENT_MESSAGE` path has no caller

The design stops the native converter's mapping (`autobyteus-stream-event-converter.ts:90`) and says Step 1 names the Team path for the case where that native event carries `team_run_id`. The case is empty:

- that event comes only from `Agent.postInterAgentMessage` (`autobyteus-ts/src/agent/agent.ts:93`), which has no caller in `autobyteus-server-ts/src` or `autobyteus-ts/src`;
- its payload carries no `team_run_id` (`agent-input-pipeline.ts:140-146`), so the Team processor never derived a message from it.

Step 1 can record this instead of searching. Whether `postInterAgentMessage` and its pipeline branch are dead code to remove is a follow-up candidate (`follow-ups.md`), not this ticket.

### Note N-2 (non-blocking) — The collaboration presentation adapter's two readers

`collaboration-agent-presentation-adapter.ts` reads `INTER_AGENT_MESSAGE` at `:268`, alongside `TEAM_COMMUNICATION_MESSAGE` (the message-list path), and at `:395` (the row mapping). Per SR-010:

- `:268` moves to `AGENT_MESSAGE_DELIVERED`;
- `:395` stays on the row event.

Step 1's order gate should include an Org or collaboration case, so both are proven.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer. The Solution Designer gets an informational pass notification.

## Residual Risks

- Step 1's gates carry the executable proof of what the prototype could not run:
  - the real input order per runtime and per input kind;
  - system instructions;
  - media;
  - member routing by root.

  If a gate fails, B stops and the contract returns to the Solution Designer, as the design states.
- V-4's `provider_state` check happens in Step 1, before the condition is dropped.
- DEC-004: a huge newest turn makes a large first screen; phase 2.
- **Sequencing:** Part A merges first, after its own validation, and is paused at the founder's word. Part B's steps build on it. Implementation must respect that order and the load rule.

## Round 4 (narrow) — SR-020 / DEC-018: a member's failed-start error card

- **Trigger:** Solution Designer, SR-020 (`748b08206c`), from code review CRR-003 F-API-5 (`Design Impact`), 2026-12-02.
- **Scope:** design-spec.md C-6 (the failed-start `ERROR` row; :239) and the unsolved list (:416); requirements-doc.md DEC-018 (:158). The rest of ARCH-REV-003 stands.
- **Evidence (read only; load 25 to 29):**
  - `configured-agent-execution-handle.ts:350-382`: the card is published in the activation catch, after the runtime is released, through `callbacks.publishAgentEvent`, `kind: "readiness_failure"`, once per failed start unless input closed;
  - `collaboration-agent-presentation-event-adapter.ts:85`;
  - `autobyteus-web/services/agentStreaming/AgentStreamingService.ts:296-321`: an unnumbered frame is received directly, outside sequencing.
- **The gap is real, and it was missed by me as well.** In ARCH-REV-002 I confirmed the C-6 table's `ERROR` (member) row as "the run list's time only". The readiness-failure card is the one member `ERROR` with no `AgentRun` behind it.

**Verdict on DEC-018: Pass.**

- **Ownership.** Each state has exactly one producer:
  - while no `AgentRun` is bound, the root (the run does not exist);
  - once one is bound, the run.

  There is no overlap and no merge, which is consistent with the rule and Principle 11.
- **Persisted data.** Not stored, as today. Rejecting storage is right: it would make the root a second writer of the member's history.
- **Channel.** The member's own stream, bound through F-API-3's follower path, for every root kind. No new view source.
- **Visible behavior.** Preserved, and the limit is said plainly in the unsolved list (a reopen does not show the card, as today).
- **Wire.** The relayed frame needs no new contract: the web already receives unnumbered frames outside sequencing (`AgentStreamingService.ts:320`). `ERROR` is a fold frame (the AR-007 table).

### Note N-3 (non-blocking) — Name the relayed set and the frame's form

"The root's conversation events for that member" should be pinned in the C-6 row to what exists in that state: the `readiness_failure` `ERROR` card. Say that it is relayed **unnumbered**, so it never enters the member's sequence and never triggers a gap. If another root-published member conversation event is ever added for the unbound state, it joins the row explicitly.

### Note N-4 (non-blocking) — What binding does to the card, and the predicate's edge

- When a later start succeeds, the bound run's in-band snapshot replaces the view with the stored window (DEC-006 amended), so the card goes. Record that in the unsolved line next to "a reopen does not show it".
- "No bound `AgentRun`" means the session's current binding. Add these specs to API/E2E's moved assertion, for each root kind:
  - a member whose earlier run ended (a stopped Team restored), then a failed start: the card shows;
  - a failed start, then a successful retry: the card goes at the bind.

**Round 4 result: `Pass`; the score stays about 9. Route: Implementation Engineer (F-API-5's fix); the Solution Designer gets an informational note.**

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-003; narrow round 4 on DEC-018 passes)
- Score: about 9.
- Material-Premise Gate: `Pass`.
- Notes:
  - Build Part B to design-spec.md as of `1c04813c0f`.
  - N-1 and N-2 are implementation notes.
