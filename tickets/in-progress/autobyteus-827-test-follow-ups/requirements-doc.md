# Requirements: autobyteus-827, five failing tests

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `autobyteus-827-test-follow-ups`
- Request / ticket: Project Task autobyteus-827 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), text of 2026-12-29
- Requested by: `/project_task_manager` (run id `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: Solution Designer within the direction (user informed); the message is in the Solution Designer's conversation, 2026-12-29
- Exact approved requirements baseline: this document at SR-001
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: five tests are red, or run nothing, on `personal`. While they are red they hide the next real fault. One of them is red because the product loses a message.
- Affected: people who write to a Team while it stops; everyone who runs these checks.
- Desired outcome: the five checks pass for the right reason, and the product fault behind the first is repaired and reported to the user.
- Definition of success: AC-001 to AC-008.

## Use Cases

| UC ID | Kind | Actor and trigger | Steps -> expected outcome | Error and refusal outcomes | Status | Current behavior (evidence) | Desired behavior | Validity and evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A person stops a Team run and writes to one of its agents at once, while the Team is still stopping (the Team's page) | The message waits until the stop has finished; the Team starts again and the agent answers. | The Team cannot be restored: the existing refusal with its reason. | Changed | The message is lost and the person sees `RootTeamRun '…' is not accepting materializing operations.` (INV-11) | As a single agent's run already does (INV-11): the message is accepted and answered after the stop | Supported Normal Scenario: Stop, then a new instruction. A stop lasts as long as the agents' programs need to end. |
| UC-002 | User | The same, from another computer: the person watches a Team his agent started on a peer node and stops it, then writes to it (remote owner's command) | As UC-001 | As UC-001 | Changed | Same cause: `resolveManagedTeamRun` returns the stopping Team (read; the same line, not measured separately) | As UC-001 | Supported Normal Scenario (autobyteus-587) |
| UC-003 | Contract | A Task is marked DONE; the peer node's Team it was given to is stopped and closed; a report from that Team is refused | `TASK_AGENT_RESOURCE_CLOSED`, contract step S19; steps S20 to S22 and S25 to S27 follow | - | Passing through | Works; the test does not wait for the stop, so on a slow computer it meets UC-001's fault or gets in before the stop | Same as current | Contract §5.1 |
| UC-004 | User | A person opens the page of a run, or of a Team member, that holds one message and has another queued | Each message shows once however often the page is opened; opening sends nothing; a new message makes the run go on and each is used once | - | Passing through | Works; no test checks it, the suite cannot load (INV-21) | Same as current | autobyteus-688 |
| UC-005 | User | A person looks through the demo inside the iPhone app | No screen shows an error word or is empty by mistake; Messages of a run without messages says "No messages yet" | - | Passing through | Works; the check reports the quoted task message and seven short screens (INV-23) | Same as current | autobyteus-279 |
| UC-006 | User | A person types into the message box of the SDK's ready-made chat, at any zoom | The box is as high as its text and shows no scrollbar until 168 px | - | Passing through | Works in every Chromium from 147 on; the check runs in Chromium 145 (INV-41 to INV-44) | Same as current | autobyteus-59 |
| UC-007 | Operational | Someone adds an app-data migration | Released migrations keep their order; a new one is dated after them | A wrong order fails the tests | Passing through | Works and is tested (INV-20) | Same as current | CR-461-048 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why it is not a use case here | What would settle it |
| --- | --- | --- | --- |
| A message to an agent of an **Org** that is stopping | Supported, but another cause | The Org itself still counts as running while it stops, so the message reaches a Team that is stopping (or starts a single agent of the stopped Org). Its repair belongs to the Org's own stop. | FU-001 |
| A message that arrives an instant before the stop | Supported, today's behavior | The person's Stop ends the turn that message started, as Stop does. | - |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 and UC-002 in the product; the tests of UC-003 to UC-006.

### Out Of Scope

- The Org's own stop (FU-001).
- Every other item once listed in autobyteus-827; the Project Task Manager moved them to other tickets.
- Changing the demo's content, the chat box's sizing, any migration, TESTING.md, or the Playwright version.

### Non-Goals

- Making every slow or old browser lay the box out exactly.

### Preserved Behavior Boundary

UC-003 to UC-007. What a check could find before, it still finds.

### Prerequisites

None.

### Review Authority

- A blocking finding must cite a requirement, acceptance criterion or use case above.
- A finding that would add product behavior is a `Requirement Gap`.
- Other concerns are follow-ups.

## Requirements

| ID | Requirement | Use cases | Priority | Rationale | Feasibility evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A person's message to an agent of a Team run that is stopping is delivered once the stop has finished, in the same Team run; none is lost, also when several are sent. | UC-001, UC-002 | High | It is what a single agent's run does; a lost instruction is a product fault. | INV-12: with the trial fix, messages sent 0.3 s and 1.4 s into a 1.5 s stop were answered | Task item 1 |
| REQ-002 | Contract story §5.1 runs to its end in a fixed order: the peer Team has stopped before its lead speaks again. | UC-003 | High | The step checks the refusal, not a race. | INV-10 (passes when the stop comes first) | Task item 1 |
| REQ-003 | The message-history suite runs and checks a held and a queued message on a run's own page and on a Team member's page. | UC-004 | High | It has run nothing since 2026-11-15. | INV-25: 2 of 2 pass on current code | Task item 2 |
| REQ-004 | No test mocks the removed module `agentRunCollaborationChildHydration`. | UC-004 | Normal | The mock stands for nothing. | INV-26: both specs pass without it | Task item 2 |
| REQ-005 | The whole demo command passes, and still reports an error word anywhere else and a screen that is empty without saying so. | UC-005 | High | Three later checks never run. | INV-23, IMP-14 | Task item 3 |
| REQ-006 | The message box check judges the box in a current browser, and refuses a browser too old to judge it. | UC-006 | High | It is red for a fault of an old browser. | INV-41 to INV-44 | Task item 4 |
| REQ-007 | The migration order tests pass with a migration added after the newest one, and fail for a moved or wrongly dated one. | UC-007 | Normal | - | INV-20: already so | Task item 5 |

## Acceptance Criteria

| ID | Requirements | Use cases | Trigger | Expected outcome | Failure outcome | Verification intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | A Team run whose program takes over a second to end is stopped; two messages follow 0.3 s later | Both messages are answered in that Team run; no error frame; the stop answers success; the run's history row has no end time | Stop does not finish: the existing refusal, nothing lost silently | End to end with the scripted CLI, and a unit test |
| AC-002 | REQ-001 | UC-002 | The same through the remote owner's command | The message reaches the restored Team | As AC-001 | Unit test at the resolving method |
| AC-003 | REQ-002 | UC-003 | §5.1 with an ordinary CLI and with one that takes 1.5 s to end | S1 to S27 of §5.1 pass, no new known difference | - | The story test, both ways |
| AC-004 | REQ-003 | UC-004 | `pnpm test:native-input-history` | Two tests run and pass | A lost, doubled or resent message fails | The command |
| AC-005 | REQ-004 | UC-004 | Search the web sources | The removed module's name is gone; the two specs pass | - | Search, two specs |
| AC-006 | REQ-005 | UC-005 | `pnpm -C autobyteus-web test:e2e:mobile-demo` after a demo build | All four checks run at three sizes with no finding | A planted "can't" elsewhere, a blank screen, and a demo where no run has messages are each reported | The command; the three planted cases |
| AC-007 | REQ-006 | UC-006 | `pnpm -C autobyteus-web test:e2e:application-chat-message-box` | 97 of 97 pass in the installed Chrome | In Chromium 145 it stops with a sentence that names the version it needs | Both runs |
| AC-008 | REQ-007 | UC-007 | The migration tests on `personal` | All pass, no change made | - | INV-20, and the final run |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. N/A — not applicable: no screen changes; UC-001 removes an error message.

## Quality And Non-Functional Requirements

None beyond REQ-001 to REQ-007.

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`. No stored shape changes.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Playwright 1.58.2 brings Chromium 145 | One device pixel short for `rows` at 0.91 | INV-41 | None for users: the desktop app ships Chromium 148 |

## Supplemental Artifacts

Listed in the investigation notes.

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Chromium 148 (the desktop app) lays the box out as 147, 151 and 159 do | It was not measured itself | The versions on both sides pass | Accepted |

## Decisions

| ID | Question | Why it matters | Evidence | Reasoning and decision | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | S19: is the product or the test wrong? | The Task asks it first | INV-10, INV-11 | Both. The product loses the message (fixed here, reported to the user). The test leaves the order to chance (it must wait for the stop). | Solution Designer | Decided |
| DEC-002 | Refuse a message during a stop with a clear sentence, or let it wait? | What the person sees | A single agent's run waits; the Team manager's restore already waits | Wait: one behavior for both, and nothing to send again. | Solution Designer | Decided |
| DEC-003 | Repair the Org's stop too? | Same words on screen | INV-11, INV-12: the Org needs its own change | Follow-up FU-001. This change leaves an Org exactly as it is, because the Team fix alone would let a Team run on inside an Org shown as stopped. | Solution Designer | Decided |
| DEC-004 | May a demo conversation have no messages? | Allow it, or invent content | The product shows "No messages yet" on purpose | Yes. The check accepts that sentence, and requires that some runs do have messages. | Solution Designer | Decided |
| DEC-005 | Message box: is the box or the check wrong? | 1 px could mean a scrollbar | Same check, same code: 6 fail in Chromium 145, 0 in Chrome 159 | The check: its default browser is outdated. No tolerance is added, since 1 px is the fault it looks for. | Solution Designer | Decided |

## Traceability

| Requirement | Use cases | Acceptance criteria |
| --- | --- | --- |
| REQ-001 | UC-001, UC-002 | AC-001, AC-002 |
| REQ-002 | UC-003 | AC-003 |
| REQ-003 | UC-004 | AC-004 |
| REQ-004 | UC-004 | AC-005 |
| REQ-005 | UC-005 | AC-006 |
| REQ-006 | UC-006 | AC-007 |
| REQ-007 | UC-007 | AC-008 |

## Architecture Phase Input

- Preserve: an Org's behavior (DEC-003); an interrupt never starts a Team; a stop never waits for the message that waits for it.
- Verify: nothing inside a Team's stop waits for a message's restore.

## Readiness Check

- Use cases, scope, requirements and criteria complete, testable and traceable: `Yes`
- Product design: `N/A`. Decisions visible with reasoning: `Yes`
- Content ready for approval: `Yes`. Remaining content blocker: none
- Approval recorded, exact basis recorded, ready for design: `Yes`. Remaining blocker: none
