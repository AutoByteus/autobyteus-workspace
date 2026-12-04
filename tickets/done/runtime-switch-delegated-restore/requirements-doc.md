# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002` (requirements baseline SR-001; SR-002 changed only AC-004's verification wording)
- Package identifier: `runtime-switch-delegated-restore`
- Request / ticket: Project Task `autobyteus-workspace-11` (Project `project_3165230d-b602-4efc-ac42-fb61a03f1ed5`)
- Requested by: `/project_task_manager` (run `project_task_manager_b9bdef7e859e4da781c68d8fa4a79061`), from the user's report of 2026-12-03
- Requirements owner: Solution Designer
- Date: 2026-12-03
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: SR-001, the Solution Designer's conversation message of 2026-12-03 informing the user of the decisions below.
- Exact approved requirements baseline / solution revision: this document at SR-001.
- Behavior-defining supplements and their approved versions: None.

## Problem And Desired Outcome

- Problem: A delegated run that stopped before its agent's first reply cannot be continued. The user's "Continue" (or the delegator's message) is refused with "…has no saved conversation to continue. Start a new delegation for this work.", although the run holds its Task and the chat shows it. The check counts only `user` and `assistant` records; a delegated run's Task (its work packet) is a notice record, so it is not counted. In the reported case the run's Codex session hit its usage limit on the first turn, so the agent never replied; the user switched the run to Claude and typed "Continue". Nothing was lost in the switch: the previous runtime never produced a reply (investigation notes, Source Log). The same refusal hits runs that were not switched, and runs that did real tool work but never wrote a text reply (9 of 241 local runs, all after a Codex usage-limit stop).
- Affected actors or systems: the user continuing a stopped delegated run; a delegating agent (Project Task Manager) messaging or re-tasking it; the restore, switch and hand-over paths of the server.
- Desired outcome: a delegated run whose saved records hold its Task continues on the next input: on its own runtime by resuming its session, or after a runtime switch in a fresh session of the new runtime that is handed the earlier records and pointed at the Task. The "no saved conversation" refusal remains only for a run that really has nothing to continue, where it is accurate.
- Observable definition of success: on a copy of the user's run, "Continue" is accepted and the new runtime starts with a hand-over that names the journal file holding Task `deutch-lernproject-439`; the refusal no longer appears for such runs.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User / System | SCN-001…004 | A delegated run whose saved records hold its work packet but no `user`/`assistant` record is classified as having no saved conversation and refused on the user's message and on the delegator's `send_message_to` / `delegate_task` by run ID. | The work packet counts as saved conversation: the run is not refused and continues. | Refusal code `TASK_EXECUTION_CONTEXT_UNAVAILABLE` and both refusal texts where they apply (BEH-005, damaged history). | PRB-01 (Reproduced), Source Log |
| BEH-002 | System | SCN-001 | After a runtime switch the next input starts a fresh session of the new runtime; the standalone path archives earlier records behind the marker and sends a hand-over; the member path (planner) does so only when a conversation is counted. | A work-packet-only run switches like any run with history: earlier records kept behind the marker, the hand-over sent with the next input. | Switch steps, marker, archive, metadata commit and failure rules (autobyteus-316/348). | Code (Read) |
| BEH-003 | System | SCN-001 | The hand-over names a file to read only when a closed journal file has work entries; the work packet is a notice, so for a work-packet-only history there is no read instruction. | When the earlier work is only the Task, the hand-over points the new agent to the journal file that holds it, as it does for earlier work. | Hand-over wording and the read instruction for runs with work entries (autobyteus-583); no runtime or model named; the request is not repeated in the notice. | Code (Read) |
| BEH-004 | System | SCN-002, SCN-004 | Restore without a switch: the delegated Agent (standalone) path resumes the provider session; the member path with `none` replaces the session with a new one that lacks the Task. | Both paths resume the saved session (external) or the saved memory (native) of a work-packet-only run. | Session renewal on a lost session (autobyteus-599); unreadable history fails closed. | Code (Read) |
| BEH-005 | System | SCN-005 | A delegated run with nothing saved (no traces, or only setup records/other notices) is refused with the `none` text. | Unchanged: the text is accurate there. | EXC-E2E-007 receipt text. | Code, earlier tickets |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| User | Continue a stopped delegated run, possibly after changing its runtime | The run continues with its Task | No manual repair of run files |
| Delegating agent (PTM) | Message or re-task its stopped delegated run | Not refused when the run holds its Task | Same rule as the user's input |
| New agent runtime after a switch | Take over the work | Is told where the Task and earlier records are | Hand-over facts only |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Continue a stopped delegated run after its runtime was switched (user's message) | SCN-001 |
| UC-002 | Continue a stopped delegated run on its own runtime when it stopped before its first reply | SCN-002, SCN-004 |
| UC-003 | A delegator messages or re-tasks such a run | SCN-003 |
| UC-004 | A run with nothing saved is still refused accurately | SCN-005 |

### Out Of Scope

- Provider usage limits themselves, automatic usage-limit switching (Model Routing) and its settings.
- The UI of the chat, run status and runtime settings (DEC-003).
- Repairing or rewriting any existing run's files; any data migration.
- Restore rules for runs not started by a delegation (they are not refused today).
- Peer-node runs (not this node's to restore).

### Non-Goals

- Recovering provider-side state that was never recorded locally.
- Making a run continue while its provider still refuses with a usage limit (the provider's own error is shown, as for any run).

### Preserved Behavior Boundary

- BEH-005 and the refusal texts/code; the switch steps of BEH-002 for runs with `user`/`assistant` history; BEH-003's wording for runs with work entries; QR-001.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A run's saved conversation includes its delegation work packet (the Task delivered to it): a run whose readable active or complete archived records hold a work packet, a `user` or an `assistant` record has a saved conversation. Other notices alone (skill/tool-list/team-change/background/usage-limit/restart/hand-over/model-router/provider-turn notices) and setup records do not make one. The check stays read-only and keeps its damaged-history rule. | BEH-001, BEH-005 | Must | The refusal exists to prevent a fresh start without the work packet (P-02); a run that holds it has context to continue. | N/A | DEC-001, DEC-002 |
| REQ-002 | Input to a stopped delegated run that REQ-001 says has a saved conversation is not refused: the user's message on its chat, the delegator's `send_message_to` and `delegate_task` by run ID. | BEH-001 | Must | The reported failure. | N/A | DEC-001 |
| REQ-003 | After a runtime switch, the first input to such a run starts the new runtime with the earlier records kept (archived behind the switch marker) and the hand-over delivered with that input, on every activation path a delegated run can take (a delegated Agent run, an entry agent or member of a delegated Team/Org). | BEH-002 | Must | Continuity across a switch is designed behavior; work-packet-only runs must get it too. | N/A | DEC-001 |
| REQ-004 | When the earlier work before a switch is only the Task (no work entries), the hand-over names the journal file holding the Task and asks the new agent to read it before replying, like it does for earlier work. Existing hand-over wording for runs with work entries is unchanged. | BEH-003 | Must | Without it the new agent receives "Continue" with no instruction to read its Task. | N/A | DEC-004 |
| REQ-005 | Without a switch, continuing such a run resumes its saved provider session (external runtimes) or its saved memory (native runtime) instead of starting a session without the Task, on every activation path a delegated run can take. | BEH-004 | Must | Same classification feeds the restore plan. | N/A | DEC-001 |
| REQ-006 | A delegated run with no saved conversation by REQ-001 is still refused with the existing code and text. | BEH-005 | Must | The text is accurate there. | N/A | DEC-003 |
| REQ-007 | The change writes nothing to existing runs' files until the user or delegator continues a run; existing affected runs (including the user's two switched runs) become continuable without any repair. | BEH-001 | Must | Task constraint: user's real data not mutated; no migration. | N/A | DEC-005 |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001, BEH-005 | Run folders with: (a) setup + work packet; (b) work packet + tool records, no reply; (c) only setup and other notices (skill update, hand-over marker); (d) work packet only in a complete archived segment | (a), (b), (d) → saved conversation present; (c) → none; files unchanged byte for byte | A damaged line keeps today's indeterminate result | Unit (inspector), fixture from PRB-01 |
| AC-002 | REQ-002, REQ-006 | BEH-001, SCN-003, SCN-005 | Stopped delegated Agent run with (a) work packet only; (b) nothing saved | (a) not refused, for the user's message and for the delegator's `send_message_to`; (b) refused with the unchanged text | Delegated Team run whose coordinator holds only its work packet: not refused | Unit (refusal with the real inspector on fixtures); the PRB-01 probe inverted |
| AC-003 | REQ-003, REQ-004 | BEH-002, BEH-003, SCN-001 | Stopped delegated Agent run, work packet only, runtime switched in its settings (pending switch); the user sends "Continue" | Accepted; the new runtime's fresh session starts; the earlier records are in an archived segment behind the switch marker; the pending switch is cleared; the new runtime's first input carries a hand-over that names the journal file holding the Task with the read instruction, then "Continue" | A failure before the marker leaves the files as they were (existing rule) | Integration (switch then continue) with a scripted runtime: the regression coverage the Task asks for |
| AC-004 | REQ-003, REQ-005 | BEH-002, BEH-004, SCN-001, SCN-002 | A member/task agent of a delegated Team or Org (planner path) whose history is its work packet only: (a) with a pending switch, (b) without, external runtime with a binding | (a) switch with marker and hand-over; (b) restore of the saved session (not a new one) | External, work packet present, no binding: the existing binding-missing error, not a silent fresh start | Unit: the planner with the real inspector on a work-packet-only fixture (SR-002: the planner's code is unchanged, only its input classification changes) |
| AC-005 | REQ-005 | BEH-004, SCN-002, SCN-004 | Stopped delegated Agent run on its own runtime, work packet only (and work packet + tool records) | Continue resumes the saved session (external) / saved memory (native) and the agent receives the input with its Task in context | — | Integration with a scripted runtime |
| AC-006 | REQ-004 | BEH-003 | Journal files: a closed file holding only the Task notice; and a closed file with work entries | First: hand-over names it with the read instruction. Second: wording unchanged from today | — | Unit (builder/service) |
| AC-007 | REQ-007 | BEH-001 | A copy of the user's run `data_engineer_c79da3…` (never the original) | Classified as having a saved conversation; not refused; nothing written by classification | — | Probe/integration on a copy; delivery verifies on the merged base |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator / Governing Contract | Coherent Goal Or Governing Event | Supported Trigger / Entry Surface | Starting Condition | Product-Level Steps Or Event Sequence | Expected Outcome | Supported Alternate / Error Behavior | Scenario Validity | Independent Evidence / Decision Reference | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | User | Get the delegated work done on another runtime after the first one failed | Run's runtime settings, then a message in its chat | Delegated run stopped before its first reply (e.g. provider usage limit) | Change runtime/model → Save → type "Continue" | New runtime takes over with the Task | Provider error on the new runtime is shown as usual | Supported Normal Scenario | User report 2026-12-03; runs c79da3…, a490c7… | REQ-001…004, AC-001…004, AC-006, AC-007 |
| SCN-002 | User | User | Continue on the same runtime later (e.g. after the limit resets) | Chat message | Same as SCN-001, no switch | Type "Continue" | Saved session resumes with the Task | Usage limit still active → provider's own error | Supported Normal Scenario | 7 local runs with binding | REQ-001, 002, 005, AC-002, AC-005 |
| SCN-003 | System | Delegating agent | Re-task or message its stopped delegated run | `send_message_to` / `delegate_task` by run ID | Same as SCN-002 | Delegator sends a follow-up | Delivered; run continues | — | Supported Normal Scenario | PTM comments (restarts of Task 439) | REQ-002, AC-002 |
| SCN-004 | User / System | User or delegator | Continue a run that did tool work but never wrote a reply | Same entries | Work packet + tool records | As SCN-002 | Resumes | — | Supported Normal Scenario | 2 local runs (5a6a08…, 7c462a…) | REQ-001, 005, AC-001, AC-005 |
| SCN-005 | System | User or delegator | Continue a run with nothing saved | Same entries | No work packet, no user/assistant record | Send input | Refused with today's text | — | Supported Explicit Edge Scenario | P-02 contract, EXC-E2E-007 | REQ-006, AC-002 |
| SCN-006 | System | — | Tool records with no work packet and no user record | — | — | — | Not a basis for a requirement | — | Technically Possible but Unsupported/Contrived (no such run among 241; every input path records a user record or a work packet) | Population scan | DEC-002 |

## UI, Interaction, And Experience Requirements

- Applicable: `No`
- Linked UI/UX or interaction supplement: N/A — not applicable
- Linked runnable UI reference, separate design repository/root, UI/UX specification, and applicable support artifacts: N/A — not applicable
- Product ticket record and folder (externally owned): N/A — not applicable
- Design repository revision or commit: N/A — not applicable
- UI/UX user-confirmation reference: N/A — not applicable
- Approved visual-reference baseline: N/A — not applicable
- Normative visual and interaction details: N/A — not applicable
- Explicitly illustrative fixture content or permitted implementation variation: N/A — not applicable
- Required screens, states, transitions, feedback, responsive behavior, or accessibility outcomes: N/A — not applicable (the existing chat and status show the continued run).
- Product decisions that need the user: None.

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001, REQ-007, AC-001, AC-007 | Reliability | The classification reads only; investigation and tests use copies or fixtures, never the user's real run folders | All tests and probes | Byte comparison in tests; reviewers check fixture paths |
| QR-002 | REQ-001 | Compatibility | Older runs (any trace generation that carries `sender_id` on notices) classify by the same rule; a notice without a sender is not a work packet | Existing data | Unit with a legacy-shaped record |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No` (read-only classification; derived journal text may change only through its normal regeneration).
- Data or state that must be preserved: all existing raw traces, archives and metadata.
- Loss, reset, rebuild, or regeneration that is acceptable: none of saved data.
- Retention, privacy, compliance, volume, downtime, or operational constraints: none.
- Unknowns requiring downstream investigation: whether a journal label change needs re-rendering of existing journals (architecture).

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Codex app server | Resume of a thread whose first turn failed | Rollouts hold the Task message | A still-active usage limit fails the turn again (Non-Goal) |
| Claude Agent SDK | Fresh session after a switch | Existing switch path | None |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `probes/task-only-delegated-run-refusal.probe.test.ts` | Reproduction PRB-01 | AC-001, AC-002, AC-007 | Current | Evidence only |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Every delegation work packet is recorded as a `system_task_notification` with `sender_id` `system.task_delegation` (autobyteus-677) | REQ-001 recognizes it | Architecture: confirm for Agent and Team deliveries and follow-up Tasks | Open (architecture) |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Continuity, or only a better refusal message? | The Task leaves it open | (a) count the work packet so the run continues; (b) keep refusing with a new text. Evidence: nothing was lost in the switch; the switch path already carries history; the refusal's purpose (P-02) is "no work packet or context". | (a). The run has exactly the context the refusal checks for; refusing it is the defect. A better text would still throw away a continuable run and force the repeated fresh delegations seen in the PTM's comments. | Solution Designer | Decided |
| DEC-002 | Which records count as a saved conversation? | Too wide restores runs with nothing to continue; too narrow keeps the defect | `user`, `assistant`, the work packet (by its sender); other notices; tool records | Count `user`, `assistant` and the work packet. Other notices carry no work by themselves. Tool records without a work packet or user record do not occur (SCN-006), so they add no coverage and widen the rule for no case. | Solution Designer | Decided |
| DEC-003 | Change the refusal text or the UI? | The Task suggests an accurate message | After REQ-001 the `none` text appears only for runs with nothing saved, where it is true | Keep the text and the UI unchanged. | Solution Designer | Decided |
| DEC-004 | Does the hand-over need to point at a Task-only journal file? | A new runtime gets "Continue" and a file list without a read instruction | Read the file vs. leave as is | Point at it with the existing read instruction: continuity means the new agent knows its Task. The notice still does not repeat the request (autobyteus-583 rule). | Solution Designer | Decided |
| DEC-005 | Repair the user's affected runs? | The user's run is real data | Repair script vs. none | None: after the fix the run continues on the user's next "Continue"; nothing needs rewriting. | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001…004 | BEH-001, BEH-005 | AC-001, AC-007 | SCN-001…006 | PRB-01 |
| REQ-002 | UC-001…003 | BEH-001 | AC-002 | SCN-001…003 | PRB-01 |
| REQ-003 | UC-001 | BEH-002 | AC-003, AC-004 | SCN-001 | — |
| REQ-004 | UC-001 | BEH-003 | AC-003, AC-006 | SCN-001 | — |
| REQ-005 | UC-002 | BEH-004 | AC-004, AC-005 | SCN-002, SCN-004 | — |
| REQ-006 | UC-004 | BEH-005 | AC-002 | SCN-005 | — |
| REQ-007 | UC-001, UC-002 | BEH-001 | AC-007 | SCN-001 | — |

## Architecture Phase Input

- Approved scenario IDs and product-level behavior paths: SCN-001…005.
- Constraints: refusal code/texts unchanged; switch steps and failure rules unchanged; hand-over facts-only rule; read-only classification; no data migration.
- Deferred to architecture: where the work packet is recognized (one owner); how the hand-over recognizes a Task-only file (journal label vs. summary count); test layers.
- Technical facts to verify: U-001 (delegated Agent run activation path), U-002 (native restore context), R-001 (binding-missing reachability), ASM-001.
- Known risks: the planner's plan for work-packet-only members changes from "new" to "restore".

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction, user informed; SR-001)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
