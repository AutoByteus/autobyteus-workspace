# Requirements: a run gets every waiting notice with its first input

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003` (corrects the wording of AC-005 and AC-007; the intended behavior is that of SR-001)
- Package identifier: `autobyteus-1070-notices-together`
- Request / ticket: Task autobyteus-1070, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the user
- Requirements owner: Solution Designer
- Date: 2027-01-01
- Approved by and reference: Solution Designer within the direction (user informed); reference: the message "Notices together: what I decided" in the Solution Designer's conversation, 2027-01-01; SR-003: the message that reports the correction of AC-005, same conversation and day
- Exact approved requirements baseline: this document at `SR-003`. SR-002 and SR-003 clarified criteria and changed no intended behavior
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: when several platform notices wait for a run, its next input carries only one. A restarted agent got the tool list notice with its first input and the skill update 47 minutes later, with the user's next message, and worked on old skill texts until then. The user: "Why wasn't it there when the team just started to work? It should immediately have this skill update."
- Affected: every run on every runtime, most of all a team member that gets one handoff and then works alone.
- Desired outcome (his direction): "A run has the skill update when it starts to work again, not some time later."
- Success: the first input of a restored run carries every notice waiting for it, also when that first input is itself a notice.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A run is restored and gets its first message: from a person, another agent, a Task or an application. Several notices wait (tools, skills, background tasks, team change, restart reminder, runtime hand-over) | The message reaches the agent in one turn with all of them in front | UC-005 | Changed | Only the first notice; the others one per later message (reproduced, `evidence/reproduction-before.txt`; 29 cases in real runs since 2026-11) | All, with the first message | Supported Normal; the reported run |
| UC-002 | System | The node wakes a stopped run after an update, a restart or an account change: a platform notice is the run's first input | The agent reads that notice and every other waiting notice in that turn | UC-005 | Changed | After an update or restart nothing else rides with the wake (reproduced; 16 of 222 real wakes had a tool or skill notice only at the next input, median 73 min). An account change wake already carries one | All, with the wake | Supported Normal; autobyteus-448, autobyteus-959 |
| UC-003 | System | Another platform notice is itself an input: finished background tasks start a turn, a skill or tool notice goes to a busy run, the Model Router asks its agent for a choice | The other waiting notices go with it | UC-005 | Changed | Such an input never carries another notice (`canCarryPreface`), so a Model Router agent, which gets only such inputs, never hears a skill or tool change | All, with that input | Supported Normal; autobyteus-76, -324 |
| UC-004 | User | A message is added to a running turn with several notices waiting | It carries all that may go into a running turn. Where the runtime takes no message into a running turn, the message starts the next turn with them | UC-005 | Changed | One notice | All that may. On Codex and Grok Build the tool list notice still waits for the next turn start, because the tools arrive there. Which runtimes take a message into a running turn does not change | Supported Normal |
| UC-005 | System | The input with several notices does not reach the runtime, or one source of notices fails | Each undelivered notice waits again and goes with the next input; a failing source neither stops the input nor the other notices | as stated | Changed | The same for the one notice | The same for each | Supported Explicit Edge: existing guarantee |
| UC-006 | User | A person watches the conversation, or opens it again later; also when he sent several messages in a row, or a message to an agent that is working | The input's row, then one row per notice, each with its own label; the same rows and order after reopening | none | Changed | Input row, then the one notice. Reopened, a notice can stand behind the next message of the same turn, when both were recorded in the same millisecond (ARCH-REV-001, `evidence/arch-rev-001/results.txt`). Native AutoByteus reloads a notice-shown input after the notice it carried (live: before) | Same for several, and the input and notice rows keep their live order after reopening, on every runtime | Supported Normal; autobyteus-688 |
| UC-007 | User | One notice, or none, is waiting | As today | as today | Passing through | One notice, a blank line, the input; or the input alone | Same as current | Supported Normal |
| UC-008 | System | Tool results, or a turn repeated after compaction | Carries no notice | none | Passing through | `canCarryPreface`, recovery dispatch | Same as current | Supported Normal |
| UC-009 | User | Opens a conversation stored before this change | Rows as today | none | Passing through | Replay moves a stored notice behind its input (autobyteus-628) | Same as current | Supported Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| A change made while a turn is already running and the run's source has not noticed it yet | Out of this request | It is not waiting yet; it goes with the next input or its own busy-run message, as today | skill_update_notices.md, accepted race R-4 |

## Scope Guardrail (Mandatory)

- **In scope:** UC-001 to UC-006.
- **Out of scope:** what each notice says, when a source decides it has a notice, the order of the sources, how the app draws a notice, a way to show fewer rows.
- **Non-goals:** merging several notices into one shortened text.
- **Preserved:** UC-007, UC-008, UC-009; at-least-once delivery; the turn-start rule of the tool list notice on Codex and the ACP runtimes; the runtime hand-over keeps its marker as its one row and its text under "Show the full message".
- **Prerequisites:** `None`.
- **Review authority:** a blocking finding cites a REQ, AC or UC above. New behavior is a `Requirement Gap`.

## Requirements

| ID | Requirement | UC | Priority | Rationale | Source |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | An input carries every notice waiting for its run that may go with that kind of input, in one turn, in the order of the sources, then the input | UC-001, UC-004 | Critical | The agent must not work on old skills or tools | User's direction |
| REQ-002 | A platform notice that is itself the input carries the other waiting notices too: the wake after an update or restart, finished background tasks, a skill or tool notice to a busy run, a Model Router request | UC-002, UC-003 | Critical | The wake is a restored run's first input | "gets all of them with its first input"; DEC-001 |
| REQ-003 | Each notice keeps its own identity, sender and text, and is settled for itself: delivered with the input, or waiting again | UC-005 | High | No notice is lost or told twice as new | Existing guarantee |
| REQ-004 | A conversation shows the input's row, then one row per notice in the order the agent read them, and the same after reopening, on every runtime | UC-006 | High | The user must see what the agent was told | autobyteus-688 rule |
| REQ-005 | Behavior with one notice, none, tool results, repeated turns and stored conversations does not change | UC-007, UC-008, UC-009 | High | Preserved | Current product |

## Acceptance Criteria

| ID | REQ | UC | Trigger | Expected Outcome | Alternate Or Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | A stopped run; a tool added and a skill text changed; restored; its first message | That message's turn holds both notices, then the message; the second message carries none | – | The failing test in `probes/`, with the real services; and one real run on a real server |
| AC-002 | REQ-001 | UC-001 | All sources have a notice (hand-over, reminder, tools, skills, background tasks, team change) | All in one turn, in that order | – | Unit test of the composite and of `AgentRun` |
| AC-003 | REQ-002 | UC-002 | As AC-001, woken after an update | The wake's turn holds the tool and skill notices and the restart notice | No other input needed | The failing test in `probes/`; a restarted real server |
| AC-004 | REQ-002 | UC-003 | Another notice waits while: background tasks finish on an idle run; a skill or tool notice goes to a busy run; a Model Router request is sent | The waiting notice goes with it | The source that sent the input adds nothing of its own a second time | Integration tests per producer |
| AC-005 | REQ-001 | UC-004 | A message added to a running turn, tools and skills waiting | Claude and native: both go into the turn. Codex and Grok Build 2 or later, which take new tools at a turn start: the skill notice; the tool notice goes with the next turn start | A runtime that takes no message into the running turn (DeepSeek, Antigravity, Grok Build 1 outside a turn it started itself): nothing is added to that turn; the next turn carries all that still wait | Integration test with both runtime modes; real CLIs |
| AC-006 | REQ-003 | UC-005 | The input with two notices is not delivered | Both go with the next delivered input; none is recorded as seen before | One source throws: the input and the others still go | Unit tests |
| AC-007 | REQ-004 | UC-006 | AC-001 and AC-003 in an open conversation, then reopened | Input row, then one labelled row per notice; the wake's row first, then the others; these rows in the same order after reopening, also when a person added a message to that turn, or sent two messages in a row while the agent was working, recorded in the same millisecond | – | `test:conversation-order` and history tests for native and external runtimes, with a fixed clock or no wait before the added message; a look at the real app |
| AC-008 | REQ-005 | UC-007, UC-008, UC-009 | One notice; none; tool result; repeated turn; old stored conversation | As today | – | Existing tests, adapted only where the shape they use changed |

## UI, Interaction, And Experience Requirements

- Applicable: `No` new design. Several notice rows, which the app already draws, can now follow one input. Product design fields: `N/A — not applicable`.

## Quality And Non-Functional Requirements

| ID | Related | Area | Constraint | Scope | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001, REQ-003 | Reliability | A failing notice source never blocks or loses the input | Every input | AC-006 |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No` shape change. Stored conversations stay readable as they are; nothing may be lost or rewritten.

## External Contracts And Dependencies

None. The combined text stays one ordinary message to each runtime.

## Supplemental Artifacts

| Path | Purpose | Related | Status |
| --- | --- | --- | --- |
| `probes/all-notices-first-input.probe.integration.test.ts` | Failing reproduction | AC-001, AC-003 | Current |
| `probes/native-several-notices.probe.integration.test.ts` | Order check written for the prototype | AC-007 | Current |
| `evidence/reproduction-before.txt`, `evidence/prototype-after.txt` | What the agent reads before and after | AC-001, AC-003 | Current |

## Assumptions

None open.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Does a notice that is itself the first input (the wake) carry the others? | It is the first input of most runs after an update | (a) no, only ordinary messages; (b) yes. 16 of 222 real wakes missed a tool or skill notice | (b). "With its first input" is not true otherwise, and an account change wake already does it | Solution Designer | Decided |
| DEC-002 | All notices at once, or skills before tools? | The Task leaves it open | (a) all; (b) another order, still one at a time | (a). Any one-at-a-time order leaves something late. This replaces DEC-006 of autobyteus-324, which assumed both at once is rare; 29 real cases say it is not | Solution Designer | Decided |
| DEC-003 | One combined row or one per notice? | What the user sees | (a) one row for all; (b) one per notice | (b). Each keeps its label and text, as the app shows today, and reopening shows the same | Solution Designer | Decided |
| DEC-004 | Order of the texts | The agent reads them top down | (a) keep the sources' order, then the input; (b) new order | (a). Hand-over first, because it explains the rest; nothing supports another order | Solution Designer | Decided |
| DEC-005 | On a runtime that takes nothing into a running turn, one save changes tools and skills while the agent works. May each service's own notice start its own turn? | Antigravity showed two short notice turns after the work, before the next message (`evidence/API-04.txt`) | (a) yes; (b) join them into one turn | (a). Each service had already sent its notice, so neither was waiting for an input. The agent has both before its next message, and each once; notices that do wait go together (`evidence/API-07.txt`). Joining inputs already sent would change when a source sends its notice, which is out of scope | Solution Designer | Decided |
| DEC-006 | Does "the same order after reopening" cover tool rows too? | Native shows a message above a short tool call until the conversation is reopened (`evidence/API-08.txt`) | (a) input and notice rows only; (b) every row | (a). REQ-004 is about the input's row and its notices. The tool row moves the same way before this change and without any notice, 10 of 10: a follow-up, FU-001, not a prerequisite | Solution Designer | Decided |
| DEC-007 | Must AC-005 be shown on a real Grok Build 1? | It is the one runtime named there that no real run covered | (a) accept without one; (b) run one | (a). Low risk: outside a turn it started itself, it refuses the message in the same code as DeepSeek, which ran (`acceptsJoin` in `acp-agent-session.ts`; `evidence/API-04.txt`, `API-07.txt`), and `grok-build-running-turn-messages.test.ts` covers its version. Untested scope: a real Grok Build 1 with several notices waiting | Solution Designer | Decided |

## Traceability

| Requirement | Use Cases | Acceptance Criteria |
| --- | --- | --- |
| REQ-001 | UC-001, UC-004 | AC-001, AC-002, AC-005 |
| REQ-002 | UC-002, UC-003 | AC-003, AC-004 |
| REQ-003 | UC-005 | AC-006 |
| REQ-004 | UC-006 | AC-007 |
| REQ-005 | UC-007 to UC-009 | AC-008 |

## Architecture Phase Input

- Paths to map: UC-001 to UC-009. Constraints: preserved behavior above.
- Left to the design: the contract for several notices; how a notice input carries others; native storage order.

## Readiness Check

- Use cases, scope, requirements, criteria, scenario basis, decisions: `Yes`. Product design: `N/A`.
- Content ready for approval: `Yes`. Approval recorded, exact basis recorded, ready for design: `Yes`. Remaining blocker: none.
