# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-self-turn-input/tickets/in-progress/claude-self-turn-input/requirements-doc.md` (Approved, SR-001, Solution Designer within the direction; founder informed 2026-12-02)
- Upstream Investigation Notes: `.../claude-self-turn-input/investigation-notes.md`
- Upstream Solution Revision Record: `.../claude-self-turn-input/solution-revision-record.md`
- Reviewed Design Spec: `.../claude-self-turn-input/design-spec.md` (SR-001, `Ready`)
- Supplemental Task Artifacts Reviewed: `probe/claude-self-started-turn-input.repro.test.ts`, `evidence/repro-run-base-45d6be03be.txt`, `handoff-sd-to-architecture-review.md`
- Relevant Solution Revision IDs: `SR-001`
- Architecture Review Revision Record: `.../claude-self-turn-input/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: `1`
- Trigger: Architecture Design Complete, Medium / High, from the Solution Designer, 2026-12-02
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: `1`
- Current-State Evidence Basis: worktree `codex/claude-self-turn-input` @ `918f44ea07` (base `45d6be03be`). Opened in `autobyteus-server-ts/src`:
  - `agent-execution/input/agent-run-input-admission-state.ts` L200-350, L459-474 (`applyDispatchResult`, `observeTurnStarted`, `observeTurnTerminal`, `terminalMatchesEntry`);
  - `agent-execution/domain/agent-run.ts` L357-450 (`claimNextInput`, `startInputDispatch`, `executeInputDispatch`, `drainInputAfterLifecycleChange`);
  - `agent-execution/events/dispatch-processed-agent-run-events.ts`;
  - `backends/claude/session/claude-turn-tracker.ts` L108-171, L290-300;
  - `backends/acp/session/acp-agent-session.ts` L330-375;
  - `backends/acp/backend/acp-agent-run-backend.ts` L107-150 (`getLifecycleSnapshot`, `publish`, `dispatchUserInput`);
  - `events/processors/lifecycle-status/agent-turn-lifecycle-state.ts` L108-123;
  - every `TURN_STARTED` producer (grep: Claude, Codex, native, Antigravity, ACP converters).

## Routing Classification Review

- Task size: `Medium`; Architectural risk: `High`. A shared runtime event contract gains a required field on five producers, and input-admission concurrency changes (attribution; ACP refused starts stay queued).
- Independent Architecture Review required: `Yes`
- Classification correction required: None

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements: a turn the runtime started on its own is never a message's turn (REQ-001). An input-caused start must still match the backend's result (REQ-002). On ACP, a message refused during the agent's own turn stays queued in order and is sent when that turn ends, without a busy re-dispatch loop (REQ-003, AC-005). Team and Org members are covered (REQ-004). Codex, Antigravity and native are unchanged (REQ-005).
- Existing behavior confirmed at the cited lines:
  - `observeTurnStarted` takes any start during a `start_turn` claim as the claim's turn;
  - `applyDispatchResult` fails on a mismatch;
  - the undelivered path is append-only (L214);
  - the Claude tracker opens provider turns on `system/init` while idle and lets a racing start join an open turn (L156);
  - the ACP backend refuses a start while the session has an active turn (L139-145).
- Every prospective blocking finding traceable: `Yes`
- Remaining material ambiguity: None
- Statements about existing code the design relies on: all hold, except one in Risks: "The provider `TURN_STARTED` is published before the refusal and processed first on the run's queue." The ACP backend sets the session's active turn synchronously (`openTurn`, L345-355), but hands events to AgentRun through an async publish chain (`acp-agent-run-backend.ts` L122-126: `eventQueue.then(async () => { for (const listener …) await listener(events) })`). So the refusal can come before AgentRun has the event (AR-001).

| Behavior ID | Kind | Alignment | Trigger / Evidence | Target Path Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001, BEH-002 | System | Pass | Pass | Pass | Confirmed | — |
| BEH-003 | System | Pass | Pass | Pass | Confirmed | — |
| BEH-004 | System | Pass | Pass | Fail | Needs Correction | AR-001 |
| BEH-005 | Contract | Pass | Pass | Pass | Confirmed | — |
| BEH-006 | System | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probe/…repro.test.ts` + `evidence/repro-run-base-45d6be03be.txt` | Pass | Pass | Pass | Pass | Pass | — (2 of 3 red on base, with the real tracker and admission) |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design spec | — |
| Root cause explicit and evidence-backed | Pass | `Missing Invariant`: backends know who started a turn, and the converters drop it (Claude L231-234, ACP L80-87) | — |
| Refactor decision explicit | Pass | No refactor; one fact on the event, one rule in the admission | — |
| Reflected in design sections | Pass | contract, rule, file mapping | — |

## Data Contract Verdict

| Record / Message | Fields: Meaning, Writer, Reader | Identities, Relationships, Lifecycle | Flows Walked, Example Per Case | Checked Against Existing Data / Dependencies | Layers Follow Without Mappings | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `TURN_STARTED.origin` (`"input" \| "provider"`, required) | Pass (five writers; reader: the admission) | Pass | Pass (SCN-001 cases 1-3, SCN-002, SCN-003, others) | Pass (repro with the real tracker and admission; live AC-006 planned) | Pass (one domain type replaces `ClaudeTurnOrigin`; the reader throws on missing or unknown values) | Pass |
| `undeliveredRetryAsStart` for `start_turn` (existing field, wider meaning) | Pass | Pass | Pass | Pass | Pass | Pass |

Producer inventory checked by grep: the Claude, Codex, native, Antigravity and ACP converters are the only `TURN_STARTED` producers, and all five are in the file mapping.

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-002 | Primary | Pass | Pass | N/A | Pass | Fail | Pass | Fail (AR-001). "Re-claimed when idle" is decided by AgentRun's lifecycle state, which learns of the agent's turn only when its event arrives. Nothing in the sequence holds the refused message back until then |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Backends (turn identity and origin) | Pass | Pass | Pass | Pass | |
| `AgentRunInputAdmissionState` (attribution) | Pass | Pass | Pass | Pass | No runtime-kind checks in the admission |
| `AgentRun` (claim and dispatch) | Pass | Pass | Pass | Pass | Re-claim gating for refused starts: AR-001 |

## Dependency Direction / Forbidden Shortcut Verdict

`Pass`. No new lookup (Principle 16 `Pass`).

## Interface Boundary Verdict

| Interface | Subject Clear | Singular | Identity Explicit | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `observeTurnStarted(turnId, origin)` | Pass | Pass | Pass | Low | Pass |
| `resolveAgentRunTurnStartOrigin(event)` | Pass | Pass | Pass | Low | Pass |
| ACP `converter.startTurn(turnId, origin)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A` (no new interface or layer).

## Existing Capability / Subsystem Reuse Verdict

`Pass`: it reuses the tracker's and session's origin and the existing undelivered path.

## Subsystem / Capability-Area Allocation Verdict

`Pass`. Kinds traced: five runtimes. Forms traced: start versus append claims, and joined versus new turn.

## Reusable Owned Structures Verdict

`Pass`: one `AgentRunTurnStartOrigin` type replaces `ClaudeTurnOrigin` and the ACP copy.

## Shared Structure Tightness Verdict

`Pass`. Derived consumers: `Pass` (readers listed; only the admission reads `origin`). Vocabulary: `Pass` ("self-started turn" is code `provider`, the existing words).

## File Responsibility Mapping / Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

`Pass`: the any-start attribution and the append-only condition on the undelivered path are removed; `notInto` stays append-only.

## Legacy / Backward-Compatibility Verdict

`Pass`: `origin` is required, with no default (rule 9). Stored events are not read by the admission.

## Persisted-Data Transition Verdict

`Not Affected` (live only): `Pass`.

## Change / Refactor Safety Verdict

`Pass` for the sequence. Step 3 needs AR-001's gating.

## Example Adequacy Verdict

`Pass`: payload examples per runtime, the ACP refusal result, and the admission rule sketch.

## Material Premise Validation

### MP-001 — ACP: the message's start is refused before AgentRun has the agent's own `TURN_STARTED`

- Related: REQ-003, AC-005 ("no busy re-dispatch loop")
- Behavior: BEH-004
- Initiating basis: `System`. Grok Build starts a prompt on its own (autobyteus-517 provider turns) while AgentRun's lifecycle still reads idle and a message is queued (SCN-002).
- Forward path:
  1. `onPromptRunning` → `openProviderTurn` sets `currentState = "prompting"` and the active prompt synchronously (`acp-agent-session.ts` L345-366) and calls `options.emit(events)`.
  2. The backend's `publish` chains delivery: `this.eventQueue = this.eventQueue.then(async () => { for (const listener …) await listener(events) })` (L122-126). Each listener call waits until AgentRun has processed the previous batch on its dispatch queue.
  3. Meanwhile AgentRun's `claimNextInput` (L357-378) decides from `lifecycleState.activeTurn` only. It does not consult `backend.getLifecycleSnapshot()`, which already reports the turn (L107-114). So it claims a start, and `dispatchUserInput` refuses (L139-145).
  4. With the design, the result is `undeliveredRetryAsStart`, so the entry goes back to queued and `startInputDispatch`'s `settle` calls `drainInputAfterLifecycleChange`. That drain claims again from the same idle lifecycle and is refused again.
  5. This repeats until the provider `TURN_STARTED` batch is enqueued and processed.
- Consequence: repeated refused dispatches. Each one begins a lifecycle command and dispatches the canonical status ("running"), then rolls it back ("idle"). It also takes and returns a preface and republishes input state, so a brief status flap shows on every surface. The count of iterations depends on the event chain's latency, not on any rule. The design's stated guard ("processed first on the run's queue") does not hold for ACP.
- Reachability: `Reachable` → AR-001

### MP-002 — Claude: a provider turn that a racing message joined ends before the message's result is applied, so its terminal is lost (the claim no longer records the provider start)

- Related: AC-003, preserved lifecycle facts
- Initiating basis: `System` (SCN-001 case 2)
- Path: the tracker lets the start join the open provider turn (`registerInput` L156). A canonical turn "settles once no CLI turn is open and every written input uuid is answered" (L108-113), so the joined turn cannot complete before the message is answered. Its terminal therefore always comes after the result is applied.
- Reachability: `Not Reachable`. No finding.

## Unresolved Approved-Behavior Or Current-State Gaps

None beyond AR-001.

## Review Decision

`Fail`

## Findings

### AR-001 — A refused ACP start can be re-dispatched repeatedly before the agent's own turn reaches AgentRun

- Type: Design Impact; Severity: High; Category: 3 (Data-Flow Spine)
- Protects: REQ-003, AC-005 ("no busy re-dispatch loop"); BEH-004
- Scope: Within Approved Scope; changes approved behavior: No
- Problem (MP-001):
  - DS-002 re-claims the refused message "when idle". Idle is AgentRun's lifecycle state, which learns of the agent's own turn only from its `TURN_STARTED` event.
  - On ACP that event reaches AgentRun through an async publish chain, while the session's turn is active immediately.
  - So after an undelivered start, the drain that `startInputDispatch` always runs claims again from an idle lifecycle and is refused again. This repeats, with a running/idle status flap each time, until the event lands.
  - The design's only guard is the ordering claim in Risks, which the code contradicts.
- Evidence: `acp-agent-session.ts` L345-366; `acp-agent-run-backend.ts` L107-114, L122-126, L139-145; `agent-run.ts` L357-392 (claim from `lifecycleState` only; drain on every dispatch settle).
- Required update: make the wait for the agent's turn a decided rule with one owner, not an ordering assumption. Name who holds the message back and in what order. For example:
  - the undelivered start result names the blocking turn (ACP knows its active turn id), and the admission keeps the entry unclaimable until it has observed that turn's terminal, as `notInto` does for appends;
  - or the admission keeps a refused start unclaimable until the next turn start or terminal it observes.

  Either way the entry keeps its FIFO position. AC-005's integration test then asserts exactly one refused dispatch per agent turn.
- Proportionate: one field or one rule in the admission. Without it, the no-loop guarantee rests on timing the design does not control.
- Recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | 10 | — |
| 3 | Data-Flow Spine Inventory and Clarity | 7 | AR-001 (High) |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — |

- Overall: `9.7/10`. Below the bar: category 3 (7, AR-001).

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer.

## Residual Risks

- R-1 (for implementation): in `applyDispatchResult`, take the undelivered path for a start only when no input-origin start was observed for the claim. An observed input-origin start plus "undelivered" would contradict itself and should fail as today. It is not reachable on ACP (a refused start opens no turn), but the order of the checks should say so.
- R-2 (suggestion): `origin` reaches the single-run web stream through the mapper's payload spread with no reader there. That is harmless and follows the existing pattern; the Team projector passes only `turn_id`.
- R-3: the live Claude check (AC-006) waits on API/E2E under the TESTING.md live gate, an `env -i` allowlist and test data.
- Escalation triggers as the design lists them; a sixth self-starting runtime was not found (producer grep above).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 reachable; MP-002 not reachable and drives no finding)
- Notes: the contract and the attribution rule are right. The fact belongs to the backends and rides the event the admission already reads; the identity check stays strict. Only the ACP "stay queued" half needs an explicit wait rule instead of an ordering assumption.
