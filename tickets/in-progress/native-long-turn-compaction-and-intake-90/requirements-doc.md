# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-006`
- Package identifier: `native-long-turn-compaction-and-intake-90`
- Request / ticket: Project Task `autobyteus-90` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), description and the three comments of 2026-12-10
- Requested by: `/project_task_manager` (run `project_task_manager_2f41a1df4e464bf2aa8970327d9d7ad0`), from the user's reports of 2026-12-10
- Requirements owner: Solution Designer
- Date: 2026-12-10
- Approved by and reference: Solution Designer within the direction (user informed in the Solution Designer's conversation, 2026-12-10, with the decisions DEC-001..DEC-009). No decision needs the user: the user named both intake options and asked for "like the other runtimes"; he asked for compaction "as robust as possible".
- Exact approved requirements baseline / solution revision: this document at SR-006 (SR-002: refinements found during design; SR-006: REQ-013 after the user paused autobyteus-83, 2026-12-10; both approved by the Solution Designer within the direction, user informed; see `solution-revision-record.md`)
- Behavior-defining supplements and their approved versions: None. Evidence: `investigation-notes.md` and `probes/`.

## Problem And Desired Outcome

- Problem: on the native AutoByteus runtime, three things fail in long work (evidence: `investigation-notes.md`):
  1. **Compaction never runs inside a long turn.** A compaction requested during a tool loop waits for the next turn's first model request. An agent that works in one long turn grows past the trigger (697,395) to the provider limit; Anthropic refuses with "prompt is too long: 1002286 tokens > 1000000", and the user sees that error first.
  2. **A compaction that cannot be planned is retried unchanged.** The planner compares its own character estimate with the provider's count and treats the whole difference as context it can never remove. For the designer's run it estimated 334,392 tokens where Anthropic counted ≥ 697,395, so the "required" part (≥ 376,193) exceeded the target (305,110) for any prompt above the trigger: the compaction could never succeed. The turn was held with "Compaction failed — send a message to retry"; the user's message re-ran the same operation with the same frozen numbers and failed the same way. Only Stop (which removed the runtime and its live failure state) got the agent going again.
  3. **Messages wait for the turn to end.** A message from another agent (or from the user) that arrives during a running native turn is queued until the turn ends: 1,189 s and 121 s in the engineer's run. Claude and Codex runs take such a message into the running turn.
- Affected actors or systems: the user; every native-runtime agent (standalone, Team member, Org unit), on every native provider; agents that message a native agent.
- Desired outcome: a native agent in long work is compacted in time, inside its turn; a failed compaction never stops or loops the agent while its next request still fits, and when it truly cannot continue the user is shown what happened and one action that works; a provider size refusal is recovered automatically before it is shown; a message that arrives during a running turn is taken into that turn at its next model request.
- Observable definition of success: on a built server with a native Claude agent (test vault key), a long tool loop crosses the trigger and is compacted inside the same turn; a recorded-shape context that fails today plans successfully; a message from another agent sent during a long tool call and one sent during a model stream are both taken into the running turn, once each, in order.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| The user | Long agent work keeps going without his help | No "prompt is too long" as the first sign; never stuck in a failing loop; one clear action when an action is needed | Same on desktop and phone (existing cards and hints) |
| Native agent | Continues its task | Compacted in time; sees messages sent to it while it works | Tool protocol and request prefix stay valid on every native provider |
| Agents that message a native agent | Their message is acted on | Taken in at the running turn's next model request | No loss, no duplication, order kept |
| Claude, Codex and other runtimes | Unchanged | Same as today | — |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | A native agent's model response in a tool loop reports a prompt at or above the trigger | The compaction runs at the next model-request boundary of the same turn (after the tool step, before the next model request); the turn continues on the compacted context; the compaction card appears in the running turn | Failure: UC-004 / UC-005 | Changed | Waits for the next turn; the turn grows to the provider limit (engineer, turn_0020 and turn_0021) | Compacted inside the turn | Supported Normal Scenario: the engineer's two runs |
| UC-002 | System | A tool step's results would make the next request exceed the input budget, with or without a pending request | Compaction runs before that request | UC-004 / UC-005 | New | No check; the provider refuses | Compact first | Supported Normal Scenario: one large tool result after the trigger |
| UC-003 | System | A compaction is planned for a context whose character estimate undercounts the provider's count (images, signed thinking, code and JSON) | The plan is built against numbers consistent with the provider's count and reaches the target | When the normal plan cannot reach it: a smaller plan (UC-004) | Changed | `target_unattainable` (designer: estimate 334,392 vs ≥ 697,395) | Plan succeeds | Supported Normal Scenario: the designer's run (Measured, `probes/plan-at-failure.ts`) |
| UC-004 | System | A compaction attempt fails (planning or summarizing) while the next request still fits the input budget | The turn continues without holding; the failed compaction is shown (existing card, with its reason); a later automatic attempt uses fresh numbers, bounded (QR-002). A failure after a final answer never blocks the next turn: the next message (from an agent or the user) starts it normally | Repeated failures stay bounded and visible | Changed | Turn held; the retry repeats the same failure | Continue, retry later with fresh numbers | Supported Normal Scenario |
| UC-005 | System → User | A compaction fails and the next request would not fit, after the fallback plans | The turn waits with one message saying what happened and what to do; the user's message (the offered action) runs a new attempt from the current context and the latest numbers | When even the last fallback cannot fit (the system prompt, tools and current tool step alone exceed the input budget), the turn does not wait: it ends with a message that says so and that the run needs a model with a larger context or a new run | Changed | "Compaction failed — send a message to retry"; the retry repeats the same failure; only Stop recovered | One action that works; never the same failure twice | Supported Normal Scenario: the designer's run |
| UC-006 | System | The provider refuses a request because it is too long | The runtime compacts (hard-cap) and sends the same request again, once | Still refused, or compaction fails: the turn ends with a message: the request was too long for the model's context (with the numbers when known), compacting did not free enough, what to do | Changed | Generic "Error in Anthropic streaming: Error: 400 … prompt is too long"; the turn ends | Recovered without the user; a clear message otherwise | Supported Normal Scenario: the engineer's turn_0020 |
| UC-007 | Agent → Agent | Another agent sends a message to a native agent whose turn is running | Taken into the running turn at its next model request; the agent's next request contains it; the conversation shows it in that turn | The turn ends before that point: UC-010 | New | Queued until the turn ends (1,189 s; 121 s) | Taken in at the next model request | Supported Normal Scenario: the engineer's run; the user's direction ("like the other runtimes") |
| UC-008 | User | The user sends a message to a native agent whose turn is running | As UC-007 | As UC-007 | New | Same queueing as UC-007 (one admission queue for all inputs) | As UC-007 | Supported Normal Scenario: the Task asks to check it; verified by code (`claimNext`) |
| UC-009 | System | Several messages (from several senders) arrive during one turn | All are taken in, in arrival order, each once | — | New | — | FIFO, once each | Supported Normal Scenario (Task done-when) |
| UC-010 | System | A message arrives after the turn's last model request (during its final answer), or the turn ends by error or Stop before the next boundary | The message starts the next turn as soon as the turn ends | Never lost, never also inside the ended turn | Changed (the race is new with in-turn intake) | Starts the next turn (today's queueing) | Same outcome, now an explicit edge of UC-007 | Supported Explicit Edge Scenario: the Task's "no message is lost or duplicated" |
| UC-011 | System | A compaction is due and messages are waiting at the same boundary | The compaction runs first; then the waiting messages are added; the model request follows | Compaction fails: UC-004 / UC-005; the messages are still added | New | — | Compaction, then messages | Supported Normal Scenario (Task done-when: "states how a requested compaction and a waiting message are ordered") |
| UC-012 | User | The user presses Stop while a mid-turn compaction runs or while messages wait for the boundary | The turn stops; the compaction reports stopped (nothing half-applied); waiting messages are not lost: each starts the next turn | — | New | Stop during a pre-dispatch compaction exists (phase `stopped`) | As described | Supported Normal Scenario |
| UC-013 | System | A message arrives while a native agent is idle | Starts a turn at once | — | Passing through | Same as current | Same as current | Supported Normal Scenario |
| UC-014 | System | A native turn starts with a pending compaction, or a final answer completes with one pending | Same compaction sites as today (with the estimate and failure changes of UC-003..UC-005) | — | Passing through | Works (engineer: 304 and 316 blocks compacted) | Same as current | Supported Normal Scenario |
| UC-015 | System | Claude, Codex, Antigravity, ACP and other non-native runs | Unchanged | — | Passing through | Same as current | Same as current | Supported Normal Scenario |
| UC-016 | System | A native agent is restored (Stop of a team, server restart) | The live compaction state starts fresh; the next observation above the trigger requests a new compaction | — | Passing through | Same as current | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| Interrupting a running tool call (such as `sleep 280`) when a message arrives | Technically Possible but Unsupported | DEC-002: Claude and Codex also take a message in at the next model request, not inside a tool call; stopping a tool mid-action can leave half-done work | DEC-002 |
| Stopping the turn to take in a message (the user's first option) | Technically Possible but Unsupported | DEC-001: adding it to the running turn keeps the work done and matches the other runtimes | DEC-001 |
| Persisting the compaction recovery state across a restore | Technically Possible but Unsupported | A restored agent re-observes and re-requests; nothing is lost (UC-016) | `compaction-recovery.ts` ("Live only") |
| Changing the compaction trigger ratio or the target formula | Unclear | Not needed once the estimate is consistent with the provider count; a different tuning question | Measured after the fix (AC-004) |

## Scope Guardrail (Mandatory)

### In Scope

UC-001..UC-012 on the native AutoByteus runtime (`autobyteus-ts`) and the server's input dispatch for AutoByteus runs (`autobyteus-server-ts`), on every native provider the runtime supports. The provider size-refusal recognition (UC-006) covers the native providers whose error text or code for an over-long request is known; others keep today's generic error.

### Out Of Scope

- Claude, Codex, Antigravity, ACP, DeepSeek-harness and Grok runtimes (UC-015).
- The look of the compaction card and the error card (autobyteus-76 follow-ups; autobyteus-83, paused by the user). This ticket supplies the message text the native runtime emits; today's error card shows it.
- Compaction summary content and prompt (v6), the summarizer's attempt counts.
- Restoring a live compaction failure after restart (UC-016).

### Non-Goals

- Interrupting a running tool for a message (DEC-002).
- Exact token counting before every request (an estimate consistent with the last observation is enough; the provider refusal path, UC-006, is the last line).

### Preserved Behavior Boundary

UC-013..UC-016. Invariants: an accepted compaction is never rolled back; the tool protocol sent to the provider stays valid; raw traces stay durable; one admission queue keeps FIFO order across all inputs of a run; a held pre-dispatch input is never dispatched twice.

### Prerequisites

None. (Until SR-006 this ticket waited for autobyteus-83's rule that a failed request keeps its accepted input. The user paused 83 on 2026-12-10, so this ticket carries that rule itself: REQ-013.)

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A compaction requested during a turn runs at that turn's next model-request boundary, before the next model request, on every native provider. The current tool call and its results stay in the context in a form the provider accepts, and the turn continues. | UC-001, UC-014 | Must | Case 2 | Anthropic live probe C: summary + tool_use without its thinking + tool_result accepted; D (thinking kept) refused. Other providers: RISK-001 | Task comment 1 done-when |
| REQ-002 | Before each model request the runtime checks whether the request would exceed the input budget (estimate per REQ-004); if so it compacts first, even when no compaction was requested. | UC-002 | Must | A large tool result after the last observation | N/A | Task comment 1 done-when ("compacted before it reaches the provider's context limit") |
| REQ-003 | When the provider refuses a request as too long, the runtime compacts and sends the same request again, once. When that is not possible or is refused again, the turn ends with a message that says the conversation is too long for the model's context (with the provider's numbers when given), that compacting did not free enough room, and what to do. The user never sees a raw provider size error as the first sign. | UC-006 | Must | Case 2's error card | Anthropic error text is known (screenshot 2); other providers per their documented codes | Task comment 1 done-when |
| REQ-004 | Compaction planning, and the summary's "fits the input budget" check, use token numbers consistent with the provider's last observed count: content the compaction can remove (messages, images, retained reasoning) is not counted as fixed overhead. For a context shaped like the designer's at the failure (estimate ≈ 48 % of the observed prompt, 34 images), planning succeeds with a planned prompt at or below the target. | UC-003 | Must | Case 1's cause | `probes/plan-at-failure.ts` (fails today for every observed prompt ≥ trigger); `probes/estimate.ts`; thinking probe (empty-text thinking billed ~395 tokens) | Task questions 1-2 |
| REQ-005 | When the normal plan cannot reach the target, the runtime plans again keeping no recent messages (only the system prompt, the tools and the current tool step stay; everything else is summarized). When even that cannot fit the input budget, the failure is the REQ-007 "cannot fit" outcome, with the numbers that caused it. | UC-003, UC-005 | Must | "As robust as possible" | `probes/calibrated-plan.ts`: the normal calibrated plan already fits the designer's context | User, 2026-12-10; SR-002 |
| REQ-006 | A failed compaction attempt never holds a turn whose next request still fits the input budget: the turn continues, the failure is shown, and a later automatic attempt uses fresh numbers (QR-002 bounds it). Two attempts of one operation never run on unchanged inputs. | UC-004 | Must | Case 1's loop | N/A | Task done-when ("never leaves the agent stuck repeating the same failure") |
| REQ-007 | When a compaction fails and the next request would not fit, the turn waits with one message: what happened and the action that works. The offered action (a user message) runs a new attempt planned from the current context and the latest observation, never the failed attempt's frozen numbers. When no attempt can succeed (system prompt, tool schemas and the current tool step alone exceed the input budget), the turn does not wait: it ends with a message that says so and that the run needs a model with a larger context or a new run. | UC-005 | Must | Case 1 | N/A | Task done-when ("recovers without the user having to Stop it, or the user is shown one clear action that works") |
| REQ-008 | A message (from another agent or the user) accepted while a native turn runs is added to that turn before its next model request; that request contains it. Each message is taken in exactly once, in the run's admission order, with the same sender attribution it would have as a new turn. | UC-007, UC-008, UC-009 | Must | Merged scope | Anthropic live probes E, F accepted; Claude/Codex already do this | Task comment 3; DEC-001 |
| REQ-009 | A message that arrives after the turn's last model request, or when the turn ends (answer, error, Stop) before its next boundary, starts the next turn as soon as the turn ends; it is never lost and never also added to the ended turn. | UC-010, UC-012 | Must | No loss / duplication | N/A | Task comment 3 done-when |
| REQ-010 | At a boundary where a compaction is due and messages wait, the compaction runs first, then the messages are added, then the model request is sent. A compaction failure does not drop or delay the messages beyond that boundary, except while the turn waits for the user's retry (REQ-007): the messages then wait with it and are added after the retry. | UC-011 | Must | Ordering stated by the Task | N/A | DEC-003 |
| REQ-011 | Stop during a mid-turn compaction stops it without applying a partial result; waiting messages then follow REQ-009. | UC-012 | Must | Lifecycle | Existing `stopped` phase | — |
| REQ-013 | An input accepted into a turn (the turn's own input, or a message taken in mid-turn) stays in the conversation when the model request that carried it fails: its text is kept. Its images and other media are kept for the resend after a size refusal (REQ-003); after any other failure they are removed from the agent's context (the conversation history the user sees keeps them), so a refused image cannot make every later request fail. | UC-006, UC-007, UC-010, UC-012 | Must | A taken message must not disappear on a failed request (REQ-008/REQ-009 "no loss"); the resend must carry the input (REQ-003) | Today a failed request restores a snapshot taken before the input, so the input leaves the context (`llm-request-assembler.ts` `assembleRequest`, snapshot then append) | autobyteus-83 REQ-006/DEC-019 (same rule, approved there; 83 paused); SR-006 |
| REQ-012 | Non-native runtimes, idle intake, turn-start and after-answer compaction sites, and restore behave as today. | UC-013..UC-016 | Must | Preserved behavior | N/A | — |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Use-Case IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Native agent, scripted model: a tool loop whose response N reports a prompt above the trigger | The compaction runs before request N+1 of the same turn (execution turn = requested turn); request N+1 carries the summary, the current tool call and its results; the turn completes | — | autobyteus-ts test, failing before the fix (today it runs at the next turn) |
| AC-002 | REQ-001 | UC-001 | Built server, native Claude agent (test vault), `AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE` small enough that a tool loop crosses the trigger | Compaction completes inside the running turn; the provider accepts the next request; the compaction card shows in that turn | — | Live, built server |
| AC-003 | REQ-002, REQ-003 | UC-002, UC-006 | Scripted: a tool result that makes the next request exceed the input budget; and separately a provider size refusal | (a) compaction runs before the request; (b) the refused request is compacted and sent again once, then succeeds | Refused again: the turn ends with the REQ-003 message, not the raw provider error | autobyteus-ts tests; a classification test on Anthropic's error text "prompt is too long: N tokens > M maximum" |
| AC-004 | REQ-004 | UC-003 | A synthetic context with the designer's shape: JSON-heavy tool results, ≥ 30 images, observed prompt ≈ 2.1× the character estimate, trigger 697,395, input budget 871,744 | Planning succeeds; the planned prompt (in observed-consistent tokens) is ≤ 305,110 | — | autobyteus-ts test, failing before the fix with `target_unattainable` (as `probes/plan-at-failure.ts`) |
| AC-005 | REQ-005, REQ-007 | UC-003, UC-005 | Scripted: a context where only the no-recent plan reaches the target; and one where the system prompt, tools and current tool step exceed the input budget | The no-recent plan is used and the turn continues | The second context: the turn ends with the REQ-007 "cannot fit" message (no hold, no input hint) | autobyteus-ts tests |
| AC-006 | REQ-006 | UC-004 | Scripted: a summarizer that fails, with the next request still within the input budget | The turn is not held; the next model request is sent; the failure is reported (compaction status `failed` with its reason); a later automatic attempt runs only after QR-002's condition, on fresh numbers | — | autobyteus-ts test, failing before the fix (today the turn is held) |
| AC-007 | REQ-007 | UC-005 | Scripted: a hard-cap failure, then a user message | The turn waits with the REQ-007 message; the user's message runs a new plan from the current context and latest observation; with a now-feasible plan the turn continues; the same failure is never reported twice for unchanged inputs | — | autobyteus-ts test reproducing case 1 (failing before the fix: the second attempt fails identically) |
| AC-008 | REQ-008, REQ-010 | UC-007, UC-008, UC-011 | Native agent in a tool loop; a message from another agent and one from the user arrive during a tool call | Both are in the turn's next model request, in arrival order, once each; when a compaction is due at that boundary, the request has the summary, then the messages | — | autobyteus-ts test (failing before: the messages are not in the turn); server test: the AutoByteus backend accepts `append_to_active_turn` |
| AC-009 | REQ-008 | UC-007, UC-009 | Built server, team with a native member in a long tool loop (for example a `sleep` command); another member sends a message during the tool call, and another during a model stream | Each message is taken into the running turn at its next model request; the conversation shows each once, in order | — | Live, built server (Task: "during a long tool call, and during a model stream") |
| AC-010 | REQ-009, REQ-011 | UC-010, UC-012 | Scripted: a message arrives during the final answer's stream; and Stop while a message waits and while a mid-turn compaction runs | The message starts the next turn after the turn ends, once; Stop leaves no partial compaction and the waiting message starts the next turn | — | autobyteus-ts and server tests |
| AC-012 | REQ-013 | UC-006, UC-007 | Scripted: a request carrying the turn input with an image, plus a message taken mid-turn, fails with a generic provider error; separately with a classified size refusal | Generic failure: both inputs stay with their text, without their images; size refusal: both stay with their images for the resend | — | autobyteus-ts tests (failing before the fix: the inputs leave the context) |
| AC-011 | REQ-012 | UC-013..UC-016 | Existing suites | Claude/Codex append paths, idle intake, turn-start and after-answer compaction, and restore tests pass unchanged | — | Existing autobyteus-ts and server suites |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes` (messages only; no new screen)
- Linked UI/UX or interaction supplement: N/A — not applicable
- Linked runnable UI reference, separate design repository/root, UI/UX specification, and applicable support artifacts: N/A — not applicable
- Product ticket record and folder (externally owned): N/A — not applicable
- Design repository revision or commit: N/A — not applicable
- UI/UX user-confirmation reference: N/A — not applicable
- Approved visual-reference baseline: N/A — not applicable
- Normative visual and interaction details: the existing compaction card (now also mid-turn, as for Claude); the existing input-box hint when a turn waits on compaction (its text must be true: the action works); the failure text the native runtime emits for REQ-003 and REQ-007, shown by the existing error card (autobyteus-83's card once merged); a message taken into a running turn shows as it does on Claude and Codex runs.
- Explicitly illustrative fixture content or permitted implementation variation: exact wording of the messages, within REQ-003/REQ-007's content.
- Required screens, states, transitions: none new.
- Product decisions that need the user: None.

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-008, AC-008/009 | Performance | A message accepted during a running turn is in the turn's next model request; it waits at most for the running tool step or model stream to end. When several arrive in one step, the server offers them one at a time: each later message is in the request after the one that took the message before it | Native runs | Tests above |
| QR-002 | REQ-006, AC-006 | Reliability / Cost | After a failed automatic compaction attempt, the next automatic attempt waits until the observed prompt has grown by at least 10 % of the trigger or the hard cap is reached; never two attempts on unchanged inputs | Per operation | autobyteus-ts test |
| QR-003 | REQ-001, REQ-008 | Compatibility | Every native provider receives a valid request after a mid-turn compaction and after an in-turn message | All native providers | Converter tests per provider; live Anthropic (vault), others where the vault has a key |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes` (same records): the working-context snapshot and raw traces are written by mid-turn compactions and in-turn messages with today's shapes.
- Data or state that must be preserved: raw traces; accepted compactions; every accepted input (exactly once).
- Acceptable loss: the live compaction failure state on restore (today's rule).
- Constraints: None.
- Unknowns: None.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Anthropic Messages API | Accepts the mid-turn compaction shape (thinking stripped) and user text after tool results; refuses over-long prompts with "prompt is too long: N tokens > M maximum" | Live probe 2026-12-10; screenshot 2 | — |
| Other native providers (OpenAI, Gemini, DeepSeek, Mistral, …) | Same two shapes must be valid | Not probed | RISK-001: architecture verifies per provider |
| autobyteus-83 (paused by the user, 2026-12-10; may not be done) | None now. Its failed-call rule is carried by this ticket (REQ-013) | 83 requirements REQ-006, DEC-019 | If 83 resumes, it builds on this ticket's assembler rule instead of its own (RISK-003) |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `investigation-notes.md` | Evidence | All | Current | Evidence |
| `probes/plan-at-failure.ts`, `probes/estimate.ts`, `probes/thinking-probe.ts`, `probes/calibrated-plan.ts` | Reproduction and premises | REQ-001, REQ-004, REQ-005, REQ-008 | Current | Evidence |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The test vault's Anthropic key works for live checks | AC-002, AC-009 | Used successfully by the thinking probe, 2026-12-10 | Confirmed |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Stop the turn to take a message in, or add it to the running turn? | Visible behavior; work kept or lost | The user named both; Codex uses `turn/steer` and Claude appends (`activeTurnAppend: "supported"`); Anthropic accepts the appended shape (probes E, F) | Adding keeps the turn's work and matches the other runtimes the user pointed to. Stopping would throw away an in-flight answer and need a restart of the task. **Add to the running turn.** | Solution Designer, within the user's options | Decided |
| DEC-002 | A message arriving during a long tool call (`sleep 280`) | Latency vs safety | Interrupt the tool, or wait for it | Interrupting can leave a half-done action; Claude and Codex also take input at the next model request. **Wait for the tool step to end** (QR-001). | Solution Designer | Decided |
| DEC-003 | Order of compaction and waiting messages at one boundary | Messages could be summarized before the model reads them | Compaction first / messages first | Compaction works on settled history; new messages then reach the model word for word. **Compaction first, then messages.** | Solution Designer | Decided |
| DEC-004 | Hold a turn when a proactive compaction fails? | Case 1: a hold for a request that still fit | Hold always / hold only when the next request cannot fit | At the trigger 20 % of the budget is still free; holding gains nothing and stops the agent. **Hold only at the hard cap** (REQ-006/REQ-007). | Solution Designer | Decided |
| DEC-005 | React to a provider size refusal automatically? | Case 2's first sign | Show the error / compact and retry once | The refusal proves the size; one compaction then one resend is what a user would do by hand. **Compact and resend once** (REQ-003). | Solution Designer | Decided |
| DEC-006 | Last-resort fallback when the normal plan cannot reach the target | "Never stuck" | Shorten kept tool results with a note (SR-001) / keep no recent messages, then end with a clear message | SR-002: with the calibrated estimate the normal plan fits the observed case; a no-recent plan fits whenever the system prompt, tools and current tool step fit the budget. Shortening a kept result would need an output-validator exception for a case not observed. **Keep no recent messages; otherwise end the turn with the "cannot fit" message** (REQ-005, REQ-007). | Solution Designer | Decided (revised SR-002) |
| DEC-007 | Retry with the failed operation's frozen planning budget? | Case 1's loop | Frozen (today, `agent_memory_design.md` § 3) / fresh | A frozen budget makes a deterministic failure repeat forever. **Plan every attempt from the current context and latest observation**; the docs change with it. | Solution Designer | Decided |
| DEC-008 | Treat the user's own mid-turn messages like other agents'? | Task asks to check | Code: one admission queue for all inputs | They wait the same way today; the same change fixes both. **Same behavior** (UC-008). | Solution Designer | Decided |
| DEC-010 | Block the next turn after an after-answer compaction failure? | Agents' messages could not start a turn until the user wrote | Block (today, `next_turn`) / do not block | The next turn's first request is a boundary that compacts again (fresh numbers, QR-002); a block helps nothing and stops agent-to-agent work. **Do not block** (UC-004). | Solution Designer | Decided (SR-002) |
| DEC-011 | When is a message counted as delivered into a running turn? | No loss on Stop or error | At arrival / when the turn takes it at a boundary | At arrival, a Stop before the boundary would lose a message the server counted as delivered. **When taken**; until then it is still the server's to start the next turn with (REQ-009). Cost: QR-001's one-at-a-time wait | Solution Designer | Decided (SR-002) |
| DEC-012 | A failed request's accepted input after the user paused autobyteus-83 | No loss vs. a refused image blocking every request | Wait for 83 / carry the rule here | 83 is paused and may not be done; 90's resend and in-turn intake need the input kept. **Carry 83's approved rule (text kept, media dropped except for a size refusal's resend) in this ticket** (REQ-013). | Solution Designer, user informed | Decided (SR-006) |
| DEC-009 | Provider coverage of the live checks | Proof per provider | Vault holds an Anthropic key; others unknown | Live checks on Anthropic; deterministic converter tests for every native provider; live on others where the vault has a key. A provider whose shape is invalid gets a provider-specific form in design, not a skipped feature | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-014 | AC-001, AC-002 | thinking probe C/D |
| REQ-002 | UC-002 | AC-003 | — |
| REQ-003 | UC-006 | AC-003 | screenshot 2 (Task) |
| REQ-004 | UC-003 | AC-004 | plan-at-failure, estimate probes |
| REQ-005 | UC-003, UC-005 | AC-005 | — |
| REQ-006 | UC-004 | AC-006 | — |
| REQ-007 | UC-005 | AC-007 | — |
| REQ-008 | UC-007, UC-008, UC-009 | AC-008, AC-009 | thinking probe E/F |
| REQ-009 | UC-010, UC-012 | AC-010 | — |
| REQ-010 | UC-011 | AC-008 | — |
| REQ-011 | UC-012 | AC-010 | — |
| REQ-012 | UC-013..UC-016 | AC-011 | — |
| REQ-013 | UC-006, UC-007, UC-010, UC-012 | AC-012 | autobyteus-83 REQ-006/DEC-019 |

## Architecture Phase Input

- Approved use cases and paths: UC-001..UC-016.
- Constraints to preserve: request prefix binding and recovery checkpoint order (`agent_memory_design.md` § 6, § 8); FIFO admission; one held input dispatched once.
- Deferred to design: where the boundary step lives (runner vs assembler); the calibration rule; the fallback ladder; the intake gate at a final answer; provider size-refusal classification per provider.
- Technical facts to verify: RISK-001 per provider; UNK-001 (cached summary attempts).
- Known risks: RISK-002 (cost), RISK-003 (83 paused; if it resumes, it builds on this ticket).

## Readiness Check

### Content Ready For Approval

- Every use case, side paths and error outcomes included, is listed with its status, evidence-backed current behavior and desired behavior: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Each use case has a supported scenario basis with evidence, and rejected scenarios are recorded: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; user informed 2026-12-10)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
