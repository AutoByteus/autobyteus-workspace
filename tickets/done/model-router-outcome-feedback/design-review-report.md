# Design Review Report — autobyteus-314 (Model Router leftovers)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/model-router-outcome-feedback/requirements-doc.md` (Approved, SR-009; UI section SR-012; SR-013 wording of REQ-023, AC-018 and AC-029)
- Upstream Investigation Notes: `investigation-notes.md` (C-*, D-*, F-*, I-01…I-23, P-1…P-4)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001…SR-017)
- Reviewed Design Spec: `design-spec.md` (SR-017)
- Supplemental Task Artifacts Reviewed:
  - `handoff-architecture-review.md` (§ Round 2);
  - `follow-ups.md`;
  - `evidence/prototype/switch-proposal-state-sr013.test.ts` and `run-20261216-sr013.log` (P-4, 5 passed);
  - the Product spec `ui-ux-spec.md`, now integrated at `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/model-routing-telemetry-314/ui-ux-spec.md`.
- Relevant Solution Revision IDs: SR-017 (round 5: revisions comparable across restarts); SR-016 (round 4: the card's one settling re-read, D-27, AC-030); SR-015 (round 3: the router's `TURN_FAILED` from its owner, answering CRR-003 / API-REV-002 F-314-02); SR-014 (AC-021 narrowed, D-25; evidence decision D-26; design unchanged); SR-013 (answers ARCH-REV-001); SR-004…SR-012 (the round-1 baseline)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: 5
- Trigger: the Solution Designer's round-5 handoff `handoff-architecture-review-sr017.md` (SR-017, the implementation engineer's question on SR-016). Round 4 trigger: the round-4 handoff `handoff-architecture-review-sr016.md` (SR-016, the founder's D-27). Round 3 trigger: the round-3 handoff `handoff-architecture-review-sr015.md` (SR-015), after the code reviewer's CRR-003 classified API-REV-002 F-314-02 as Design Impact
- Prior Review Round Reviewed: 4 (`ARCH-REV-004`, Pass)
- Latest Authoritative Round: 5 (delta reviews of SR-015 in Round 3, SR-016 in Round 4 and SR-017 in Round 5; the round-2 verdicts below stand unless the Round 3 section changes them)
- Current-State Evidence Basis: the same worktree and base as round 1 (`d3474a7b99`; nothing committed), so the round-1 module graph is reused (TypeScript-parser import graph of `autobyteus-server-ts/src`, 2,402 files, type-only imports included). Code opened again in this round:
  - `model-router-agent.ts:61-114` (`ensureOnce`, its unwatch at `:89`);
  - `model-routing-settings.ts:60-66` (`sameRouterLaunch` compares runtime, model and `llmConfig`) and `:210-234`;
  - `standalone-in-place-runtime-switch.ts:85-93`;
  - `run-history/domain/runtime-selection-rule.ts:57-95` (`applyRuntimeSelection`);
  - `run-model-selection-service.ts:129-148` (`continuationFor`);
  - `turn-failure-claims.ts:88-109`;
  - `switch-proposals.ts:120-148`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: unchanged from round 1. SR-013 adds the contracts package and the owner's switch at the launch change, which keeps the classification.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The design's approval basis is unchanged. The SR-013 requirement wording changes no user-visible behaviour and stays within D-24, as the revision record states.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`.
- Approved requirements / intended behavior understood: Yes. SR-013 rewords three items:
  - REQ-023: one state per run, dropped when the turn ends, so the map is bounded by the runs;
  - AC-018: the switch happens at the save, also with Model Routing off; a second change starts a new run;
  - AC-029: an early read waits.

  Each restates the round-1 required update and changes no behaviour.
- Relevant existing behavior and evidence confirmed: Yes. I-22 restates the five round-1 code facts, and each holds at its cited lines.
- Scope guardrail confirmed: unchanged.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes` (no blocking finding remains).
- Remaining material ambiguity: none.
- Use cases missing from the design: none.

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001…UC-005, UC-008…UC-012, UC-014, UC-015 | As round 1 | Pass | Pass | Pass | Confirmed | — |
| UC-006 | Changed | Pass | Pass | Pass. The status's launch is runtime and model, with the reason given (design-spec line 269, walk row 890) | Confirmed | — |
| UC-007 | Changed | Pass | Pass (I-12, I-14, I-22 (3)(4)) | Pass. DS-006 starts at the save (`setRouterLaunch` → cancel → `switchStoredRun`). Two notes: AR-008 (unwatch before the Stop) and AR-009 (the settings-only walk row) | Confirmed | AR-008, AR-009 (Low) |
| UC-013 | Passing through | Pass | Pass | Pass. The stored `runId` records the new launch from the save onward | Confirmed | — |
| UC-016 | Changed | Pass | Pass (I-20…I-22) | Pass. The member schema is in the contracts package (AR-002). The drop points are named (AR-004) | Confirmed | — |
| UC-017 | Passing through | Pass | Pass (`switch-proposals.ts:122-148`) | Pass. An early no-state read answers `asking` rev 0 within the window (AR-001) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Product `ui-ux-spec.md` (integrated at `f23bac8d`) | Pass | Pass (design-spec line 170) | Pass | Pass. `ask_until` is now off the wire and the card shows no time, as the spec wants | Pass | — |
| `evidence/prototype/switch-proposal-state-sr013.test.ts` (P-4) | Pass | Pass | Pass. Its five tests cover the early read, a failure from before the restart, routing off / not a usage limit / the window passed, the drop on Continue and replacement by the next failure, and the wire without `ask_until` | Pass | Pass (a draft without product code) | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | FU-003 extended by this review (two kept pairs) |

## Task Design Health Assessment Verdict

Unchanged from round 1: `Pass`. The root cause is explicit, a refactor is needed now, and the design's sections support it.

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| A, B, D, E | Pass | Pass | Pass | Pass | Pass | Pass (unchanged) |
| C. Status `lastFailedRequest` | Pass | Pass. The launch is runtime and model. A settings-only change keeps the last failure until the next request, and the design gives the reason (AR-007 b) | Pass | Pass (P-2) | Pass | Pass |
| F. Memory state and `SWITCH_PROPOSAL_UPDATED` | Pass. `askUntil` is server-only, read by `settledProposalFor`, and `ask_until` is off the wire (AR-007 a) | Pass. There is one state per run (`Map<agentRunId>`). It is dropped on `TurnFailureClaims.onContinued`, a closed read, or the chooser's `stillNeeded` false, and replaced by the run's next failure (design-spec 307-312; AR-004) | Pass. The no-state read rule is written (298-300; AR-001). The member schema is in `@autobyteus/agent-presentation-contracts` with its `dist` (AR-002). P-4 covers both | Pass (P-4) | Pass. The composition maps the state into the self-contained payload | Pass |

## Persisted-Data Transition Verdict

Unchanged from round 1: `Pass`. That covers:
- the removal migration `20261216_remove_old_model_routing_logs`;
- the new `router-requests_*.jsonl`;
- `taskKind`, which is ignored on read.

SR-013 adds no stored data. The router's `model-router-agent.json` keeps its shape: the same `runId`, with the new launch written after the switch.

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001…DS-005, DS-007 | As round 1 | Pass | Pass | Pass | Pass | Pass | Pass | As round 1 | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass. The order is save → `cancelRequests(ROUTER_CHANGED)` → `switchStoredRun` (single-flight with `ensureRun`) → owner's Stop → `switchRuntimeInPlaceAsOwner{from: stored launch}` → `writeState(same runId)`. On refused or `already_switched` → a new run, with the old one stopped. Later, `ensureRun` restores. The spine omits the unwatch before the owner's Stop (AR-008, Low) | Pass | N/A | Pass (9.5 with AR-008) |
| DS-008 | Primary | Pass | Pass | Pass | Pass | Pass. The path is `SwitchProposals` → injected `publish` → composition maps → `AgentRun.publishEvent` → the stream mapper or the collaboration adapter → the projector, using the contracts schema | Pass | N/A | Pass |
| DS-009 | Primary | Pass | Pass | N/A | Pass | Pass (with the no-state rule) | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`. The round-1 boundaries are unchanged, with two additions:
- `ModelRouterAgent.switchStoredRun` is the router agent's own method. The settings reach it only through the injected `routerLaunchChanged` (design-spec 623, 643).
- `SwitchProposals.dropFor` is reached only through the composition's subscription to `TurnFailureClaims.onContinued`.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. SR-013 reuses these:
- `TurnFailureClaims` as the owner of the open or closed state (`onContinued` is a notification on its existing `markContinued`);
- the existing single-flight of `ModelRouterAgent`;
- the lifecycle's in-place switch and its R-12 answer, as the switch for the router's run;
- the contracts package, as the owner of the member message shape.

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Round-1 items | As round 1 | One owner each | Pass | — |
| "Is this failure's state still needed" | `TurnFailureClaims` (open/closed) → `SwitchProposals` (drop) | One owner of open or closed; the map follows it | Pass | — |
| The router's run and its launch | `ModelRouterAgent` (`switchStoredRun`, `ensureRun`, `model-router-agent.json`) | One owner; the settings only notify it | Pass | — |
| "Used up" on a candidate | `LaunchVerdict.reason: "blocked"`; `usedUp` only on `InheritedLaunchVerdict` (design-spec 202) | One owner (round-1 suggestion adopted) | Pass | — |

## Dependency Graph Verdict

Module graph: the round-1 graph, reused because the base is unchanged.

The planned graph is explicit: `Pass`. The rows at design-spec 618-643 name every contract F edge with its spine (DS-008):
- `switch-proposals.ts` uses only its own state type and the injected `publish`. Importing the payload or `AgentRunManager` is forbidden.
- `run-events-composition.ts` → the state type, `switch-proposal-payload.ts`, `AgentRunEventType`, `AgentRunManager`, `TurnFailureClaims.onContinued`.
- `switch-proposal-payload.ts` is self-contained (string codes). `agent-execution/**` → `model-routing/**` is forbidden.
- The member schema lives in the contracts package, and the projector and the peer frames read it.
- `model-routing-settings.ts` receives `routerLaunchChanged`, which `composeModelRouting` injects.

Each new edge checked against the graph:

| New edge (owner → target) | Does the target already reach the owner? | Verdict |
| --- | --- | --- |
| `compositions` → `model-routing`, `agent-execution` | No: no module imports `compositions` | Pass |
| `services/agent-streaming` → `agent-execution/domain` | Yes (`agent-execution` ↔ `services` exists, FU-003). The new edge has the same direction as today's mapper edges | Kept, not extended in direction (FU-003) |
| `agent-collaboration` → `agent-execution/domain` | Yes (`agent-collaboration` ↔ `agent-execution` exists). Same direction as today's adapter edges | Kept (FU-003, added this round) |
| `agent-team-execution` → `agent-execution/domain` | Yes (`agent-team-execution` ↔ `agent-execution` exists). Same direction | Kept (FU-003, added this round) |
| `model-routing-settings` → `ModelRouterAgent` | Not an import: an injected function | Pass |
| server → `@autobyteus/agent-presentation-contracts` | The package imports nothing from the server | Pass |

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No new pair. The pairs it keeps are in FU-003 | Above | — | Pass |
| An edge pointing back against a spine | No. The payload is self-contained, and `agent-execution/**` → `model-routing/**` is forbidden | design-spec 626 | The composition owns the mapping (AR-005 resolved) | Pass |
| A shared, core, or lower-level module depending on a feature | No | As above | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No new binding; `routerLaunchChanged` is passed by constructor | design-spec 643 | — | Pass |
| An edge no spine uses, or a missing edge | No. The projector's schema edge is listed | design-spec 638, 736 | — | Pass |

Each claim about imports: `Pass`. The parser shows no import of `compositions` from the modules it wires, and the payload's "no model-routing import" is a planned rule the check can verify.

## Interface Boundary Verdict

`Pass`. Round-1 interfaces are unchanged, apart from these:
- `switchProposal` drops `askUntil` from its type (design-spec 729);
- `TurnFailureClaims.onContinued(listener)` is a notification of one fact (`agentRunId`, `turnId`);
- `ModelRouterAgent.switchStoredRun(launch)` has one subject, the router's stored run.

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

`Pass`. Conversation streams now include the contracts package (AR-002 resolved).

## Reusable Owned Structures Verdict

`Pass` (unchanged).

## Shared Structure Tightness Verdict

`Pass`. The `usedUp` overlap is removed, since candidates carry only `reason`. The contract F wire shape has one owner (`switch-proposal-payload.ts`), and its member schema sits in the contracts package, which mirrors `TURN_FAILED`.

## File Responsibility Mapping Verdict

`Pass`. The three round-1 callers are listed (AR-006). The contracts package and its `dist` are listed (design-spec 736) and are in step 10 of the sequence. `turn-failure-claims.ts` (`onContinued`) and `model-router-agent.ts` (`switchStoredRun`) are mapped (723-745).

## Subsystem / Folder / File Placement Verdict

`Pass` (unchanged).

## Removal / Decommission Completeness Verdict

`Pass`. The `exhaustion: null` and `switchRecorder` callers are now in the mapping.

## Legacy / Backward-Compatibility Verdict

`Pass` (unchanged).

## Change / Refactor Safety Verdict

`Pass`. Step 8 adds `switchStoredRun` and its retry. Step 10 builds the contracts package's `dist`.

## Example Adequacy Verdict

`Pass`. Contract F's no-state rule and the drop points are shown with cases and prototyped (P-4).

## Design Walk Verdict

`Pass`. My walk of the three round-1 failures:

- **UC-017, early read.** The app's `switchOptions` runs before the listener has made the state:
  1. `proposalFor` finds no state.
  2. The failure is a usage limit, the action is `propose`, `failure.ts` ≥ `startedAt`, and now < `askUntil`, so the answer is `asking` rev 0.
  3. `settledProposalFor` waits.
  4. The listener makes the state, and the chooser ends.
  5. The app gets the router's pick.

  After a restart, `failure.ts` < `startedAt`, so the answer is `ready` + the history pick (D-24 c).
- **UC-016, member card.**
  1. `publish` → composition → `publishEvent`.
  2. The collaboration adapter maps the event.
  3. The projector's `parse` finds the new strict schema and the message is kept.
  4. The peer frames' `safeParse` passes.
- **UC-016, drop.**
  1. The person presses Continue or Switch → `markContinued`.
  2. `onContinued` → `dropFor`: the state is gone, and no event is sent for a closed card.
  3. A new message makes the turn `not_continuable`, and the run's next failure replaces the state.
- **UC-007, launch change.**
  1. Save → `cancelRequests(ROUTER_CHANGED)`.
  2. `switchStoredRun` (the mutation awaits it) → owner's Stop → `switchRuntimeInPlaceAsOwner{from: stored launch}`.
  3. The stored launch equals the metadata's launch, because this owner writes both, so R-12 lets the switch through.
  4. `writeState(same runId)`.

  Later `ensureRun` restores it with the hand-over. A never-started run, or a second change before any restore, answers refused or `already_switched` → a new run, with the old one stopped. With Model Routing off, the same path runs at the save. A failure of the step is logged and the next `ensureRun` retries.

Two writing notes come out of the walk:

- **AR-008.** `switchStoredRun` Stops the run that `ModelRouterAgent` may be watching. `ensureOnce` unwatches first (`model-router-agent.ts:89`, "Restore can publish a final offline …"); DS-006 does not name that step.
- **AR-009.** Walk row 892 says "a settings-only change answered `unchanged` → a new run". The code does not take that path:
  - `sameRouterLaunch` includes `llmConfig`, so a settings-only change does reach `switchStoredRun`;
  - `applyRuntimeSelection` on the same runtime (`continuationFor` → `same_session`, or `hand_over` for a smaller AutoByteus context) commits the new model settings on the same `runId`;
  - `unchanged` comes only from an identical selection, which `sameRouterLaunch` has already ruled out.

  Either path meets AC-018. The row's wording is the problem.

## Material Premise Validation

MP-1…MP-3 (round 1) are `Reachable`, and SR-013 answers each in its owner (AR-001, AR-003, AR-004). No new premise is needed for this round's notes:

- AR-008: the save itself is the trigger (MP-2). The watched run is the router's active run, which `ensureRun` has started.
- AR-009: a settings-only save of the router's launch (UC-007, "runtime, model or model settings").

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.


## Round 3 — SR-015 Delta Review

Scope: the router's request outcome when its own turn fails (UC-001, UC-002 through DS-003; AC-014, AC-017, AC-026), changed by SR-015 after CRR-003 / API-REV-002 F-314-02. Requirements and ACs are unchanged (SR-015).

### Behavior basis and current-state evidence

I-23 holds at its cited lines:
- **The input lifecycle.** It makes `failed` only from a turn-terminal or runtime-global `ERROR` (`agent-run-input-lifecycle.ts:13-53`). A native turn that fails (a diagnostic `ERROR`, then `ASSISTANT_COMPLETE is_error`, then `TURN_COMPLETED`) therefore ends `completed`, which `turnEndedReason` maps to `NO_ANSWER` (`model-router.ts:93-100`).
- **`AgentTurnFailures`.** It is the one owner of "the turn failed" and makes a single `TURN_FAILED` for every runtime's shape, the native error answer included (`agent-turn-failures.ts:36-47`, its class comment).
- **Delivery order.** `dispatchProcessedAgentRunEvents` delivers each final event to the run's listeners, then calls `onCanonicalEventsDispatched`, which runs `observeAgentRunInputEvents` (`dispatch-processed-agent-run-events.ts:45-46`; `agent-run.ts:335-351`). The delivery is synchronous: `deliverToListeners` → `dispatchRuntimeEvent` (`agent-run.ts:526-529`). Batches run one at a time on the run's `dispatchQueue`.

### Ownership

`Pass`. The router no longer infers "the turn failed" from a neighbour, the input lifecycle. It takes the fact from its owner, `AgentTurnFailures`, through the canonical `TURN_FAILED` event, and it never derives a failure from raw `ERROR` or answer events (design-spec 486; Case 59). The input lifecycle still owns how the input ended (`completed`, `interrupted`, `cancelled`, `failed`). The session settles once, so neither source overrides the other.

Not changing the shared input lifecycle is proportionate. I-23 (3) lists about 15 `lifecycleObserver` consumers whose facts would change for native runs (the command coordinator's `markCompleted` → `markFailed`, the delegation handles). That is outside 314's Change Scope and is recorded as FU-005. 314 does not depend on it, so it is not a prerequisite.

### Dependency graph

`Pass`. The new edge `model-routing/services/model-router.ts` → `agent-execution/domain/{agent-run-event,turn-failure-payload}` runs in the existing direction:
- `model-router.ts` already imports `AgentRun`, `AgentInputUserMessage` and the input lifecycle types from `agent-execution`.
- `turn-failure-payload.ts` imports only `agent-execution/domain`.

The edge keeps the `agent-execution` ↔ `model-routing` pair (FU-003) without extending it. The forbidden reach into `agent-execution/events/processors/**` is stated (design-spec 619). The file mapping row is updated (718).

### Design walk (my walk)

A router on the native runtime, answered HTTP 400 by its provider:
1. The request's message is posted, and the router subscribes to its run.
2. The native dispatch returns once the message is queued (`autobyteus-agent-run-backend.ts:233-237`, with a `null` turn id), giving `forwarded`.
3. The turn's `TURN_STARTED` batch is delivered, then observed, giving `turn_associated(X)` (`agent-run-input-admission-state.ts:308-327`). The router now knows the carrying turn.
4. The provider's 400 arrives in a later batch. `AgentTurnFailures` makes `TURN_FAILED(X)`, which is delivered synchronously. The session settles `TURN_FAILED` with the provider message.
5. That batch, or a later one, is observed. `TURN_COMPLETED(X)` gives `completed`, so `turnEndedReason` → `NO_ANSWER` on an already-settled session, which changes nothing. `ended()` releases the queue.

Further cases:
- **A runtime with a terminal `ERROR` (Codex, Claude).** The same `TURN_FAILED` is delivered before the lifecycle's `failed`, and its message wins.
- **A later classification of the same turn** (a second `TURN_FAILED` with `usage_limit`). The session is already settled, so nothing changes.
- **Another turn's `TURN_FAILED` on the router's run** (Talk to the router, or a previous request's late event). It is filtered out by the carrying turn.
- **Interruption or a Stop.** The lifecycle path is unchanged, giving `STOPPED`.

The design's validation row (332) and walk row (876) match.

### Prior Lows

- **AR-008: resolved in implementation.** `ModelRouterAgent.changeLaunch` unwatches before the owner's Stop (`model-router-agent.ts:87-92`).
- **AR-009: resolved in the design.** Walk row 897 now reads "a settings-only change commits on the same `runId` with the new settings".

### Implementation notes (not findings)

- The router's `TURN_FAILED` listener settles the session synchronously in the listener, with no `await` before `session.fail`. The order the design relies on is the synchronous delivery before the input observer.
- The queue's `turnEnded` stays on the input lifecycle's terminal fact, as today. A `TURN_FAILED` settles the request's outcome but not "the turn ended", so the next request is not posted into a turn that is still finishing.

## Round 4 — SR-016 Delta Review

Scope: UC-016 (REQ-022, the new AC-030). A card holding `asking` now settles by itself when no newer state reaches it. The founder approved the change (D-27), and the UI does not change.

### Behavior basis

D-27 chooses option (b), one re-read at the end of the router's window, over keeping the residual or polling. AC-030 states three things: the trigger cases, one read only, and no time shown. The design implements exactly that (design-spec 290, 297, 308, 734, 741, 769, 869, 893).

### Contract and ownership

`Pass`.
- `ask_ms_left` is a wire-only duration derived from the server's `askUntil` when a state is sent, and null when the state is `ready`. It has one meaning, one source (`askUntil`, owned by `SwitchProposals`) and one reader (the card's timer).
- It replaces nothing the web or applications read. A search of the server, web and application packages finds `askUntil` only in `switch-proposals.ts` and its tests.
- The decision "the card settles" stays with the server. Past the window, the read answers `ready` from the existing state or from the no-state rule. The web owns only when it asks.

### Walk (mine)

The router's deadline is 5 s before `askUntil` (`switch-proposals.ts:10-12`, `deadlineAt = askUntil − 5000`). `ModelRouter`'s budget timer fails the session at that deadline. So the state is `ready` about 8 s before the card's read at `ask_ms_left` + 3 s.

| Case | What happens |
| --- | --- |
| The listener failed before making a state | The early read gave `asking` rev 0 with `ask_ms_left`. The timer fires and the read finds no state. Now ≥ `askUntil`, so the server answers `ready` with the history pick and no router line |
| A lost event (an inactive run, a dropped connection) | The state is `ready` in memory, so the read returns it with a higher revision |
| A restart while choosing | The card read gives no state, and `failure.ts` < `startedAt`, so `ready`. On a reconnect, the snapshot's card has no state, so the existing read on open gives the same answer |
| A newer state arrives first | It cancels the timer, and no read is made |
| An application (UC-017) | Unchanged. `settledProposalFor` waits on the server's `askUntil` |

A duration avoids the device's clock. Network latency is covered by the 3 s margin plus the 5 s gap before the deadline.

### Dependencies

`Pass`. No new module edge. The field is added to the self-contained payload, the GraphQL type and the contracts schema, which are already planned files.

### Implementation notes (not findings)

1. Compute `ask_ms_left` in one place, a small function beside the `SwitchProposals` state (for example `askMsLeft(state, now)`). The event mapping in the run-events composition and the GraphQL read both use it, so the two cannot drift.
2. Tie the card's timer to the card's segment: clear it on a newer state, and when the segment is replaced (a snapshot) or the conversation is torn down. A read that answers `asking` again (`ask_ms_left` 0) does not start another timer, as the design says "never repeated".

### Residual

If the state were still `asking` 8 s after the router's deadline, the card would stay on "choosing" after its one read. That needs the chooser to outlive its own budget timer, which the code does not allow. It is not a finding.

## Round 5 — SR-017 Delta Review

Scope: contract F's `revision` (UC-016; REQ-022, AC-030). Requirements are unchanged.

### The problem, confirmed in code

Today revisions are per process: `previous.revision + 1` from 1, and the no-state answers are `0` (`switch-proposals.ts:93-127`). After a restart, the new process's no-state `ready` (0) loses to the card's held `asking` (1 or more) under "keep the highest". AC-030's restart case could therefore never settle.

### The decision

`Pass`.
- **The formula.** `revision = startedAt × 1000 + n`, with `n` = 0 for no-state answers (design-spec 295, 316).
- **One merge rule.** The web keeps the highest revision. On a tie, which only two no-state answers of one process can produce, `ready` replaces `asking`. There is no exception for the settling re-read. The implementation engineer's proposed special case is rightly not taken: it would add a second merge rule and leave revisions incomparable.
- **No timeout answer of the server's own.** A stored state is returned as it is.

### Contract checks

- **Range.** `startedAt` (about 1.8 × 10^12 ms) × 1000 ≈ 1.8 × 10^15, which is below 2^53 ≈ 9.0 × 10^15. GraphQL `revision` becomes `Float` (`switch-proposal.ts:44` is `Int` today, which is 32-bit). The contracts schema `z.number().int().positive()` (`agent-presentation-message-dtos.ts:119`) accepts these values unchanged.
- **Ordering across a restart.** The new base exceeds the old base + n whenever (new `startedAt` − old `startedAt`) × 1000 > n. Each millisecond of the old process's lifetime allows 1000 changes, and there are at most two or three changes per failed turn, so this always holds.
- **Readers.** The application SDK does not expose `revision` (repository search). Its only readers are the web card and the member stream.

### Walk (mine)

| Case | Held by the card | Arrives | Result |
| --- | --- | --- | --- |
| Early read, then the listener | `asking` base+0 (no-state) | `asking` base+1, then `ready` base+2 | The events win |
| Listener failed; settling re-read | `asking` base+0 | no-state `ready` base+0 | A tie, so `ready` wins and the card settles |
| A lost `ready` event; settling re-read | `asking` base+1 | stored `ready` base+2 | Settles |
| A late read after the events | `ready` base+2 | stored `ready` base+2, or no-state base+0 | Unchanged; a late read never undoes an event |
| A restart while choosing; settling re-read | `asking` old base+1 | no-state `ready` at the new base | Settles (AC-030) |
| A re-classification of the same turn | `ready` base+2 | `asking` base+3, then `ready` base+4 | Follows the events |

A state dropped without an event (`stillNeeded` false, a closed read) leaves the held `asking` higher than a later no-state `ready`. That happens only when the turn is no longer open, and the Product spec shows the router line only on an open card. So nothing visible depends on it.

### Implementation notes (not findings)

1. Take `startedAt` once, in the `SwitchProposals` constructor (it already exists for the AR-001 rule), and use it for both the no-state base and the state counter. `n` may be per process or per turn: either keeps the order.
2. Change the GraphQL field to `Float` and the web type to `number`. Keep the contracts schema `int().positive()`.

### Residual

A wall clock that moves backwards across a restart by more than the restart's own duration would put the new base below the old one, and the card would then stay on "choosing" until a reload. That needs a clock adjustment during a restart; it is not a supported premise and not a finding.

## Findings

None open. SR-017 adds no finding (Round 5). SR-016 adds no finding (Round 4). ARCH-REV-001 findings AR-001…AR-007 were resolved at ARCH-REV-002, and the ARCH-REV-002 Lows AR-008 and AR-009 are resolved (Round 3 above). SR-015 adds no finding.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 10 | — (AR-008 resolved) |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 10 | — (AR-009 resolved) |

- Overall: 10 / 10.
- The pass bar is met.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (the SR-015 change). API/E2E then re-runs UL-33.

## Residual Risks

- **The carrying turn must be known before its `TURN_FAILED`.** The design matches `TURN_FAILED` to "the turn the input lifecycle associated". For the native runtime that holds: the dispatch returns once the message is queued, the association comes from the `TURN_STARTED` batch, and the provider failure arrives in a later, serialized batch. A runtime that published `TURN_STARTED` and `TURN_FAILED` in one source batch, before the dispatch returns, would fall back to the lifecycle's fact. I found no such runtime in the supported set, and today's runtimes with a terminal `ERROR` get `failed` from the lifecycle anyway. Not a finding.
- **FU-005.** The shared input lifecycle still reports a failed native turn as `completed` to its other consumers. It is outside 314.
- **The CRR-001 residual is closed** by SR-016 (Round 4).
- **Two quick router changes** start a new run (approved fallback). `re_edit` is a suggestion.
- **ASM-001.** The router run's hand-over is proved by AC-018.
- **Kept module cycles (FU-003).** Eight pairs; SR-015's edge keeps `agent-execution` ↔ `model-routing` in today's direction.
- **No live test.** A real usage-limit switch cannot be forced. AC-021 is narrowed by D-25.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (Round 3: the delivery order and the turn association; Round 4: the chooser's deadline is 5 s before `askUntil`)
- Score: overall 10/10; all categories at 10.
- Notes: SR-017 makes revisions comparable across restarts (`startedAt × 1000 + n`), with one merge rule and GraphQL `Float`. SR-016 adds one settling re-read on the card (D-27, AC-030): a wire-only duration from the server's `askUntil`, with no polling, no new edge and no UI change. SR-015 takes "the turn failed" from its one owner (`AgentTurnFailures`, via `TURN_FAILED`) in the existing dependency direction. It leaves the shared input lifecycle unchanged (FU-005) and changes no approved behaviour.
