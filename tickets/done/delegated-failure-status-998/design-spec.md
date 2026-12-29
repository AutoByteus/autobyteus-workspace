# Design Spec — autobyteus-998

## Solution And Approval Basis

- Current solution revision ID: `SR-003`
- Approved requirements baseline: `requirements-doc.md` at SR-003; the answer's shape chosen by the founder (2026-12-29), the rest within the direction, user informed
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read (2026-12-29): `design-principles.md`; the project's `DESIGN.md`
- Project design-principle conflicts: none

## Current-State Read

`get_agent_status` reaches `DelegatedAgentStatus.read`, which maps the live activity to a status and calls everything else "stopped" (INV-01). The fact it misses has an owner, `openTurnFailureOf`, which the app's displays and the restart path already use (INV-02, INV-03).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`. One class changes, plus its construction line, the tool's description, two documents and tests.
- Architectural risk: `Low`. An existing reader gets one more consumer. The answer grows by one optional field; its readers are agents and a journal line that prints it as it is (INV-08). No stored data, lifecycle, security or ownership change.
- Escalation trigger: a need to write or cache anything, to change `openTurnFailureOf` or `delegatedRunStatusOf`, or to change what the app receives.

## Architecture Investigation Evidence

INV-01 to INV-11 in `investigation-notes.md`; each decision below cites its row.

## Intended Change

`DelegatedAgentStatus` asks the owner of open failures about every agent that is in error or stopped, and adds its message as `reason`. No status changes.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-004; the class, its construction, the tool's description, `agent_tools.md`, one clause in `GLOSSARY.md`, tests.
- Derived consumers: `N/A` (no stored or shared structure changes).
- Deliberately left alone: every status word and the team's status; `turn-failure-records.ts`, `delegatedRunStatusOf` and its other callers (they ask about liveness), `runOwnActivity`, `list_running_agents` (live runs only), the app, and the project rule files `DESIGN.md`, `TESTING.md`, `RELEASE.md`.
- Follow-ups: FU-001, FU-002.

## Terminology

"Failed turn" and "open failure" as in `GLOSSARY.md`. No new word.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | tool -> `read` -> not live -> `stopped` | tool -> `read` -> not live -> folder -> open failure -> `stopped`, reason | DS-001 |
| UC-002 | Changed | the same per member of the stored tree | the same per member; the team's status as today | DS-001 |
| UC-003 | Changed | live `error`, no reason | live `error` -> folder -> open failure -> reason added | DS-001 |
| UC-004 | Changed | a live team's resting member -> `stopped` | as UC-001 for that member; the team as today | DS-001 |
| UC-005 | Passing through | — | the reader answers null, so there is no reason | DS-001 |
| UC-006 | Passing through | `ownRun` refuses first | unchanged; running and idle agents read no folder | DS-001 |

## Relevant Supplemental Task Artifacts

`evidence/stopped-failure-status.repro.test.ts`: the reproduction implementation starts from.

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `No`
- Structural triggers: *Data contract* fires (a tool answer grows; see Data Contract). *Capability-area reuse* fires (answered by reusing `openTurnFailureOf` and `listRootAgentMemoryDirs`). *Several kinds* fires: agent and team, live and not live, are each walked below. *Derived data* does not: the failure is read from its one owner, never kept.
- Deliberate deviations: none
- Root cause classification: `Local Implementation Defect`: the right owner exists; this reader did not ask it.
- Refactor needed now: `No`. The class keeps one concern and stays small.

## Data Contract

The answer of `get_agent_status`: today's answer plus one optional field.

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `status` | Unchanged: `running`, `idle`, `error` or `stopped` | `DelegatedAgentStatus` | The delegating agent |
| `reason` (new, optional, text) | On an agent or member that is `stopped` or in `error`: its last turn failed, and this is the runtime's message, unchanged. Left out otherwise | same, from the failure record | The delegating agent: that it failed, why, and usually when it can go on |

- Not included, on the founder's word: a second status, the time, the kind, a retry time. A team's own line has no reason; its members have theirs.
- A live `error` without a `reason` is one that was no failed turn (INV-09).

The reported case:

```json
{
  "target_team_run_id": "crew_…", "name": "crew", "status": "stopped",
  "members": [
    { "name": "lead", "target_agent_run_id": "lead_…", "status": "stopped" },
    { "name": "reviewer", "target_agent_run_id": "reviewer_…", "status": "stopped",
      "reason": "You've hit your usage limit. Visit https://chatgpt.com/settings/usage to purchase more credits or try again at Jan 4th, 2027 4:44 AM." }
  ]
}
```

### Data Contract Validation

| UC ID | Step | Reads | Served? |
| --- | --- | --- | --- |
| UC-001 | Failed? Why? Must I ask before waking it? | `reason`; `status: stopped` | Yes |
| UC-002 | Which members failed? | each member's `reason` | Yes |
| UC-003 | Live failure | `status: error`, `reason` | Yes |
| UC-004 | Team live, member not | the member's `status` and `reason` | Yes |
| UC-005, UC-006 | Nothing to report | `status` only | Yes |

- Checks: stored data (INV-04) and the reproduction (INV-05).
- Contract changes: the founder replaced SR-002's `error` + `stopped: true` + `failure` by `stopped` + `reason` (SR-003).

## Persisted Data / State Transition Decision

`Not Affected`: existing records are read, nothing is written.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001…UC-006 | - | An agent's tool call | The answer the agent reads | `DelegatedAgentStatus` | The only path of the tool, native and MCP |

**Area:** `agent-status-contract.ts`, `DelegatedAgentStatus`, `DelegatedRunResolver`, `runOwnActivity`, `delegatedRunStatusOf`, `AgentMemoryLocationService`, `turn-failure-records.ts`, `build-studio-server.ts`.

## Primary Execution Spine

`Tool call (native or MCP) -> statusTool -> DelegatedAgentStatus.read -> DelegatedRunResolver.ownRun (refusals) -> runOwnActivity (live) -> listRootAgentMemoryDirs + openTurnFailureOf (only for agents in error or not live) -> answer`

No return/event or bounded local spine.

## Spine Narrative

`read` checks ownership and reads the live activity as today. It gives each agent its liveness status with `delegatedRunStatusOf`. If any of them is `error` or `stopped`, it asks once for the run's folders and reads the open failure of those agents. An agent with one carries its message as `reason`. Every status, the team's included, is the liveness status of today.

## Ownership Map

```text
DelegatedAgentStatus (agent-collaboration/execution/task/delegated-agent-status.ts; existing, modified)
- Decides: Now: the shape of the status answer. After: also that an agent in error or stopped carries its open failure's message as `reason`.
- Holds or writes: none.   - Creates: none.   - Starts: none.   - Publishes to: the tool's caller.
- Used by: DS-001.
- Does not own: which failure is open (turn-failure-records.ts), liveness (delegatedRunStatusOf, runOwnActivity),
  where records are (AgentMemoryLocationService), who may ask (DelegatedRunResolver).
```

Every other owner in the area is unchanged.

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Holder Found | Decision |
| --- | --- | --- | --- |
| Is the last failure open, and what was it | `turn_failure`, `openTurnFailureOf`, `turnFailedOf`, `last_turn_failed` | `agent-execution/turn-failures/turn-failure-records.ts` | Reuse |
| Folders of a run's agents | `listRootAgentMemoryDirs`, `agentFoldersOf` | `agent-memory/services/agent-memory-location-service.ts:69` | Reuse |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Which failure is open, and its message | `turn-failure-records.ts` | One owner | `read` passes it on and keeps nothing | Nothing |
| 1 | Liveness fold of a team | `foldLiveTeamStatus` | One owner | `read` keeps using its result and does not fold again | Nothing |

Pass 2 found nothing new.

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `delegated-agent-status.ts` | `agent-execution/turn-failures/turn-failure-records.ts` | DS-001 | Allowed; `run-status-service.ts` has the same edge |
| `delegated-agent-status.ts` | `AgentMemoryLocationService` | DS-001 | Allowed as a constructor input, narrowed: `Pick<AgentMemoryLocationService, "listRootAgentMemoryDirs">` |
| `build-studio-server.ts` | `AgentMemoryLocationService` | construction | Allowed |
| `delegated-agent-status.ts` | reading trace files itself | — | Forbidden |

Contracts shared by a pattern: none. Lookups or late connections: none added; the existing `setDelegatedAgentServices` binding is unchanged.

## Interface Boundary Mapping

| Interface | Subject | Identity | Notes |
| --- | --- | --- | --- |
| `DelegatedAgentStatus.read(target)` | One delegated run | Agent run ID or team run ID, explicit | Unchanged signature. Run reference for the folders: `{ kind: "agent", runId }` or `{ kind: "agent_team", runId }` |

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-server-ts/src/agent-collaboration/execution/task/delegated-agent-status.ts` | Modify | As described; stays one class |
| `autobyteus-server-ts/src/compositions/build-studio-server.ts` | Modify | Passes `new AgentMemoryLocationService({ memoryDir: input.appConfig.getMemoryDir() })`. 453 effective lines today |
| `autobyteus-server-ts/src/agent-tools/delegated-agents/agent-status-contract.ts` | Modify | The description text below |
| `autobyteus-server-ts/tests/unit/agent-tools/delegated-agents/delegated-agent-tools.test.ts` | Modify | The constructor's new input; the cases of AC-001, AC-002, AC-004, AC-005, AC-007 on real failure records in a temporary folder |
| `autobyteus-server-ts/docs/modules/agent_tools.md` ("Delegated run tools") | Modify | What `reason` means |
| `GLOSSARY.md` ("Failed turn") | Modify | One clause: `get_agent_status` gives its message as the `reason` of a stopped or failed agent |
| Every other file of the area | Keep | — |

Description text:

> Read the status (running, idle, error or stopped) of a local agent or team you delegated, including each team member. A reason says that its last turn failed, and why; one that stopped normally has none. Starts nothing.

## Legacy Removal Policy, Removal Plan, Backward-Compatibility Rejection Log

- Obsolete paths: none. Dead code in the touched files: none found.
- Compatibility mechanisms kept: `None`. Candidates considered: none (`N/A`).

## Concrete Example

```ts
const failure = status === "error" || status === "stopped" ? openTurnFailureOf(folder) : null;
return { ...agent, status, ...(failure ? { reason: failure.message } : {}) };
```

Avoided: reading `details.lastTurnFailed` for live teams but the folder for others (two ways to one fact).

## Change Sequence

Commit 95cb61d151 built SR-002. Replace its contract cleanly: remove `stopped: true`, the `failure` object and the team rule from the class, the tests, the description and the documents; add `reason`.

## Key Tradeoffs

A read of a stopped run now also reads its members' last records: about a millisecond (INV-04), and only when an agent asks.

## Risks

A manager that reads only the team's own line sees `stopped` without the members' reasons. They are in the same answer, and the description names the field; FU-002 adds it to the manager's instructions.

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001 stopped by a person, by idling, by a restart | Pass | All are "not live"; the stored folder needs no live run |
| UC-002 stopped team | Pass | Members come from the stored tree as today; their folders from the same tree |
| UC-003 live, also restored after a restart | Pass | The live `error` and the reason come from the same record |
| UC-004 live team, resting member | Pass | The member's reason comes from its folder, although the team is live |
| UC-005 worked again, then stopped | Pass | The reader answers null (73 of 73) |
| UC-006 refusals | Pass | `ownRun` runs before any folder is read |
| Live error that was no failed turn (INV-09) | Pass | `error` without a reason, as today |
| Manager's rule before waking a stopped team (INV-06) | Pass | The status stays `stopped` |
| Dependencies, change inventory | Pass | Each edge serves DS-001 |

## Guidance For Implementation

- Reproduction to start from: `evidence/stopped-failure-status.repro.test.ts`. Copy it into `tests/unit/agent-tools/delegated-agents/`; red on the base; it now expects the SR-003 answer. It passes the folders as a function; adapt it to the constructor input above (an object with `listRootAgentMemoryDirs`) and fold it into the existing test file.
- For the built-server proof (AC-001 to AC-004, AC-006), the notes' "Verification Material That Exists" names two suites that together hold every part: a scripted usage limit, a server restart, and a manager that calls the tool.
- `prepare:source` leaves `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` untracked in this worktree: do not commit them.
