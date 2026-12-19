# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-006
- Package identifier: `compaction-and-token-meter-880`
- Request / ticket: autobyteus-880, Project AutoByteus
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-19
- Approved by and reference: SR-001: `Solution Designer within the direction (user informed)`, 2026-12-19. REQ-001 as changed in SR-004: `User`, in this conversation, 2026-12-19: "Whatever summary you get then you just use that summary." REQ-009 (SR-006): `User`, in this conversation, 2026-12-19: "We need to release a new beta for this ticket."
- Exact approved requirements baseline / solution revision: SR-006 (SR-001 with REQ-001 changed and REQ-009 added)
- Behavior-defining supplements and their approved versions: None

## Problem And Desired Outcome

- Problem: (1) A long native run's compaction threw away a valid summary because the new context was slightly over an internal planning target, and the error did not say what happens next. (2) After a completed compaction a Team member's Token Meter kept showing the old "Latest prompt", without saying it was old.
- Affected actors or systems: users of long native runs; users watching the Token Meter.
- Desired outcome: compaction keeps every result that really makes room; a failure says what the agent does now and when the next attempt comes; the meter moves by itself with the next model call and says when its value is from before a compaction.
- Observable definition of success: the reproduced failures compact; the reproduced stale card updates; the note is there after a reload.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | A long native run's measured prompt reaches the compaction trigger | Summarize → check → replace → continue, over several compactions | The new context is not smaller than the old one → UC-002 | Changed | A valid summary over the reserve is rejected (Reproduced) | The summary is used whatever its size, unless the context would not get smaller | Supported Normal Scenario; the report |
| UC-002 | System | An attempt fails and the next request still fits | The agent continues with its full history; a later attempt runs by itself | Further failures repeat this until the hard limit → UC-003 | Changed | Works; the message shows only a code (Measured) | The message says the agent continues, and when the next attempt comes | Supported Normal Scenario; the report |
| UC-003 | User | An attempt fails and the next request cannot fit | The turn stops; the user sends a message and compaction is tried again | - | Passing through | Works (Reproduced) | Same as current | Supported Normal Scenario; existing tests |
| UC-004 | User | Watches a Team member's Token Meter while it works | Each model call updates the card and the Team total | - | Changed | Can stay on the old value (Reproduced) | Updates with every call, whichever copy of the event is first | Supported Normal Scenario; the screenshot |
| UC-005 | User | Watches a standalone run's or an Org member's Token Meter | Each model call updates the card | - | Passing through | Works (Read) | Same as current | Supported Normal Scenario |
| UC-006 | User | Looks at the card after a completed compaction, before the next model call | The old value with the note that it updates on the next call | The run has no reading yet → no value and no note | Changed | The note is missing after a reload and for a member not shown at the time (Read) | The note is there in every window, also after a reload, until the next reading | Supported Normal Scenario; the Task |
| UC-007 | User | The connection drops and comes back while the agent works | The card catches up by itself | The reload of the value fails → the old value stays, the next call updates it | Changed | Stays old until the next call (Read) | Catches up on reconnect | Supported Normal Scenario; "without manual reload" |
| UC-008 | Operational | Someone investigates a compaction whose summary replies were invalid | The server log names the failed check | - | Changed | Only `invalid_summary` (Measured) | The log names the failed check, without conversation text | Supported Normal Scenario; this Task met it |
| UC-009 | Operational | The ticket is finished and merged | A new beta with this change is released → beta users can update to it | A release check fails → no release until it is resolved | New | No current supported behavior for this ticket | A new beta is released | Supported Normal Scenario; the user's request |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| A failed final check that is repaired in the same operation (summarize again, or keep less history) | Technically Possible but Unsupported | The summary's size no longer rejects a result, so there is nothing to repair | DEC-001; the operation table in the investigation notes |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-004, UC-006, UC-007, UC-008, UC-009.

### Out Of Scope

- The trigger, target, reserve and growth-wait formulas, and the compaction prompts.
- The compaction of Codex, Claude, AGY and other runtimes. Which runtimes show the note does not change (native and Claude).
- Why a provider returned invalid summaries (no paid test is allowed); UC-008 makes the next case readable.
- F-001 (slow redaction of very long unbroken text).

### Non-Goals

- An estimate of the context size after a compaction: the card shows measured values only.

### Preserved Behavior Boundary

UC-003, UC-005; REQ-003, REQ-008.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite (Prerequisites above).
- A downstream reviewer comment does not amend this requirements basis. The Solution Designer must update the canonical requirements and obtain renewed user approval before a scope-changing proposal can govern design or implementation.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A valid summary has no size limit: the summary replaces the older part, whatever its length. A result that keeps recent history is rejected for its size only when the new context is not smaller than the one before, with a reason that names both sizes. The target and the reserve only decide how much recent history to keep. (A result that keeps no recent history must still fit the model's input budget, as today: else the next request cannot be sent) | UC-001 | High | Any smaller context is better than keeping everything | All reproduced failures compact at 303,938 to 309,226 (`probes/`) | DEC-001 |
| REQ-002 | When an attempt fails and the turn continues, the failure text the user sees says that the agent continues with its full history and at which measured prompt size the next automatic attempt runs | UC-002 | High | The Task: "ensure users understand when another attempt is due" | N/A | DEC-002, DEC-003 |
| REQ-003 | Unchanged: one attempt per failure until the measured prompt grew by 10 % of the trigger or reached the hard input limit; a failed attempt changes nothing in the history; at the hard limit the turn holds and a user message tries again; after a success the summary and the kept recent tool calls and results continue the conversation | UC-001, UC-002, UC-003 | High | No loops, no duplicate work | Measured and Reproduced | Task |
| REQ-004 | The log line of a failed summary attempt names the failed check for `invalid_summary`, with no text from the conversation or the reply | UC-008 | Medium | Two of three attempts failed without a known reason | N/A | Task (cause) |
| REQ-005 | A model call's reading updates every Token Meter value that shows it (member card, run, Team total), once each, whichever stream delivers it first and also when it is delivered twice | UC-004, UC-005 | High | The cause of the stale card | Both orders correct in the trial | Task |
| REQ-006 | After a completed native or Claude compaction the card keeps the previous reading with the note "Compacted — updates on the next model call" until the next reading, in every window and after a reload or app restart | UC-006 | High | "Distinguish last measured prompt from current post-compaction context" | N/A | Task; DEC-004 |
| REQ-007 | After a reconnect the card and the Team total show the server's current values without a reload | UC-007 | High | "Without manual reload" | N/A | Task |
| REQ-008 | Token totals, cost, report counts and analytics are the same with and without the compaction fact, and existing records keep all their values | UC-004, UC-006 | High | "Preserves cumulative usage/cost" | N/A | Task |
| REQ-009 | After the ticket passed its validation and is merged into `personal`, a new **beta** that contains it is released as `RELEASE.md` describes. Not a stable release | UC-009 | High | The user wants the fix in a beta | N/A | User; DEC-005 |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Synthetic long tool-heavy history (about 700k tokens, scale about 1.6), summary larger than the reserve, for small, medium and large tool results | The compaction completes with the whole summary. The same for a result above the target and above the trigger that is smaller than before | A result that is not smaller is rejected with both sizes in the message; the history is unchanged | Unit, at and around the limit |
| AC-002 | REQ-001, REQ-003 | UC-001 | The same run grows and reaches the trigger at least three times over successive turns | Each compaction completes with one operation; the size falls below the trigger each time; every request has matching tool calls and results; the latest user request and recent tool work are still there | - | Integration over successive turns, scripted model |
| AC-003 | REQ-002, REQ-003 | UC-002 | An attempt fails below the hard limit | The run goes on; the card and the error say it continues and name the next attempt's size; no attempt runs before that size; one runs at it and, when it succeeds, the prompt falls | Failing again gives a new size one step higher | Unit and integration; the card's text in the web |
| AC-004 | REQ-003 | UC-003 | Attempts keep failing up to the hard limit | One attempt per step, then the turn holds with "send a message to retry"; a message tries again | - | Integration |
| AC-005 | REQ-004 | UC-008 | A summary reply with a missing heading | The log line names the failed check | No reply or conversation text in the line | Unit |
| AC-006 | REQ-005, REQ-008 | UC-004 | One model call's event arrives on the member's stream and on the Team stream, in each order, and once more repeated | Member card and run show the new reading; the Team total counts it once | An older event arriving late changes no reading | Store spec, then the running app |
| AC-007 | REQ-006 | UC-006 | A native (and a Claude) compaction completes | Card: old value and note. After a page reload: the same. In a window where the member was not shown: the same | No reading yet: no note | Server and panel specs, then the running app |
| AC-008 | REQ-006 | UC-004, UC-005, UC-006 | The next model call after the compaction completes | The note goes and the new value shows by itself, for a Team member and a standalone run; the measured delay is reported | - | Running app, scripted model |
| AC-009 | REQ-007 | UC-007 | Model calls complete while the page is disconnected | After the reconnect the card and the Team total match the server without a reload, for every kind of card: standalone run, Team member, Org member, delegated agent on this node and member of a delegated Team; also when a read had failed or was running at the disconnect | The new read fails: the old value stays, the next call corrects it | Web spec, then the running app |
| AC-010 | REQ-008 | UC-006 | A database with existing usage records; then a compaction | Records keep every value after the upgrade; a compaction changes no total, cost, report count or analytics row | A repeated compaction event changes nothing | Server spec and migration check |
| AC-011 | REQ-009 | UC-009 | The change is merged and the release guide's checks pass | A new beta is published from a state that contains this ticket, with the checks and artifacts `RELEASE.md` names | A failed check or job is triaged as the guide says; the result names what is missing | Release report |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, existing elements only: the compaction card's failure text, the error text, and the existing meter note with its existing words.
- Product design fields: `N/A — not applicable`
- Wording for a failed attempt that continues: `Compaction failed, so the agent continues with its full history. It will try again when the prompt reaches about 769,427 tokens.` followed by the technical reason.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Constraint | Conditions | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-004 | Privacy | No conversation, reply or tool text in the new log text | Every `invalid_summary` check | AC-005 |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes`, the token usage record of each agent run
- Must be preserved: every stored value
- Acceptable loss: for runs compacted before this change, the note does not appear until their next compaction
- Constraints: no live data is changed by this ticket's work
- Unknowns: None

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Provider token counts | The estimate may differ from the provider's count | R-001 in the notes | Low: the two sizes compared are estimated the same way |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `probes/` | Reproductions | AC-001, AC-003, AC-004, AC-006 | Current | Not behavior-defining |

## Assumptions

None.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How to stop throwing away good results | Cause of the failure | (a) accept below the trigger; (b) a larger reserve; (c) summarize or plan again in the same operation; (d) use the summary whatever its size, if the context gets smaller | (b) keeps less history every time and still fails for a longer summary. (c) pays for another summary to save about 1 % of the target. (a), chosen in SR-001, still has a limit that can throw away a result that makes room. (d) has none; `partial` compactions already work this way. A context still at or above the trigger is held back by the existing rule after a success. The user asked for (d) | User | Decided |
| DEC-002 | Retry at once after a failure above the trigger? | Asked in the Task | Wait for growth (today); retry at once | Right after a failure the history is nearly the same, so a retry would mostly fail again, at full cost and delay. There are still 174,349 tokens between the trigger and the hard limit, and at most three attempts fit before it. Keep the wait, show it | Solution Designer | Decided |
| DEC-003 | Where the next attempt is shown | Users | In the failure text; a new card field or countdown | The text reaches the card, the error, the phone and stored history without a new contract. Choose the text | Solution Designer | Decided |
| DEC-004 | The note after a reload | `token-meter-accuracy` AC-012 accepted no note then | Keep it in the page; keep it on the server | Since then Team members have their own streams, so a page often misses the event, and this Task asks for the distinction whenever the reading is old. Choose the server. It replaces that part of AC-012; "keep showing the previous value" stays | Solution Designer | Decided |
| DEC-005 | Release | The Task allows no release without separate approval | - | The user asked for it: "We need to release a new beta for this ticket." This approves one beta release for this ticket. It approves no stable release, no change to live data and no paid provider test | User | Decided |

## Traceability

| REQ | UC | AC | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | AC-001, AC-002 | `probes/` |
| REQ-002 | UC-002 | AC-003 | - |
| REQ-003 | UC-001, UC-002, UC-003 | AC-002, AC-003, AC-004 | `probes/` |
| REQ-004 | UC-008 | AC-005 | - |
| REQ-005 | UC-004, UC-005 | AC-006 | `probes/` |
| REQ-006 | UC-006 | AC-007, AC-008 | - |
| REQ-007 | UC-007 | AC-009 | - |
| REQ-008 | UC-004, UC-006 | AC-006, AC-010 | - |
| REQ-009 | UC-009 | AC-011 | `RELEASE.md` |

## Architecture Phase Input

- Deferred to design: where the compaction fact is written; how the next attempt's size reaches the text; how the page re-reads after a reconnect.

## Readiness Check

### Content Ready For Approval

- Use cases complete with evidence: `Yes`
- Scope and non-goals clear: `Yes`
- Requirements and criteria testable and traceable: `Yes`
- Supported basis and rejected scenarios recorded: `Yes`
- Product design evidence: `N/A`
- UI/UX approval: `N/A`
- Assumptions and decisions visible: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes`
- Exact basis recorded: `Yes`
- Ready for architecture design: `Yes`
- Remaining blocker: None
