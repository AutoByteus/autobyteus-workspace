# Design Spec: application memory in the application's folder

Paths are under `autobyteus-server-ts/src/` unless they say otherwise.

## Solution And Approval Basis

- Current solution revision ID: `SR-003`
- Approved requirements baseline: `requirements-doc.md` at SR-002, approved by the Solution Designer within the direction, user informed (result message of this round)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read (2026-12-27): `references/design-principles.md`, `DESIGN.md`, `autobyteus-server-ts/docs/design/data_migration_guideline.md`
- Conflicts between project and general principles: none

## Current-State Read

`<data>/memory/` holds all memory of the node in one structure: `agents/`, `agent_teams/`, `agent_orgs/` (run folders with their journals), `semantic/`, `semantic-global/`, `episodic/`. `AgentMemoryLayout` composes every path, almost always from a run ID. An application's own folder is `applications/<folder>/`, recorded in record A (`ApplicationFolderStore`), but its runs and its agents' memory are in the node's folder. Every run is told the node's global memory, and `search_memory` searches everything.

What helps: callers ask for a run's path by its ID, so an application's run can lie elsewhere without the callers knowing. What does not: about eleven places read the run root folders themselves, and one record stores its own absolute path.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: about 40 source files in 10 areas (memory layout, run creation, prompt, search, catalogs, run history, sync, phone access, startup, migrations), one small Web text, docs.
- Architectural risk: `High`
- Risk rationale: it moves users' stored runs (a one-way migration), and it changes where every run is looked up.
- Escalation trigger: a run path that is composed without a run ID; a stored absolute run path other than `run_metadata.json.memoryDir`; a migration that needs to read a run's conversation.

## Architecture Investigation Evidence

| Source / Probe | Reference | Observation | Decision Supported | Uncertainty |
| --- | --- | --- | --- | --- |
| Prototype and its probe | `prototype/memory-homes-prototype.patch`; Investigation, Probe Findings | Moved runs are admitted, found, read, listed and deleted when the layout looks up the run's home | D-1, D-2 | None |
| Scoped text search | Same | A scope applied after the candidate limit loses the application's match | D-5 | None |
| `memoryDir` from the run's own folder | Same; 1,082 nearby tests pass | Moving a run needs no rewrite | D-3 | None |
| Late index rebuild | `app-data-migrations/migrations/team-run-history-index-v2/existing-team-row-repair.ts:82` | Drops rows of runs outside `memory/` | D-7 | None |
| Data disk | `config/app-config.ts:310` | Same disk: rename | D-7 | None |

## Intended Change

Memory gets **homes**. The platform has one, each application has one in its own folder, all with the same structure. A new run is placed in one home for life. What it is told, what it searches and which catalog lists it follow from its home. The user's pages still show all homes together.

Decisions:

- **D-1 One lookup.** `MemoryHomes` knows the homes and which run lies in which. `AgentMemoryLayout` asks it, so all callers that use a run ID stay as they are.
- **D-2 Found on disk, not stored.** Which home a run is in is read from the folders (one listing of the application homes at first use, then kept in memory). No new record to keep in step.
- **D-3 A run's `memoryDir` is the folder it is in.** `AgentRunMetadataStore` stops using the stored value. The field stays in the file: October 2026 migrations that may still have to run refuse a file without it.
- **D-4 One rule for a new run:** the application that started it; else the application that owns its definition; else the platform. `MemoryHomeRule` owns it.
- **D-5 Search is scoped inside the query,** before the candidate limits.
- **D-6 The folder name of a definition stays as it is** (encoded ID or its short form), so the move is a rename.
- **D-7 One migration, one capability.** `application_memory` is held back until the migration has succeeded. Until then the rule answers "platform" for everything and the node works exactly as before the update. This keeps every earlier migration of run folders correct: none of them can meet a new run in an application's home, so none needs a follow-up.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-005, UC-007, UC-012; the areas in the file mapping.
- Derived consumers of the changed structure (Principle 14):

| Consumer | Decision |
| --- | --- |
| Run history, readiness, resume, delete, projections, artifacts, file changes, journals | Follow through the layout (by run ID) |
| Places that list run roots | Read every home (`runRootDirPaths`) |
| Text and meaning index | One index; application run keys start with `applications/<folder>/`; scoped at query time |
| Semantic search | One meaning collection per home |
| Episodic catalogs | One set of files per home; the Memory page's reads are the union |
| Memory Sync | Reads every home; kind and relative path unchanged |
| Phone file access | `applications/<folder>/memory` is open |
| Run history index files (`run_history_index.json`, …), Memory Sync state, imports | Stay in the platform's folder: they are the node's lists, not an agent's memory |

- Deliberately left alone: the definition folder names; the run history index; Orgs started by applications; sandbox access; Remove.
- Follow-ups: FU-001

## Terminology

- **Memory home:** a folder that holds memory in the one structure. The **platform's home** is `<data>/memory/`; an **application's home** is `<data>/applications/<folder>/memory/`.
- **Run key:** the search index's name of a run folder: its path inside its home, with `applications/<folder>/` in front for an application's.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | App start → `AgentRunService` or `TeamRunService` → creator → layout → `memory/agents/<id>` → backend → `prepareForRun(definition)` → prompt | The creator first places the run (rule → `MemoryHomes.placeRun`), then asks the layout; the backend prepares the home's folders | DS-001, DS-002 |
| UC-002 | Changed | Agents page → the same creators, no binding | Same; the rule finds the owner in the definition ID | DS-001 |
| UC-003 | Changed | App start with a shared definition | Same; the rule takes the binding first | DS-001 |
| UC-004, UC-005 | Changed | Tool → `executeSearchMemoryTool(args, runId)` → whole node | Tool passes the run's folder; its home is the scope | DS-003 |
| UC-006 | Passing through | GraphQL → catalogs, explorers, history → layout | Same; listings read every home; search without a scope | DS-004 |
| UC-007 | New | - | Startup → runner → migration → capability | DS-005 |
| UC-008 | Passing through | Remove keeps folder and row | Same | - |
| UC-009 | Passing through | Scanner walks `memory/agents`, `memory/agent_teams` | Walks those of every home | DS-004 |
| UC-010 | Passing through | `isContent` | Adds the third segment `memory` | DS-004 |
| UC-011 | Passing through | As UC-001 | The rule answers the platform; same paths, same text | DS-001, DS-002 |
| UC-012 | Changed | The standalone host uses the same creators, startup and stores on its own data folder | As UC-001 and UC-007 there | DS-001, DS-005 |

## Relevant Supplemental Task Artifacts

| Path | Purpose | Status |
| --- | --- | --- |
| `prototype/memory-homes-prototype.patch` | Evidence, and a start for the implementation; not reviewed code | Evidence only |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement`
- Current design issue found: `Yes`
- Structural triggers:
  - *One fact in two places:* `run_metadata.json.memoryDir` repeats where the file is. Response: the folder is the fact (D-3).
  - *A boundary that callers bypass:* the layout's root getters let callers join run paths themselves (`run-folder-discovery.ts:283`, `agent-run-history-identity.ts:48`, `run-own-agents-reader.ts:239`, `top-level-run-rule.ts:21`, `memory-file-store.ts:43`). Response: the getters go; a listing getter and the by-ID getters remain.
  - *Two jobs in one class:* `AgentMemoryLayout` composes run paths and semantic and episodic paths. The second group depends on a home, not on a run. Response: it moves to `MemoryHome`.
- Deliberate deviation: D-3 keeps writing a field that current code does not read. Reason: released migrations that are still waiting on some node read it. The type's comment says so.
- Root cause classification: `Missing Invariant` (nothing says which owner a memory belongs to)
- Refactor needed now: `Yes`, the three responses above
- Deferrals: none

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Location: this section
- Shown to the user: in the result message of this round (folder layout and the prompt text); no answer needed

| Record | Stored Where | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Run folder | `<home>/agents/<runId>/`, `<home>/agent_teams/<runId>/`, `<home>/agent_orgs/<runId>/` | its place | The run belongs to this home | The run's creator; the migration | `MemoryHomes` |
| `run_metadata.json` | The run folder | `memoryDir` | Kept for released migrations; not read by current code | `AgentRunMetadataStore` | Frozen migration code only |
| Semantic memory | `<home>/semantic/<definition folder name>/` | - | The agent's knowledge in this home | The agent | The agent, search, Memory page |
| Global semantic memory | `<home>/semantic-global/` | - | Knowledge of every agent of this home | Its agents | Its agents, search; Memory page for the platform's |
| Episodic catalogs | `<home>/episodic/<definition folder name>/catalog.md`, `<home>/episodic/index.md` | - | The runs in this home | `EpisodicCatalog` | Agents |
| Search index | `<data>/memory-search/memory-search.sqlite` | `run_key` | `agents/<id>…` or `applications/<folder>/agents/<id>…` | Index pipeline | Search |
| Record A | `applications/_global/db/orchestration.sqlite` | `application_id`, `folder_name` | Unchanged; now also written for a removed application whose memory moves | `ApplicationFolderStore`, migration | `MemoryHomeRule` |

- Identities: a run ID is in exactly one home. An application has at most one home. A definition can have a semantic folder in several homes (a platform agent that applications also start).
- Invariants: a run's home never changes after creation, except by the migration. An application's run is never placed in the platform's home while `application_memory` is ready. No home is ever deleted.

Examples:

```text
<data>/memory/                                     the platform's home
  agents/…  agent_teams/…  agent_orgs/…  semantic/…  semantic-global/  episodic/…
<data>/applications/lead-radar/memory/             an application's home
  agents/lead_researcher_1a2b/run_metadata.json, work_journal/, …
  agent_teams/lead_team_3c4d/team_run_execution_tree.json, …
  semantic/team-local-agent%3Abundle-team__…%3Alead-researcher/lessons.md
  semantic/writer/notes.md                         a platform agent the application started
  semantic-global/
  episodic/index.md, episodic/<definition folder name>/catalog.md
```

- Before an application's first run it has no `memory/`; it is not listed as a home until that folder exists.
- While the migration has not succeeded: no new run is placed under `applications/*/memory/`.

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Place the run; prepare folders; first turn; catalog | Record A | Run folder, semantic folders, journal, catalog, index in the application's home | Yes |
| UC-001, folder cannot be created | Prepare | - | Logged, null; the prompt leaves that section out | Yes |
| UC-002 | Owner from the definition ID | Record A | As UC-001 | Yes |
| UC-003 | Owner from the binding | Record A | `semantic/<platform definition>` in the application's home | Yes: a folder name needs no owner in it |
| UC-004, UC-005 | Scope from the asking run's folder | Index by key prefix; the home's semantic folders | - | Yes |
| UC-006 | Lists and opens | Every home | - | Yes |
| UC-006, restart | Where is run X? | Folder listing of the homes | - | Yes, no stored fact needed |
| UC-007 | See the migration | Run records, folder names, record A | Renames; record A | Yes |
| UC-008 | Added again | Record A finds the same folder | - | Yes |
| UC-009 | Scan | `<home>/agents/<id>/…` gives `agents/<id>/…` | - | Yes: same kind and relative path as before the move |

- Checks run: prototype on made-up data; names and counts on a real installation (Investigation, Persisted Data).
- Changes the validation caused: `memoryDir` is no longer read (found by the moved run whose record named the old folder); the capability (found by walking a late index rebuild).

## Persisted Data / State Transition Decision

- Subject: application runs, and semantic and episodic folders of application agents, in `<data>/memory/`. On the inspected installation: 4 of 1,848 run folders and 2 definition folders.
- Decision: `Migration Required`
- Rationale: without it an application's agents would start with an empty memory, and the platform's agents would still find the old one. The user asks to move it. The cost is one small file read per run folder, once, and one rename per moved item.
- Not migrated: `memoryDir` in records (D-3), the search index and the embeddings (rebuilt for moved runs by the existing index pass), the platform's `episodic/index.md` (rewritten by the start pass).

### Migration Plan

- ID: `20261227_application_memory_folders`, appended last. If a later entry is released first, use a date not before it.
- Owner: `app-data-migrations/migrations/application-memory-folders/`
- `requiredOnStartup: true`, `STARTUP_ONLY`, `holdsBackCapabilities: ["application_memory"]`
- Prerequisites: `20261204_application_short_folders`, and every earlier migration that reads or writes run folders. They are the `run-folders` class of a predecessors file that classifies every earlier migration (`run-folders` or `none`), as `message-sender-marks-predecessors.ts` does. A test fails when an earlier ID is missing there.
- Completion: the ledger record. Safe to run again at any point: it looks only at what is still in the platform's home.
- Backup: none; a rename changes no file. Rollback to an older version is not possible for moved runs (they stay on disk, the older version does not see them); the release notes say so.
- Two versions on one data folder at once: not supported today, unchanged.

| Step | Source | Target | Validation | Failure |
| --- | --- | --- | --- | --- |
| 1 | Each folder in `memory/agents`: `run_metadata.json` | Application = `applicationExecutionContext.applicationId`, else the owner in `agentDefinitionId`, else platform (stays) | JSON object with a string ID | No record: stays, not counted. Unreadable: stays, warning |
| 2 | Each folder in `memory/agent_teams`: `team_run_execution_tree.json` | Application = `applicationBinding.applicationId`, else the owner in `rootTeam.teamDefinitionId`, else platform | Same | Same |
| 3 | The application's folder | Record A's name; without a row, a row is added by the released naming rule | - | A database error fails the attempt |
| 4 | The run folder | Renamed to `applications/<folder>/memory/<family>/<id>` | The target exists, the source is gone | Target already there: stays, warning. Rename error: the item is `FAILED`, the others continue |
| 5 | Each folder in `memory/semantic` and `memory/episodic`, after the runs | Owner: from the decoded name; a shortened name: the definition ID of a record from steps 1 and 2 (Team members included) whose folder name is equal; else the one application in record A whose definition IDs can start like the name | Exactly one owner | Starts like an application's definition but no single owner: stays, warning. Not an application's: stays, not counted |
| 6 | The definition folder | Renamed to `<home>/{semantic,episodic}/<same name>` | As step 4 | See below |

- Step 6, target already there (only after an attempt that failed in between): semantic files move in one by one; a file whose name is taken moves beside it as `<name>-2.<ext>` (the first free number). The old `episodic` folder is removed when it holds only `catalog.md`: the start pass writes it again from the runs.
- Orgs: `memory/agent_orgs` is not touched. An Org's unit run moves by the same rule as any Agent or Team run; the Org finds it by ID.
- Status: `FAILED` with any failed item (the next start retries, the capability stays off, the node and applications work as before); `SUCCEEDED_WITH_WARNINGS` with any that stayed; else `SUCCEEDED`.
- After it: the port `memoryHomesChanged(memoryDir)` clears the process's lookup, beside `liveRunHistoryCatalogs`.
- Sealed code: record A's access (`application-folder-records.ts`), the naming rule and the ID parsers that this and `20261204` need move to `app-data-migrations/frozen/application-folders/`, without a change in behavior. The definition folder name rule is copied there.

**Checklist of the guideline, section 2:**

1. *Need:* yes, see the rationale; a tolerant reader would mix the memories for good.
2. *Availability:* nothing is held back but the new place. With all history unreadable the node starts, and applications run.
3. *Source and target:* shape inventory in the notes, F-1 to F-10; each has a fixture. The target is admitted by the readiness index, as before.
4. *Disposition:* moved, already moved (not seen again), platform (stays), unreadable or unassigned (stays, warning), failed (retry). The status says how the attempt went; a run is admitted by its own files.
5. *Commit and retry:* the rename is atomic. No marker, hash or journal.
6. *Current-only boundary:* current code never asks whether a run "should" have moved; it finds it where it is.
7. *Cost:* one JSON read per Agent and Team run folder, no conversation file is opened, no copy. Later starts: one listing of the application homes.
8. *References:* delegation links, Task entries, history rows and an Org's units name runs by ID. Attachments are relative to the run folder.
9. *Evidence:* the tests in Guidance; not verified by us: a real installation's move.
10. *Lessons:* rename instead of copy (`team-agent-memory-layout`), appended last (CR-461-048), every predecessor classified (CR-461-074), no lockout (API-REV-002). Independent review: architecture and code review.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Cases | Start | End | Governing Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001 to UC-003, UC-011, UC-012 | A start of an agent or team | The run folder in its home | `AgentRunProvisioningService`, `AgentTeamRunManager` | Where a run lives |
| DS-002 | Primary End-to-End | Same | The backend prepares the run | The prompt names the home's folders | Each runtime's bootstrapper | What a run is told |
| DS-003 | Primary End-to-End | UC-004, UC-005 | `search_memory` | Results of one home | `MemorySearch` | What a run can find |
| DS-004 | Primary End-to-End | UC-006, UC-009, UC-010 | A page, a sync scan, a phone | All homes together | `MemoryHomes` | What the owner sees |
| DS-005 | Primary End-to-End | UC-007, UC-012 | Startup | Capability on | The migration runner | Existing memory |
| DS-006 | Return-Event, at DS-001's end | UC-001 | A journal changes | The home's catalog | `EpisodicCatalog` | The run's episode |

## Primary Execution Spine(s)

```text
DS-001  start(definition, binding?) → creator → MemoryHomeRule.placeNewRun(kind, runId, {applicationId, definitionId})
          → layout.get…DirPath(runId) → run record written
DS-002  bootstrapper → AgentSemanticMemory.prepareForRun({agentDefinitionId, memoryDir}) → composer → prompt
DS-003  tool → MemorySearch.search…(query, {asker}) → home of the asker's folder → scoped candidates → results
DS-004  page / sync / phone → listing in every home → by-ID paths
DS-005  runPending → migration → capabilityReadiness → configureApplicationMemoryCapability
```

## Return Or Event Spine(s)

DS-006: `WorkJournalService.onJournalChanged → EpisodicCatalog → RunFolderDiscovery.rootOf → the run's home → its catalog.md and index.md`.

## Bounded Local / Internal Spines

None.

## Spine Narratives (Mandatory)

| Spine | Narrative | Subjects | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | The creator has the run ID. It has the run placed, then uses the path as today | Run, home, application | The creators | Record A |
| DS-002 | The home comes from the run's own folder, so a Team member and a resumed run need nothing extra | Run, home, semantic folders | Bootstrappers | Logging a folder that cannot be made |
| DS-003 | The asker's folder gives the home. Text: the scope is in the SQL. Meaning: a filter before the cut. Semantic: only the home's folders, in the home's collection | Query, home, index | `MemorySearch` | Secret masking, coverage |
| DS-004 | Listings loop over the homes; everything after that is by run ID | Homes, runs | `MemoryHomes` | - |
| DS-005 | As in the Migration Plan | Runs, definition folders, record A | Runner, migration | Ledger |
| DS-006 | The catalog keeps its entries per home | Episode, home | `EpisodicCatalog` | Debounce |

## Ownership Map

```text
MemoryHomes (agent-memory/store/memory-homes.ts; planned)
- Decides: which homes exist; which home a run or path is in
- Holds or writes: in memory, application run → home; no file
- Creates: MemoryHome values
- Starts: nothing
- Publishes to: none
- Used by: AgentMemoryLayout, MemoryHomeRule, listings, search, catalogs (DS-001 to DS-006)
- Does not own: which home a new run gets (MemoryHomeRule); what is inside a run folder (AgentMemoryLayout)

MemoryHome (same file; planned)
- Decides: the paths of one home: run roots, semantic, semantic-global, episodic, and a definition's folders
- Holds or writes: its folder and its run key prefix
- Creates, Starts, Publishes to: none
- Used by: AgentMemoryLayout, AgentSemanticMemory, EpisodicCatalogStore
- Does not own: creating folders

MemoryHomeRule (agent-memory/services/memory-home-rule.ts; planned)
- Decides: the home of a new run, and of a definition: application that started it, owner of the definition, platform;
  the platform for all while application_memory is off
- Holds or writes: application → folder, in memory (a name never changes); places the run in MemoryHomes
- Creates: a row in record A when the application has none, through ApplicationFolderStore.allocate
- Starts, Publishes to: none
- Used by: both creators (DS-001), AgentSemanticMemory.folderOf (UC-006)
- Does not own: folder names (record A); definition IDs' grammar (application-bundles, agent-team-definition)

AgentMemoryLayout (agent-memory/store/agent-memory-layout.ts; existing, modified)
- Decides: Now: all paths in the memory folder. After: a run's paths by its ID, in the home MemoryHomes answers
- Holds or writes, Creates, Starts, Publishes to: none
- Used by: run history, collaboration, creators, discovery
- Does not own: After: semantic and episodic paths (MemoryHome)

AgentSemanticMemory (agent-memory/services/agent-semantic-memory.ts; existing, modified)
- Decides: which semantic folders a run gets. Now: by definition. After: by the run's home
- Creates: the two folders for a run
- Holds, Starts, Publishes to: none
- Used by: five runtimes (DS-002), search (DS-003), Memory page, Agents page
- Does not own: the home rule

MemorySearch (memory-search/memory-search.ts; existing, modified)
- Decides: After: also the scope of a search: the asker's home, or everything without an asker
- Holds or writes: the index, as now
- Creates, Starts, Publishes to: as now
- Used by: the tool, GraphQL
- Does not own: which home a path is in

EpisodicCatalog (agent-episodic-catalog/services/episodic-catalog.ts; existing, modified)
- Holds or writes: Now: one set of catalogs. After: one per home
- Decides, Creates, Starts, Publishes to: as now
- Used by: compositions, Memory page
- Does not own: which home a run is in

AgentRunMetadataStore (run-history/store/agent-run-metadata-store.ts; existing, modified)
- Decides: Now: a run's `memoryDir` is the stored value. After: it is the run's own folder, on read and write
- Holds or writes: `run_metadata.json`, as now
- Creates, Starts, Publishes to: none
- Used by: run history, lifecycle, creators
- Does not own: where the folder is (AgentMemoryLayout)
```

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Risk On The Main Line |
| --- | --- | --- | --- | --- |
| `application-memory-capability.ts` | DS-001, DS-005 | `MemoryHomeRule` | Off until startup applies the runner's answer | A migration ID in run code |
| Owner of a definition ID | DS-001 | `MemoryHomeRule` | `applicationIdOfDefinition(id)` | ID grammar in memory code |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places | Found | Decision | Why |
| --- | --- | --- | --- | --- | --- |
| Application → folder | `folder_name`, `allocate` | `application-storage` | `ApplicationFolderStore` | Reuse | - |
| Where is a run | `getStandaloneRunDirPath`, `getTeamDirPath` | `agent-memory`, `run-history` | `AgentMemoryLayout` | Extend | - |
| Which application owns a definition | `parseCanonicalApplicationOwned`, `ownerApplicationId` | `application-bundles`, `agent-definition`, `agent-team-definition` | Parsers only; `agent-definition-service.ts:79` combines them for a yes or no | Create New, in `application-bundles/utils/`; line 79 uses it | The combination exists only as a boolean |
| Hold back until migrated | `holdsBackCapabilities` | `app-data-migrations`, `startup` | Capability readiness | Extend | - |
| Scope of a search | `scope`, `textCandidates` | `memory-search`, `embeddings` | None | Extend both queries | - |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Folder that holds memory in the one structure | Memory home | Yes | New in `GLOSSARY.md` | Low | Add it |
| Semantic, Global semantic memory, Episodes | unchanged | Yes | Their definitions say "of the node" | Medium | Update the three entries |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Where a run's folder is | Layout; the record's `memoryDir` | One owner | The folder is the fact | Reader ignores the field |
| 1 | Which home | `MemoryHomes`, `MemoryHomeRule` | Separate owners | One finds what exists, the other decides for a new run. A change of the rule touches only the second; a change of the place only the first | - |
| 1 | Semantic and episodic paths | Layout, `MemoryHome` | One owner | They depend on a home, not a run | Leave the layout |
| 1 | Definition folder name | Layout, catalog store, frozen copy | One owner in current code: `definition-folder-name.ts` | The frozen copy is sealed migration code | Extract |
| 1 | An application's folder | Record A, `MemoryHomes` | Separate owners | Record A gives the name; the home adds `memory` | - |
| 2 | Run roots' names (`agents`, …) | `MemoryHome`, `top-level-run-rule.ts`, `memory-file-store.ts`, scanner, `run-folder-discovery.ts` | One owner | Same three names | They use `MemoryHome` |
| 3 | - | - | - | Nothing new | - |

## Ownership Boundaries

`AgentMemoryLayout` is the entry for a run's paths and `AgentSemanticMemory` for semantic folders. `MemoryHomes` is used directly only by code that lists homes or needs a home itself (listed in Dependency Rules).

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `AgentMemoryLayout` | Run → home | Every by-ID caller | `path.join(memoryDir, "agents", id)` | Add a by-ID getter |
| `MemoryHomeRule` | Binding, owner, capability, record A | The two creators, `AgentSemanticMemory` | A creator choosing a folder itself | - |
| `MemorySearch` | Scope and keys | Tool, GraphQL | A caller filtering results after the search | - |

## Dependency Rules

| From | To | Used By | |
| --- | --- | --- | --- |
| `agent-memory/store/agent-memory-layout.ts` | `memory-homes.ts` | All | Allowed |
| `agent-memory/services/memory-home-rule.ts` | `application-storage/stores/*`, `application-bundles/utils/*` | DS-001 | Allowed (`application-storage` imports nothing of `agent-memory`) |
| The two creators | `memory-home-rule.ts` | DS-001 | Allowed |
| `run-folder-discovery`, readiness validator, `run-own-agents-reader`, `memory-file-store`, sync scanner, `removeEmptyNeverStartedRuns` | `layout.runRootDirPaths(kind)` | DS-004 | Allowed |
| `memory-search`, `agent-episodic-catalog` | `MemoryHomes` | DS-003, DS-006 | Allowed |
| `application-storage` | `agent-memory` | - | Forbidden (cycle) |
| `agent-memory/store/*` | `application-storage` | - | Forbidden (the store finds; the rule decides) |
| Current code | A migration ID | - | Forbidden (capability only) |
| Migration | Current code outside `domain/` and its frozen copies | - | Forbidden |

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `MemoryHomes.platform`, `.ofApplication(folderName)`, `.list()` | Homes | The platform's home and every application home that exists | Folder name |
| `MemoryHomes.ofRun(kind, runId)` | Run | Its home; the platform when no application home has it | Root kind and run ID |
| `MemoryHomes.placeRun(kind, runId, home)` | New run | Known at once, before its folder exists | Same |
| `MemoryHomes.ofPath(path)` | Path | Its home or null; path text only, no disk | Absolute path |
| `MemoryHomes.runKeyOf(dir)`, `.dirOfRunKey(key)` | Run folder | The search key and back; null outside the homes | Path; key |
| `memoryHomesOf(memoryDir)`, `memoryHomesChanged(memoryDir)` | Process instance | One lookup per data folder; clear it | Memory folder |
| `AgentMemoryLayout.runRootDirPaths(kind)` | Listings | The root folder of each home | Root kind |
| `MemoryHomeRule.placeNewRun(kind, runId, {applicationId, definitionId})` | New run | Decide and place | `applicationId: string \| null` |
| `MemoryHomeRule.homeOfDefinition(definitionId)` | Definition | Home of its owner | Definition ID |
| `AgentSemanticMemory.prepareForRun({agentDefinitionId, memoryDir})` | Run | `{agentFolder, globalFolder, sharedIn: "node" \| "application"}`. `memoryDir` null or outside every home: logged as `SEMANTIC_MEMORY_PREPARE_FAILED`, both folders null | Definition ID and the run's folder |
| `AgentSemanticMemory.agentFolders(home)`, `.globalFolder(home?)` | Home | Default: the platform | Home |
| `composeSharedCarpenterPrompt({…, semanticMemory})` | Prompt | One object in place of two paths | `RunSemanticMemoryFolders` |
| `executeSearchMemoryTool(args, {runId, memoryDir})` | Asking run | Scope from `memoryDir`; missing: the tool answers an error, never an unscoped search | Run |
| `MemorySearch.searchEpisodicMemory(query, {limit, asker?})`, `.searchSemanticMemory(query, {asker})` | Search | With an asker: its home. Without: all (Memory page) | Asking run |
| `MemorySearchStore.textCandidates(fts, limit, scope)`, `.hasChunk(phrase, scope)` | Text index | Scope in the SQL | `SearchScope` |
| `EmbeddingIndex.nearest(collection, text, {limit, keep?})` | Meaning index | `keep(id)` before the sort's cut | Item ID |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Risk | Action |
| --- | --- | --- | --- | --- |
| `ofRun` | Yes | Yes | Low: a Team member's run ID is not a root ID; callers with a member have its folder | Its comment says so |
| Scope of a text query | Yes | Yes | Low: "platform" is "not under `applications/`", not an empty prefix | A small `SearchScope` type: all, platform, one application |

## Subsystem / Capability-Area Allocation

`agent-memory` owns homes and the rule. `application-storage`, `application-bundles` stay unaware of memory. `memory-search`, `agent-episodic-catalog`, `run-history`, `memory-sync`, `node-files` are changed only where they list or scope. `app-data-migrations` owns the move.

## Reusable Owned Structures Check

| Structure | File | Why Shared | Must Not Become |
| --- | --- | --- | --- |
| Definition folder name rule | `agent-memory/store/definition-folder-name.ts` | Homes, catalog store and search use it | A general encoding helper |
| Record A access for migrations | `app-data-migrations/frozen/application-folders/` | Two migrations write it | Something current code imports |

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Risk | Action |
| --- | --- | --- | --- |
| `MemoryHome` | Yes: folder, key prefix | Low | `sharedIn` is derived from the prefix, in one place |
| `RunSemanticMemoryFolders` | Yes | Low | - |

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `agent-memory/store/memory-homes.ts` | Add | `MemoryHome`, `MemoryHomes`, process lookup |
| `agent-memory/store/definition-folder-name.ts` | Add | The rule and its reverse, moved from the layout |
| `agent-memory/store/agent-memory-layout.ts` | Modify | Run paths through the home; `runRootDirPaths`; loses the root getters and the semantic and episodic methods |
| `agent-memory/services/memory-home-rule.ts` | Add | `MemoryHomeRule`, process instance |
| `agent-memory/application-memory-capability.ts` | Add | As `application-storage-capability.ts`, without an error: off means the platform |
| `application-bundles/utils/application-of-definition.ts` | Add | `applicationIdOfDefinition(definitionId)`: bundled agent, bundled team, and an agent local to a bundled team |
| `agent-definition/services/agent-definition-service.ts` | Modify | Line 79 uses it |
| `agent-memory/services/agent-semantic-memory.ts` | Modify | By home |
| `agent-memory/store/memory-file-store.ts` | Modify | Its default mode (the node's Agent runs) takes paths and lists from the layout; `runRootSubdir: ""` stays |
| `agent-memory/services/run-folder-discovery.ts` | Modify | Homes for family, key and listing |
| `agent-execution/services/agent-run-provisioning-service.ts` | Modify | Places the run; cleanup reads every home |
| `agent-team-execution/services/agent-team-run-manager.ts` | Modify | Places the run, before the root is created |
| Five bootstrappers and factories (`agent-execution/backends/{claude,codex,autobyteus,antigravity,acp}`) | Modify | Pass the run's folder; hand on one object |
| `agent-execution/prompt/carpenter-prompt-{composer,sections}.ts` | Modify | The two sections by `sharedIn`; DEC-002's text for an application |
| `run-history/store/agent-run-metadata-store.ts`, `agent-run-metadata-types.ts` | Modify | D-3 |
| `agent-execution/services/agent-run-status-projection-service.ts` | Modify | No stored folder argument |
| `run-history/services/{root-run-package-current-validator,agent-run-history-identity,team-run-history-catalog-service,agent-org-run-history-catalog-service,top-level-run-rule}.ts`, `run-history/store/run-own-agents-reader.ts` | Modify | By ID through the layout; listings in every home |
| `memory-search/{memory-search.ts, search/memory-search-service.ts, store/memory-search-store.ts, semantic/semantic-memory-search.ts, semantic/memory-owners.ts, domain/memory-search-models.ts}` | Modify | Scope; one semantic collection per home (the platform keeps its name); the owner of a folder is found by its folder name, so it works in every home |
| `embeddings/embedding-index.ts` | Modify | `keep` |
| `agent-tools/memory/{memory-tool-contract,memory-tool-manifest,memory-native-tools}.ts`, `agent-tools/mcp/providers/memory-tools-mcp-adapter-provider.ts` | Modify | The asker's folder; the description below |
| `agent-episodic-catalog/{services/episodic-catalog,store/episodic-catalog-store,rendering/catalog-markdown-renderer}.ts` | Modify | Per home; an application's `index.md` is titled "# Episodic catalogs of this application" |
| `memory-sync/source/local-memory-export-scanner.ts` | Modify | Roots of every home |
| `node-files/phone-file-access.ts` | Modify | `applications/<folder>/memory` |
| `startup/app-data-capability-readiness.ts`, `app-data-migrations/domain/app-data-migration-types.ts` | Modify | `application_memory` |
| `app-data-migrations/migrations/application-memory-folders/{application-memory-folders-migration,memory-owner,application-memory-folders-predecessors}.ts` | Add | The migration |
| `app-data-migrations/frozen/application-folders/` | Add (moved from `application-short-folders/`) | Record A access, naming rule, ID parsers |
| `app-data-migrations/app-data-migration-registry.ts` | Modify | Appended entry and its port |
| `autobyteus-web/localization/messages/{en,zh-CN}/memory.ts` | Modify | `memory.global.subtitle` |
| `GLOSSARY.md`; `autobyteus-server-ts/docs/modules/{agent_memory,agent_episodic_catalog,memory_search,application_storage,applications,prompt_engineering}.md`; `docs/design/data_migration_guideline.md` | Modify | Homes; in the guideline one sentence: a migration of run folders covers every home |

`agent-team-run-manager.ts` (495 lines) and `process-run-supervisor.ts` (505) are at the size limit: the first gets one import and one call; the second is not touched (the rule is a process instance, as `getAgentSemanticMemory()`).

## Legacy Removal Policy (Mandatory)

- Obsolete in scope: the root getters, the stored `memoryDir` as a source, the unscoped agent search.
- Compatibility paths kept: none. While `application_memory` is off the rule answers "platform": this is the guideline's hold-back, not a second path; the same code runs with another home.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `getStandaloneRootDirPath`, `getTeamRootDirPath`, `getOrgRootDirPath` | They let callers skip the home | `runRootDirPaths`, by-ID getters |
| Semantic and episodic methods and constants of the layout | Belong to a home | `MemoryHome` |
| `normalizeMemoryDir` in the metadata store | The stored path is not a source | The run's folder |
| `memoryDirOf(…, storedMemoryDir)` in `agent-run-status-projection-service.ts:54` | Same | The run's folder |
| `FOLDER_OF_KIND` in `top-level-run-rule.ts` | Second copy of the names | `MemoryHome` |
| `semanticMemoryPath`, `globalSemanticMemoryPath` composer inputs | Two fields of one fact | `semanticMemory` |

## Backward-Compatibility Rejection Log (Mandatory)

| Mechanism | Why Considered | Decision | Instead |
| --- | --- | --- | --- |
| Look in the platform's home for an application's older semantic memory | No migration needed | Rejected | The migration |
| Links from the old folders | Old paths in old texts | Rejected | None; an old text may name an old path |
| Store the home of a run in its record or the index | Quick lookup | Rejected | The folder says it (D-2) |
| Follow-up migrations after each run-folder migration | Late predecessors | Rejected | Prerequisites and the capability |
| Copy the platform's global memory into applications | They could read it until now | Rejected | Starts empty: "self-scoped" |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoid |
| --- | --- | --- |
| Create a run | `rule.placeNewRun("agent", runId, {applicationId, definitionId}); const dir = layout.getStandaloneRunDirPath(runId);` | A creator that joins `applications/<folder>/memory/agents` |
| Scope | `… MATCH ? AND substr(f.run_key, 1, ?) = ? ORDER BY bm25 LIMIT ?` | `textCandidates(…).filter(inHome)` |
| List | `for (const root of layout.runRootDirPaths("agent_team"))` | `path.join(memoryDir, "agent_teams")` |

**Tool description of `search_memory`** (three changes, the rest stays):

- After the first paragraph's last sentence: "It searches the memory you share: an application's agent finds its own application's, every other agent finds this node's without the applications'."
- `semantic:` "… documents of every agent there and the ones everyone shares."
- `episodic:` "the Work Journals of the agent runs there, best run first."

**Memory page, Global:**

- en: "Knowledge shared by every agent, agent team and agent org on this node. Every agent reads it and writes to it. Applications keep their own."
- zh-CN: "本节点上所有智能体、智能体团队和智能体组织共享的知识。每个智能体都会读取和写入它。应用各自保存自己的共享知识。"

## Change / Refactor Sequence

1. `definition-folder-name.ts`, `MemoryHome`, `MemoryHomes`; the layout through them; listings; `memoryDir`. No application home exists yet: every existing test passes unchanged except those of removed methods.
2. Capability, rule, creators; semantic memory and prompt by home.
3. Search, tool, catalogs; sync, phone.
4. Frozen move, migration, registry, startup.
5. Texts and docs.

One pull request; no temporary seam remains.

## Key Tradeoffs

- **One migration for everything, waiting for old ones.** On a node with an old failed run-folder migration, applications keep today's place until it is repaired. In return no old migration can harm a moved run.
- **One search index with a scope** instead of one per application: the Memory page needs all of it, and an index per application would load the machinery again for a few runs.
- **A platform agent gets a separate memory per application.** It does not bring its platform lessons into an application (DEC-003).

## Risks

- A missed place that joins a run path itself: the run would not be found there. Checked by the search for `"agents"`, `"agent_teams"`, `"agent_orgs"` as memory folder names outside `MemoryHome`, Memory Sync's file kinds and the migrations, which must be empty when done (checked at the base: the scanner, `top-level-run-rule.ts`, `memory-file-store.ts` and the layout are the only ones).
- An Antigravity run keeps the prompt of its creation: an application's old Antigravity run, resumed after the move, still names the old folder. One old conversation; new runs are right. Accepted.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Pass | - |
| UC-001, Team member | Fixed | The home came from the run ID; a member's ID is no root ID. Now from its folder |
| UC-001, folder cannot be made | Pass | Logged; the run starts |
| UC-002 | Pass | The Agents page and the Memory page's Semantic tab open the owner's home by `homeOfDefinition` |
| UC-003 | Fixed | `MemoryOwners` compared full paths and would not name a platform agent in an application's home. Now by folder name |
| UC-004, UC-005 | Fixed | Filtering after the limits lost matches; the scope moved into both queries. A missing folder is an error, not a search of everything |
| UC-006, delete | Pass | Prototype |
| UC-006, a run the index knows only by its folder | Fixed | `runFolderMemoryDir` refused a key outside `memory/`; now `dirOfRunKey` |
| UC-006, restart | Pass | Homes read from disk |
| UC-007 | Pass | Migration Plan |
| UC-007, attempt interrupted or failed | Fixed | A recreated folder in the platform's home could block the next attempt; step 6 merges without losing a file |
| UC-007, late old migration | Fixed | It would drop rows of runs in an application's home; capability added |
| UC-008 | Pass | Record A keeps the name |
| UC-009, UC-010 | Pass | Same relative paths; one more open folder |
| UC-011 | Pass | Rule answers the platform; same text |
| UC-012 | Pass | The standalone host runs the same startup, creators and stores on its data folder |
| Dependencies | Pass | No cycle; every edge used by a step |

## Guidance For Implementation

- Reproduction to start from: the probe test in `prototype/memory-homes-prototype.patch`. Take its ideas, not its code.
- Tests that must exist:
  - Rule: started by an application; owned Agent, owned Team, agent local to an owned Team; shared definition with a binding; platform; capability off.
  - Prompt: each of the five backends for an application run; the platform's prompt byte-identical (AC-003, AC-004).
  - Search, text and meaning: AC-005 to AC-007, both directions, two applications, `wordsNotFound`.
  - Catalogs in two homes, an agent with runs in both; the Memory page's union.
  - Migration: F-1 to F-10; a second run changes nothing; a waiting prerequisite; a failed rename and the next attempt, with a recreated semantic folder; bytes of every moved file unchanged; every earlier migration classified.
  - Real start on made-up released data: moved runs open, resume and are deleted (AC-008, AC-011).
  - Sync scan before and after; phone access to `memory`, and `db`, `logs`, `runtime` still closed.
- Never run the migration on real data or a copy of it. Fixtures are made up; no real IDs, paths or names.
- Release notes, for whoever releases: an application's memory now lies in its own folder; an older version does not see moved application runs.
