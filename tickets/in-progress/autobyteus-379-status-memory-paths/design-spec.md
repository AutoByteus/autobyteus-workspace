# Design Spec: memory paths in get_agent_status (autobyteus-379)

## Solution And Approval Basis

- Current solution revision: `SR-002`; the design is unchanged from `SR-001`. Requirements approved by the Solution Designer within the direction; the user is informed (`requirements-doc.md`, Document Status).
- User approval of the design: `Not required`. Design status: `Ready`.
- Evidence: `investigation-notes.md`. Authorities read: `design-principles.md`, project `DESIGN.md`. No conflicts.

Paths are under `autobyteus-server-ts/`.

## Task Size And Architectural Risk

- Task size: `Small`. Four source files, all existing.
- Architectural risk: `Low`. Three optional fields on one opt-in tool, read by existing owners. No stored data, access rule, start or stop behavior changes.
- Escalation trigger: the change needs a new module dependency, wider access, or a change to another tool.

## Change Scope

- In scope: UC-001 to UC-004 and UC-006; UC-005 preserved.
- Left alone: `delegate_task`, the run resolver, `listRootAgentMemoryDirs` and its other three users, `AgentSemanticMemory`, `episodicCatalogOfRun`, `build-studio-server.ts`, the Work Journal line for this tool.
- Project rule files: not changed. Follow-ups: none.

## Task Design Health Assessment

- Posture: Feature. Design issue found: No. Refactor needed: No. Root cause classification: `No Design Issue Found`. The location service already says where an agent's memory is, and the status service already adds details per agent.
- Triggers: *Data contract*: the fields are in the requirements doc, checked against a real node's data. *Several kinds*: single agent and Team member, live and stopped, each traced below.

## Data Contract; Persisted Data

Contract: `requirements-doc.md`, "The Result". Reader of each field: the delegating agent. Persisted data: `Not Affected`.

## Spines

| ID | Scope | Use Cases | Chain | Governing Owner |
| --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 to UC-006 | Tool call -> `DelegatedRunResolver.ownRun` (refusals) -> `DelegatedAgentStatus.read` -> each agent's definition and folder -> `AgentMemoryLocationService.memoryPathsOf` -> the answer | `DelegatedAgentStatus` |

## Ownership

| Owner | Now | After |
| --- | --- | --- |
| `AgentMemoryLocationService` | Where an agent's run folder is | Also: where its three memory places are and whether each is there (`memoryPathsOf`), and a Team's member locations (`listTeamMemberLocations`) |
| `DelegatedAgentStatus` | The answer's fields | Also: names the three fields and leaves a null one out. Takes an agent's folder from one source for both `reason` and the paths |
| `MemoryHomes`, `episodicCatalogOfRun`, `WORK_JOURNAL_DIR_NAME` | The home of a run; the catalog; the journal folder's name | Unchanged, used |

Overlap check, one pass: no path rule is written again. Each comes from the owner above.

## Interfaces

```ts
// src/agent-memory/domain/agent-memory-location.ts
/** An agent's memory places for one of its runs; null where nothing is there. */
export type AgentMemoryPaths = Readonly<{
  episodicCatalog: string | null; semanticMemoryFolder: string | null; workJournalFolder: string | null;
}>;

// src/agent-memory/services/agent-memory-location-service.ts
/** The members of a Team run, former ones included, in one read of its stored tree. */
listTeamMemberLocations(teamRunId: string): Promise<readonly TeamMemberAgentMemoryLocation[]>;
/** Creates nothing. A place that can't be checked is null and logged. */
memoryPathsOf(run: Readonly<{ agentDefinitionId: string; memoryDir: string }>): Promise<AgentMemoryPaths>;
```

- `listTeamMemberLocations`: the existing private `listTeamRunAgents` mapped with `toMemoryLocation`.
- `memoryPathsOf`: the service keeps `memoryHomesOf(memoryDir)` from its constructor and uses it for all three.
  - catalog: `episodicCatalogOfRun(run, homes)`
  - semantic: `homes.ofPath(run.memoryDir)?.agentSemanticDir(run.agentDefinitionId)`, when it is a folder
  - journal: `path.join(run.memoryDir, WORK_JOURNAL_DIR_NAME)`, when it is a folder
  - Not there (`ENOENT`): null, silently. Any other failure: null, with a warning `AGENT_MEMORY_PATH_NOT_TOLD { definitionId, place, reason }`. One failing place never hides the others or the status.

`DelegatedAgentStatus.read`:

| Target | Definition ID and folder from |
| --- | --- |
| Single agent, live | The live run's `config` (a null `memoryDir` gives no paths) |
| Single agent, stopped | `saved.metadataConfig`, already read |
| Team, live or stopped | `listTeamMemberLocations(teamRunId)`, matched by agent run ID: `configuredPlacement.agentDefinitionId`, `memoryDir` |

This replaces its use of `listRootAgentMemoryDirs`. `openTurnFailureOf` is still called only for a stopped or failed agent, with the same folder. An agent without a location, or whose `configuredPlacement` is null (the type allows it), keeps its status and `reason` and gets no paths.

Field order per agent: `name`, `target_agent_run_id`, `status`, `reason`, `waiting_for_user`, then the three paths.

## Dependencies

| From | To | Allowed |
| --- | --- | --- |
| `delegated-agent-status.ts` | `agent-memory` (exists) | Yes |
| `agent-memory-location-service.ts` | `run-episodic-catalog.ts`, `work-journal-store.ts` (constant), `memory-homes.ts` | Yes: both module edges exist |
| `agent-collaboration` | `agent-episodic-catalog`, `agent-work-journal` | No new edge: the location service gives the paths |

## File Mapping

| Path | Change | What |
| --- | --- | --- |
| `src/agent-memory/domain/agent-memory-location.ts` | Modify | `AgentMemoryPaths` |
| `src/agent-memory/services/agent-memory-location-service.ts` | Modify | The two methods |
| `src/agent-collaboration/execution/task/delegated-agent-status.ts` | Modify | One source for folder and definition; the three fields |
| `src/agent-tools/delegated-agents/agent-status-contract.ts` | Modify | The added description text, word for word |
| `src/compositions/build-studio-server.ts` | Keep | The service passed today has the new methods |
| `docs/modules/agent_tools.md` ("Delegated run tools") | Modify | The fields, and when one is left out |
| `docs/modules/run_events.md` ("What a delegator reads") | Modify | The folder lookup now happens for every agent; the trace read still only for a stopped or failed one |

Removal plan: nothing becomes unused; `listRootAgentMemoryDirs` keeps three users.

## Tests

| AC | Test |
| --- | --- |
| AC-001, AC-003, AC-007 | `delegated-agent-tools.test.ts`, native and MCP: paths for an idle agent and each member; a null left out; `reason` and `waiting_for_user` beside them. Replace the "idle one is not looked up" assertion: what must hold is that no old reason is shown |
| AC-003, AC-004 | `memoryPathsOf` on a temporary data folder: all present, each missing, an unreadable one logged, an application's home while the node's home has the same agent; nothing is created |
| AC-001, AC-002, AC-007 | The gated built-server suite (`delegated-agent-failure-reason-built-server.e2e.test.ts`): add the paths to its expected answers; live, stopped and after a restart; each path opens |
| AC-005 | The existing refusal cases |
| AC-006 | The description of the native tool and of the MCP adapter |

## Design Walk

| Walk | Result |
| --- | --- |
| UC-001, UC-003, single agent | Pass: both sources hold the definition ID and the folder |
| UC-002, UC-003, Team | Pass: one tree read gives every member. A Team is stored before it is admitted, so a live one is found too |
| UC-004, first turn | Pass: no journal folder yet, the field is left out |
| UC-005 | Pass: `ownRun` refuses before any lookup |
| UC-006 | Pass: `ofPath` of the run's folder gives the application's home |
| Dependencies and inventory | Pass |

## Guidance For Implementation

- The field names and the description text are fixed. A change to them comes back to the Solution Designer.
- Tests create their own memory. Never copy real journals or memory into tests or evidence.
- Implementation makes no release. Delivery publishes one beta after the merge (REQ-006).
