# Requirements Document — the compaction card sits where the compaction happened (autobyteus-60)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002` (adds the reconnect case SCN-007/AC-009 under REQ-002; intended behavior unchanged)
- Package identifier: `compaction-card-placement-60`
- Request / ticket: Project Task autobyteus-60, "Fix the placement of the compaction card", Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`)
- Requirements owner: Solution Designer (`software-engineering-team`)
- Date: 2026-12-06
- Approved by and reference: Solution Designer within the direction (user informed). The Task states the required outcome, the done-when and the out-of-scope list. These requirements restate them and add no product decision.
- Exact approved requirements baseline / solution revision: this document at SR-002
- Behavior-defining supplements and their approved versions: None. The root cause comes from autobyteus-68's `analysis.md` (a context file of this Task).

## Problem And Desired Outcome

- Problem: since v1.5.15-beta.6 (autobyteus-681, `dc8cfcd886`, merged `585526d725` on 2026-12-01), the "Provider context compaction boundary recorded" card no longer shows where the compaction happened. When a Claude run (or any runtime that keeps the same turn id across its compaction) compacts in the middle of a turn, the agent's text after the compaction is drawn in the same block as the text before it, and the card goes after the whole block, at the bottom of the turn. This is the same live and after a reload. The card had been placed correctly since 2026-06-02 (`41dade3181`).
- Affected actors or systems: the person reading a run's conversation in the web/desktop app (and the phone view that shares it); runtimes Claude, Grok, DeepSeek Harness, Antigravity (same turn id across a compaction); Codex (new execution turn id; not affected today).
- Desired outcome: the card sits between the output before and the output after the compaction, live and after a reload, for one and for several compactions in a turn. 681's goal stays: one response is one block, also across a load.
- Observable definition of success: probes P1/P2 (live) and R1–R3 (reload, and reload then live) show `before, CARD, after`; P3 (Codex), `turnBlockContinuation.spec.ts` and `AgentCompactionLiveFlow.spec.ts` stay green; a rendered check with screenshots shows the same.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001, SCN-002 | Live, same-turn compaction: rows `USER, AGENT[before \| after], CARD` (P1); with two compactions `AGENT[1\|2\|3], CARD, CARD` (P2). | `AGENT[before], CARD, AGENT[after]`; with two compactions `AGENT[1], CARD, AGENT[2], CARD, AGENT[3]`. | — | investigation-notes.md E-1, E-2 |
| BEH-002 | User | SCN-003, SCN-007 | Reload of a turn with a compaction: `AGENT[before \| after], CARD` (R1); reload during the turn, then live output: `AGENT[before \| after \| live], CARD` (R2). | `AGENT[before], CARD, AGENT[after …]`; live output after the reload continues the block after the card. The same holds when a live view reconnects (its snapshot is folded into the open view). | — | E-3, E-11, E-12 |
| BEH-003 | User | SCN-004 | Reload during a running turn, then a live compaction, then live output: `AGENT[before \| live after], CARD` (R3). | `AGENT[before], CARD, AGENT[live after]`. | — | E-3 |
| BEH-004 | User | SCN-005 | Codex: the continuation runs in a new execution turn id; the card is placed correctly (P3). | Unchanged. | Yes | E-2 |
| BEH-005 | User | SCN-006 | 681: a block a load brought in is complete; live output of its turn continues it (one response, one block); another turn or an event with no turn id starts a new block. | Unchanged when no compaction ended the block. | Yes | E-4 (`turnBlockContinuation.spec.ts`) |
| BEH-006 | System | SCN-001..006 | Old runs replay through the live handlers (autobyteus-688 C-2). | Unchanged; old runs' stored compactions now place their card correctly on replay. | Yes | E-5 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Person reading a conversation | See what the agent did before and after the context was compacted | Card between the two parts, live and reloaded | The card's look is not changed here |
| Project manager (`/project_task_manager`) | Fix merged with the first beta that carries it; no release | Merge commit and first beta reported; collision answer about `agentRunStreamReconnection.ts` | Independent code review (not the shortened route) |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Watch a run live while its runtime compacts the context once or several times in one turn | SCN-001, SCN-002, SCN-005 |
| UC-002 | Open (reload) a run whose stored history holds compactions, including a run still in its turn that then compacts or writes more live, and a live view that reconnects | SCN-003, SCN-004, SCN-006, SCN-007 |

### Out Of Scope

- The card's look: a divider, a time, words saying what compaction means, details hidden by default. The Task says this is not required; it is follow-up FU-001 for the user.
- The tool-error closer: an `Error executing tool …` ERROR closes the block mid-turn, and since 681 the same turn's later output continues that block. It has no card, so placement is unaffected; it is not changed.
- Server-side compaction events, the stored traces, the history projection and the wire protocol.
- `agentRunStreamReconnection.ts` and its spec (another manager's autobyteus-738 has uncommitted work there).

### Non-Goals

- Per-segment times or a new placement mechanism for cards. The card stays placed by its time, as since autobyteus-628.

### Preserved Behavior Boundary

BEH-004, BEH-005, BEH-006 and AC-005..AC-007. Invariant: a compaction ends the agent's block only where it does today (a provider compaction entering a center-feed phase); every other close and continue rule stays as it is.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior is a `Requirement Gap` and needs the user's approval first.
- An adjacent concern outside this boundary may be recorded as a non-blocking risk or follow-up.
- A downstream comment does not amend this basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | When a provider compaction happens in the middle of a turn, the agent's output after it is shown after the compaction card, and the output before it before the card, live. This holds for every compaction of the turn. | BEH-001 | Must | The card marks where the context was compacted | Prototype E-6 (P1, P2 green) | Task: "the card sits where the compaction happened, live AND after a reload, for one and several compactions per turn" |
| REQ-002 | The same placement holds after a reload (a first open or a reconnect of an open view), and for live output or a live compaction that follows a reload of a running turn. | BEH-002, BEH-003 | Must | A reload shows what live showed | Prototype E-6 (R1–R3), E-12 (S1) green | Task, same line |
| REQ-003 | One response stays one block across a load when no compaction happened in between (681). | BEH-005 | Must | 681's goal stays | `turnBlockContinuation.spec.ts` green with the prototype | Task: "681's goal stays" |
| REQ-004 | Codex and the other runtimes keep working; old runs still replay. | BEH-004, BEH-006 | Must | No regression elsewhere | P3 and 361 tests green with the prototype | Task: "Codex and other runtimes keep working, and old runs still replay" |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001 / SCN-001 | Live Claude-shaped turn: text, compaction (compacting then compacted, same turn id), text | Rows `USER, AGENT[before], CARD, AGENT[after]` | — | Durable spec (P1) |
| AC-002 | REQ-001 | BEH-001 / SCN-002 | Live turn with two compactions and text before, between and after | `AGENT[1], CARD, AGENT[2], CARD, AGENT[3]` | — | Durable spec (P2) |
| AC-003 | REQ-002 | BEH-002 / SCN-003 | Reload of stored frames: text, a stored compaction, text (turn finished, or still running and then writing live) | `AGENT[before], CARD, AGENT[after …]`; live output joins the block after the card | — | Durable specs (R1, R2) |
| AC-004 | REQ-002 | BEH-003 / SCN-004 | Reload of a running turn, then a live compaction of that turn, then live output | `AGENT[before], CARD, AGENT[live after]` | — | Durable spec (R3) |
| AC-009 | REQ-002 | BEH-002 / SCN-007 | A live view sees a Claude compaction, then reconnects (snapshot with the stored frames, live operation id, folded into the same view), then the turn writes more | `AGENT[before], CARD, AGENT[after …]`, with the live output after the card | — | Durable spec (S1) |
| AC-005 | REQ-004 | BEH-004 / SCN-005 | Codex shape: compaction with a new execution turn id | `AGENT[before], CARD, AGENT[after]` as today | — | P3 durable spec; `AgentCompactionLiveFlow.spec.ts` green |
| AC-006 | REQ-003 | BEH-005 / SCN-006 | 681's five cases | All green, unchanged | — | `turnBlockContinuation.spec.ts` |
| AC-007 | REQ-001..004 | all | The rendered conversation, live and after a reload, with text and tool calls before, between and after two compactions | Screenshots show each card between the parts it separates | — | Rendered check by API/E2E |
| AC-008 | REQ-004 | BEH-006 | Whole web suite, `tests/architecture`, `python3 -m unittest discover -s scripts/tests` | Pass, apart from the three known root-user failures (autobyteus-16) | — | Before merge, after merging the newest `origin/personal` |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger | Starting Condition | Steps | Expected Outcome | Alternate | Validity | Evidence | Related |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Person watching a run | See where the context was compacted | Claude compacts during a long turn | Run open | text → compaction → more text and tool calls | Card between the parts | — | Supported Normal Scenario | Screenshots 9 and 11 of autobyteus-68; E-1 | REQ-001, AC-001 |
| SCN-002 | User | Same | Same, several times | Two compactions in one turn | Run open | text → compaction → text → compaction → text | Each card in its place | — | Supported Normal Scenario | E-1 (P2) | AC-002 |
| SCN-003 | User | Person opening a run | Read back what happened | Open a run from history | Stored compaction in a turn | Reload; optionally live output continues | Same as live | — | Supported Normal Scenario | E-3 | AC-003 |
| SCN-004 | User | Same | Same | Open a running run, then it compacts | Turn running | Reload → live compaction → live output | Card between | — | Supported Normal Scenario | E-3 (R3) | AC-004 |
| SCN-007 | User | Person watching a run | Keep the card in place across a reconnect | Page hidden ≥30 s, connection lost, or history cursor expired | Live view saw the compaction | Compaction → reconnect snapshot → live output | Card between | — | Supported Normal Scenario | E-11, E-12 (AR-001) | REQ-002, AC-009 |
| SCN-005 | User | Person watching a Codex run | Same | Codex compacts | Run open | Continuation in a new turn id | Unchanged | — | Supported Normal Scenario | E-2 (P3) | AC-005 |
| SCN-006 | User | Person reopening a running run | One response, one block | Open a running run | Turn running, no compaction | Reload → live output of the same turn | One block (681) | — | Supported Normal Scenario | E-4 | AC-006 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes` for placement only. The card's look is unchanged and out of scope (FU-001).
- Linked supplement, runnable UI reference, design repository, Product ticket, visual baseline: `N/A — not applicable` (no visual change)
- Required outcome: the card's position in the conversation (AC-001..AC-004, AC-007).
- Product decisions that need the user: none for this ticket. FU-001 holds the look proposals for the user.

## Quality And Non-Functional Requirements

None beyond the acceptance criteria.

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. The change is in the web view model only; stored traces and the wire are unchanged. Old runs replay through the same handlers and now place their cards correctly.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| `COMPACTION_STATUS` frames (live and history) | Read as they are; no change | `history-run-events.ts:89-99`; `claude-compaction-status-payload.ts` | None |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `probes/ab68CompactionOrder.probe.spec.ts.txt` | Live probes P1–P3 (from autobyteus-68) | AC-001, AC-002, AC-005 | Evidence | N/A |
| `probes/ab60ReloadOrder.probe.spec.ts.txt` | Reload probes R1–R3 (frames corrected in SR-002) | AC-003, AC-004 | Evidence | N/A |
| `probes/ab60SnapshotOrder.probe.spec.ts.txt` | Reconnect probe S1 | AC-009 | Evidence | N/A |
| autobyteus-68 `analysis.md` (Task context file) | Root cause and history | all | Evidence | N/A |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A compaction's card time is earlier than the first output after it (strict `<` in the placement merge). | At an equal time the message goes first (autobyteus-628's rule). | Live: the model writes after the boundary event. Reload: the trace times differ. API/E2E confirms in the rendered check with real frames. | Open (low risk) |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Is a compaction allowed to split one response into two blocks, given 681's "one block per response"? | It decides whether the fix restores the split or moves the card inside a block. | (a) The compaction ends the block, as from 2026-06-02 until 681, guarded by `AgentCompactionLiveFlow.spec.ts` ("closes only the current visual AI block on execution-phase provider compaction so continuation starts a new block"). (b) Keep one block and place the card between segments by segment time; segments carry no time of their own. | 681 targeted the split a load caused, not the compaction split; the compaction split is the older, tested contract. Either way the rendered row breaks at the card. (a) is the existing contract and needs no new data. Recommendation: (a). | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001, AC-002, AC-007 | SCN-001, SCN-002 | E-1, E-6 |
| REQ-002 | UC-002 | BEH-002, BEH-003 | AC-003, AC-004, AC-007, AC-009 | SCN-003, SCN-004, SCN-007 | E-3, E-6, E-11, E-12 |
| REQ-003 | UC-002 | BEH-005 | AC-006 | SCN-006 | E-4 |
| REQ-004 | UC-001, UC-002 | BEH-004, BEH-006 | AC-005, AC-008 | SCN-005 | E-2, E-5 |

## Architecture Phase Input

- Approved scenarios: SCN-001..SCN-006.
- Constraints: no change to the wire, the stored data or the card's look; keep 681's continuation; Codex unchanged.
- Deferred to design: where the "ended at a compaction" fact lives and who reads it.
- Technical facts to verify: every caller of `findOrCreateAIMessage`, every closer of a block, and every reader of block boundaries (the Task's required census).

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible: `Yes`
- Content ready for approval: `Yes`

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; user informed)
- Exact requirements approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
