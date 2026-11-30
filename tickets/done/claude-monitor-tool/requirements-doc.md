# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `claude-monitor-tool`
- Request / ticket: Project Task `autobyteus-622` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's request of 2026-11-23
- Requirements owner: Solution Designer
- Date: 2026-11-30
- Approved by and reference: `Solution Designer within the direction (user informed)`. The direction is the founder's own words in the Solution Designer conversation, 2026-11-23: "if this tool is actually useful then let's just the unblock it … add to it to the list will allow". TaskStop was included with the founder informed the same day (no objection).
- Exact approved requirements baseline: this document at `SR-001`
- Behavior-defining supplements: None

## Problem And Desired Outcome

- Problem:
  - Claude's own Bash tool refuses a long foreground `sleep` and tells the agent to "use Monitor with an until-loop". Its description says the same.
  - AutoByteus offers Claude only an explicit list of built-in tools without `Monitor` or `TaskStop`, so the call fails: "No such tool available: Monitor".
  - 11 failed Monitor calls in 11 runs, and 5 failed TaskStop calls, since 2026-09-24.
- Desired outcome: in a Claude run, an agent can use **Monitor** and **TaskStop**, and AutoByteus treats a monitor like Claude's other background tasks:
  - it runs, and its command shows in the background-task view;
  - each of its events wakes the agent on a turn of its own;
  - its end is reported;
  - it is counted as running (status, restart reminder) and ends when the run's process ends;
  - TaskStop stops a background task and the view shows it stopped.
- Observable definition of success: a real Claude run in AutoByteus calls Monitor on a short script and gets an agent turn for its events. The run's background task goes from running to completed. A second monitor is stopped with TaskStop and shows stopped. Neither call fails with "No such tool available".

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Current Behavior | Desired Behavior | Preserved Behavior | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | SCN-001 | `Monitor` call → "No such tool available: Monitor. Monitor is disabled for this session…" | Monitor runs; the call returns "Monitor started (task …)" | Tool approval as for Bash (`canUseTool`, auto-execute setting) | investigation-notes summary; probe run 1 |
| BEH-002 | System | SCN-001 | n/a | Each monitor event starts a Claude turn of its own; AutoByteus runs it like any turn the CLI starts itself | Notices for CLI-started turns (`drainForProviderTurn`) | probe run 1 |
| BEH-003 | System | SCN-001, SCN-003 | n/a | A monitor is a background task in the run's view, with its command; running → completed/stopped; counted as running for status and the restart reminder; ended when the process ends | Background-task view for Bash tasks (autobyteus-448/473/483) | registry; probe |
| BEH-004 | System | SCN-002 | `TaskStop` call → "No such tool available" | TaskStop stops a Claude background task (Bash or Monitor); the view shows `stopped` | `kill <pid>` still works | probe run 2 |
| BEH-005 | Contract | — | Multi-agent built-ins (Agent, Task, Workflow, SendMessage, ListAgents, AskUserQuestion) are off | Unchanged | — | `claude-sdk-client.ts` L99-101 |

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Agents on the Claude runtime | Wait for a build, CI run or log line without a blocked `sleep` | Monitor and TaskStop work | Same approval rules as Bash |
| Founder | No wasted failing calls; agents keep working | The failures stop | — |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | A Claude agent watches a background script with Monitor and reacts to its events | SCN-001, SCN-003 |
| UC-002 | A Claude agent stops one of its background tasks with TaskStop | SCN-002 |

### Out Of Scope

- Other runtimes (Codex, Antigravity, Grok, AutoByteus native).
- Showing each monitor event's text in AutoByteus (the SDK does not expose it; investigation notes).
- The multi-agent built-ins (BEH-005).
- Claude's `sleep` block and its wording (Anthropic's).

### Non-Goals

- A new background-task kind for monitors (they run as `local_bash`; the view shows them as shell tasks with their command).

### Preserved Behavior Boundary

- BEH-005.
- Bash background tasks and their notices.
- Tool approval and auto-execute.
- The work journal's rendering of Monitor and TaskStop.

### Prerequisites

None.

### Review Authority

- Blocking findings cite a REQ/AC/BEH ID.
- New behavior is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Claude sessions offer the built-in tools `Monitor` and `TaskStop`, besides those offered today | BEH-001, BEH-004 | Critical | The runtime directs agents to Monitor | Probe runs 1-2 | Founder 2026-11-23 |
| REQ-002 | A monitor is a background task of the run, like a Bash background task: shown with its command, running until its stream ends, expires or is stopped, counted as running, ended when the run's process ends | BEH-003 | High | One background-task model | Probe run 1 + registry | Task title ("full background-task notification & lifecycle handling") |
| REQ-003 | Each monitor event wakes the agent on a turn of its own, handled like any turn the CLI starts itself, live and in history | BEH-002 | High | Monitor's purpose | Probe run 1 | Same |
| REQ-004 | TaskStop stops a Claude background task; the view shows it `stopped` | BEH-004 | High | Same cause as Monitor | Probe run 2 | DEC-001 |
| REQ-005 | Monitor and TaskStop calls go through the same approval as Bash | BEH-001 | High | Monitor runs shell commands | `canUseTool` path | — |
| REQ-006 | Docs no longer say Monitor is off | — | Medium | Accuracy | — | — |

## Acceptance Criteria

| AC ID | Requirements | Behavior / Scenario | Trigger | Expected Outcome | Alternate | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001 | Claude session options built by AutoByteus | `tools` includes `Monitor` and `TaskStop` plus today's ten; `disallowedTools` unchanged | — | Unit test of `claude-sdk-client.ts` |
| AC-002 | REQ-001..REQ-003, REQ-005 | SCN-001 | A real Claude run in AutoByteus asked to watch a short script (e.g. three ticks) with Monitor | The Monitor call succeeds. The run's background task appears running with the script as its command, then completed. The agent gets turns from the events, which show in the conversation. No "No such tool available". | Auto-execute off: an approval is asked first, as for Bash | Live server e2e with the Claude runtime (TESTING.md live gate) |
| AC-003 | REQ-004 | SCN-002 | Same run: a monitor on an endless script, then TaskStop on it | The task shows `stopped`; the TaskStop call succeeds | — | Same live e2e |
| AC-004 | REQ-002 | SCN-003 | A monitor running when the run's Claude process closes (run stopped or server restart) | The task becomes `stopped` with end reason `run_ended`. The run counted as having a running background task before that (restart reminder rule). | — | Registry/unit level for the end; the live e2e checks the running count while the monitor runs |
| AC-005 | REQ-006 | — | Docs | `agent_execution.md` describes Monitor and TaskStop as offered | — | Review |
| AC-006 | Preserved | BEH-005 | Existing Claude unit and background-task specs | Pass, changed only where they assert the old tool list | — | Unit suite |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger | Steps | Outcome | Alternate | Validity | Evidence | IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | System | Claude agent | Wait for a condition or watch output | Agent calls Monitor (as Claude's Bash advice says) | Monitor starts → events wake the agent → stream ends | Agent reacts to events; task completed | Expiry notice | Supported Normal Scenario | 11 attempts in journals; probe | REQ-001..003, 005 |
| SCN-002 | System | Claude agent | Stop a background task | Agent calls TaskStop | Task killed | `stopped` in view | — | Supported Normal Scenario | 5 attempts in journals; probe | REQ-004 |
| SCN-003 | Operational | Run lifecycle | End of the run's process | Stop, restart, crash | Process closes | Running tasks `stopped (run_ended)` | — | Supported Normal Scenario | registry `clear()` | REQ-002 |

## UI, Interaction, And Experience Requirements

- Applicable: `No` new UI. Monitor tasks appear in the existing background-task view and tool cards. N/A for Product design fields.

## Quality And Non-Functional Requirements

None beyond the ACs.

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Claude Agent SDK 0.3.280 / CLI 2.1.280: `Monitor`, `TaskStop`, task frames | As probed | `evidence/probe-*.jsonl` | Monitor is enabled only while Anthropic's flag `tengu_amber_sentinel` is on. When it is off, Claude itself hides Monitor and does not block `sleep`, so offering it costs nothing (RSK-001). |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `probe/claude-monitor-taskstop-probe.mjs`, `evidence/probe-*.jsonl` | Live behavior of the two tools | AC-002, AC-003 | Current | Evidence |
| `probe/monitor_calls.py`, `evidence/monitor-calls-20261123.txt` | Past failures | Problem | Current | Evidence |

## Assumptions

None material.

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Offer Monitor (and TaskStop)? | Root cause | A offer, B instruct agents, C leave (investigation notes) | Founder: "if useful … unblock it". It is useful: the runtime's intended way to wait. TaskStop has the same cause and is needed to stop a monitor. A, both tools. | User (2026-11-23), TaskStop by Solution Designer within it, user informed | Decided |
| DEC-002 | A separate background-task kind for monitors? | View labels | The CLI reports `task_type: local_bash` for Monitor | Keep `shell`. The command shows what it watches, and no UI branches on kind. | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | AC IDs | Scenario IDs |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002 | BEH-001, BEH-004 | AC-001, AC-002 | SCN-001, SCN-002 |
| REQ-002 | UC-001 | BEH-003 | AC-002, AC-004 | SCN-001, SCN-003 |
| REQ-003 | UC-001 | BEH-002 | AC-002 | SCN-001 |
| REQ-004 | UC-002 | BEH-004 | AC-003 | SCN-002 |
| REQ-005 | UC-001, UC-002 | BEH-001 | AC-002 | SCN-001 |
| REQ-006 | — | — | AC-005 | — |

## Readiness Check

- Content ready for approval: `Yes`. Product design: `N/A`.
- Approved basis ready for design: `Yes` (within the founder's direction; user informed 2026-11-23 and in this conversation)
