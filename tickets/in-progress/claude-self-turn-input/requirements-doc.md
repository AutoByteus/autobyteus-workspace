# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002` (AC-005 verification sharpened by ARCH-REV-001 AR-001; intended behavior unchanged, approval unchanged)
- Package identifier: `claude-self-turn-input`
- Request / ticket: Project Task `autobyteus-695` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's report of 2026-12-02 ("Currently I constantly have this error, can you please create a ticket.")
- Requirements owner: Solution Designer
- Date: 2026-12-02
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the Solution Designer's message to the founder of 2026-12-02 explaining the cause and the planned fix
- Exact approved requirements baseline: this document at `SR-001`
- Behavior-defining supplements: None

## Problem And Desired Outcome

- Problem:
  - In a Claude run, a message the user sends while Claude starts a turn on its own fails with "Provider input result conflicted with the canonical turn identity.", although the message reached Claude. Claude starts such turns after a background task completes or on a Monitor event.
  - Grok Build (ACP), which also starts turns on its own, fails the same way or with a neighbouring protocol-violation error.
- Desired outcome: a message sent during or right after a turn the agent's runtime started on its own is delivered and answered, without an error card. Its turn identity stays exact, and a real identity mismatch still fails loudly.
- Observable definition of success: in the reproduction (`probe/claude-self-started-turn-input.repro.test.ts`) all three cases pass with no failed input fact. A live Claude run whose background task or Monitor wakes it, then a user message, shows the reply and no error card.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Scenarios | Current | Desired | Preserved | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | SCN-001 | Claude self-started turn ended before the message arrives: the message opens a new turn; the input fails with the conflict error | Delivered into the new turn; no error | The turn the backend reports is the message's turn | repro case 1 |
| BEH-002 | System | SCN-001 | A second self-started turn is open when the message arrives: the message joins it; the input fails | Delivered into that turn; no error | — | repro case 3 |
| BEH-003 | System | SCN-001 | The self-started turn is still open: the message joins it; delivered | Unchanged | Yes | repro case 2 |
| BEH-004 | System | SCN-002 | Grok: a message arriving while Grok runs a turn it started itself fails (`AGENT_RUN_NOT_ACCEPTING_INPUT` or a protocol-violation error) | The message waits and starts its turn right after the agent's own turn ends | FIFO order of queued messages | investigation-notes, other runtimes |
| BEH-005 | Contract | SCN-003 | An input-started turn whose id differs from the backend's result fails loudly | Unchanged | Yes | `agent-run-input-admission-state.ts` L243-255 |
| BEH-006 | System | — | Codex, Antigravity, native AutoByteus never start turns themselves | Unchanged | Yes | investigation-notes |

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| The founder (desktop, phone) | Talk to a running agent | His message is answered | No error card for a correct delivery |
| Agents in Teams and Orgs | Receive messages from other agents | Same | Same admission |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Send a message to a Claude agent (standalone, Team or Org member) while or right after it runs a turn it started itself | SCN-001 |
| UC-002 | The same for a Grok Build agent | SCN-002 |

### Out Of Scope

- Whether an agent that has handed off should be woken by its background tasks at all (autobyteus-agents-137, analysed separately).
- The notice wording "Claude started a turn on its own."
- Codex turn re-adoption (autobyteus-174).

### Non-Goals

- Loosening the identity check.

### Preserved Behavior Boundary

- BEH-003, BEH-005, BEH-006.
- FIFO order of queued input.
- Every existing input lifecycle fact (admitted, forwarded, turn_associated, completed, failed).

### Prerequisites

None.

### Review Authority

- Blocking findings cite a REQ/AC/BEH ID.
- New behavior is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A turn the runtime started on its own is never taken as the turn of a message in flight. The message's turn is the turn the backend reports putting it in. | BEH-001, BEH-002 | Critical | Root cause | Repro | Task |
| REQ-002 | A turn start caused by the message must match the backend's reported turn. A mismatch still fails the message with `AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION`. | BEH-005 | Critical | Keep the check | Existing code | Task, PM note (1) |
| REQ-003 | On a runtime that cannot add a message to a running turn (Grok/ACP), a message refused because the agent is running a turn it started itself stays queued in order and is sent when that turn ends | BEH-004 | High | Same shape | Code reading | Task item 3 |
| REQ-004 | The same holds for Team and Org members | BEH-001..004 | High | Same admission | Code reading | Task item 3 |
| REQ-005 | Codex, Antigravity and native AutoByteus behave as today | BEH-006 | High | Preserved | — | — |

## Acceptance Criteria

| AC ID | Requirements | Behavior / Scenario | Trigger | Expected Outcome | Alternate | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001 / SCN-001 | Claude: self-started turn opens and ends while the message's start is in flight; the message opens a new turn | Input forwarded and associated with the new turn; no failed fact; it completes with that turn | — | The repro test (unit, real tracker + admission), red on the base, green after |
| AC-002 | REQ-001 | BEH-002 / SCN-001 | Claude: a second self-started turn is open when the message arrives | Forwarded into that turn; no failed fact | — | Same |
| AC-003 | REQ-001 | BEH-003 | Claude: the self-started turn still open | Joins it (as today) | — | Same |
| AC-004 | REQ-002 | BEH-005 / SCN-003 | Input-caused turn start `A`, backend result `B` | Fails with the conflict error, as today | Two input-caused starts during one claim still fail as today | Admission unit test |
| AC-005 | REQ-003 | BEH-004 / SCN-002 | ACP: message start refused because a provider turn is running | Input stays queued (no failed fact), is dispatched as a start after that turn ends, and is answered; order with later messages kept; it is refused at most once per agent turn (no re-dispatch before the turn ends, also when AgentRun learns of the turn late) | ACP refusal for an unavailable session still fails as today | ACP backend + AgentRun integration test with a scripted ACP session |
| AC-006 | REQ-001, REQ-004 | SCN-001 | Live: an isolated server, a Claude run that starts a background task (or Monitor) and ends its turn; the completion wakes it; a user message is sent during or right after that turn | The message is answered; no error card or failed input fact | Team member variant | Live e2e, TESTING.md Claude live gate, `env -i` allowlist, test data |
| AC-007 | REQ-005 | BEH-006 | Existing input, lifecycle and backend specs of all runtimes | Pass, changed only where they assert the old payload | — | Unit/integration suites of the touched layer |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger | Steps | Outcome | Alternate | Validity | Evidence | IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User/System | User and Claude runtime | Talk to an agent that runs background work | Background completion or Monitor event wakes Claude; user sends a message | Self-started turn → message → reply | Reply, no error | Turn still open: message joins it | Supported Normal Scenario | Founder's screenshot; PM's 688 records | REQ-001, 002, 004 |
| SCN-002 | User/System | User and Grok runtime | Same | Grok starts a turn itself; user sends a message | Message waits; sent after | Reply | — | Supported Normal Scenario | autobyteus-517 provider turns | REQ-003 |
| SCN-003 | Contract | Admission | Detect a provider that misreports | Input-caused start ≠ result | — | Loud failure | — | Supported Explicit Edge Scenario (integrity contract) | Existing check | REQ-002 |

## UI, Interaction, And Experience Requirements

- Applicable: `No` (the error card disappears because the failure does not happen). N/A for Product design.

## Quality And Non-Functional Requirements

None beyond ACs.

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. Live events only; recorded history readers ignore the added field (design).

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Claude CLI: `system/init` while idle opens a self-started turn | As today | 622 probes; tracker | None |
| ACP provider prompts (Grok Build) | As today | 517 | None |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `probe/claude-self-started-turn-input.repro.test.ts`, `evidence/repro-run-base-45d6be03be.txt` | Red reproduction | AC-001..003 | Current | Evidence |

## Assumptions

None.

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which turn is the message's turn? | The check needs one truth | (a) any turn that starts while the message is in flight (today); (b) the backend's answer, with starts the runtime made on its own never attributed to a message | (b): the backend's tracker is the single owner of the session's turn identity, and the runtime knows who started a turn. A start the message caused must still match (REQ-002). | Solution Designer | Decided |
| DEC-002 | Grok: a message arriving during the agent's own turn | Grok cannot append | Wait and send after the turn, or fail | Wait: the message must be delivered and answered (Task); FIFO kept | Solution Designer | Decided |
| DEC-003 | Read the founder's raw trace? | Real turn ids | Reproduced with the real components, so not needed | Do not ask; no founder data read | Solution Designer | Decided |

## Traceability

| Requirement | Use Cases | Behaviors | ACs | Scenarios |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001..003 | AC-001..003, AC-006 | SCN-001 |
| REQ-002 | UC-001, UC-002 | BEH-005 | AC-004 | SCN-003 |
| REQ-003 | UC-002 | BEH-004 | AC-005 | SCN-002 |
| REQ-004 | UC-001, UC-002 | BEH-001..004 | AC-006 | SCN-001, SCN-002 |
| REQ-005 | — | BEH-006 | AC-007 | — |

## Readiness Check

- Content ready: `Yes`. Approval recorded within the direction: `Yes`. Ready for design: `Yes`.
