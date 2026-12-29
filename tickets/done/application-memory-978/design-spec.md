# Design Spec: application memory in the application's folder

Paths are under `autobyteus-server-ts/src/` unless they say otherwise.

## Solution And Approval Basis

- Current solution revision ID: `SR-009` (answers CRR-003: what a conversation begun before the update is told; texts and documents only, no code). Before it: `SR-008` (answers CRR-001: the migration also corrects the paths a moved run stores about itself, D-9). Before it: `SR-007` (autobyteus-204 is in `personal` at `dc1bebabed`: the table "Together with autobyteus-204" is in effect and replaces D-8), `SR-006` (SR-005 answers ARCH-REV-001; SR-006 adds what a merge with autobyteus-204 needs)
- Approved requirements baseline: `requirements-doc.md` at SR-009, approved by the Solution Designer within the direction, user informed (result message of this round)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read (2026-12-27): `references/design-principles.md`, `DESIGN.md`, `autobyteus-server-ts/docs/design/data_migration_guideline.md`
- Conflicts between project and general principles: none

## Current-State Read

`<data>/memory/` holds all memory of the node in one structure: `agents/`, `agent_teams/`, `agent_orgs/` (run folders with their journals), `semantic/`, `semantic-global/`, `episodic/`. `AgentMemoryLayout` composes every path, almost always from a run ID. An application's own folder is `applications/<folder>/`, recorded in record A (`ApplicationFolderStore`), but its runs and its agents' memory are in the node's folder. Every run is told the node's global memory, and `search_memory` searches everything.

What helps: callers ask for a run's path by its ID, so an application's run can lie elsewhere without the callers knowing. What does not: about eleven places read the run root folders themselves, two places accept a file or folder only when it lies inside `<data>/memory` (attachments, files received from another node), and a run's files name files in the run's own folder by absolute path: `run_metadata.json` its folder, the native history its pictures, the raw traces and message logs attached and received files.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: about 45 source files in 12 areas (memory layout, run creation, prompt, search, catalogs, run history, attachments, received files, sync, phone access, startup, migrations), one small Web text, docs.
- Architectural risk: `High`
- Risk rationale: it moves users' stored runs (a one-way migration), and it changes where every run is looked up.
- Escalation trigger: a run path that is composed without a run ID; a stored absolute path into a run folder that is not in the table "Stored paths"; a migration that would have to change what a conversation says.

## Architecture Investigation Evidence

| Source / Probe | Reference | Observation | Decision Supported | Uncertainty |
| --- | --- | --- | --- | --- |
| Prototype and its probe | `prototype/memory-homes-prototype.patch`; Investigation, Probe Findings | Moved runs are admitted, found, read, listed and deleted when the layout looks up the run's home | D-1, D-2 | None |
| Scoped text search | Same | A scope applied after the candidate limit loses the application's match | D-5 | None |
| `memoryDir` from the run's own folder | Same; 1,082 nearby tests pass | The record needs no rewrite. (Read too widely at first as "a run needs no rewrite"; see the next row) | D-3 | None |
| Media after a move | `evidence/CRR-001-pinned-media-after-the-move.txt` | The history names a picture by its old path; the request goes out without it, and nothing says so | D-9 | None |
| Antigravity after a move | Investigation, Probe Findings, SR-008 | The real program 1.6.4 resumes the same conversation from the moved folder, with that folder's agent and tool settings | Nothing to rewrite in `agy-project/` | Other versions not tried |
| Late or repeated index rebuild | `app-data-migrations/migrations/team-run-history-index-v2/existing-team-row-repair.ts:82`, `run-history-index-v2/run-history-index-v2-migration.ts:308`; `app-data-migration-runner.ts:180` | Drops rows of runs outside `memory/`; Settings can run both again after a warning | D-7, D-8 | None |
| Checks against the memory folder | Investigation, Source Log | Attachments and received files are refused outside `<data>/memory` | D-1's `ofPath` in both | None |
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
- **D-7 One migration, one capability.** `application_memory` is held back until the migration has succeeded. Until then the rule answers "platform" for everything and the node works exactly as before the update. So the first run of every earlier migration of run folders ends before any run is in an application's home.
- **D-9 The migration corrects the paths, not the words.** After the move, the fields that name a file by path get the new folder in place of the old one (Migration Plan, step 7). What a conversation says is never changed: Anthropic's signed thinking is bound to the exact text before it, and a record says what was said. The new place is read from disk, so an attempt that stopped in between is finished by the next one.
- **D-8 (ended by SR-007: the migrations it is about are gone) An earlier migration that is run again by hand stays harmless.** Settings can run a migration again when it finished with warnings. Two of them write the run history lists again from the folders under `memory/`; both keep the row of a run that is in an application's home (a same-ID correction, the guideline's section 7). The others look only at folders under `memory/` and do not see a moved run.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-005, UC-007, UC-012, and what keeps UC-006, UC-009, UC-010 and UC-013 as they are; the areas in the file mapping.
- Derived consumers of the changed structure (Principle 14):

| Consumer | Decision |
| --- | --- |
| Run history, readiness, resume, delete, projections, artifacts, file changes, journals | Follow through the layout (by run ID) |
| Places that list run roots | Read every home (`runRootDirPaths`) |
| What a moved run's files say about their own place | Corrected by the migration (D-9) |
| Attachments of a run (`context-files`) | The file must lie in the home its path is in, instead of in `<data>/memory` |
| Files from another node (`remote-collaboration/inbound/received-files.ts`) | Same, for the agent's folder |
| Text and meaning index | One index; application run keys start with `applications/<folder>/`; scoped at query time |
| Semantic search | One meaning collection per home |
| Episodic catalogs | One set of files per home; the Memory page's reads are the union |
| Memory Sync | Reads every home; kind and relative path unchanged |
| Phone file access | `applications/<folder>/memory` is open |
| Run history index files (`run_history_index.json`, …), Memory Sync state, imports | Stay in the platform's folder: they are the node's lists, not an agent's memory |

- Deliberately left alone: the definition folder names; the run history index; Orgs started by applications; sandbox access; Remove.
- Follow-ups: FU-001; FU-002 (sent, Task autobyteus-982): a retry of `20260814_team_run_execution_tree_v1` empties the whole team history list, today and without this change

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
| UC-013 | Passing through | Agents page → run without a binding → delegation → the peer's reply → `ReceivedFiles.planFor` → the run's folder under `memory/` | Same; `planFor` accepts a folder in any home. The shared agent's own run is placed by the rule: the platform | DS-001, DS-004 |
| UC-012 | Changed | The standalone host uses the same creators, startup and stores on its own data folder | As UC-001 and UC-007 there | DS-001, DS-005 |

## Relevant Supplemental Task Artifacts

| Path | Purpose | Status |
| --- | --- | --- |
| `data-contract.md` | The stored structures | Part of this design |
| `prototype/memory-homes-prototype.patch` | Evidence, and a start for the implementation; not reviewed code | Evidence only |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement`
- Current design issue found: `Yes`
- Structural triggers:
  - *One fact in two places:* `run_metadata.json.memoryDir` repeats where the file is. Response: the folder is the fact (D-3).
  - *A boundary that callers bypass:* the layout's root getters let callers join run paths themselves (`run-folder-discovery.ts:283`, `agent-run-history-identity.ts:48`, `run-own-agents-reader.ts:239`, `top-level-run-rule.ts:21`, `memory-file-store.ts:43`). Response: the getters go; a listing getter and the by-ID getters remain.
  - *Two jobs in one class:* `AgentMemoryLayout` composes run paths and semantic and episodic paths. The second group depends on a home, not on a run. Response: it moves to `MemoryHome`.
  - *A needed owner found by a process lookup:* `MemoryHomeRule`. Its users are created in several places: the run supervisor, `AgentRunService`'s own default, and the GraphQL readers of `getAgentSemanticMemory()`. Principle 13's three conditions hold. (1) *Order:* each host binds it right after it applies the capabilities, before it builds its server, its run services and any listener (`server-runtime.ts:195`, `start-standalone-application-host.ts:158`). (2) *Missing:* `memoryHomeRule()` throws "The memory home rule is not bound"; no fallback to the platform. (3) *No hidden cycle:* the rule calls two functions it was given and calls no user of it. `bindProcessFileShares` is the same pattern. The same holds for `bindMemorySyncFolders` below.
- Deliberate deviation: D-3 keeps writing a field that current code does not read. Reason: released migrations that are still waiting on some node read it. The type's comment says so.
- Root cause classification: `Missing Invariant` (nothing says which owner a memory belongs to)
- Refactor needed now: `Yes`, the responses to the triggers above
- Deferrals: none

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Location: [data-contract.md](data-contract.md): where everything is stored, the structure of each file and table with an example, the rules, and before and after the move
- Shown to the user: 2026-12-27; he asked to see where each thing is stored and its structure, which is why it is a document of its own
- In short: the files keep their structure; an application's lie in `applications/<folder>/memory/`. Changed are the reading of `memoryDir` (D-3), the search index's `run_key` for application runs, and one episodic catalog per home. New is an application's `semantic-global/`.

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
| UC-006, attachment | Page or agent asks for a file of a run | The run's folder, `ofPath` | - | Yes |
| UC-007, an old migration again | History rows without a folder under `memory/` | Folders of the application homes | The list, with those rows | Yes |
| UC-007 | See the migration | Run records, folder names, record A, the files of "Stored paths" | Renames; record A; the path fields of moved runs | Yes |
| UC-006, resume with a picture in the history | Native run restored, next request | Snapshot, `working_context_media/` | - | Yes, after step 7. Not before: the failure CRR-001 found |
| UC-006, UC-013, an attached or received file in an old message | History, message reference route | Raw traces, message logs | - | Yes, after step 7 |
| UC-008 | Added again | Record A finds the same folder | - | Yes |
| UC-009 | Scan | `<home>/agents/<id>/…` gives `agents/<id>/…` | - | Yes: same kind and relative path as before the move |

- Checks run: prototype on made-up data; names and counts on a real installation (Investigation, Persisted Data).
- Changes the validation caused: `memoryDir` is no longer read (found by the moved run whose record named the old folder); the capability (found by walking a late index rebuild); D-9 (found by the code review, because this table had no step that reads a file through a stored path); D-8, and proof instead of a guess for a shortened name (architecture review).

## Persisted Data / State Transition Decision

- Subject: application runs, and semantic and episodic folders of application agents, in `<data>/memory/`. On the inspected installation: 4 of 1,848 run folders and 2 definition folders.
- Decision: `Migration Required`
- Rationale: without it an application's agents would start with an empty memory, and the platform's agents would still find the old one. The user asks to move it. The cost is one small file read per run folder, once, one rename per moved item, and one read of the moved runs' own files (4 of 1,848 on the inspected installation).
- Not migrated: `memoryDir` in records (D-3), the search index and the embeddings (rebuilt for moved runs by the existing index pass), the platform's `episodic/index.md` (rewritten by the start pass).

### Migration Plan

- ID: `20261227_application_memory_folders`, appended last. If a later entry is released first, use a date not before it.
- Owner: `app-data-migrations/migrations/application-memory-folders/`
- `requiredOnStartup: true`, `STARTUP_ONLY`, `holdsBackCapabilities: ["application_memory"]`
- Prerequisites: `20261204_application_short_folders`, and every earlier migration that reads or writes run folders. They are the `run-folders` class of a predecessors file that classifies every earlier migration (`run-folders` or `none`), as `message-sender-marks-predecessors.ts` does. A test fails when an earlier ID is missing there. For each `run-folders` entry that Settings can run again (`ANYTIME`) the file also says what a second run does after the move; see "Earlier migrations run again".
- Completion: the ledger record. Safe to run again at any point: steps 1 to 6 look only at what is still in the platform's home, step 7 at every run in an application's home.
- Backup: none. A rename changes no file, and step 7 replaces each file in one step with the same content except the old folder's name in listed fields. Rollback to an older version is not possible for moved runs (they stay on disk, the older version does not see them); the release notes say so.
- Two versions on one data folder at once: not supported today, unchanged.

| Step | Source | Target | Validation | Failure |
| --- | --- | --- | --- | --- |
| 1 | Each folder in `memory/agents`: `run_metadata.json` | Application = `applicationExecutionContext.applicationId`, else the owner in `agentDefinitionId`, else platform (stays) | JSON object with a string ID | No record: stays, not counted. Unreadable: stays, warning |
| 2 | Each folder in `memory/agent_teams`: `team_run_execution_tree.json` | Application = `applicationBinding.applicationId`, else the owner in `rootTeam.teamDefinitionId`, else platform | Same | Same |
| 3 | The application's folder | Record A's name; without a row, a row is added by the released naming rule | - | A database error fails the attempt |
| 4 | The run folder | Renamed to `applications/<folder>/memory/<family>/<id>` | The target exists, the source is gone | Target already there: stays, warning. Rename error: the item is `FAILED`, the others continue |
| 5 | Each folder in `memory/semantic` and `memory/episodic`, after the runs | Owner: from the decoded full name. A shortened name: only from a known definition ID whose folder name is equal. Known are the definition IDs in the run records (Team members included) under `memory/` **and** in every application's home | The name computed from the ID equals the folder's | A shortened name that begins like an application's definition and equals none: stays, warning. Not an application's: stays, not counted |
| 6 | The definition folder | Renamed to `<home>/{semantic,episodic}/<same name>` | As step 4 | See below |
| 7 | The files of "Stored paths" in every run folder of every application's home, Team members included | The same file; a value that names a moved folder by its old path names the new one | Read again: no listed field holds a moved folder's old path | A file that is not JSON, or a line that is not and names an old path: left as it is, warning. A write error: the run is `FAILED`, the others continue |

- No guess for a shortened name: it keeps only the start of the ID, and two local applications in neighbouring folders can start alike. Limit: when all runs of such an agent were deleted, its folder stays in the platform's home with a warning, readable there. The application homes are read too because an attempt that failed in between may already have moved the runs that prove the owner.
- Step 6, target already there (only after an attempt that failed in between): semantic files move in one by one; a file whose name is taken moves beside it as `<name>-2.<ext>` (the first free number). The old `episodic` folder is removed when it holds only `catalog.md`: the start pass writes it again from the runs.
- **Stored paths (step 7, D-9).** Every absolute path a run folder holds into the memory folder, and what happens to it:

| Where | What it names | Decision |
| --- | --- | --- |
| `working_context_snapshot.json`: `messages[].image_urls`, `.audio_urls`, `.video_urls` | Pinned media in `working_context_media/`; in a history written before pinning (v1.5.14 is one), the original file, for example in `context_files/` | Rewritten |
| `raw_traces_active.jsonl`, `raw_traces_<number>.jsonl`, `raw_traces_archive/*.jsonl`: `media.images`, `.audio`, `.video`, `file_attachments[].uri` | Files the user attached (a native run stores the local path, other runtimes the `/rest/…` address, which names the run by ID) | Rewritten |
| `communication_messages_*.jsonl`, `team_communication_messages_*.jsonl`: `referenceFiles` | Files sent with a message; those from another node lie in `received_files/` | Rewritten |
| `file_changes.json`: `entries[].path` | A file the agent changed outside its workspace; its own knowledge documents in `semantic/` are such files | Rewritten. The entry's ID is computed when it is read |
| `run_metadata.json`: `memoryDir` | The run folder | Not read (D-3); the next write of the record corrects it |
| `published_artifacts.json`: `path` | Where a published file came from | Kept. The content is opened by `snapshotRelativePath`; the path is part of the artifact's ID, which applications keep |
| Message text, tool calls and results, reasoning, prefaces, in the snapshot, the raw traces and the message logs; the agent's own knowledge documents | Anything that was said, paths included | Kept (D-9). Limit, below |
| `work_journal/*.md` | The same words, made readable | Kept in closed files; the active one is written again from the traces |
| `agy-project/` | The agent text names the semantic folder and is checked by its hash; skill links lead to the skills; the tool settings are written at each start | Kept; resuming works (probe) |
| `agy-provider-diagnostics/` | Error output of the program | Kept; nothing opens a file by it |
| `compaction_lineage.jsonl`, the manifests, the team tree, `seen_*.json`, `conversation_account.json`, `stopped_turn_failure.json` | No path into the memory folder; `workspaceRootPath` is not in it | Nothing to do |
| Files the user or another node gave (`context_files/`, `received_files/`, `published_artifacts/`, `working_context_media/`) | - | Never opened, whatever their names |

  - *A moved folder* is found on disk, not remembered: a run folder `<home>/<family>/<id>` in an application's home was `memory/<family>/<id>`; a definition folder in an application's home that the platform's home does not have was `memory/semantic/<name>`. A value matches when it is that old folder or goes on with a separator after it (`\` counts as `/`). Everything else, also a path under an unmoved folder, is kept. A file of one moved run may name another moved run; both are corrected.
  - *Writing:* a file without the old memory folder's text is not opened for writing. JSON lines are read and written line by line, unchanged lines byte for byte; an unfinished last line stays. A temporary file beside it, synced, with the original's mode and modification time (the Memory page shows that time as the last activity), then a rename over it. A temporary file an earlier attempt left is removed first.
  - *Memory Sync:* a corrected file keeps its time and is longer, so it is uploaded once more, to the same place in the copy; no other moved file is (UC-009).
  - *Stopped or failed in between:* the attempt did not succeed, so the capability is off and the next start runs step 7 again over all application homes. Until then such a run opens without its pictures; none is lost, because the snapshot store keeps a pinned file by its last two path parts.
  - *Limit:* an old message can still name an old path in its text. An agent that opens such a path finds nothing there; the file is in the new folder, and the user can open or attach it again from the conversation. The runtimes' own session files hold the same words and are not ours to change.
  - *From outside:* a platform run's message, or a Task, that names a file in an application run's folder keeps the old path. Such files are normally in a workspace; the case needs an agent the user started from the application's team to send a file of its own run folder to a platform agent. Finding them would mean reading the conversations of every run on the node. The file stays; the link says "not available".
- Orgs: `memory/agent_orgs` is not touched. An Org's unit run moves by the same rule as any Agent or Team run; the Org finds it by ID.
- Status: `FAILED` with any failed item (the next start retries and the capability stays off: runs already moved open as usual, new runs go to the platform's home; an application whose semantic folder had moved already starts with an empty one there until the next successful start, which joins both); `SUCCEEDED_WITH_WARNINGS` with any that stayed; else `SUCCEEDED`.
- After it: the port `MemoryHomesInvalidation.memoryHomesChanged(memoryDir)` (`app-data-migrations/domain/memory-homes-invalidation.ts`) clears the process's lookup. The registry, which already wires `liveRunHistoryCatalogs`, gives the migration the live one.
- Sealed code: record A's access (`application-folder-records.ts`), the naming rule and the ID parsers that this and `20261204` need move to `app-data-migrations/frozen/application-folders/`, without a change in behavior. The definition folder name rule is copied there.

**Earlier migrations run again (D-8, ended by SR-007).** A migration can be run again from Settings when its policy is `ANYTIME` and its status is not `SUCCEEDED`. After the move, for the `run-folders` entries this means:

| Migrations | Second run after the move | Change |
| --- | --- | --- |
| `20260521_run_history_index_v2` | Would drop every row without a folder in `memory/agents` | Keeps the row, unchanged, when `runFolderInApplicationHome("agents", runId)` finds the run |
| `20260521_team_run_history_index_v2` | Would drop every row without a folder in `memory/agent_teams` | Same for `agent_teams`; the rest of its rules then apply to that folder |
| `20260814_team_run_execution_tree_v1` | Empties the list, for the platform's teams too, on the base as well | None here: FU-002, Task autobyteus-982, whose text names the application homes |
| `20260517_team_run_metadata_member_tree`, `20260617_raw_trace_rotation_layout`, `20260623_remove_self_evolution_run_metadata`, `20260701_team_communication_projection_addresses`, `20260706_remove_global_skill_discovery_mode`, `20260707_raw_trace_active_file_name`, `20260731_remove_external_runtime_working_context_snapshots`, `20260731_migrate_native_working_context_snapshots_v5`, `20260823_repair_team_agent_memory_layout`, `20260824_team_run_execution_tree_v2`, `20261019_remove_work_trace_exports` | List folders under `memory/` and convert those; a moved run is not seen, and was converted before it moved | None |
| All other `run-folders` entries | `STARTUP_ONLY`: not run again after success, also with warnings | None |

- `runFolderInApplicationHome(memoryDir, family, runId)` lives in `app-data-migrations/frozen/application-folders/`: it looks for `applications/*/memory/<family>/<runId>` beside the memory folder. On a data folder without application homes both migrations do exactly what they do now.
- The correction changes no ledger record: a migration that succeeded is not run again because of it.

**Together with autobyteus-204 (SR-006; in effect since SR-007, where it differs from the rest of this document it is right).** That ticket removes the 72 migrations that v1.5.14 shipped, on its own branch. The registry refuses to load when a prerequisite is not registered, so the server would not start with both changes merged as they are. Merging them needs these steps, whichever comes second:

| Part of this design | With the 72 removed |
| --- | --- |
| Prerequisites | Only `20261130_message_sender_marks` and `20261204_application_short_folders` |
| Predecessors file | Only the registered migrations; its test keeps checking that none is missing |
| D-8: the two index migrations, `run-folder-in-application-home.ts`, the list of second runs and their tests | Gone. No remaining `run-folders` migration can be run again from Settings (both are `STARTUP_ONLY`), and none writes a history list |
| D-7, the capability, the move itself, `frozen/application-folders/` | Unchanged |
| AC-012 (an earlier migration failed or waits) | Holds, tested with one of the two that remain |
| Test data | Shapes v1.5.14 or later wrote; the real start on v1.5.21 data stays |

Safe for supported data: a migration that is not registered can neither run late nor be run again, so it cannot meet a moved run. Data older than v1.5.14 is no longer supported by autobyteus-204, by the user's decision there. Order (2026-12-27, agreed with autobyteus-204's designer through the Project Task Manager): autobyteus-204 merges first. This ticket then takes `personal` into its branch, does the steps there, and runs the migration tests, the boundary tests and one real start again.

Both branches change 18 files. When merging:

- A file this ticket changed and autobyteus-204 deleted (the two index migrations) stays deleted.
- `AppDataCapability` ends with three values: `token_usage_history`, `application_storage`, `application_memory`.
- autobyteus-204 removes the reset functions in the run history catalog services; this ticket's change in `team-run-history-catalog-service.ts` is kept without them.
- `application-short-folders-upgrade.e2e.test.ts`: both changes stay, the repair of autobyteus-204 (FU-003) and `memoryFoldersUnder` of this ticket.

**Checklist of the guideline, section 2:**

1. *Need:* yes, see the rationale; a tolerant reader would mix the memories for good.
2. *Availability:* nothing is held back but the new place. With all history unreadable the node starts, and applications run.
3. *Source and target:* shape inventory in the notes, F-1 to F-18; each has a fixture. The target is admitted by the readiness index, as before.
4. *Disposition:* moved, already moved (read for its definition IDs, and its stored paths corrected when an old one is left), platform (stays), unreadable or unassigned (stays, warning), failed (retry). The status says how the attempt went; a run is admitted by its own files.
5. *Commit and retry:* each rename is atomic, each corrected file is replaced in one step. No marker, hash or journal: what is left to do is read from disk.
6. *Late and repeated predecessors:* prerequisites for the first run, D-8 for a run by hand. *Current-only boundary:* current code never asks whether a run "should" have moved; it finds it where it is.
7. *Cost:* one JSON read per Agent and Team run folder in every home, the conversation files of moved runs only, no copy of a run. Later starts: one listing of the application homes.
8. *References:* delegation links, Task entries, history rows and an Org's units name runs by ID. A run's files name files by path: the table "Stored paths".
9. *Evidence:* the tests in Guidance; not verified by us: a real installation's move.
10. *Lessons:* rename instead of copy (`team-agent-memory-layout`), appended last (CR-461-048), every predecessor classified (CR-461-074), no lockout (API-REV-002). Independent review: architecture and code review.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Cases | Start | End | Governing Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001 to UC-003, UC-011, UC-012, UC-013 | A start of an agent or team | The run folder in its home | `AgentRunProvisioningService`, `AgentTeamRunManager` | Where a run lives |
| DS-002 | Primary End-to-End | Same | The backend prepares the run | The prompt names the home's folders | Each runtime's bootstrapper | What a run is told |
| DS-003 | Primary End-to-End | UC-004, UC-005 | `search_memory` | Results of one home | `MemorySearch` | What a run can find |
| DS-004 | Primary End-to-End | UC-006, UC-009, UC-010, UC-013 | A page, a sync scan, a phone, a file for a run | All homes together, or the file in its run | `MemoryHomes` | What the owner sees |
| DS-005 | Primary End-to-End | UC-007, UC-012 | Startup | Capability on | The migration runner | Existing memory |
| DS-006 | Return-Event, at DS-001's end | UC-001 | A journal changes | The home's catalog | `EpisodicCatalog` | The run's episode |

## Primary Execution Spine(s)

```text
DS-001  start(definition, binding?) → creator → MemoryHomeRule.placeNewRun(homes, {kind, runId, applicationId, definitionId})
          → layout.get…DirPath(runId) → run record written
DS-002  bootstrapper → AgentSemanticMemory.prepareForRun({agentDefinitionId, memoryDir}) → composer → prompt
DS-003  tool → MemorySearch.search…(query, {asker}) → home of the asker's folder → scoped candidates → results
DS-004  page / sync / phone → listing in every home → by-ID paths
        attachment / received file → the run's folder → MemoryHomes.ofPath(folder) → contained in that home? → file
DS-005  runPending → migration → capabilityReadiness → configureApplicationMemoryCapability → bindApplicationMemory (the host) → server built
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
| DS-004 | Listings loop over the homes; everything after that is by run ID. A check "is this inside the memory?" asks for the home of the path and checks inside it | Homes, runs | `MemoryHomes` | - |
| DS-005 | As in the Migration Plan: move, then correct the stored paths | Runs, definition folders, stored paths, record A | Runner, migration | Ledger |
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
- Is given: folderOfApplication(applicationId) and applicationOfDefinition(definitionId), two functions, by the host's composition
- Creates: nothing itself; folderOfApplication is record A's allocate, which adds a row when the application has none
- Starts, Publishes to: none
- Used by: both creators (DS-001), AgentSemanticMemory.folderOf (UC-006)
- Does not own: folder names (record A); definition IDs' grammar (application-bundles, agent-team-definition). It imports neither

bindApplicationMemory (compositions/application-memory-composition.ts; planned)
- Decides: nothing
- Creates: one ApplicationFolderStore over the host's data folder and one MemoryHomeRule; binds the rule for the process
- Holds, Starts, Publishes to: none (the store keeps no state: each call reads the database, as the other instances do)
- Used by: server-runtime.ts, start-standalone-application-host.ts
- Does not own: when the capability is on (startup)

LocalMemoryExportScanner (memory-sync/source/local-memory-export-scanner.ts; existing, modified)
- Decides: Now: which folders and which files are sent. After: which files, in the folders it is given
- Is given: MemorySyncFolders, a function that answers {kind, rootDir}[] at each scan
- Holds, Creates, Starts, Publishes to: none
- Used by: MemorySyncService
- Does not own: After: where memory lies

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
| `application-memory-composition.ts` | DS-005, DS-001 | The hosts | Builds and binds the rule and gives Memory Sync its folders | The rule would import record A, whose module reaches `agent-memory` again |
| `application-memory-capability.ts` | DS-001, DS-005 | `MemoryHomeRule` | Off until startup applies the runner's answer | A migration ID in run code |
| Owner of a definition ID | DS-001 | `MemoryHomeRule` | `applicationIdOfDefinition(id)` | ID grammar in memory code |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places | Found | Decision | Why |
| --- | --- | --- | --- | --- | --- |
| Application → folder | `folder_name`, `allocate` | `application-storage` | `ApplicationFolderStore` | Reuse | - |
| Where is a run | `getStandaloneRunDirPath`, `getTeamDirPath` | `agent-memory`, `run-history` | `AgentMemoryLayout` | Extend | - |
| Which application owns a definition | `parseCanonicalApplicationOwned`, `ownerApplicationId` | `application-bundles`, `agent-definition`, `agent-team-definition` | Parsers only; `agent-definition-service.ts:79` combines them for a yes or no | Create New, in `application-bundles/utils/`; line 79 uses it | The combination exists only as a boolean |
| Hold back until migrated | `holdsBackCapabilities` | `app-data-migrations`, `startup` | Capability readiness | Extend | - |
| Bind a process owner | `bindProcess` | `file-shares`, `compositions` | `bindProcessFileShares`: bound by the host, throws when missing, a test setup file binds one for tests | Same pattern | - |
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
| 1 | "Is this inside the memory?" | `context-files`, `received-files.ts` | One owner for the root: `MemoryHomes.ofPath`; the checks themselves stay | One checks a file without links, the other builds a target path | Both ask for the home |
| 1 | An application's folder | Record A, `MemoryHomes` | Separate owners | Record A gives the name; the home adds `memory` | - |
| 2 | Run roots' names (`agents`, …) | `MemoryHome`, `top-level-run-rule.ts`, `memory-file-store.ts`, scanner, `run-folder-discovery.ts` | One owner | Same three names | They use `MemoryHome` |
| 3 | - | - | - | Nothing new | - |

## Ownership Boundaries

`AgentMemoryLayout` is the entry for a run's paths and `AgentSemanticMemory` for semantic folders. `MemoryHomes` is used directly only by code that lists homes, needs a home itself or checks that a path is in one (listed in Dependency Rules).

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `AgentMemoryLayout` | Run → home | Every by-ID caller | `path.join(memoryDir, "agents", id)` | Add a by-ID getter |
| `MemoryHomeRule` | Binding, owner, capability, record A | The two creators, `AgentSemanticMemory` | A creator choosing a folder itself | - |
| `MemorySearch` | Scope and keys | Tool, GraphQL | A caller filtering results after the search | - |

## Dependency Rules

Every new or changed edge, with its user. "Module edge" says whether the two folders already depend on each other in this direction at the base.

| From | To | Used By | Module Edge | |
| --- | --- | --- | --- | --- |
| `agent-memory/store/agent-memory-layout.ts` | `memory-homes.ts` | All | Inside | Allowed |
| `agent-memory/store/memory-homes.ts` | `definition-folder-name.ts` | `MemoryHome`'s definition folders | Inside | Allowed |
| `agent-memory/services/memory-home-rule.ts` | `memory-homes.ts`, `agent-memory/application-memory-capability.ts` | DS-001 | Inside | Allowed |
| `agent-memory/services/agent-semantic-memory.ts` | `memory-homes.ts` (DS-002), `memory-home-rule.ts` (UC-006, the owner's folder) | DS-002, UC-006 | Inside | Allowed |
| `agent-run-provisioning-service.ts`, `agent-team-run-manager.ts` | `memory-home-rule.ts` | DS-001 | Exists | Allowed |
| `run-folder-discovery`, readiness validator, `run-own-agents-reader`, `memory-file-store`, `removeEmptyNeverStartedRuns`, the run history services | `layout.runRootDirPaths(kind)` | DS-004 | Exists | Allowed |
| `memory-search`, `agent-episodic-catalog` | `memory-homes.ts` | DS-003, DS-006 | Exists | Allowed |
| `context-files/store/context-file-layout.ts` | `memory-homes.ts` | DS-004, attachments | Exists | Allowed |
| `remote-collaboration/inbound/received-files.ts` | `memory-homes.ts` | DS-004, UC-013 | Exists (`peer-started-run-launches.ts`) | Allowed |
| `application-bundles/utils/application-of-definition.ts` | `agent-team-definition/utils/team-local-definition-id.ts` | `applicationIdOfDefinition` | Exists | Allowed |
| `agent-definition/services/agent-definition-service.ts` | `application-of-definition.ts` | Line 79 | Exists | Allowed |
| `startup/app-data-capability-readiness.ts` | `agent-memory/application-memory-capability.ts` | DS-005 | New; a leaf file, imports nothing | Allowed |
| `compositions/application-memory-composition.ts` | `agent-memory/{store/agent-memory-layout,services/memory-home-rule}`, `application-storage/stores/*`, `application-bundles/utils/application-of-definition.ts`, `memory-sync/source/memory-sync-folders.ts` | DS-001, DS-004, DS-005 | Composition root | Allowed |
| `server-runtime.ts`, `start-standalone-application-host.ts` | `application-memory-composition.ts` | DS-005 | Composition root | Allowed |
| `app-data-migrations/app-data-migration-registry.ts` | `agent-memory/store/memory-homes.ts` | The live `MemoryHomesInvalidation` | The registry is the wiring file; the migration sees only the port | Allowed |
| The new migration, `application-short-folders` | `app-data-migrations/frozen/application-folders/*` | DS-005 | Inside | Allowed |
| `memory-sync` | `agent-memory` | - | None today | Forbidden: `agent-memory/services/memory-explorer-source-service.ts` imports `memory-sync`, so this would close a cycle. The composition gives the folders |
| `agent-memory` | `application-storage`, `application-bundles` | - | None today | Forbidden: both reach `agent-memory` through `application-packages` → `services`. The composition gives the two functions |
| `application-storage`, `application-bundles` | `agent-memory` | - | None direct | Forbidden |
| Current code | A migration ID | - | - | Forbidden (capability only) |
| A migration | Current code outside `domain/` and frozen copies | - | - | Forbidden |

The repository's boundary tests were read against this table: `application-framework-boundaries.test.ts` (compositions may import the application stores, as `build-studio-server.ts` does; the run machinery imports no composition), `app-data-migration-boundaries.test.ts` (`frozen/`, `domain/`) and `application-database-opens.test.ts` need no change.

With this the change adds no pair of modules that import each other. The check when done: the import graph of `src/`, type-only imports included, has the same mutual pairs as at the base (62 by the reviewer's count).

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `MemoryHomes.platform`, `.ofApplication(folderName)`, `.list()` | Homes | The platform's home and every application home that exists | Folder name |
| `MemoryHomes.ofRun(kind, runId)` | Run | Its home; the platform when no application home has it | Root kind and run ID |
| `MemoryHomes.placeRun(kind, runId, home)` | New run | Known at once, before its folder exists | Same |
| `MemoryHomes.ofPath(path)` | Path | Its home or null; path text only, no disk | Absolute path |
| `MemoryHomes.runKeyOf(dir)`, `.dirOfRunKey(key)` | Run folder | The search key and back; null outside the homes | Path; key |
| `memoryHomesOf(memoryDir)`, `memoryHomesChanged(memoryDir)` | Process instance | One lookup per data folder; clear it | Memory folder |
| `ContextFileLayout.memoryHomeDirOf(filePath)` | Attachment | The folder of the home the file's path is in, or null; replaces `getMemoryRootDirPath()`. Null: the file is unavailable, as for a path outside the memory today | Absolute path |
| `MemorySyncFolders = () => readonly {kind, rootDir}[]`; `bindMemorySyncFolders(folders)`, `memorySyncFolders()` | Memory Sync | Asked at each scan, because homes appear while the node runs; reading it unbound throws | Kind `agents` or `agent_teams` |
| `new LocalMemoryExportScanner(folders)` | Scanner | `folders` is required | - |
| `AgentMemoryLayout.runRootDirPaths(kind)` | Listings | The root folder of each home | Root kind |
| `new MemoryHomeRule({folderOfApplication, applicationOfDefinition})` | The rule | Both are required | - |
| `bindMemoryHomeRule(rule)`, `memoryHomeRule()` | Process instance | Set by the host; reading it unbound throws | - |
| `MemoryHomeRule.placeNewRun(homes, {kind, runId, applicationId, definitionId})` | New run | Decide and place in the caller's homes (`memoryHomesOf(memoryDir)`), so the rule knows no folder | `applicationId: string \| null` |
| `MemoryHomeRule.homeOfDefinition(homes, definitionId)` | Definition | Home of its owner | Definition ID |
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

`agent-memory` owns homes and the rule. `context-files` and `remote-collaboration` keep their checks and ask for the home. `application-storage`, `application-bundles` stay unaware of memory. `memory-search`, `agent-episodic-catalog`, `run-history`, `memory-sync`, `node-files` are changed only where they list or scope. `app-data-migrations` owns the move.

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
| `agent-memory/services/memory-home-rule.ts` | Add | `MemoryHomeRule`, `bindMemoryHomeRule`, `memoryHomeRule` |
| `compositions/application-memory-composition.ts` | Add | `bindApplicationMemory(appConfig)`; `giveMemorySyncItsFolders(appConfig)`, called by the Studio only (the standalone host runs no Memory Sync) |
| `server-runtime.ts`, `standalone-application-host/start-standalone-application-host.ts` | Modify | Call it after `applyCapabilityReadiness` |
| `tests/setup/platform-memory-homes.ts` | Add | As `no-file-shares.ts`: a rule whose applications have no folder (asking for one throws), so tests of platform runs stay as they are; tests of application runs bind their own |
| `context-files/store/context-file-layout.ts`, `context-files/services/{context-file-read-service,context-file-local-path-resolver}.ts` | Modify | The containment check uses the home of the file; the link protection in `context-file-path-validation.ts` is unchanged |
| `remote-collaboration/inbound/received-files.ts` | Modify | `planFor`: the agent's folder must lie in a home, else it throws as today |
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
| `memory-sync/source/memory-sync-folders.ts` | Add | `MemorySyncFolders` and its process binding |
| `memory-sync/source/{local-memory-export-scanner,memory-sync-service}.ts` | Modify | The scanner takes its folders; `getMemorySyncService()` gives it the bound ones |
| `node-files/phone-file-access.ts` | Modify | `applications/<folder>/memory` |
| `startup/app-data-capability-readiness.ts`, `app-data-migrations/domain/app-data-migration-types.ts` | Modify | `application_memory` |
| `app-data-migrations/migrations/application-memory-folders/{application-memory-folders-migration,memory-owner,application-memory-folders-predecessors}.ts` | Add | The migration |
| `app-data-migrations/migrations/application-memory-folders/stored-run-paths.ts` | Add | Step 7: the moved folders from disk, the listed files and fields, the rewriting. The migration only calls it |
| `agent-memory/services/agent-memory-location-service.ts`, `compositions/{collaboration-composition,failed-turn-continuation-composition,run-failure-facts}.ts`, `agent-execution/runtime/application-conversation-runs.ts` | Modify | No stored folder argument (CR-002) |
| `app-data-migrations/frozen/application-folders/` | Add (partly moved from `application-short-folders/`) | Record A access, naming rule, ID parsers |
| `app-data-migrations/domain/memory-homes-invalidation.ts` | Add | The port |
| `app-data-migrations/app-data-migration-registry.ts` | Modify | Appended entry and its port |
| `autobyteus-web/localization/messages/{en,zh-CN}/memory.ts` | Modify | `memory.global.subtitle` |
| `GLOSSARY.md`; `autobyteus-server-ts/docs/modules/{agent_memory,agent_episodic_catalog,memory_search,application_storage,applications,prompt_engineering}.md`; `docs/design/data_migration_guideline.md` | Modify | Homes; in the guideline: a migration of run folders covers every home, and a migration that moves them lists and corrects every path the moved files store. In `agent_memory.md` also: the migration's description (not "renames only"), where a run's path comes from (lines 118-123), and the table of stored paths beside the storage layout, which the next move can start from. For CR-003: `agent_memory.md` (Semantic Memory, "Runs"), `prompt_engineering.md` ("When The Texts Are Read") and `docs/custom-application-development.md` ("Instructions are read at each agent's start") say that a continued Claude Code conversation keeps the instructions it began with until Claude Code compacts it. For CR-004: `agent_tools.md` and `design/collaboration_model.md` say what search and the global folder cover for an application's agents |

`agent-team-run-manager.ts` (495 lines) and `process-run-supervisor.ts` (505) are at the size limit: the first gets one import and one call; the second needs no change, because the creators take the rule from the process binding by default (the reasons for the binding are in Structural triggers). `build-studio-server.ts` (502) is not touched either: both hosts bind before they build their server.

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
| `storedMemoryDir` of `getStandaloneLocation` (`agent-memory/services/agent-memory-location-service.ts:47`) and the argument in its four callers (CR-002) | Same: always equal to the run's folder since D-3 | The run's folder. The callers keep their check that the record exists |
| `ContextFileLayout.getMemoryRootDirPath` | One memory root no longer covers all runs | `memoryHomeDirOf` |
| `AppConfigLike` in the scanner | It takes folders, not the configuration | `MemorySyncFolders` |
| `FOLDER_OF_KIND` in `top-level-run-rule.ts` | Second copy of the names | `MemoryHome` |
| `semanticMemoryPath`, `globalSemanticMemoryPath` composer inputs | Two fields of one fact | `semanticMemory` |

## Backward-Compatibility Rejection Log (Mandatory)

| Mechanism | Why Considered | Decision | Instead |
| --- | --- | --- | --- |
| Look in the platform's home for an application's older semantic memory | No migration needed | Rejected | The migration |
| Links from the old folders | Every old path, in fields and in texts, would work | Rejected | D-9. A link in the platform's home for each application run would join again what the user wants apart, every listing, sync scan and delete would have to know it, and Windows may refuse it |
| The snapshot store finds pinned media by their last two path parts when it reads | No rewriting | Rejected | It helps only pinned pictures: not those of older histories, attachments, received files or changed files. One rule in one place is the rewriting, as `agent_memory.md` already says |
| Change the old folder's name everywhere in the run's files, texts included | No list of fields | Rejected | It would change signed conversations and the record of what was said (D-9) |
| Correct the files before the rename | No second look at moved runs | Rejected | A stop in between leaves a run in its old place that names a folder that does not exist |
| Store the home of a run in its record or the index | Quick lookup | Rejected | The folder says it (D-2) |
| Follow-up migrations after each run-folder migration | Late predecessors | Rejected | Prerequisites and the capability; D-8 for a run by hand |
| The runner refuses to run a migration again once one that requires it has succeeded | One rule for all repeated runs | Rejected | D-8. It would take Retry away for warnings that a retry really repairs, for example a file that could not be read at the time |
| Give an unexplained shortened folder to the application whose IDs begin alike | Fewer folders left behind | Rejected | Proof only; a wrong owner would mix two applications' memory |
| Copy the platform's global memory into applications | They could read it until now | Rejected | Starts empty: "self-scoped" |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoid |
| --- | --- | --- |
| Create a run | `rule.placeNewRun(homes, {kind: "agent", runId, applicationId, definitionId}); const dir = layout.getStandaloneRunDirPath(runId);` | A creator that joins `applications/<folder>/memory/agents` |
| Scope | `… MATCH ? AND substr(f.run_key, 1, ?) = ? ORDER BY bm25 LIMIT ?` | `textCandidates(…).filter(inHome)` |
| Inside the memory? | `const home = homes.ofPath(folder); if (!home) throw …; inside(home.dir, …)` | `path.relative(memoryDir, folder)` with the platform's folder |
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
   In the same step the two containment checks: attachments and received files.
2. Capability, rule, its composition and the test setup; creators; semantic memory and prompt by home.
3. Search, tool, catalogs; sync with its folders, phone.
4. Frozen move, migration, registry, startup.
5. Texts and docs.

One pull request; no temporary seam remains.

## Key Tradeoffs

- **One migration for everything, waiting for old ones.** On a node with an old failed run-folder migration, applications keep today's place until it is repaired. In return no old migration can harm a moved run.
- **One search index with a scope** instead of one per application: the Memory page needs all of it, and an index per application would load the machinery again for a few runs.
- **A platform agent gets a separate memory per application.** It does not bring its platform lessons into an application (DEC-003).

## Risks

- A stored path field we did not list: that file would not open after the move. Checked by a test that fails for any string value outside the "Kept" rows that still names a moved run's old folder, over run folders written by the real recorders (Guidance).
- A missed place that joins a run path itself: the run would not be found there. Checked by the search for `"agents"`, `"agent_teams"`, `"agent_orgs"` as memory folder names outside `MemoryHome`, Memory Sync's file kinds and the migrations, which must be empty when done (checked at the base: the scanner, `top-level-run-rule.ts`, `memory-file-store.ts` and the layout are the only ones).
- A missed check that a path lies in the platform's folder: the run would be refused there. Checked by a second search outside the migrations: `getMemoryRootDirPath`, and `path.relative(`, `startsWith(`, `inside(`, `isInside`, `resolveUnderRoot` with the memory folder. At the base it finds `context-file-read-service.ts:41`, `context-file-local-path-resolver.ts:146`, `received-files.ts:170`, `memory-search.ts:119`, `semantic-memory-search.ts:72`, `run-folder-discovery.ts:150,234`, all changed here, and `memory-sync/shared/memory-sync-manifest.ts:8` (imported memory, not affected).
- An application's conversation begun before the update can still be told the old knowledge folders, its global one included: on Antigravity and Grok Build for good, on Claude Code until it compacts the conversation (it reuses the instructions of the first request; proven with the real program, `evidence/API-07-claude-resume-prompt.txt`), on DeepSeek Harness before the current ones (`evidence/API-08-deepseek-resume.txt`). What it writes there from then on lies in the platform's folder, where the application's new runs do not read it (the platform's search finds it). Nothing old is lost, and new runs are right. Accepted: requirements, DEC-005. AutoByteus itself composes and passes the current folders at every resume.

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
| UC-006, resume a moved native run whose history has a picture | Fixed | Walked before only to "the run opens": the snapshot named the old folder and the picture was left out of each request without a word. Step 7 (CR-001) |
| UC-006, open an attached file, a changed file or a published file of a moved run | Fixed | The first two were found by the stored path; step 7. The published file opens by its relative path |
| UC-013, open a file another node sent before the move | Fixed | Same |
| UC-006, resume a moved run on each runtime | Pass | Claude, Codex, ACP and Grok sessions belong to the workspace, which does not move. Antigravity's belongs to a folder in the run; it resumes from the new place (probe) |
| UC-006, what a resumed moved run is told | Fixed | Taken for granted before ("composed again at each start"). Composed is not received: Claude Code keeps its recorded instructions. Now stated per runtime in the requirements (CR-003) |
| UC-006, attachments: page, and the agent at a new message | Fixed | The file had to lie in `<data>/memory`, so an application run's was "not found" and silently left out for the agent. Now in its home (AR-001) |
| UC-013, a file from another node | Fixed | Not walked before, because the requirements said such a run cannot delegate; `planFor` would have thrown. Now any home (AR-002) |
| UC-007 | Pass | Migration Plan |
| UC-007, attempt interrupted or failed | Fixed | A recreated folder in the platform's home could block the next attempt; step 6 merges without losing a file |
| UC-007, attempt ended after the renames and before step 7 | Fixed | The next attempt would not have looked at a run already moved; step 7 reads every application home |
| UC-007, attempt ended between runs and definition folders | Fixed | The records that prove a shortened name's owner had moved and were not read; now every home is read (AR-004) |
| UC-007, two local applications that start alike, one removed | Fixed | The guess gave one the other's memory; now proof only (AR-004) |
| UC-007, an old migration run again from Settings | Fixed | It would drop the rows of application runs; D-8 (AR-003). One such migration empties the list on the base already: FU-002 |
| UC-007, late old migration | Fixed | It would drop rows of runs in an application's home; capability added |
| UC-008 | Pass | Record A keeps the name |
| UC-009, UC-010 | Pass | Same relative paths; one more open folder |
| UC-011 | Pass | Rule answers the platform; same text |
| UC-012 | Pass | The standalone host runs the same startup, creators and stores on its data folder |
| Startup order, both hosts | Pass | Migrations → capability → rule bound → server built → never-started runs removed → listen → Memory Sync's worker (a background task after listen) |
| Capability off | Pass | The rule answers before it asks record A, so a held-back `application_storage` does not matter |
| Dependencies | Fixed | Memory Sync and agent memory would have imported each other, and the rule would have reached back through `application-storage`; both now get functions from the composition (AR-005, AR-006) |

## Guidance For Implementation

- Reproduction to start from: the probe test in `prototype/memory-homes-prototype.patch`. Take its ideas, not its code.
- Tests that must exist:
  - Rule: started by an application; owned Agent, owned Team, agent local to an owned Team; shared definition with a binding; platform; capability off.
  - Prompt: each of the five backends for an application run; the platform's prompt byte-identical (AC-003, AC-004).
  - Search, text and meaning: AC-005 to AC-007, both directions, two applications, `wordsNotFound`.
  - Catalogs in two homes, an agent with runs in both; the Memory page's union.
  - Attachments: of a moved and of a new application run, opened by the page and handed to the agent; a link out of the home still refused.
  - Received files: a user-started run of an application's agent gets a file from a peer; a folder outside every home still refused.
  - An unbound rule and unbound Memory Sync folders throw.
  - Migration: F-1 to F-12; a second run changes nothing; a waiting prerequisite; a failed rename and the next attempt, with a recreated semantic folder; bytes of every moved file unchanged except the fields of "Stored paths"; every earlier migration classified.
  - Migration, stored paths (F-13 to F-18), each for an Agent run and a Team member: a picture in the history reaches the request that is sent, with the real snapshot store and sanitizer; the same for a history of v1.5.14, which names `context_files/`; an attached, a received and a changed file open; message text, tool results, reasoning and `published_artifacts.json` are byte-identical; modification times stay; a user's file named `raw_traces_active.jsonl` in `context_files/` is untouched; a stop between rename and step 7, and a write error, are finished by the next attempt; a second run changes nothing. No string outside the "Kept" rows names a moved run's old folder.
  - A moved Claude run that resumes: AutoByteus passes the application's folders, in DEC-002's text, to the SDK. What Claude Code does with them is its own behavior; the evidence of API-07 stays the proof, no test pins it.
  - Real start on made-up released data: moved runs open, resume and are deleted (AC-008, AC-011).
  - Sync scan before and after; phone access to `memory`, and `db`, `logs`, `runtime` still closed.
- Never run the migration on real data or a copy of it. Fixtures are made up; no real IDs, paths or names.
- Release notes, for whoever releases: an application's memory now lies in its own folder; an older version does not see moved application runs. An application's conversation on Claude Code, Antigravity, Grok Build or DeepSeek Harness that began before the update can go on writing knowledge to the platform's folder (Claude Code: until it compacts the conversation); start a new conversation to use the application's. An agent of yours that an application uses starts with an empty knowledge folder there; what it learned before stays in its own.
