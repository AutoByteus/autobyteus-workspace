# Requirements: application tools stay usable after an error (autobyteus-97)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-005` (requirements and design)
- Package identifier: `application-tools-after-error-97`
- Request / ticket: Project Task autobyteus-97 (urgent)
- Requested by: `/project_task_manager`
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: `Solution Designer within the direction (user informed)`; the user approved the work on 2026-12-26 ("of course the team should fix it. [...] delegate to a software engineering team right now."); the Task states the outcome; no decision below needs the user. The user is informed in the Solution Designer's conversation.
- Exact approved requirements baseline: this document at `SR-005` (`SR-001` with REQ-002 and REQ-004 stated more exactly, UC-009, UC-010, DEC-005 and DEC-006)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- **Problem:** after an error in an application's run, AutoByteus refuses every application tool of that run ("Application tool execution failed."), for as long as the run lives. In a team any error is enough, even a short loss of connection that the runtime mends by itself ("Reconnecting... 1/5"). The agents go on working but can hand nothing to the application any more.
- **Affected:** everyone who uses an installed application with its own agent tools, on every runtime; the application itself, which is told `RUN_FAILED` although nothing failed.
- **Desired outcome:** an application run that is live keeps its application tools after an error. An error a runtime mends by itself is no failure. A run that goes on working after a failure counts as attached again.
- **Success:** an error in the middle of a turn, followed by an application tool call that succeeds, for a team and for a single agent, on a real node.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Person using an application | The agents finish and hand their result to the application | Tools work whenever the agents work | No update of installed applications |
| Application backend | A true picture of its run | `RUN_FAILED` only for a real failure; the binding's status follows what the run does | Contract types and events unchanged |
| AutoByteus owner | Tools only for live runs of the application | An ended run, or a member that is not live, is still refused | — |

## Use Cases

| UC ID | Kind | Trigger And Basis | Steps And Desired Outcome | Side Paths | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | A runtime meets an error it mends itself in the middle of a **team** member's turn (loss of connection; a tool the model named that does not exist) | The turn goes on; the member calls an application tool; the application receives it. The binding stays `ATTACHED`; no `RUN_FAILED` | Several such errors in one turn | Changed | Task; reproduced (investigation notes R-1) |
| UC-002 | System | The same for a **single agent** | As UC-001 | — | Passing through | R-2: works today |
| UC-003 | User | A turn of a **team** member really fails (`RUN_FAILED`, binding `FAILED`); the person writes again or continues the turn | The run works again: the binding is `ATTACHED`, its last error is cleared, application tools work | It fails again: `FAILED` and one more `RUN_FAILED` | Changed | R-3 |
| UC-004 | User | The same for a **single agent** | As UC-003 | The run's program is gone after the failure: the next message starts it again, as today, and it counts as attached | Changed | R-4 |
| UC-005 | System | One member of a team fails while another works on | The other member's application tools work without a break; the binding counts as `ATTACHED` again; the application is still told the failure once | — | Changed | Code reading |
| UC-006 | User | A run fails and stays at rest | As today: binding `FAILED` with the error text, one `RUN_FAILED`, the conversation reads as ended, Agent activity shows Failed; idle shutdown ends it; reopen attaches it | A member that could not be started; a missing key (text without private labels) | Passing through | `application-agent-conversation.e2e.test.ts` CONV-03 |
| UC-009 | System | A **team** member's work stops for a reason that ends no turn with an answer: its program dies in the turn; its message fails before it was sent; the AutoByteus runtime's compaction fails and the turn waits for the person | As today: `FAILED` with a text the person can act on, one `RUN_FAILED`; it counts as attached once the member works again | After a retry the compaction fails again: told again | Passing through | Code review CR-001; notes R-7 to R-9 |
| UC-010 | System | An agent's turn on the **AutoByteus runtime** stops on an internal error (for example its memory file cannot be written), in a team or alone | The turn counts as failed: `FAILED` with its text, one `RUN_FAILED`; the next message is answered, and the run counts as attached again | — | Changed: a team was told, but the agent stayed "working" and answered no further message; a single agent was not told either | ARCH-REV-003; notes R-10 |
| UC-007 | System | A tool call for a run that has ended (`TERMINATED`, `ORPHANED`), is ending (`TERMINATING`), or for a member that is not live | Refused, as today | — | Passing through | `application-run-ownership-service.ts:113-160` |
| UC-008 | User | A run's binding was stored `FAILED` by an earlier version and the run is live or started again after the update | Its application tools work from the first call; it counts as attached once it works | — | Changed | Stored statuses, code reading |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Give tools back only after a time | Unsupported | The Task asks for tools while the run is live; there is no timer today (an idle shutdown happens only when the application asks) | `application-run-binding-continuation-service.ts` `shutDownIfIdle` |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-003, UC-004, UC-005, UC-008, UC-010.

### Out Of Scope

- New events, statuses or fields for applications (for example "recovered").
- How the runtimes classify and mend errors, and their retry limits. **One exception:** the AutoByteus runtime sends the error that ends a turn (UC-010) as one the turn survives; that one value is corrected (DEC-006).
- Switching runs to a new runtime or model (autobyteus-98), new instructions after an update (autobyteus-87).
- The sample applications' own rules for a failed run (`follow-ups.md` FU-002).

### Non-Goals

Calls refused before the update are not repeated.

### Preserved Behavior Boundary

UC-002, UC-006, UC-007, UC-009. Application contract versions, stored shapes and the events' payloads do not change.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites a requirement, acceptance criterion or use case it protects.
- New product behavior is a `Requirement Gap`; an adjacent concern is a follow-up. A review comment does not amend this document.

## Requirements

| ID | Requirement | Use Cases | Priority | Rationale | Feasibility | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An application tool call of a live run is admitted whatever errors the run had before, a stored `FAILED` included | UC-001, UC-003, UC-004, UC-005, UC-008 | Must | The refusal is the damage | N/A | Task |
| REQ-002 | An error after which the run goes on without anybody's help is no failure: no `FAILED`, no `RUN_FAILED`, for a team as for a single agent | UC-001, UC-002 | Must | The application acts on `RUN_FAILED` | N/A | Task |
| REQ-003 | A run that failed and works again, by any of its agents, counts as `ATTACHED` again, with its last error cleared and no `RUN_STARTED` | UC-003, UC-004, UC-005, UC-010 | Must | The status must say what the run is | N/A | Task |
| REQ-004 | A real failure, one after which the agent stops until somebody or something acts, is still told, also when the runtime does not name its effect: `FAILED` with its text and one `RUN_FAILED` per failure, on every runtime, for a team as for a single agent | UC-003 to UC-006, UC-009, UC-010 | Must | Applications rely on it | N/A | Preserved |
| REQ-005 | Tool calls for ended or ending runs, for another application's run and for members that are not live stay refused | UC-007 | Must | Access boundary | N/A | Preserved |
| REQ-006 | Installed applications and stored bindings need no change | UC-008 | Must | The installed application is affected now | N/A | Task |

## Acceptance Criteria

| ID | REQ | UC | Trigger | Expected | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001, 002 | UC-001 | Team member: error mended in the middle of a turn, then an application tool call | The application's handler runs and its result reaches the model; binding `ATTACHED`; no `RUN_FAILED` | Two errors in a row | Unit through real observers and gate; **a real node** with a scripted model or runtime |
| AC-002 | 001, 002 | UC-002 | Single agent: the same | The same | — | The same, **a real node** |
| AC-003 | 001, 003, 004 | UC-003 | Team: a turn fails, the next turn calls an application tool | After the failure `FAILED`, one `RUN_FAILED`; in the next turn the tool works and the binding is `ATTACHED`, last error empty, no `RUN_STARTED` | The next turn fails too: `FAILED`, second `RUN_FAILED` | Unit and a real node |
| AC-004 | 001, 003, 004 | UC-004 | Single agent: the same | The same | The run's program is gone: the next message starts it and it is attached again | Unit and a real node |
| AC-005 | 001, 003 | UC-005 | One member fails while another is in its turn | The other's tool call works; `ATTACHED` again while it works; one `RUN_FAILED` | — | Unit |
| AC-006 | 004 | UC-006 | A failed turn at rest, team and single agent, also on the native runtime; a member that cannot start; a missing key | `FAILED`, text (no private label), one `RUN_FAILED`; read as ended; idle shutdown and reopen work | — | Existing tests CONV-03, key-problem, single-stop |
| AC-010 | 004, 003 | UC-009 | A team member's Antigravity program ends in its turn; a member's message fails before it was sent; a native member's compaction pauses, is retried, pauses again | `FAILED` with its text and one `RUN_FAILED` for each; after the retry `ATTACHED` | — | Unit with the real backend, transformer and adapter; the compaction through the real native agent |
| AC-011 | 004, 003 | UC-010 | A native agent's turn stops on an internal error, then the person writes again; for a team member and a single agent | `FAILED` with its text and one `RUN_FAILED`; the next message reaches the model and is answered; `ATTACHED`, last error empty | — | Unit through the real native agent |
| AC-007 | 005 | UC-007 | A call for a `TERMINATED`, `ORPHANED` or `TERMINATING` binding, or a member that is not live | Refused | — | Unit |
| AC-008 | 001, 006 | UC-008 | A binding stored `FAILED`, its run live | The first tool call works | — | Unit |
| AC-009 | — | — | Delivery | Overlap with autobyteus-98 and autobyteus-87 checked before the merge; merged into `origin/personal`; **right after the merge, `/project_task_manager` is told the merge commit** (autobyteus-98 waits for it; asked 2026-12-26), and at once if the merge will be delayed for long; no tag and no beta by this ticket: the Mac cuts the next beta, which includes the fix (Project Task Manager, 2026-12-26, in place of the Task's "AutoByteus beta released"); worktree and branch cleaned up; follow-ups recorded and sent | — | Delivery evidence |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. Agent activity follows the binding's status through its present rule.

## Quality And Non-Functional Requirements

| ID | Related | Area | Constraint | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-005 | Security | No tool call is admitted that belongs to an ended run, another application or an unknown member | All producers | AC-007 |
| QR-002 | all | Privacy | No private application named, no private data in code, tests, documents or commits (public repository) | All artifacts | Review |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No` new shape; the stored status of a binding changes more often (`FAILED` back to `ATTACHED`, which a reopen writes today).
- To preserve: all bindings, their journal, and how an ended run ended.
- Acceptable loss: none.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Application SDK contract 7 (`RUN_FAILED`, binding status) | Types unchanged; `RUN_FAILED` comes only for a real failure | `docs/custom-application-development.md:609-624` | An application that treats `FAILED` as the end keeps doing so (FU-002) |

## Supplemental Artifacts

| Path | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/reproduction.test.ts.txt` | Failing reproduction | AC-001 to AC-004 | Ready | N/A (evidence) |

## Assumptions

None open.

## Decisions

| ID | Question | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | Do tools work while the binding is still `FAILED`? | (a) yes, `FAILED` is what happened last, not whether the run lives; (b) only after it counts as attached again | (a). With (b), a call between the failure and the next report is refused, and in UC-005 a member inside a long step would lose its tools. The rest of the platform already treats `FAILED` as live (input, stop, idle shutdown, ownership) | Solution Designer | Decided |
| DEC-002 | Is the application told that a failed run works again? | New event; or only the binding's status, which it can read | Status only. A new event changes the contract and needs application updates; the Task asks for the status | Solution Designer | Decided |
| DEC-003 | A member failed, another works on: what does the binding say? | `FAILED` until the end; or attached again | Attached again, as the Task says; the failure was told by `RUN_FAILED` and stays in the conversation | Solution Designer | Decided |
| DEC-004 | A single agent failed and its program is gone | Report the run as ended; or keep `FAILED`, as today | Keep. The next message starts it again today; an ended binding would refuse that message | Solution Designer | Decided |
| DEC-005 | Is a paused compaction told to the application? | Not told (the turn is still open); or told, as before this ticket for a team and a single agent | Told. Nothing mends it: the agent waits until the person sends a message. Without `RUN_FAILED` the application would see an attached run that never answers | Solution Designer | Decided |
| DEC-006 | An AutoByteus agent's turn stops on an internal error, which the runtime sends as one the turn survives. Is it told, and where is that decided? | (a) not told; (b) the runtime names the error as the end of its turn; (c) only the team's reporter knows the runtime's error code | (b). It is a real failure by REQ-004, and a team was told it before. Run: with (a) and (c) the platform reads "working" for good and the next message waits unanswered; with (b) both kinds of run are told once, the conversation shows a failed turn, and the next message is answered. One value in the runtime; its tests and the server's pass with it. The error's text stays as it is. **SR-004 had chosen (a) on a reading that was wrong** (AR-003) | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | 001, 003, 004, 005, 008 | 001 to 005, 008 |
| REQ-002 | 001, 002 | 001, 002 |
| REQ-003 | 003, 004, 005, 010 | 003, 004, 005, 011 |
| REQ-004 | 003 to 006, 009, 010 | 003, 004, 006, 010, 011 |
| REQ-005 | 007 | 007 |
| REQ-006 | 008 | 008 |

## Architecture Phase Input

- Map UC-001 to UC-010. One rule for team and single agent.
- Verify: what each runtime reports for a mended error and for a failed turn; what else reads `FAILED`.

## Readiness Check

Content ready: `Yes` (use cases with evidence, scope, testable criteria, decisions with reasoning; Product design `N/A`). Approval recorded: `Yes`. Ready for design: `Yes`. Blocker: none.
