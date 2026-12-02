# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-002` (ARCH-REV-001 AR-001: the refused ACP start waits for a named turn, not for event order)
- Approved requirements baseline: `requirements-doc.md` at `SR-001` (Solution Designer within the direction; founder informed 2026-12-02)
- Behavior-defining supplements: None
- User approval of the design: `Not required`
- Design status: `Ready` (revised for AR-001; R-1 taken)
- Canonical investigation notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-self-turn-input/tickets/in-progress/claude-self-turn-input/investigation-notes.md`
- Authorities read (2026-12-02): `references/architecture-design.md`; `references/design-principles.md` (incl. Principle 17, The Approach: Data And Spine First); `templates/design-spec-template.md`; project `DESIGN.md` (rules 1, 5, 6, 9: clean cut, no version compatibility; 11)
- Conflicts or discrepancies: None

## Current-State Read

Turn identity per runtime session is owned by its backend:
- Claude: `ClaudeTurnTracker` ("Single owner of canonical AgentRun turn identity for one Claude session", `claude-turn-tracker.ts` L108-113);
- ACP: `AcpAgentSession`;
- Codex, Antigravity, native AutoByteus: their stream turn ids.

AgentRun's `AgentRunInputAdmissionState` decides which turn a message in flight belongs to:
- the backend result's `turnId`;
- or, for a `start_turn` claim, any `TURN_STARTED` seen while the claim is in flight (`observedTurnId`, L292-311).

It fails the message when the two differ (L243-255).

The backends know whether a turn was started by input or by the runtime itself:
- Claude: tracker `ClaudeTurnOrigin`, `claude-session.ts` L450-462;
- ACP: the prompt origin, `acp-agent-session.ts` L341-367.

Both converters drop that origin (`claude-session-event-converter.ts` L231-234; `acp-session-update-converter.ts` L80-87). So the admission cannot tell, and it attributes self-started turns to the message. Reproduced: `evidence/repro-run-base-45d6be03be.txt`.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`.
  - About 8 source files: the event payload reader, five backends' turn-start producers, the admission state and the ACP backend's refusal.
  - Their tests, plus one live e2e.
  - All within existing owners.
- Architectural risk: `High`.
  - The change alters a shared runtime event contract (`TURN_STARTED` gains a required `origin`, written by all five runtimes).
  - It changes input-admission concurrency (which turn a message in flight belongs to; a refused ACP start now stays queued).
  - Both are material contract and concurrency changes, so the design goes to independent architecture review.
- Escalation trigger:
  - a runtime whose turns can start on their own other than Claude and Grok;
  - a reader of `TURN_STARTED` that needs `origin` beyond the admission;
  - a busy re-dispatch loop in AC-005.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision | Uncertainty |
| --- | --- | --- | --- | --- |
| Code | `agent-run-input-admission-state.ts` L208-311 | `observedTurnId` from any start during a `start_turn` claim; mismatch fails; undelivered retry only for appends | Attribute only input-origin starts; extend the undelivered path to starts | None |
| Code | `agent-run.ts` L393-407 | Awaits the preface before dispatch; the result is applied later on the dispatch queue | The window exists for every runtime | None |
| Code | `claude-turn-tracker.ts` L142-171, L290-300; `claude-session.ts` L450-462 | Tracker opens provider turns and joins or opens for input; origin known | Carry origin | None |
| Code | `acp-agent-session.ts` L341-367; `acp-agent-run-backend.ts` L139-145; `acp-session-update-converter.ts` L80-87 | Provider turns; a start is refused while a turn is active | Carry origin; refusal → undelivered when the active turn is the agent's own | None |
| Code | `codex-turn-event-converter.ts` L53; `agy-stream-event-converter.ts` L63; `autobyteus-stream-event-converter.ts` L72 | Turns start on input only | `origin: "input"` | None |
| Code | `TURN_STARTED` readers (investigation notes) | Only the admission needs origin | Others unchanged | None |
| Probe | `probe/claude-self-started-turn-input.repro.test.ts` | Red on the base, 2 of 3 | Turns green | None |

## Intended Change

`TURN_STARTED` says who started the turn. The admission takes only a turn the message caused as the message's turn; it never takes a turn the runtime started on its own. On ACP, a message refused because the agent runs its own turn stays queued.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002.
  - The runtime event contract for `TURN_STARTED` (domain reader);
  - the five runtimes' turn-start producers;
  - the input admission and its lifecycle observer;
  - the ACP backend's start refusal;
  - their tests;
  - one live Claude e2e;
  - docs: `autobyteus-server-ts/docs/modules/agent_execution.md` (input admission, turn identity) and the ACP/Claude module sections that describe provider-started turns.
- Derived consumers of `TURN_STARTED`:
  - admission: reads `origin` (changed);
  - segment lifecycle, turn lifecycle status, streaming mapper, collaboration presentation adapter, application stream projector, memory accumulator: ignore `origin` (unchanged; listed in investigation notes);
  - the web: a single run's stream receives `origin` too, because `agent-run-event-message-mapper.ts` L41-53 spreads the payload (the existing pattern for every field). No web code reads it, and nothing changes there. The Team stream projector passes only `turn_id`.
- Deliberately left alone:
  - whether handed-off agents should be woken (autobyteus-agents-137);
  - notice wording;
  - Codex re-adoption (174);
  - the identity check itself (REQ-002).
- Follow-ups: None so far.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior | Kind | REQ / AC | Trigger | Existing | Change | Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001, BEH-002 | System | REQ-001 / AC-001, AC-002, AC-006 | Claude self-started turn during a message's start | Message failed | Delivered into the backend's turn | DS-001 |
| BEH-003 | System | AC-003 | Self-started turn still open | Joins | Unchanged | DS-001 |
| BEH-004 | System | REQ-003 / AC-005 | Grok self-started turn during a message's start | Failed | Queued, then started after | DS-002 |
| BEH-005 | Contract | REQ-002 / AC-004 | Input-caused start ≠ result | Fails | Unchanged | DS-001 |
| BEH-006 | System | REQ-005 / AC-007 | Codex, agy, native | — | Unchanged (origin `input`) | DS-001 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `probe/claude-self-started-turn-input.repro.test.ts` | Red reproduction with real components | AC-001..003 | Implementation starts from it | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`.
- Current design issue found: `Yes`.
- Structural triggers:
  - **Data contract (17):** `TURN_STARTED` payload gains `origin` (below).
  - **Behavior by absence (13):** today the admission decides "this start is the message's turn" because no other explanation is known. The fix gives it the explicit fact.
  - **Several kinds or forms (1):** five runtimes produce the event; each row is traced.
  - **Derived data (11):** the readers of the event are listed.
  - Ruled out: empty indirection (no new layer); hidden dependency (the origin rides the event the admission already reads).
- Deliberate deviations: None.
- Root cause classification: `Missing Invariant`. The fact that decides attribution (who started the turn) is owned by the backends but never reaches the admission, so the admission guesses.
- Refactor needed now: `No`.
- Evidence: investigation notes, repro.
- Design response: carry the fact on the event; the admission applies one rule.

## Terminology

- **Self-started turn** (code: origin `provider`): a turn the runtime started on its own, e.g. after a background task or Monitor event. Matches the existing `ClaudeTurnOrigin` and ACP `origin` values `"input" | "provider"`. The same words are used in the contract.

## Legacy Removal Policy (Mandatory)

- Obsolete: attribution of any turn start to a `start_turn` claim; the append-only condition on the undelivered path.
- Compatibility kept: `None`. `origin` is required on every new `TURN_STARTED` (DESIGN.md rule 9).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section (the runtime event contract `AgentRunEvent`, `agent-execution/domain/agent-run-event.ts`).
- Shown to the user: in the Solution Designer's result message of 2026-12-02 (no decision needed).

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `AgentRunEvent` `TURN_STARTED` payload | Backend → AgentRun (and its listeners) | `turn_id` / `turnId` (existing) | The canonical turn id | Each backend | Many (unchanged) |
| same | same | `origin` (new, required) | `"input"`: the turn was opened for a message the platform sent. `"provider"`: the runtime started it on its own. | Claude converter (from the tracker's origin), ACP converter (from the session's prompt origin), Codex, Antigravity and native AutoByteus converters (`"input"`: they never start turns themselves) | `agent-run-input-lifecycle.ts` → `AgentRunInputAdmissionState.observeTurnStarted` |
| `AgentRunBackendInputDispatchResult` (`agent-run-input-contract.ts`) | Backend → AgentRun | `undeliveredRetryAsStart: true` (existing) | Nothing reached the provider; keep the message queued and deliver it later. Now valid for `start_turn` too. | Claude (append mismatch, as today); ACP (start refused because the agent runs its own turn, new) | Admission `applyDispatchResult` |
| same | same | `blockingTurnId: string` (new; required when `undeliveredRetryAsStart` answers a `start_turn`, absent for appends) | The runtime's turn that refused the start: the message may not be dispatched again before AgentRun has seen this turn end | ACP backend: the session's active turn id (`acp-agent-session.ts` L117) | Admission `applyDispatchResult`, then `claimNext` |
| Admission entry (in memory) | — | `waitsForTerminalOf: string \| null` (new) | The entry keeps its FIFO place but is not claimable until a terminal (completed, interrupted, failed) of this turn is observed | Admission (from `blockingTurnId`) | Admission `claimNext`; cleared by `observeTurnTerminal` / `observeTurnFailure` / runtime failure |
| Active claim (in memory) | — | `terminalsSeen: Set<string>` (new) | Turn ids whose terminal the admission observed while this claim was in flight | Admission `observeTurnTerminal` / `observeTurnFailure` | Admission `applyDispatchResult`: a blocking turn already ended means no wait |

- A domain reader next to `resolveAgentRunEventTurnId`, e.g. `resolveAgentRunTurnStartOrigin(event): "input" | "provider"`, throws on a missing or unknown value: a producer bug fails loudly.
- Invariants:
  - an input-origin start during a `start_turn` claim is the claim's turn and must equal the result's `turnId` (else the existing failure);
  - a provider-origin start is never the claim's turn;
  - a provider-origin start does not associate a forwarded, still-unassociated entry either. That branch exists for runtimes whose result has no `turnId`, and those runtimes never start turns themselves.
- Recorded history: `TURN_STARTED` events in stored traces are not read by the admission (live only). Readers of stored events ignore the extra field. No migration.
- Examples:
  - Claude self-started: `{eventType:"TURN_STARTED", payload:{turnId:"r:turn:1", origin:"provider"}}`
  - Claude message: `{…, payload:{turnId:"r:turn:2", origin:"input"}}`
  - Codex: `{…, payload:{turnId:"t-9", origin:"input"}}`
  - ACP refusal while its own turn runs: `{forwarded:false, code:"AGENT_RUN_NOT_ACCEPTING_INPUT", message:"…", turnId:null, undeliveredRetryAsStart:true, blockingTurnId:"acp-turn-7"}`
- Rules for an undelivered start (SR-002, AR-001, R-1):
  - it is taken only when no input-origin start was observed for the claim (`observedTurnId === null`); otherwise the existing protocol-violation failure applies;
  - a start-kind undelivered result without `blockingTurnId` is a backend bug and fails the message loudly;
  - the entry goes back to `queued` at its place with `waitsForTerminalOf = blockingTurnId`, unless that terminal is already in the claim's `terminalsSeen`;
  - `claimNext` treats a queued head entry with `waitsForTerminalOf` set as not claimable and stops the walk, so FIFO is kept and nothing behind it overtakes;
  - the next terminal of that turn clears the wait, and AgentRun's existing drain after the lifecycle change claims it as a start.

### Data Contract Validation

| Scenario | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-001 case 1 | self-started turn 1 opens and ends during the claim; message opens turn 2 | `origin` | turn 1 `provider` (ignored); turn 2 `input` = observed; result turn 2 | Yes |
| SCN-001 case 2 | message joins open self-started turn 1 | `origin`, result | turn 1 `provider` (ignored); observed null; result turn 1 → associated turn 1 | Yes |
| SCN-001 case 3 | turn 1 ends, turn 2 `provider` open; message joins turn 2 | same | observed null; result turn 2 | Yes |
| SCN-003 | input start A, result B | `origin` `input` | fails (REQ-002) | Yes |
| SCN-002 | ACP provider turn T running; start refused (`undeliveredRetryAsStart`, `blockingTurnId: T`), possibly before AgentRun saw T start | result | entry queued at its place, `waitsForTerminalOf: T`; drain finds it not claimable (no second dispatch); T's terminal clears it; claimed as start | Yes |
| SCN-002 variant | T ends before the refusal result is applied | `terminalsSeen` | no wait; claimed at the next drain | Yes |
| Codex/agy/native | start on message | `origin` `input` | as today | Yes |

- Checks run: the reproduction with the real tracker and admission (`evidence/repro-run-base-45d6be03be.txt`). A walk with the intended rule: in all three cases the observed turn is null or input-caused, so the result decides. Live check: AC-006 (API/E2E).
- Contract changes the validation caused: the unassociated-entry branch also ignores provider-origin starts.

## Persisted Data / State Transition Decision

`Not Affected`: live events; stored readers ignore the field.

## Data-Flow Spine Inventory

| Spine | Scope | Behavior | Start | End | Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-001..003, 005, 006 | Backend opens a turn | Admission associates the message with its turn or fails it | Backend (identity) → admission (attribution) | The bug |
| DS-002 | Primary | BEH-004 | ACP refuses a start during its own turn | Message queued, re-claimed when idle | ACP backend → admission → AgentRun drain | Same shape on Grok |

## Primary Execution Spine(s)

- DS-001: `runtime opens turn (Claude tracker / ACP session / others) → converter TURN_STARTED{turnId, origin} → AgentRun event batch → observeAgentRunInputEvents → admission.observeTurnStarted(turnId, origin) → backend.dispatchUserInput result{turnId} → admission.applyDispatchResult`
- DS-002: `AgentRun claim start_turn → ACP backend: own turn T running → {forwarded:false, undeliveredRetryAsStart:true, blockingTurnId:T} → admission: entry queued, waitsForTerminalOf T (not claimable) → T's TURN_COMPLETED/INTERRUPTED/failure observed → wait cleared → drain → claim start_turn → delivered`

## Spine Narratives (Mandatory)

| Spine | Narrative | Owner |
| --- | --- | --- |
| DS-001 | The backend decides which turn a message enters, and says who opened each turn. The admission takes a start as the message's turn only if the message opened it, and then requires it to equal the backend's answer. Otherwise the backend's answer is the message's turn. | Backend; admission |
| DS-002 | ACP cannot add a message to a running turn. When the running turn is the agent's own, the backend says nothing was delivered and names that turn. The admission puts the message back at its place and holds it until it has seen that turn end. The hold does not depend on when AgentRun learns that the turn started, so there is no re-dispatch loop (AR-001). | ACP backend; admission |

## Spine Actors / Main-Line Nodes

Runtime turn owners (Claude tracker, ACP session, Codex/agy/native streams), converters, `observeAgentRunInputEvents`, `AgentRunInputAdmissionState`, `AgentRun` drain.

## Ownership Map

- Backends own turn identity and origin.
- The admission owns which turn a message belongs to.
- `AgentRun` owns claiming and dispatch.

## Thin Entry Facades / Public Wrappers

N/A.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| Attribution of any start to a `start_turn` claim (L292-304) | Wrong for self-started turns | Origin-aware rule |
| `claim.dispatch.kind === "append_to_active_turn"` condition on the undelivered path (L214) | Starts can be undelivered too | Kind-independent undelivered path; `notInto` stays append-only |

## Return Or Event Spine(s)

DS-001 is the event spine.

## Bounded Local / Internal Spines

Admission `observeTurnStarted(turnId, origin)`:
- `provider` → return (no attribution);
- `input` during a start claim → observed (conflict check as today);
- `input` otherwise → associate the oldest forwarded, unassociated entry (as today).

## Off-Spine Concerns Around The Spine

None new.

## Ownership Boundaries

Unchanged. The origin travels on the existing event, so the admission keeps no knowledge of runtimes.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass |
| --- | --- | --- | --- |
| `AgentRunEvent` contract | Runtime turn facts | Admission | Admission inspecting runtime kinds to guess origin |

## Dependency Rules

Unchanged; no process-wide bindings.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `observeTurnStarted(turnId, origin)` | One turn start | Attribution | turn id + origin | Signature change |
| `resolveAgentRunTurnStartOrigin(event)` | One event | Read and validate `origin` | — | Next to `resolveAgentRunEventTurnId` |
| ACP `converter.startTurn(turnId, origin)` | ACP turn start | Event | — | Origin from the session |

## Interface Boundary Check

All singular and explicit; low risk.

## Main Domain Subject Naming Check

| Subject | Name | OK | Same everywhere | Action |
| --- | --- | --- | --- | --- |
| Turn start origin | `origin: "input" \| "provider"` | Yes | Yes (`ClaudeTurnOrigin`, ACP `origin`) | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision |
| --- | --- | --- |
| Who started a turn | Claude tracker origin; ACP prompt origin | Reuse |
| Keep a message queued when undelivered | `undeliveredRetryAsStart` path; `notInto` (the append twin of the wait) | Extend to starts, with the named blocking turn |

## Subsystem / Capability-Area Allocation

`agent-execution/domain` (reader), `agent-execution/input` (admission), `agent-execution/backends/*` (producers, ACP refusal).

## Draft File Responsibility Mapping

As final.

## Reusable Owned Structures Check

The origin type: one exported type in the domain (`AgentRunTurnStartOrigin = "input" | "provider"`). `ClaudeTurnOrigin` and the ACP origin use it instead of their own copies.

## Shared Structure Tightness Check

| Structure | One meaning | Redundant removed | Action |
| --- | --- | --- | --- |
| `AgentRunTurnStartOrigin` | Yes | `ClaudeTurnOrigin` replaced by it | — |

## Final File Responsibility Mapping

| File | Change |
| --- | --- |
| `src/agent-execution/domain/agent-run-event.ts` / `agent-run-event-turn-id.ts` | `AgentRunTurnStartOrigin` type; `resolveAgentRunTurnStartOrigin(event)` (throws on missing or unknown) |
| `src/agent-execution/backends/claude/events/claude-session-event-converter.ts` L231-234 | `TURN_STARTED` payload adds `origin` from params |
| `src/agent-execution/backends/claude/session/claude-turn-tracker.ts`, `claude-session.ts` | `ClaudeTurnOrigin` → the domain type (no behavior change) |
| `src/agent-execution/backends/acp/events/acp-session-update-converter.ts` L80-87; `session/acp-agent-session.ts` L341-367 | `startTurn(turnId, origin)`; the session passes its prompt origin |
| `src/agent-execution/backends/acp/backend/acp-agent-run-backend.ts` L139-145 | When the session's active turn is the agent's own (provider origin): `{forwarded:false, code:"AGENT_RUN_NOT_ACCEPTING_INPUT", …, undeliveredRetryAsStart:true, blockingTurnId: session.activeTurnId}`. Inactive session and other cases fail as today. The session exposes its active turn's origin. |
| `src/agent-execution/backends/codex/events/codex-turn-event-converter.ts` L53; `antigravity/stream/agy-stream-event-converter.ts` L63; `autobyteus/events/autobyteus-stream-event-converter.ts` (the TURN_STARTED payload build) | `origin: "input"` |
| `src/agent-execution/input/agent-run-input-lifecycle.ts` L15 | Pass the origin |
| `src/agent-execution/input/agent-run-input-admission-state.ts` | `observeTurnStarted(turnId, origin)` (rule above). `applyDispatchResult`: the undelivered path for both kinds; `notInto` for appends; for starts, the rules above (`blockingTurnId`, `waitsForTerminalOf`, the claim's `terminalsSeen`, R-1). `claimNext`: a waiting head entry stops the walk. Terminal and failure observers clear waits and record `terminalsSeen` for the active claim. Runtime failure fails waiting entries as today. |
| `src/agent-execution/input/agent-run-input-contract.ts` | `blockingTurnId?: string` on the result, with its doc; doc of `undeliveredRetryAsStart` for both kinds |
| Tests | Repro → `tests/unit/agent-execution/input/` (AC-001..003); admission unit (AC-004; undelivered start keeps FIFO); ACP backend + AgentRun integration with a scripted session (AC-005): the session's own turn opens and AgentRun's event delivery is held back; the message is refused **exactly once** per agent turn, keeps its FIFO place before a later message, and is delivered as a start after the turn ends; the variant where the turn ends before the refusal is applied is delivered without a wait. Admission unit tests for `waitsForTerminalOf`, `terminalsSeen`, a missing `blockingTurnId` (loud failure) and R-1; converter tests of the five runtimes (origin); live Claude e2e (AC-006, background task or Monitor wake, then a message; Team member variant) |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Input admission: origin rule; ACP self-started turn queueing |

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

As above; no new folders.

## Folder Boundary Check

N/A.

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Fix location | Origin on the event; admission rule | Accepting any result id when it differs (loosening); admission checking `runtimeKind === "claude"` | REQ-002; no runtime knowledge in the admission |

```ts
observeTurnStarted(turnId: string | null, origin: AgentRunTurnStartOrigin): void {
  if (origin === "provider") return;          // a turn the runtime started on its own is no message's turn
  /* unchanged input-origin logic: start claim → observedTurnId (+ conflict); else associate unassociated entry */
}
```

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision |
| --- | --- |
| Optional `origin` defaulting to `input` | Rejected: every producer sets it (clean cut); a missing one is a bug and fails loudly |

## Derived Layering

N/A.

## Change / Refactor Sequence

1. Domain type and reader; producers set `origin`; converter tests.
2. Admission rule; repro green; AC-004 test.
3. ACP refusal → undelivered; admission undelivered path for starts; AC-005 integration test.
4. Live Claude e2e (AC-006); docs.

## Key Tradeoffs

- A required field on all five producers versus guessing in the admission: the fact belongs to the backends.

## Risks

- (SR-001's ordering assumption was wrong, AR-001: ACP delivers events to AgentRun through an async chain, so the refusal can come first.) Resolved by the named wait. Residual: if a runtime ever refused with a turn that never ends, the message would wait until that turn ends or the runtime fails. That is the same lifetime as the turn itself, so there is no extra risk.

## Guidance For Implementation

- Reproduction to start from: `tickets/in-progress/claude-self-turn-input/probe/claude-self-started-turn-input.repro.test.ts` (copy to `autobyteus-server-ts/tests/unit/agent-execution/input/`; red on the base, 2 of 3).
- Live checks: an isolated server under `env -i` with an allowlist, test data, the TESTING.md Claude live gate. Never the founder's nodes or runs.
- If the work shows a clean platform fix for waking handed-off agents, report it to the Solution Designer (it belongs to autobyteus-agents-137, not here).
- No release.
