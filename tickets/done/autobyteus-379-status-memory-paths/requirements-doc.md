# Requirements: get_agent_status says where a delegated agent's memory is

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002` (adds the release; the behavior is unchanged from `SR-001`)
- Package identifier: `autobyteus-379-status-memory-paths`
- Request / ticket: Project Task `autobyteus-379`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2027-01-01
- Approved by and reference: Solution Designer within the direction (user informed in this conversation, 2027-01-01, with the fields and the exact tool text). The user's own decisions of 2026-12-31 are in the Task: the three places, and only `get_agent_status`.
- Exact approved baseline: `SR-002` of this document
- Release: **required, one beta release** after the merge into `personal` (the user, 2027-01-01: "this ticket needs a new beta release"). No stable release.

## Problem And Desired Outcome

- Problem: an agent that delegated work can't tell another agent where the delegated agent's memory is. A run ID alone does not give the paths, and `search_memory` can't name a run.
- Desired outcome: `get_agent_status` gives the paths, so the delegator can read them or pass them on, for example to an agent that evaluates the run.

## The Result (data contract)

Three optional fields on a single agent's answer, and on each member of a Team's answer. The Team itself gets none.

| Field | Meaning | Left out when |
| --- | --- | --- |
| `episodic_catalog` | Absolute path of the agent's `catalog.md`: the list of all its runs in the run's memory home | The file is not there |
| `semantic_memory_folder` | Absolute path of the agent's semantic memory folder in the run's memory home | The folder is not there |
| `work_journal_folder` | Absolute path of this run's `work_journal` folder | The folder is not there |

```json
{ "target_team_run_id": "crew_1", "name": "Crew", "status": "idle", "members": [
  { "name": "lead", "target_agent_run_id": "lead_1", "status": "idle",
    "episodic_catalog": "<home>/episodic/<agent>/catalog.md",
    "semantic_memory_folder": "<home>/semantic/<agent>",
    "work_journal_folder": "<home>/agent_teams/crew_1/lead_1/work_journal" },
  { "name": "new", "target_agent_run_id": "new_1", "status": "running",
    "semantic_memory_folder": "<home>/semantic/<agent>" } ] }
```

Text added at the end of the tool's description (the rest stays word for word):

> Also gives where each agent's memory is, to read or pass on: episodic_catalog (the list of all its runs), semantic_memory_folder (what it has learned) and work_journal_folder (what it did in this run). A path is left out when nothing is there yet.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error Outcomes | Status | Current Behavior | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A delegator reads the status of a live agent it delegated | Call -> status and the paths | UC-005 | Changed | Status only | The three fields | Normal: the user's request |
| UC-002 | User | The same for a Team | Call -> each member has its own paths | UC-005 | Changed | Status per member | The fields per member | Normal: the user's request |
| UC-003 | User | The same for a stopped agent or Team, also after a server restart | Call -> `stopped` and the paths; nothing starts | UC-005 | Changed | Status, and `reason` after a failure | As UC-001 and UC-002 | Normal: Task, "A stopped run's paths are given too" |
| UC-004 | System | A run in its first turn has no journal yet; an older agent has no semantic folder | Call -> the other fields only | None | New | - | Missing places are left out | Normal: about 20% of older Team members on a real node have no semantic folder |
| UC-005 | User | The caller names itself, a teammate, a run it did not delegate last, or a run on another node | Call -> today's refusal | Is the refusal | Passing through | Refused | Same; no path in a refusal | Normal: existing contract |
| UC-006 | System | A delegated run that belongs to an application | Call -> paths in the application's memory home | UC-005 | Changed | Status only | The home the run is in, never the node's instead | Normal: autobyteus-978 |

Rejected scenarios: none.

## Scope Guardrail

- In scope: UC-001 to UC-004, UC-006; one beta release (REQ-006).
- Out of scope: `delegate_task` (the user: "let's not change"), runs on another node, `search_memory`, which files an agent may open, reading or quoting memory content, a stable release.
- Preserved: UC-005; `status`, `reason` and `waiting_for_user` as they are; that the tool starts nothing and writes nothing; `get_agent_runtime_model` and `update_agent_runtime_model`.
- Prerequisites: none.
- Review authority: a blocking finding cites a requirement, criterion or use case here; new behavior is a `Requirement Gap`.

## Requirements

| ID | Requirement | Use Cases | Source |
| --- | --- | --- | --- |
| REQ-001 | The answer holds the fields above for a single agent and for each Team member, whatever its status. | UC-001, 002, 003 | User |
| REQ-002 | A place that does not exist is left out. A place that can't be checked is left out too and logged, and the status is still given. | UC-004 | DEC-001 |
| REQ-003 | The paths are those of the run's own memory home. | UC-006 | Task; autobyteus-978 |
| REQ-004 | The tool's description has the added text. | UC-001 to 004 | Task |
| REQ-005 | Everything under Preserved stays. | UC-005 | Task |
| REQ-006 | One beta release that holds this change is published from `personal`, as `RELEASE.md` describes. | UC-001 to 004, 006 | User, 2027-01-01 |

## Acceptance Criteria

| ID | Requirements | Use Cases | Trigger | Expected Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001, 002 | Status of a live agent and a live Team that have finished a turn | Each agent has all three paths; each opens, and the journal is that run's own | Unit; built server with a scripted model |
| AC-002 | REQ-001 | UC-003 | The same runs stopped, and after a server restart | The same paths; no run started, no trace written | Built server |
| AC-003 | REQ-002 | UC-004 | One place missing; one that can't be checked | Only that field is left out; status, name and the other fields stay; the second is logged | Unit |
| AC-004 | REQ-003 | UC-006 | A run in an application's home, with folders for the same agent in the node's home too | Paths in the application's home | Unit |
| AC-005 | REQ-005 | UC-005 | Each refusal | Today's words, no path | Unit (existing cases) |
| AC-006 | REQ-004 | UC-001 | The tool as offered natively and over MCP | The description ends with the added text | Unit |
| AC-007 | REQ-005 | UC-001 to 003 | A failed turn; an open request to the user | `reason` and `waiting_for_user` as before, beside the paths | Existing unit and built-server cases, updated |
| AC-008 | REQ-006 | UC-001 | After the merge | The next beta is published with this change in it, and the checks `RELEASE.md` asks for have passed | Delivery: the release report |

Tests use memory they create. No content of a real journal or memory goes into the ticket.

## Data Continuity

- Persisted data affected: No.

## Decisions

| ID | Question | Reasoning | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | What is shown when a place does not exist yet? | Nothing. An agent passed a path expects to open it. This tool already leaves out a field without a value (`reason`, `waiting_for_user`), and the system prompt does the same for the catalog (autobyteus-926). | Solution Designer | Decided |
| DEC-002 | The catalog file or its folder? | The file, as the system prompt names it. | Solution Designer | Decided |
| DEC-003 | Always, or only on request with a parameter? | Always. The user asked that the tool return them. It adds about 2,000 characters to a Team's answer (median of 127 recent Team runs), and a parameter would have to be known and remembered. | Solution Designer | Decided |
| DEC-004 | Global semantic memory too? | No. It belongs to no single agent, and every agent is told its path. | Solution Designer | Decided |
| DEC-005 | Runs on another node | Stay refused, as the Task says. Their paths would be on the other computer. | Task | Decided |
| DEC-006 | Release | One beta. The Task had left it open. The user decided it on 2027-01-01. The version is the next unused beta number at release time. | User | Decided |

## Readiness Check

- Ready: Yes. Open decisions: none.
