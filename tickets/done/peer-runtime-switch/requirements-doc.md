# Requirements Document — autobyteus-18 (runs a peer node delegated switch their agent runtime like local runs)

## Document Status

- Status: `Approved` (SR-001)
- Current solution revision ID: `SR-001`
- Package identifier: `peer-runtime-switch`
- Request / ticket: Project Task `autobyteus-18` (Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`)
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the user
- Requirements owner: Solution Designer
- Date: 2026-11-30
- Approved by and reference: Solution Designer within the direction (user informed in this run's conversation, 2026-11-30). The Task's Direction is the user's own words; nothing here needs a further user decision.
- Exact approved requirements baseline / solution revision: this document at SR-001
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: a run that a peer node delegated to this node (an Agent run with `delegatedFrom.nodeId`) cannot change its agent runtime in its Settings: Save is refused with "This run cannot change its agent runtime. Only a started standalone Agent run that no peer node started can." The run, its runtime, model, memory and lifecycle live on this node (CM-10); the exclusion came from the scope of autobyteus-316 and autobyteus-348, not from a product rule.
- Affected actors: the person using this node's app on such a run; the delegating agent on the peer node.
- Desired outcome (the user's direction): a run's runtime switch does not depend on who delegated it. A run delegated by a peer node, as an Agent or as a member of a Team, switches exactly as a run delegated on this node: stop it, choose another runtime and model in its settings, send a message; it continues in the same chat with the marker and earlier conversation.
- Observable success: on this node, stop a peer-delegated Agent run, choose another runtime and model, Save (accepted); the next message, from this node's user or from the delegating agent on the peer node, is answered by the new runtime in the same chat with the switch marker and the earlier conversation; the delegating node still messages it by run ID and receives its replies.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Scenarios | Current | Desired | Preserved | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001, SCN-002 | Settings Save of a stopped peer-started Agent run with another runtime is refused (`VALIDATION_FAILED`) | Accepted and recorded as a pending switch, as for a local run | Same-runtime model edits; undo; every other refusal (active, archived, not found, invalid model) | investigation-notes BEH-001 |
| BEH-002 | User | SCN-003 | A stopped peer-started Team run's member may already switch (no peer check) | Unchanged, now covered by a test | All Team Save rules | notes BEH-002 |
| BEH-003 | Contract | SCN-002 | The delegating node messages the run by run ID; a stopped run is made ready by that message | The same message makes a pending switch real; replies reach the delegating node | Back-link, closed-Task fence, CM-10 … CM-14 | notes BEH-004 |
| BEH-004 | User | SCN-001 | A peer-started run's model options treat it as unable to hand over (`unavailable`) | Treated as able to hand over (`available`), as a local started run | `no_session` for a never-started run; `unavailable` for application/system-owned | notes BEH-005 |
| BEH-005 | User | SCN-004 | Application-owned, system-owned and never-started runs cannot switch | Unchanged; the refusal no longer mentions peer nodes | Rule unchanged | eligibility |

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Person on this node | Move a peer-delegated run off an exhausted runtime | Same switch as for local runs | Run must be stopped first (as today) |
| Delegating agent on the peer node | Keep working with the run | Messages by run ID still delivered; replies still arrive | No change on the delegating node |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Switch the agent runtime of a stopped Agent run a peer node delegated to this node, from its Settings on this node (desktop or phone) | SCN-001, SCN-002 |
| UC-002 | Switch the runtime of a member of a stopped Team run a peer node delegated to this node | SCN-003 |
| UC-003 | Keep refusing application-owned, system-owned and never-started runs, with a refusal text that states the remaining rule | SCN-004 |

### Out Of Scope

- Changing a remote run's runtime from the delegating node (its Settings say the change is made on the run's node; the peer protocol has no such change, CM-10).
- Application-owned and system-owned runs (they keep today's rule; no reason found for the user to decide otherwise).
- Switching a running run (it must be stopped, as today).
- Org runs started by a peer (an Org root is never peer-started).

### Non-Goals

None.

### Preserved Behavior Boundary

BEH-002, BEH-005; autobyteus-316 and autobyteus-348 switch behavior for local runs; the automatic switch (autobyteus-646); peer messaging, back-links, closed-Task fence and idle shutdown (CM-7, CM-10 … CM-14).

### Prerequisites

None.

### Review Authority

- Every blocking finding cites a REQ, AC or BEH ID it protects.
- New product behavior is a `Requirement Gap` and needs user approval.
- Adjacent concerns are follow-ups (`follow-ups.md`).

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A stopped, started Agent run that a peer node delegated to this node may change its agent runtime and model through its Settings Save on this node, with exactly the rules, results and messages of a local run (pending switch, undo, fresh-selection validation, model hand-over capability). | BEH-001, BEH-004 | Must | User's direction; CM-10 | N/A (existing switch path; automatic switch already switches peer runs) | Task Direction |
| REQ-002 | The run's next input, whether from this node's user or from its delegating agent on the peer node, makes the switch real in the same chat: the earlier conversation and the switch marker stay visible, and the new runtime answers. | BEH-001, BEH-003 | Must | Direction | N/A | Task Direction |
| REQ-003 | After the switch the delegating node still messages the run by its run ID, and the run's replies reach the delegating agent; nothing changes on the delegating node. | BEH-003 | Must | Constraint | N/A | Task Constraints |
| REQ-004 | A member of a stopped Team run that a peer node delegated to this node switches its runtime as a member of a local Team run does. | BEH-002 | Must | Direction ("as a member of a Team") | N/A | Task Direction |
| REQ-005 | Application-owned, system-owned and never-started runs keep refusing a runtime change; the refusal text names the rule that remains and does not mention peer nodes. | BEH-005 | Must | Constraint | N/A | Task Constraints; DEC-002 |

## Acceptance Criteria

| AC ID | REQ | BEH / SCN | Preconditions / Trigger | Observable Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001, SCN-001 | Stopped started Agent run with `delegatedFrom.nodeId`; Save with another runtime and a valid model | `UPDATED`, "Agent runtime and model saved…", pending switch recorded; selecting the previous runtime again cancels it | Invalid model, archived, active: today's refusals | Unit (updater, eligibility) and two-node E2E |
| AC-002 | REQ-001 | BEH-004 | Same run; model options | Hand-over capability `available` | — | Unit (`stoppedRunHandOver`) |
| AC-003 | REQ-002, REQ-003 | BEH-003, SCN-002 | AC-001 saved; the delegating agent on the peer node sends a message by run ID | The run answers on the new runtime in the same run; its chat shows earlier conversation, marker, new records (live and after reload); the reply reaches the delegating agent | — | Two-node E2E (in-process nodes paired by invite) and the real-node check (DEC-003) |
| AC-004 | REQ-002 | SCN-001 | AC-001 saved; this node's user sends the message | Same outcome as AC-003, from the user's message | — | Two-node E2E or unit-level activation test |
| AC-005 | REQ-004 | BEH-002, SCN-003 | Stopped Team run whose tree has `delegatedFrom.nodeId`; Save of a member's runtime | Saved with the member's pending switch, as for a local Team | — | Unit (Team Save with peer-started tree) |
| AC-006 | REQ-005 | BEH-005, SCN-004 | Application-owned, system-owned or never-started run; Save with another runtime | Refused, nothing written; text does not mention peer nodes | — | Unit |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal / Event | Trigger | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | REQ / AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Person on this node | Continue a peer-delegated run on another runtime | Run Settings (desktop/phone) | Run stopped after a usage limit | Stop → Settings → runtime + model → Save → send a message | Same chat, marker, new runtime answers | Refusals as for local runs | Supported Normal Scenario | User report on `computer_use_operator_8845e931…`; Task Direction | REQ-001, 002; AC-001, 002, 004 |
| SCN-002 | Contract | Delegating agent on peer node (CM-10, CM-11) | Keep collaborating after the switch | `send_message_to` with run ID and `node` | Switch saved or already made | Message arrives → run made ready (switch made real if pending) → answers | Reply reaches the delegator | Closed Task: refused as today | Supported Normal Scenario | CM-10; remote receiver | REQ-002, 003; AC-003 |
| SCN-003 | User | Person on this node | Switch one member of a peer-delegated Team | Team run Settings | Team stopped | As 348 | As 348 | As 348 | Supported Normal Scenario | Task Direction | REQ-004; AC-005 |
| SCN-004 | User | Person on this node | Try to switch an application/system-owned or never-started run | Run Settings | Stopped | Save with another runtime | Refused | — | Supported Explicit Edge Scenario | Task Constraints | REQ-005; AC-006 |

## UI, Interaction, And Experience Requirements

- Applicable: `No` (the web already offers the runtime for these runs; only the server refusal changes). Product design fields: N/A — not applicable.

## Quality And Non-Functional Requirements

| Quality ID | REQ / AC | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-003 | Compatibility | No change to the peer wire protocol; a delegating node on an older version keeps working with the switched run | Mixed versions | Design review: no wire change |

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes`, only through the existing switch (a `pendingRuntimeSwitch` in the run's `run_metadata.json`, then the archive behind the marker). `delegatedFrom` must be kept. No loss acceptable beyond what the existing switch does (none).

## External Contracts And Dependencies

| Contract | Required Behavior | Authority | Risk |
| --- | --- | --- | --- |
| CM-10 | The hosting node owns the run's runtime | `collaboration_model.md` | None |
| Peer protocol | Unchanged | `remote-requests.ts` | None |

## Supplemental Artifacts

None.

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Peer-started Team members already switch (no peer check in the Team Save or member activation) | REQ-004 needs no code change if true | AC-005 unit test | To validate in implementation |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Do application-owned and system-owned runs stay excluded? | Constraint asks to keep them unless the user should decide | Their launches are owned by the application / the system (Model Router); a switch from Settings would bypass that owner | Keep them excluded; nothing found that needs the user | Solution Designer | Decided |
| DEC-002 | Refusal text for the remaining excluded runs | Today's text names peer nodes | "This run cannot change its agent runtime. Only a started Agent run that no application or system feature owns can." | Name the rule that remains, in the product's words; field error unchanged | Solution Designer | Decided |
| DEC-003 | How to prove AC-003 with a real peer-delegated run (the Task's Done-when) | Needs this node's app on the merged code and a message from the peer node | Two-node E2E proves the code path; the real check uses `computer_use_operator_8845e931…` (or another peer run) on this node after merge | Two-node E2E before merge (API/E2E); after merge the delivery engineer runs the real check on this node's app with a message from the delegating peer node, or asks the user to send it from that node when the delivery engineer cannot reach it. Record it in the delivery report | Solution Designer | Superseded by DEC-004 |
| DEC-004 | Evidence decision for AC-003 (replaces DEC-003's post-merge real-node check) | This node runs the installed desktop app, so the check needs a release and an app restart; delivery cannot reach the delegating node `srv_m9VF…` | Two-node built-server E2E PRS-01/PRS-02 passed on the merged state (DR-001 evidence) | The two-node E2E is accepted as the proof; no real-node check and no follow-up for it. Untested scope: the packaged desktop app and the real peer network (same code path; low risk) | User ("i trust the api e2e no need to check"; "lets call this task is done", 2026-11-30) | Decided |

## Traceability

| REQ | UC | BEH | AC | SCN |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001, 004 | AC-001, 002 | SCN-001 |
| REQ-002 | UC-001 | BEH-001, 003 | AC-003, 004 | SCN-001, 002 |
| REQ-003 | UC-001 | BEH-003 | AC-003 | SCN-002 |
| REQ-004 | UC-002 | BEH-002 | AC-005 | SCN-003 |
| REQ-005 | UC-003 | BEH-005 | AC-006 | SCN-004 |

## Architecture Phase Input

- Approved scenarios: SCN-001 … SCN-004.
- Constraints: no delegating-node or wire change; application/system-owned rule kept.
- Technical facts to verify: no other surface blocks peer runs (verified: web, GraphQL, mobile); the switch commit keeps `delegatedFrom` (it spreads existing metadata).
- Risks: real-node check timing (DEC-003).

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence: `N/A`
- UI/UX approval basis: `N/A`
- Material assumptions and decisions visible with reasoning: `Yes`
- Content ready for approval: `Yes`

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; user informed 2026-11-30)
- Exact requirements and supplement approval basis recorded: `Yes` (SR-001)
- Approved requirements package ready for architecture design: `Yes`
