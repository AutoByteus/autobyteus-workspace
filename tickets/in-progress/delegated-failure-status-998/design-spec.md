# Design Spec — autobyteus-998

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by the Solution Designer within the direction, user informed (2026-12-29)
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
- Architectural risk: `Low`. An existing reader gets one more consumer. The answer grows by two optional fields; its readers are agents and a journal line that prints it as it is (INV-08). No stored data, lifecycle, security or ownership change.
- Escalation trigger: a need to write or cache anything, to change `openTurnFailureOf` or `delegatedRunStatusOf`, or to change what the app receives.

## Architecture Investigation Evidence

INV-01 to INV-11 in `investigation-notes.md`; each decision below cites its row.

## Intended Change

`DelegatedAgentStatus` asks the owner of open failures about every agent that is in error or not live, and puts the answer beside the status.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-004; the class, its construction, the tool's description, `agent_tools.md`, one clause in `GLOSSARY.md`, tests.
- Derived consumers: `N/A` (no stored or shared structure changes).
- Deliberately left alone: `turn-failure-records.ts`, `delegatedRunStatusOf` and its other callers (they ask about liveness), `runOwnActivity`, `list_running_agents` (live runs only), the app, and the project rule files `DESIGN.md`, `TESTING.md`, `RELEASE.md`.
- Follow-ups: FU-001, FU-002.

## Terminology

"Failed turn" and "open failure" as in `GLOSSARY.md`. No new word.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | tool -> `read` -> not live -> `stopped` | tool -> `read` -> not live -> folder -> open failure -> `error`, stopped, failure | DS-001 |
| UC-002 | Changed | the same per member of the stored tree | the same per member; then the team's status | DS-001 |
| UC-003 | Changed | live `error`, no reason | live `error` -> folder -> open failure -> failure added | DS-001 |
| UC-004 | Changed | a live team's resting member -> `stopped` | as UC-001 for that member; the team `error` | DS-001 |
| UC-005 | Passing through | — | the reader answers null, so the status stays as it is | DS-001 |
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

The answer of `get_agent_status`. The same three fields appear on an agent's answer and on each member; a team's own level has `status` and `stopped` only, because the reasons belong to its members.

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `status` | `running`, `idle`, `error` or `stopped`. Now also `error` for one that is not live and whose failure is open | `DelegatedAgentStatus` | The delegating agent |
| `stopped` (only `true`, only beside `error`) | It is not live; a message would start it | same | The delegating agent, which must ask before it wakes a stopped team (INV-06) |
| `failure.message` | The runtime's own message, unchanged | same, from the failure record | The delegating agent: why, and usually when to retry |
| `failure.failed_at` | When the turn failed, ISO 8601 UTC | same | The delegating agent |
| `failure.error_kind` (only `"usage_limit"`, left out otherwise) | The runtime classified it as a usage limit; the record's own name and value | same | The delegating agent |

- Not included: the error code, runtime and model. The runtime and model have their own tool (`get_agent_runtime_model`); nobody would read the code.
- Invariant: `stopped: true` appears only with `error`; plain `stopped` already says it. An `error` without a `failure` is a live error that was no failed turn (INV-09).

The reported case:

```json
{
  "target_team_run_id": "crew_…", "name": "crew", "status": "error", "stopped": true,
  "members": [
    { "name": "lead", "target_agent_run_id": "lead_…", "status": "stopped" },
    { "name": "reviewer", "target_agent_run_id": "reviewer_…", "status": "error", "stopped": true,
      "failure": {
        "error_kind": "usage_limit",
        "message": "You've hit your usage limit. Visit https://chatgpt.com/settings/usage to purchase more credits or try again at Jan 4th, 2027 4:44 AM.",
        "failed_at": "2026-12-28T19:37:00.000Z" } }
  ]
}
```

An agent that failed and is still live: `{ "target_agent_run_id": "…", "name": "worker", "status": "error", "failure": { "message": "Codex app server process closed unexpectedly (0).", "failed_at": "…" } }`

### Data Contract Validation

| UC ID | Step | Reads | Served? |
| --- | --- | --- | --- |
| UC-001 | Failed? Why? Must I ask before waking it? | `status`, `failure`, `stopped` | Yes |
| UC-002 | Which members, and is the team stopped? | the team's `status` and `stopped`, each member | Yes |
| UC-003 | Live failure | `status`, `failure`; no `stopped` | Yes |
| UC-004 | Team live, member not | no `stopped` on the team, `stopped` on the member | Yes |
| UC-005, UC-006 | Nothing to report | `status` only | Yes |

- Checks: stored data (INV-04) and the reproduction (INV-05).
- Contract changes the validation caused: `stopped` was added after INV-06; a retry time was dropped after INV-04.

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

`read` checks ownership and reads the live activity as today. It gives each agent its liveness status with `delegatedRunStatusOf`. If any of them is `error` or `stopped`, it asks once for the run's folders and reads the open failure of those agents. An agent with one reads `error` and carries it; `stopped: true` is added when its liveness status was `stopped`. The team keeps its liveness status, except that `idle` or `stopped` becomes `error` when a member reads `error`.

## Ownership Map

```text
DelegatedAgentStatus (agent-collaboration/execution/task/delegated-agent-status.ts; existing, modified)
- Decides: Now: the shape of the status answer. After: also that an open failure reads error, and when `stopped` is said.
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
| 1 | An open failure turns a not-live agent into Error, and an idle or stopped team into Error | `runStatusDisplay.ts:9`, `workspaceTeamAggregateStatus.ts:38` (web); `DelegatedAgentStatus` (planned) | Separate owners | The web maps the app's status words for display. The tool has its own words (`running`, `stopped`) and adds `stopped: true`. The shared fact, whether a failure is open, has one owner. A change of the tool's words touches only the tool; a new dot in the app touches only the app | Nothing |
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
| `autobyteus-server-ts/docs/modules/agent_tools.md` ("Delegated run tools") | Modify | What `error`, `failure` and `stopped` mean |
| `GLOSSARY.md` ("Failed turn") | Modify | One clause: `get_agent_status` reports it as `error` with its reason |
| Every other file of the area | Keep | — |

Description text:

> Read the status (running, idle, error or stopped) of a local agent or team you delegated, including each team member. error: its last turn failed and it has not worked since; failure says why and when. stopped: true beside error: it is also stopped, so a message would start it again. Starts nothing.

## Legacy Removal Policy, Removal Plan, Backward-Compatibility Rejection Log

- Obsolete paths: none. Dead code in the touched files: none found.
- Compatibility mechanisms kept: `None`. Candidates considered: none (`N/A`).

## Concrete Example

```ts
const failure = liveness === "error" || liveness === "stopped" ? openTurnFailureOf(folder) : null;
return {
  ...agent,
  status: failure ? "error" : liveness,
  ...(failure && liveness === "stopped" ? { stopped: true } : {}),
  ...(failure ? { failure: {
    ...(failure.errorKind ? { error_kind: failure.errorKind } : {}),
    message: failure.message, failed_at: new Date(failure.ts * 1000).toISOString(),
  } } : {}),
};
```

Avoided: returning `error` alone (the manager would no longer see that a message starts the team), and reading `details.lastTurnFailed` for live teams but the folder for others (two ways to one fact).

## Change Sequence

The reproduction as a red test; the class and its construction; the description; the documents.

## Key Tradeoffs

A read of a stopped run now also reads its members' last records: about a millisecond (INV-04), and only when an agent asks.

## Risks

An installed manager agent sees the two new fields before its instructions name them. The description explains them; FU-002 updates the instructions.

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001 stopped by a person, by idling, by a restart | Pass | All are "not live"; the stored folder needs no live run |
| UC-002 stopped team | Pass | Members come from the stored tree as today; their folders from the same tree |
| UC-003 live, also restored after a restart | Pass | The live `error` and the reason come from the same record |
| UC-004 live team, resting member | Fixed | The first draft kept the live team's `idle`; the team rule now covers it |
| UC-005 worked again, then stopped | Pass | The reader answers null (73 of 73) |
| UC-006 refusals | Pass | `ownRun` runs before any folder is read |
| Live error that was no failed turn (INV-09) | Pass | `error` without `failure`, as today |
| Manager's rule before waking a stopped team (INV-06) | Fixed | `stopped: true` added |
| Dependencies, change inventory | Pass | Each edge serves DS-001 |

## Guidance For Implementation

- Reproduction to start from: `evidence/stopped-failure-status.repro.test.ts`. Copy it into `tests/unit/agent-tools/delegated-agents/`; red on the base. It passes the folders as a function; adapt it to the constructor input above (an object with `listRootAgentMemoryDirs`) and fold it into the existing test file.
- For the built-server proof (AC-001 to AC-004, AC-006), the notes' "Verification Material That Exists" names two suites that together hold every part: a scripted usage limit, a server restart, and a manager that calls the tool.
- `prepare:source` leaves `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` untracked in this worktree: do not commit them.
