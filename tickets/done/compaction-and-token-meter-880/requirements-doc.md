# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-007
- Package identifier: `compaction-and-token-meter-880`
- Request / ticket: autobyteus-880, Project AutoByteus
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-19
- Approved by and reference: SR-001: `Solution Designer within the direction (user informed)`, 2026-12-19. REQ-001 as changed in SR-004: `User`, in this conversation, 2026-12-19: "Whatever summary you get then you just use that summary." REQ-009 (SR-006): `User`, in this conversation, 2026-12-19: "We need to release a new beta for this ticket." Removal of the Token Meter part (SR-007): `User`, in this conversation, 2026-12-19: "I don't want to change any of the token stuff and there shouldn't be any migration in this ticket."
- Exact approved requirements baseline / solution revision: SR-007 (SR-001 with REQ-001 changed, REQ-009 added and the Token Meter part removed)
- Removed IDs, not reused: UC-004 to UC-007, REQ-005 to REQ-008, AC-006 to AC-010, DEC-004. Their text is in this file's git history (`851c7582d7`)
- Behavior-defining supplements and their approved versions: None

## Problem And Desired Outcome

- Problem: A long native run's compaction threw away a valid summary because the new context was slightly over an internal planning target, and the error did not say what happens next.
- Affected actors or systems: users of long native runs.
- Desired outcome: compaction keeps every result that really makes room; a failure says what the agent does now and when the next attempt comes.
- Observable definition of success: the reproduced failures compact, and a failure's text names the next attempt.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | A long native run's measured prompt reaches the compaction trigger | Summarize → check → replace → continue, over several compactions | The new context is not smaller than the old one → UC-002 | Changed | A valid summary over the reserve is rejected (Reproduced) | The summary is used whatever its size, unless the context would not get smaller | Supported Normal Scenario; the report |
| UC-002 | System | An attempt fails and the next request still fits | The agent continues with its full history; a later attempt runs by itself | Further failures repeat this until the hard limit → UC-003 | Changed | Works; the message shows only a code (Measured) | The message says the agent continues, and when the next attempt comes | Supported Normal Scenario; the report |
| UC-003 | User | An attempt fails and the next request cannot fit | The turn stops; the user sends a message and compaction is tried again | - | Passing through | Works (Reproduced) | Same as current | Supported Normal Scenario; existing tests |
| UC-008 | Operational | Someone investigates a compaction whose summary replies were invalid | The server log names the failed check | - | Changed | Only `invalid_summary` (Measured) | The log names the failed check, without conversation text | Supported Normal Scenario; this Task met it |
| UC-009 | Operational | The ticket is finished and merged | A new beta with this change is released → beta users can update to it | A release check fails → no release until it is resolved | New | No current supported behavior for this ticket | A new beta is released | Supported Normal Scenario; the user's request |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| A failed final check that is repaired in the same operation (summarize again, or keep less history) | Technically Possible but Unsupported | The summary's size no longer rejects a result, so there is nothing to repair | DEC-001; the operation table in the investigation notes |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-008, UC-009.

### Out Of Scope

- **Everything about tokens outside the native compaction: the Token Meter, token usage records and statistics, their stream and GraphQL contracts, and any database or app-data migration** (DEC-006). The stale "Latest prompt" of a Team member, the Task's secondary symptom, stays as it is until the token statistics ticket (F-004).
- The trigger, target, reserve and growth-wait formulas, and the compaction prompts.
- The compaction of Codex, Claude, AGY and other runtimes.
- Why a provider returned invalid summaries (no paid test is allowed); UC-008 makes the next case readable.
- F-001 (slow redaction of very long unbroken text).

### Non-Goals

- An estimate of the context size after a compaction.

### Preserved Behavior Boundary

UC-003; REQ-003. Token usage, its storage and the Token Meter behave exactly as on the base revision.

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
| REQ-009 | After the ticket passed its validation and is merged into `personal`, a new **beta** that contains it is released as `RELEASE.md` describes. Not a stable release | UC-009 | High | The user wants the fix in a beta | N/A | User; DEC-005 |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Synthetic long tool-heavy history (about 700k tokens, scale about 1.6), summary larger than the reserve, for small, medium and large tool results | The compaction completes with the whole summary. The same for a result above the target and above the trigger that is smaller than before | A result that is not smaller is rejected with both sizes in the message; the history is unchanged | Unit, at and around the limit |
| AC-002 | REQ-001, REQ-003 | UC-001 | The same run grows and reaches the trigger at least three times over successive turns | Each compaction completes with one operation; the size falls below the trigger each time; every request has matching tool calls and results; the latest user request and recent tool work are still there | - | Integration over successive turns, scripted model |
| AC-003 | REQ-002, REQ-003 | UC-002 | An attempt fails below the hard limit | The run goes on; the card and the error say it continues and name the next attempt's size; no attempt runs before that size; one runs at it and, when it succeeds, the prompt falls | Failing again gives a new size one step higher | Unit and integration; the card's text in the web |
| AC-004 | REQ-003 | UC-003 | Attempts keep failing up to the hard limit | One attempt per step, then the turn holds with "send a message to retry"; a message tries again | - | Integration |
| AC-005 | REQ-004 | UC-008 | A summary reply with a missing heading | The log line names the failed check | No reply or conversation text in the line | Unit |
| AC-011 | REQ-009 | UC-009 | The change is merged and the release guide's checks pass | A new beta is published from a state that contains this ticket, with the checks and artifacts `RELEASE.md` names | A failed check or job is triaged as the guide says; the result names what is missing | Release report |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, existing elements only: the compaction card's failure text and the error text.
- Product design fields: `N/A — not applicable`
- Wording for a failed attempt that continues: `Compaction failed, so the agent continues with its full history. It will try again when the prompt reaches about 769,427 tokens.` followed by the technical reason.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Constraint | Conditions | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-004 | Privacy | No conversation, reply or tool text in the new log text | Every `invalid_summary` check | AC-005 |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. No schema, record or migration changes
- Constraints: no live data is changed by this ticket's work
- Unknowns: None

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Provider token counts | The estimate may differ from the provider's count | R-001 in the notes | Low: the two sizes compared are estimated the same way |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `probes/` | Reproductions | AC-001, AC-003, AC-004; the meter probe belongs to F-004 | Current | Not behavior-defining |

## Assumptions

None.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How to stop throwing away good results | Cause of the failure | (a) accept below the trigger; (b) a larger reserve; (c) summarize or plan again in the same operation; (d) use the summary whatever its size, if the context gets smaller | (b) keeps less history every time and still fails for a longer summary. (c) pays for another summary to save about 1 % of the target. (a), chosen in SR-001, still has a limit that can throw away a result that makes room. (d) has none; `partial` compactions already work this way. A context still at or above the trigger is held back by the existing rule after a success. The user asked for (d) | User | Decided |
| DEC-002 | Retry at once after a failure above the trigger? | Asked in the Task | Wait for growth (today); retry at once | Right after a failure the history is nearly the same, so a retry would mostly fail again, at full cost and delay. There are still 174,349 tokens between the trigger and the hard limit, and at most three attempts fit before it. Keep the wait, show it | Solution Designer | Decided |
| DEC-003 | Where the next attempt is shown | Users | In the failure text; a new card field or countdown | The text reaches the card, the error, the phone and stored history without a new contract. Choose the text | Solution Designer | Decided |
| DEC-005 | Release | The Task allows no release without separate approval | - | The user asked for it: "We need to release a new beta for this ticket." This approves one beta release for this ticket. It approves no stable release, no change to live data and no paid provider test | User | Decided |
| DEC-006 | Does this ticket change the Token Meter or the database? | The design had added a stored column and a migration for a note after a reload | Keep all of it; keep only the web fix; remove all of it | The Solution Designer recommended removing only the column. The user decided to remove everything about tokens, because token statistics are being refactored in another ticket: "I don't want to change any of the token stuff and there shouldn't be any migration in this ticket." | User | Decided |

## Traceability

| REQ | UC | AC | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | AC-001, AC-002 | `probes/` |
| REQ-002 | UC-002 | AC-003 | - |
| REQ-003 | UC-001, UC-002, UC-003 | AC-002, AC-003, AC-004 | `probes/` |
| REQ-004 | UC-008 | AC-005 | - |
| REQ-009 | UC-009 | AC-011 | `RELEASE.md` |

## Architecture Phase Input

- Deferred to design: how the next attempt's size reaches the text.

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
