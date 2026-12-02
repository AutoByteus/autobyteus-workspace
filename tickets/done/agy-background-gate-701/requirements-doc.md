# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003` (DEC-005 start bound; M2 revised)
- Package identifier: `agy-background-gate-701`
- Request / ticket: Project Task `autobyteus-701` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`); urgent follow-up FU-004 of autobyteus-688
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-02
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the Solution Designer's message to the user in its conversation, 2026-12-02 (SR-001)
- Exact approved requirements baseline / solution revision: this document at SR-001 (REQ-001..007, AC-001..009)
- Behavior-defining supplements and their approved versions: the original rule's requirements, `tickets/done/idle-shutdown-background-tasks/requirements-doc.md` SR-003 (REQ-001, REQ-002, AC-001, AC-002, AC-004, AC-005): authority for what the gates assert; not changed here

## Problem And Desired Outcome

- Problem: the two live gates for "a delegated copy is not idle-shut-down while its runtime reports a running background task, and is shut down one grace period after the task ends" can never pass. `agy-delegated-background-task.e2e.test.ts` (AGY, AC-002/AC-004) and its Claude twin `claude-delegated-background-task.e2e.test.ts` (AC-001/AC-005) have a Team coordinator delegate to `/worker`, a member of its own Team. The collaboration contract refuses that (`COLLABORATION_SELF_TARGET_REJECTED`), so no delegated copy exists and the case times out. Both also wait for `TASK_EXECUTION_STARTED`, an event removed by autobyteus-461. The rule has had no working live gate since autobyteus-461.
- Affected actors or systems: the delegated-copy idle shutdown (`DelegatedRunIdleShutdown`, `AgentRunTermination.tryPrepareIfQuiescent`), the AGY and Claude backends' background-task reporting, and the team's live regression gates.
- Desired outcome: both live gates create a real delegated copy the way the product allows (a catalog agent outside the delegator's own Team), read only events and reads that exist today, assert the original acceptance criteria, pass on live AGY and live Claude, and demonstrably fail when the rule is broken. The ticket also records plainly whether the rule works today.
- Observable definition of success: a green run of each gate on the merged state with the test vault; a recorded red run of each gate on the base (the refusal); recorded red runs under mutations of the rule; a stated verdict on the rule.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | SCN-001 | A coordinator's `delegate_task` to a member of its own Team is refused with `COLLABORATION_SELF_TARGET_REJECTED`; the AGY gate times out waiting for a copy (Reproduced by 688 API/E2E, log attached to the Task) | The gates delegate to a catalog agent outside the delegator, so a delegated copy is created | The refusal itself (collaboration contract) | `catalog-delegation.ts:102-108`; FU log |
| BEH-002 | System | SCN-002, SCN-003 | Product: a delegated copy with a running background task is not idle-shut-down (quiescence check counts running background tasks); a task end re-arms the grace timer. Live proof: none (the gates never ran). Scripted-AGY proof: `task-copy-idle-lifetime.e2e.test.ts` | The live gates prove it on the real AGY and Claude CLIs | The rule as approved in idle-shutdown-background-tasks SR-003 | `agent-run-termination.ts:72-90`; `delegated-run-idle-shutdown.ts:44-56` |
| BEH-003 | Contract | SCN-001 | The gates wait for `TASK_EXECUTION_STARTED` and read the copy's frames from the root's stream | The gates find the copy in the root's run tree and read its own stream and `/ws/run-status` | — | autobyteus-461 SR-082/084; `run-tree-delegated.ts` |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Founder / PM | Know whether delegated copies keep their background work and release memory afterwards | A gate that can fail and a plain verdict | Urgent (a base-red gate hides regressions) |
| Release and API/E2E roles | Run the live gate as regression proof | A gate that runs with the test vault and a documented command | TESTING.md isolation rules |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Live gate: a delegated AGY copy with a running daemon step is not shut down during the grace period, answers a later message from the same process, and is shut down one grace period after the daemon exits (idle-shutdown-background-tasks AC-002, AC-004) | SCN-001, SCN-002 |
| UC-002 | Live gate: a delegated Claude copy with a running `run_in_background` task is not shut down during the grace period, reports to its delegator when the task completes, and is shut down one grace period after it is quiet again (AC-001, AC-005) | SCN-001, SCN-003 |
| UC-003 | Verdict: whether the delegated-copy background-task shutdown rule works today, with evidence | SCN-002, SCN-003 |

### Out Of Scope

- Any product source change. If a gate shows the rule broken on unmutated code, this ticket stops and reports a product defect (urgent) instead of fixing it (Task constraint).
- The collaboration contract's self-target refusal (correct, preserved).
- autobyteus-688's other suites and its stream changes; autobyteus-546 Round C's load-labelling and the AGY slow-`ps` stop defect (FU-C3).
- Team-member background tasks (AC-003) and the scripted suite `task-copy-idle-lifetime.e2e.test.ts` (it already covers AC-002..AC-004 with a scripted AGY CLI).
- Docker, sandboxes, peer nodes, release.

### Non-Goals

- No new load-labelling machinery: the timed assertions keep their windows; a timing failure is diagnosed for its cause (TESTING.md Rule 9/12), not relabelled.

### Preserved Behavior Boundary

- BEH-001's refusal, BEH-002's rule, and the original ACs (idle-shutdown-background-tasks AC-001, AC-002, AC-004, AC-005) as written. The gates assert those, not weaker versions.

### Prerequisites

None. (The catalog delegation path the gates need exists: `catalog-delegation.ts:120-133`; used by `message-sender-*.e2e.test.ts`, `episodic-catalog.e2e.test.ts`.)

### Review Authority

- Every blocking finding cites an approved REQ, AC or preserved-behavior ID.
- A finding that needs new product behavior is a `Requirement Gap` for the Solution Designer.
- A product defect found by the gates is not fixed here: it is reported (REQ-006).

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Each gate creates a real delegated copy through a supported delegation: the delegator delegates to a catalog agent that is not itself, a teammate, or its own Team, and the copy runs on the gate's runtime (AGY for UC-001, Claude for UC-002) | BEH-001 | Must | Without a copy the gate tests nothing | Catalog path exists and is exercised by other suites (investigation notes) | Task step 1 |
| REQ-002 | The gates use only events and reads that exist on the base: the copy is found in its delegator's run tree; its frames come from its own agent stream; its statuses from `/ws/run-status`; no `TASK_EXECUTION_STARTED` | BEH-003 | Must | Removed events make a gate unable to pass | Routes exist on `origin/personal` (investigation notes) | Task step 1 |
| REQ-003 | The gates assert the original acceptance criteria unchanged in strength: AGY: AC-002 (no shutdown, same AGY process, task still running after the grace period; a later message answered by the same process) and AC-004 (shut down one grace period after the daemon exits with no following turn); Claude: AC-001 (task completes, no shutdown during it, the copy reports to its delegator) and AC-005 (shut down one grace period after the copy is quiet again) | BEH-002 | Must | The gate must prove the rule | — | Task step 1; original ACs |
| REQ-004 | Each gate is shown red on the base (the refusal or timeout), green on the change, and red under a mutation that breaks the rule (AGY: once for the "not while running" half and once for the "re-arm after the end" half; Claude: the "not while running" half) | BEH-002 | Must | A gate that cannot fail proves nothing | Mutation points identified (investigation notes) | Task step 2 |
| REQ-005 | The gates follow TESTING.md: started under `env -i` with an allowlist; real provider keys only from the test vault (Claude in `api-key` mode with a throwaway `CLAUDE_CONFIG_DIR`); AGY on the host login with the real `HOME` (the installed `agy` keeps no token file; stated in the report); one live run at a time, and none beside another heavy run of yours; no wait loops for load; each live run starts at a 1-minute load of 40 or less (the Task's bound for the timed parts; DEC-005), with `uptime` recorded before and after; the user's real data, settings and nodes are never touched | — | Must | Isolation and cost | TESTING.md "Clean environment elsewhere", "Test-only runtime CLI settings" | Task constraints |
| REQ-006 | The ticket records a plain verdict on whether the rule works today on live AGY and live Claude. If a green run is impossible on unmutated code because of a product cause, work stops and the defect is reported to the Solution Designer as an urgent product defect with evidence; no product fix in this ticket | BEH-002 | Must | The rule never had a live run | — | Task step 3 |
| REQ-007 | Each gate's header documents its purpose, the exact command, cost, gate variables and what it writes outside its temp folders | — | Should | Others must be able to run it | — | TESTING.md Gates |

## Acceptance Criteria

| AC ID | Requirement IDs | Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate / Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | BEH-001, BEH-003, SCN-001 | Either gate runs | The delegator's `delegate_task` succeeds; the root's run tree lists exactly one delegated copy whose delegator is the root's agent, whose launch runtime is the gate's runtime | A refusal or a copy on another runtime fails the case with the delegator's tool steps in the message | Gate assertion |
| AC-002 | REQ-003 | BEH-002, SCN-002 | AGY gate, grace 60 s, daemon `sleep 180` started as a background step, copy idle | After 75 s: task still `running`, no `offline` status, same single AGY pid; a later message answered `ALIVE` by that pid; the follow-up's own grace period elapses while the daemon runs without shutdown | Any shutdown or task stop before the daemon's exit fails | Live gate |
| AC-003 | REQ-003 | BEH-002, SCN-002 | AGY daemon exits by itself (code 0) | Task `completed` with "exited with code 0" after ≥ 165 s; copy `offline` 58–75 s after the task end; its AGY process gone | — | Live gate |
| AC-004 | REQ-003 | BEH-002, SCN-003 | Claude gate, grace 60 s, `run_in_background` `sleep 90` | No `offline` before the task completes; task `completed` (not stopped); the copy's report reaches the delegator's own conversation; marker file written | Shutdown or `[killed]` fails | Live gate |
| AC-005 | REQ-003 | BEH-002, SCN-003 | Claude copy quiet after its report turn | `offline` ≥ 58 s after it went quiet | — | Live gate |
| AC-006 | REQ-004 | — | Base (`origin/personal` before the change) | Each gate fails at the copy step (AGY: recorded by 688; Claude: one run) | — | Recorded red runs |
| AC-007 | REQ-004 | BEH-002 | Temporary, uncommitted mutation M1 (running background tasks no longer block idle shutdown) | AGY gate fails AC-002; Claude gate fails AC-004 | A pass under M1 means the gate cannot see the rule: a gate defect | Recorded red runs; mutation reverted |
| AC-008 | REQ-004 | BEH-002 | Temporary, uncommitted mutation M2 (a background task's end no longer re-arms the grace timer) | AGY gate fails AC-003 (no shutdown after the daemon exits) | Same | Recorded red run; mutation reverted |
| AC-009 | REQ-005, REQ-006, REQ-007 | UC-003 | Ticket report | Green runs of both gates on the change, with commands, loads, models and the verdict on the rule; headers updated; nothing of the user's touched | A product-caused red: stop, report (REQ-006) | Report review |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator | Goal / Event | Trigger / Entry Surface | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | Related IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | Contract | An agent with `delegate_task` | Hand work to another agent as a delegated copy | `delegate_task(recipient_address)` to a listed catalog agent | Delegator running | Placement → fresh delegated run from the catalog definition → task delivered | A delegated copy exists and works | Self, teammate or own Team: refused (BEH-001) | Supported Normal Scenario | Collaboration Model; `catalog-delegation.ts` | REQ-001, AC-001 |
| SCN-002 | System | Delegated AGY copy | Wait on a long background step, then be released | Background step open at turn end | Copy idle | Grace elapses → not shut down → step exits → grace → shutdown | Work completes; memory released | — | Supported Normal Scenario | idle-shutdown-background-tasks SCN-002, SCN-003 | REQ-003, AC-002, AC-003 |
| SCN-003 | System | Delegated Claude copy | Same with `run_in_background` | Background task at turn end | Copy idle | Grace elapses → not shut down → task completes → CLI turn → report → quiet → grace → shutdown | Report reaches delegator; memory released | — | Supported Normal Scenario | idle-shutdown-background-tasks SCN-001, SCN-003 | REQ-003, AC-004, AC-005 |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. N/A — not applicable.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-005 | Operability | One live run at a time; each gate about 6 min; started at a 1-minute load ≤ 40 (Task; DEC-005) | This machine | Recorded `uptime` at start and end of each run |
| QR-002 | REQ-005 | Security | No secret, credential or token in any log, evidence file or commit | All runs | Review |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No` (test code; temp data roots). The AGY host login adds the gate's conversations to the user's `agy` history (TESTING.md allows it; stated in the report).

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| `agy` CLI (host login) | Reports a daemon step and its exit | AGY 1.3.x background step exit messages (`agy-background-task-updates-live`) | Model availability (`AGY_E2E_MODEL`) |
| Claude CLI (`api-key`, test vault) | `run_in_background` and a turn after completion | idle-shutdown-background-tasks ASM-002 | Provider refusal = skip, not pass |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| Task context file `FU-agy-delegated-background-self-target.log` | Red-on-base evidence for the AGY gate | AC-006 | Evidence | N/A |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A catalog copy takes the runtime and model of its definition's `defaultLaunchConfig` when Model Routing is off (default) | The AGY gate needs an AGY copy | AC-001 asserts the copy's launch runtime | Open (checked by the gate) |
| ASM-002 | The copy's launch context (workspace, auto-executed tools) comes from the delegator | The copy's tools must run without approval | `collaborator-launch-resolver.ts:367-370` (Read); the gate's run | Open |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Is the Claude twin gate in scope? | The Task asks for proof "on live AGY and live Claude"; the Claude gate has the identical defect | Fix only AGY / fix both | Both: the same defect makes the Claude gate unable to pass, the Task asks for live Claude proof, and the rule's Claude half (AC-001/AC-005) has no other live gate. Same files area, same pattern | Solution Designer | Decided |
| DEC-002 | How is "the gate can fail" shown? | REQ-004 | A product mutation in the worktree vs. a fake | Temporary, uncommitted edits to the two rule points (M1, M2), recorded with their diffs in evidence and reverted before commit; never pushed (finding-the-cause.md temporary diagnostics). A fake would not test the real CLI path | Solution Designer | Decided |
| DEC-003 | What happens if the gate is red on unmutated code? | Task step 3 | Fix here / stop and report | Stop and report to the Solution Designer as an urgent product defect with the evidence; the Solution Designer sends it to the PM at once. Task constraint: test code only | Solution Designer (Task) | Decided |
| DEC-005 | At which load may a live run start? (SR-002, implementation engineer's blocker 2026-12-02 17:03) | SR-001 read TESTING.md's start rule (above 20: start something narrower) as applying to these runs; the 1-minute load stayed between 34 and 119 from 14:08 to 17:03 from other processes (fseventsd, a VM, WindowServer, the user's app, other agents), so no run could start | (a) wait for ≤ 20, possibly hours; (b) start at ≤ 40; (c) ask to free the machine | (b). TESTING.md's start rule is for heavy runs, which it lists as "server `test:unit`, an E2E folder, a build, a probe"; one gated live E2E file is none of these: it runs one in-process server and two CLI processes that mostly wait on a 3-minute `sleep` and model replies, so it adds little load. What load can harm here is the timed parts (the 58–75 s shutdown window), and the Task sets their bound: under 40. So: one run at a time, none beside another heavy run of yours, each started at a 1-minute load ≤ 40, `uptime` recorded before and after; no loop that waits for the load (check at intervals while doing other work). A timing failure is diagnosed for its cause (Rule 9/12), never rerun until green. (a) was not taken: it delays an urgent gate by hours for no protection the rule exists to give; (c) is not needed | Solution Designer (within the Task's own bound; user informed) | Decided |
| DEC-004 | Question 4 (which suite 688 meant) | The PM asked | 688's own DEC-017 correction names it | `agy-background-task-live.e2e.test.ts` (SCN-001, SCN-002, Stop during a daemon turn), per 688's requirements DEC-017 (corrected 2026-12-02). Answered by 688 in its own report; this ticket only points to it | 688 Solution Designer | Recorded |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | AC IDs | Scenario IDs | Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002 | BEH-001 | AC-001 | SCN-001 | catalog-delegation.ts |
| REQ-002 | UC-001, UC-002 | BEH-003 | AC-001 | SCN-001 | run-tree-delegated.ts |
| REQ-003 | UC-001, UC-002 | BEH-002 | AC-002..AC-005 | SCN-002, SCN-003 | original ACs |
| REQ-004 | UC-001, UC-002 | BEH-002 | AC-006..AC-008 | — | mutations |
| REQ-005 | all | — | AC-009 | — | TESTING.md |
| REQ-006 | UC-003 | BEH-002 | AC-009 | SCN-002, SCN-003 | — |
| REQ-007 | all | — | AC-009 | — | — |

## Architecture Phase Input

- Scenario paths to map: SCN-001..003.
- Constraints: no product change; TESTING.md isolation; independence from autobyteus-688's unmerged stream change.
- Technical facts to verify: ASM-001, ASM-002; the copy's own stream and `/ws/run-status` on the base.
- Risks: autobyteus-688 edits the same two files on its unmerged branch (merge conflict, test-only).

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

- Approval recorded: `Yes` (Solution Designer within the direction; user informed 2026-12-02)
- Approved requirements package ready for architecture design: `Yes`
