# Projects

## Scope And Ownership

The rules are defined in the [Collaboration Model](../design/collaboration_model.md) (CM-6, CM-7); this document describes the mechanics.

Projects are durable, node-local work containers. Each has a unique name, an
optional string description, and described links to absolute folder paths on the
node. It also holds Project Tasks, each with a description, a business status and optional Task-owned context files. Manual authoring and four
selected agent tools use the same services. Status is read-only in the web UI
and writable by the tools.

A Project Task is a **business record**, not an execution child. Saved-ID
delegation starts fresh Agent/Team copies for a Task. The Task side alone
records which agent runs were started for it, as the Task's **agent run
resources**. Execution trees (Team, Org and standalone run history) carry **no
Task information**: they record runs, nesting, creator and source only.

The Task subject also has **Tasks with no Project** (ad-hoc Tasks): a
description-only `delegate_task` from an agent that is not working on a Task
creates one for its copy, so every delegated copy can be closed. They are
execution helpers, not Project work, and are never listed under a Project (see
[Tasks With No Project](#tasks-with-no-project-ad-hoc)).

The Task service owns business status and the agent run resource records. The
shared root lifecycle and runtime owners perform dispatch, admission and exact
release. A Task's status is `TODO`, `IN_PROGRESS`, `DONE` or `CANCELLED`
(`projects/domain/task-status.ts`). `DONE` means the work is finished; `CANCELLED`
means the Task was dropped as not needed, not completed. Both are terminal:
an explicit `DONE` or `CANCELLED` closes every open agent run resource of the Task,
then asks the runtime to stop exactly those runs. Neither is engineering
acceptance nor proof that the stop succeeded. Other status writes do not start
work, and any explicit status may follow any other. Only agents change a Task's
status (through `update_task`); the app only displays it. The run that
assigned closed work can later reactivate it after the Task is reopened (see
[Reactivation](#reactivation)).

The server ships no Project manager agent. Any Agent whose definition selects
the Project tools can manage Projects through the existing Chat or `@`, for
example the agent repository's **Project Task Manager** (`project-task-manager`,
with its `project-task-management` skill) when that repository is configured as
an agent package root. A managing Agent typically selects the Project/Task
tools (`list_projects`, `list_project_tasks`, `search_project_tasks`, `get_project_task`, `create_project`,
`update_project`, `create_task`, `update_task`) plus `list_available_agents`, `delegate_task` and `send_message_to`. It
is not a Project-page panel or a scheduler. This feature does not guarantee
worker completion reports, automatic DONE, scheduling, or a worker self-update
convention.

Earlier builds shipped a built-in Project Task Manager. It is retired, and
startup migration `20261006_remove_built_in_project_task_manager` removes its
installed copy (see the server README).

Projects is always on (projects-always-on): there is no Projects capability
query, mutation or predefined setting. A value of the retired per-node web
visibility flag stored by an earlier release is not read; it lists as an
ordinary, deletable custom setting. Nothing migrates or deletes it. Tools must
be selected explicitly in the agent definition; no task tool is added
automatically, not even to an agent with `delegate_task`. A definition that still
lists the removed `create_or_update_task` gets no task tool from that name.
Neither `create_project` nor `update_project` is added automatically either
(see [Project And Task Agent Tools](#project-and-task-agent-tools)).

## Main Owners

- `src/projects/domain/{models,ad-hoc-task,project-errors,project-task-context,task-execution-resources,project-runs}.ts`
- `src/projects/stores/{projects-layout,project-store,ad-hoc-tasks-layout,ad-hoc-task-store,task-execution-resource-store,task-execution-resource-schema,project-run-store}.ts`
- `src/projects/services/{project-service,project-task-service,task-execution-resource-service,task-root-view-builder,project-run-service}.ts`
- `src/projects/services/project-task-context-drafts.ts` (`ProjectTaskContextDrafts`: Task context upload drafts and
  saved context files for the REST routes) and `task-context-ownership.ts` (`TaskContextOwnership`: the Project/Task
  existence check and the reclaim of a Task's unpublished context bytes, shared by Task writes and drafts), split out
  of `ProjectTaskService` (autobyteus-357)
  (`project-run-service.ts`: the [runs started under a Project](#runs-started-under-a-project))
- `src/projects/changes/{project-change-messages,project-change-publisher,project-change-hub}.ts`
  (the live change feed; see [Live Change Feed](#live-change-feed-and-task-roots))
- `src/projects/runtime/task-execution-resource-release.ts` (DONE's stop request)
- `src/projects/context/project-task-context-store.ts`
- `src/projects/search/project-task-search-service.ts`: Project Task search (see
  [Project Task Search](#project-task-search)) over the [embedding layer](./embeddings.md)
- `src/compositions/collaboration-composition.ts`: the **single** place where
  Projects and the collaboration runtime meet, in the composition root's order
  (autobyteus-461 SR-047): `composeTaskSide` loads the Task records, builds the
  `DelegationIndex` and the run side's `RunTaskRecords` (before the run services);
  `composeCollaboration` then creates `TaskRunControl`, the Project Task service
  with it, the delegation and cross-run owners and the views' owners, and passes
  each to its consumers (no process binding). Its composition step also calls
  `src/compositions/project-run-links-composition.ts`, the one
  place where run history and run execution are bound to Projects (the
  `ProjectRunLinks` (`startedRunsOf`), `RunProjectStarts` and `RunProjectContextReader` ports; see
  [Runs started under a Project](#runs-started-under-a-project))
- `src/agent-collaboration/execution/task/`: the root-neutral dispatch, fence
  and release boundary, reached only through `TaskExecutionResourcePort`
- `src/app-data-migrations/migrations/projects-per-folder-v1/`
- `src/agent-tools/project-tasks/` (shared contract, manifest, native tools)
- `src/agent-tools/mcp/providers/project-task-tools-mcp-adapter-provider.ts`
- `src/api/graphql/types/{projects,project-tasks,project-task-search}.ts`
- `src/api/rest/project-task-context-files.ts`
- `src/api/websocket/projects.ts` (`/ws/projects`)

## Persistence Layout

`ProjectsLayout` is the single path owner for `<appDataDir>/projects/`:

```
<appDataDir>/projects/
└── <projectId>/
    ├── project.json
    ├── project_runs.json                  runs started under this Project (optional)
    ├── drafts/<draftId>/                 temporary uploads before a Task is saved
    └── tasks/<taskId>/
        ├── task.json
        ├── context/                       the Task's saved context files
        └── agent_run_resources.json       agent runs started for this Task (optional)
```

- **Folder names.** Project and Task IDs pass the safe-segment rule (no
  separators, NUL or dot segments) and are URI-encoded before becoming folder
  names, so no path escapes the root.
- **What is listed.** A folder is a Project only if it holds a valid
  `project.json`, and a Task only if it holds a valid `task.json` under a valid
  Project. A Task folder that holds only `agent_run_resources.json`, as left by
  Delete, is not listed.
- **Optional files.** A missing `agent_run_resources.json` means no agent runs
  were started for the Task. A missing `context/` means the Task has no files.
  A missing `project_runs.json` means no run was started under the Project.

`project.json` holds the released Project fields minus `tasks`, plus the Task
key allocation state:
`projectId, name, description, createdAt, updatedAt, workspaces[], taskKeys{prefix, lastNumber}`.

`task.json` holds the released Task fields plus `projectId`, its key, its
title, its dependencies, its parent and its comments:
`taskId, projectId, taskKey, title, description, status, dependsOnTaskIds[], partOfTaskId, createdAt, updatedAt, contextFiles[], comments[]`.
The title is the Task's one-line name, given by its writer: trimmed, not blank,
no length or line limit. The reader requires it; Tasks saved before titles got
theirs once at startup from their description's first non-empty line, cut to
200 characters with "…" (migration `project-task-titles`, after
`projects-per-folder-v1`; nothing else in the file changes). It titles keyed and
unkeyed Task files alike, so a Project that `project-task-keys-v1` could not key
is titled too and is listed with its titles once a later start keys it (keys-v1
keeps the title). A Task file without a title that the migration could not
convert stays unchanged and is not listed.

Tasks with no Project live outside the Projects root, so no Project scan or the
Projects migration gate ever sees them. `AdHocTasksLayout` owns
`<appDataDir>/ad-hoc-tasks/`:

```
<appDataDir>/ad-hoc-tasks/
└── <taskId>/                              ad_hoc_task_<uuid>
    ├── task.json                          {taskId, description, referenceFiles[], status, createdAt, updatedAt}
    └── agent_run_resources.json           same format as a Project Task's
```

An ad-hoc `task.json` stores text only: the delegated description and the
given `reference_files` paths. File contents are never copied. The directory is
additive: a missing directory means no ad-hoc Tasks, and nothing is migrated.

### Reading and writing

- **Reading is tolerant.** `readProjectFile` and `readTaskFile` in
  `project-store.ts` keep recognized fields only. A file whose IDs do not match
  its folders is not a Project or Task. Malformed optional context metadata
  never discards an otherwise valid Task. A Project needs valid `taskKeys` and a
  Task needs a `taskKey` (both supplied by `project-task-keys-v1` for released
  data); an absent `dependsOnTaskIds` means no dependencies, and an absent
  `partOfTaskId` (every file written before "part of") means no parent. The
  writer always writes `partOfTaskId` (`null` when none), so an existing file
  gains it at its next ordinary save; nothing is migrated. An absent `comments`
  means none; only well-formed comments (a positive integer `id`, non-empty
  `createdAt` and `text`) are kept, in ID order. The writer always writes
  `comments` (`[]` when none).
- **Writing is exact and one file at a time.** Writes use the existing per-file
  lock and atomic temp-file-plus-rename. Project create, update and delete
  serialize on one catalog lock, so name uniqueness is checked against the
  current catalog. Each Task update is a locked read-modify-write of its own
  `task.json`. A throwing updater writes nothing.
- **Committed writes are returned.** If a Task write is proven committed but
  releasing its lock fails afterwards, the committed Task is returned with a
  warning. This is bounded in-memory commit proof. It is not a durable journal,
  an fsync or power-loss promise, or a rollback protocol.

### Task comments

A Project Task has a comment thread, `comments: [{id, createdAt, text}]` in its
`task.json`: `id` is the comment's number within the Task (1, 2, 3, …; the
highest + 1, never reused), `createdAt` the server time it was added, `text`
trimmed and non-empty (else `TASK_COMMENT_INVALID`). Comments are only added (no
edit, no delete, no author). They are appended through `ProjectTaskService`'s
shared update body, inside the Task's locked write (`domain/task-comments.ts`
sets the number and time; no input may), so concurrent comments are all kept and
a comment combined with other fields in one `update_task` is one write. A comment
never changes the description; it bumps `updatedAt`. Temp tasks have none
(`TASK_COMMENT_INVALID`). Agents add one with `update_task add_comment`, the app
with the GraphQL mutation `addProjectTaskComment`. Agents read the texts only
(`list_project_tasks` `comments`, delegated work); the app reads the whole thread.
Nothing is sent to any run when a comment is added.

### Task keys, "depends on" and "part of"

- **Key.** Every Project Task has a permanent readable key `<prefix>-<number>`
  (`autobyteus-42`), stored as `taskKey` and never changed (`ProjectStore`
  keeps it on every update). The long `taskId` stays the stored identity (Task
  files, GraphQL arguments, change-feed scope, agent run resources); the key is
  the agent-facing Task ID and the Task page URL ID (see below and the web docs).
- **Prefix.** `ProjectService` reserves a Project's prefix once, in the catalog-
  locked create callback: `taskKeyPrefixOf(name)` (lower case, diacritics removed
  from Latin letters only, each run of non-letter/digit characters → "-",
  trimmed, `project` when empty; `domain/task-keys.ts`), then the smallest free
  `-2`, `-3`, … suffix against every current Project's prefix and every retired
  one. A rename never changes it: `ProjectStore.updateProject` always keeps the
  stored `taskKeys`. Deleting a Project first appends its prefix to
  `<appData>/projects/retired-task-key-prefixes.json` (`{"prefixes": [...]}`,
  under the catalog lock, before `project.json` is removed), so an old key never
  reaches another Task. A missing file means none: Projects deleted before keys
  existed had no keys.
- **Number.** `ProjectStore.createTask` allocates the next number after the
  context step succeeds, under the catalog lock shared by every `project.json`
  writer: it raises `taskKeys.lastNumber` (the highest number ever assigned in
  the Project) and writes the key in the Task's first write. Numbers are never
  reused (deletes leave gaps). Allocation is not a Project edit: the Project's
  `updatedAt` stays and nothing is published for the Project.
- **Depends on.** `dependsOnTaskIds` is the one stored relationship (same-Project
  `taskId`s, set on the later Task). Create and update (`dependsOnTaskIds`
  supplied = replace, `[]` = clear, omitted = keep) are validated against the
  Project's current Tasks before any context step or write, through
  `TaskRelationWrites` and `domain/task-dependencies.ts`: an ID that is the
  Task itself, is not a current Task of the Project, or would close a loop
  (directly or through other Tasks) is rejected with `TASK_DEPENDENCY_INVALID`
  and nothing is written. Relation writes are serialized per Project (the
  in-process `.task-relations` path lock, `ProjectStore.withTaskRelations`), so
  concurrent edits cannot close a loop. Deleting a Task drops it from every
  dependent, keeping their `updatedAt`, and republishes them; a failing cleanup
  is logged (`TASK_RELATION_CLEANUP_FAILED`) and never fails the delete. Readers
  ignore an ID that names no current Task. "Blocked by", "Dependency cancelled"
  and "Required by" are derived by clients and never stored. Dependencies only
  inform: no status, delegation or reopen path checks them.
- **Part of.** `partOfTaskId` is a Task's optional parent: another current Task
  of the same Project, of any status, stored on the part (`null` = none). A
  parent's parts are derived by readers and never stored. Create sets it; update
  replaces it (an ID), clears it (`null`) or keeps it (omitted, decided by value).
  `TaskRelationWrites` validates it with `domain/task-parts.ts` under the same
  per-Project lock as dependencies: the Task itself, a Task that is not a current
  Task of the Project (unknown, another Project's, a Task with no Project), a
  parent that is itself a part, or a parent for a Task that has parts is
  rejected with `TASK_PARENT_INVALID` and nothing is written (one level only;
  that also rules out loops). Clearing always passes. A parent whose own
  `partOfTaskId` names no current Task counts as having no parent. `part of` and
  `depends on` are independent. Create with dependencies or a parent takes the
  lock; one with neither does not. Deleting a Task also clears `partOfTaskId` on
  each of its parts in the same cleanup pass (only when it still names the
  deleted Task), keeping their `updatedAt`. "Part of" never blocks work, and a
  part's status never changes its parent. Its one effect: when an update changes
  a parent's status to DONE or CANCELLED, `ProjectTaskService` then sets each of
  its parts that is TODO or IN_PROGRESS to the same status through its own
  update (closing and releasing their agent runs as for any such change), one at
  a time in key order (`TaskPartClosure`). A part that fails is logged as
  `TASK_PART_CLOSE_FAILED` (project, parent and part IDs), skipped and reported
  as not closed; the parent's result never fails because of a part. A same-status write, a reopen
  and a part's own close never cascade; a part attached to a closed parent keeps
  its status.
- **The agent-facing Task ID.** For a Project Task, agents see and use the key:
  tool results carry it as `taskId`, dependencies as `dependsOn` keys, the
  parent as `partOf` and parts as `parts` keys, and
  agent-facing texts (refusals, the existing-copy assignment message, the
  undelivered-work text) name Tasks by key, or "a deleted Task" when the Task no
  longer exists. Every Task-ID input (`update_task task_id`, `delegate_task
  task_id`, `depends_on`, `part_of`) accepts a key in any letter case or the long ID.
  `TaskReferences` (owned by `ProjectTaskService`) resolves them: the long ID
  exactly, else the key through `ProjectStore.findTaskByKey` (the Project owning
  the prefix, then its Task). After resolution only the long ID travels inward;
  run resources, assignments and the feed stay keyed by it. Saved context data
  (`storedFilename`, `locator`, `localPath`, delegated reference-file paths)
  keeps its stored form. A Task with no Project keeps its ID.

### What is never persisted

- Counts, summaries, availability or display names.
- Context locators, absolute context paths, or client tokens.
- Run shutdown state, liveness, lineage or descriptions, in either the Task
  files or `agent_run_resources.json`. The one address kept is the
  `recipientAddress` of an `assigned` entry (the address it was delegated to,
  shown as the Task root's name); no other entry stores an address.

### Services

`ProjectService` validates names (trimmed, required, case-insensitively unique),
absolute workspace paths, link membership and canonical duplicates. It does not
require workspace registration or folder existence to save an association. Project
reads sort by case-insensitive name, then ID. Views compute `taskCount` and `openTaskCount` (TODO or IN_PROGRESS) from the
Task folders.

Agent mutations use `createProjectRecord` / `patchProjectRecord`, returning the
committed record without Task or workspace-availability enrichment. A patch
merges supplied fields and resolves the complete link list against the current
record inside the existing catalog write callback; adapters never pre-read and
merge. Retained links preserve omitted descriptions in this patch path. The
active UI/GraphQL `createProject` facade calls the same creation write once,
then enriches its view; full-form `updateProject` retains its existing omitted-
description clearing policy. Both paths share pure path validation and link
resolution. Saved links now contain only path and description; no new migration, Task/history write or
locking owner is introduced.

`ProjectTaskService` applies only the supplied fields to the **current** Task.
- Creation requires trimmed, non-empty text and creates a TODO Task with a fresh
  UUID. Creation never reads an existing `agent_run_resources.json`.
- Listing covers the whole explicit Project, optionally filtered by exact
  status, and is ordered by `updatedAt` descending, then `taskId`.
- Unknown IDs fail; a patch never creates a Task.
- Meaningful text, status or file changes bump only the Task's `updatedAt`.
  Same-value patches preserve it.
- Task operations never change the parent Project's metadata or timestamps.

### Delete

- **Task Delete** removes the Task's `task.json` and `context/`, and keeps its
  `agent_run_resources.json`.
- **Project Delete** removes `project.json` first, then `drafts/` and every
  Task's `task.json` and `context/`, and keeps every `agent_run_resources.json`
  and the Project's `project_runs.json`. With the Project gone, its started runs
  are listed only in Workspaces, and a restored run gets no `## Project` section.

Keeping these files preserves closure and history (a deleted Task's work cannot be reactivated). Delete adds no stop
and no guard: still-open work continues under the normal runtime lifecycle. After the commit, both deletes tell
Project Task search to forget the Task's (or the whole Project's) search-index entries. That call never fails the
delete and never waits for indexing. New
Tasks get fresh UUIDs, so they never reuse a deleted Task's ID.

### Runs started under a Project

A top-level Agent or Team run can be **started under a Project** (from the left
panel's Projects mode or the New chat chip; see the
[frontend](../../../autobyteus-web/docs/projects.md#projects-mode-in-the-left-panel)).
`projects/<projectId>/project_runs.json` records those runs. It is the only
record of that fact: run metadata, the Agent and Team history index rows and the
Team tree carry no Project.

```jsonc
{ "projectId": "project_…",
  "runs": [ { "root": { "kind": "agent" | "agent_team", "runId": "…" }, "linkedAt": "…" } ] }
```

- **Owner.** `ProjectRunService` is the only writer (`ProjectRunStore` reads and
  appends; `ProjectsLayout` owns the path). Its in-memory view is loaded once in
  the Task resources' composition step, before any run is admitted or restored.
- **When it is written.** Once, at creation, before the run's own records:
  `prepareAgentRun` / `createAgentRun` (input `projectId`) allocate the run id,
  call `RunProjectStarts.recordStart`, then write metadata and the index row;
  `createAgentTeamRun` (input `projectId`) records in
  `AgentTeamRunManager.createTeamRun` before the Team tree. An unknown Project is
  refused with `PROJECT_NOT_FOUND` before any run record exists; the start
  result is the existing `{success: false, message}`. Entries are only
  appended, never rewritten; a run is in at most one Project's file.
- **Entries without a run.** A creation that fails after the record, a prepared
  run that expires, or a deleted run leaves its entry. Readers join entries with
  the runs that exist, so such an entry lists nothing; there is no cleanup.
- **Reading.** Tolerant: an invalid entry is skipped with
  `PROJECT_RUN_ENTRY_IGNORED`; an unreadable file lists no started runs for that
  Project and is logged once (`PROJECT_RUNS_UNAVAILABLE`). Writes use the
  per-file lock and atomic temp-file-plus-rename, as Task files do.
- **Who reads it.**
  - `ProjectRunLinks.startedRunsOf(projectId)`: the
    [`projectRunHistory`](./run_history.md#project-run-history) query.
  - `RunProjectContextReader.contextOfRun(root)`: the run's config builders, on
    every start and restore, give the run its Project with the Project's
    current name, which the prompt renders as the
    [`## Project` section](./prompt_engineering.md#runtime-instruction-ownership).
    Team members read it by their Team's run id. Org members and Task copies get
    none.
- **Older builds.** They never open the file: a Project folder is listed by its
  `project.json`, and other files in it are not read. After a rollback the runs
  are listed in Workspaces as before.

## One-Time Migration And The Projects Gate

Released data lived in the single array file `projects/projects.json`, plus
`task_context_files/` and `task_context_drafts/`. The STARTUP_ONLY app-data
migration `20261005_projects_per_folder_v1` (`projects-per-folder-v1`,
`requiredOnStartup`) moves it once into the layout above:

| Before (released) | After |
| --- | --- |
| `projects.json` row (with `tasks[]`) | `<projectId>/project.json` and `<projectId>/tasks/<taskId>/task.json` |
| `task_context_files/<pid>/<tid>/` | `<pid>/tasks/<tid>/context/` (directory rename) |
| `task_context_drafts/<pid>/<draftId>/` | `<pid>/drafts/<draftId>/` (directory rename) |
| `projects.json` | `projects.pre-folders.json` (the retained original, never read again) |

How the migration behaves:
- **Frozen Project readers.** It reads the source only through
  `released-projects-array-v1.ts`. Project target classification, equality and
  post-write validation use `released-project-folder-v1.ts`, retaining the
  released four-field workspace entries. Task targets use the frozen
  `readReleasedTaskFileV1` in the same file.
- **Skips.** Invalid rows or Tasks, a duplicate `projectId`, and conflicting
  existing targets are `SKIPPED` with a warning and preserved. The unshipped
  dev `{taskLifetimes}` row is skipped silently as known residue.
- **Failure.** An unparsable source or an I/O failure is `FAILED`, and the
  sources stay unchanged.
- **Retry.** A retry recognizes completed targets and redoes only the rest.
  There are no backups, hashes or journal.
- **Cleanup.** The old context and draft roots are removed only when empty.

**No lockout.** Startup never waits on Projects. While `projects.json` still
exists (migration not completed), **only Projects** rejects, with
`PROJECTS_MIGRATION_PENDING` ("Projects data is being upgraded; restart the app
to finish. Other features keep working."). Chat, agents and everything else
keep working. Un-migrated data is never shown as an empty Project list. Current
code checks only that `projects.json` **exists**; it never reads the old shape.

**Maintenance obligation (data_migration_guideline §4).** The Project and Task
target readers are frozen inside the migration; do not reconnect them to the
current tolerant readers. The migration still imports current `ProjectsLayout`.
Before changing it, freeze its released behavior inside `projects-per-folder-v1`.
Keep historical classifiers/fixtures unchanged and rerun migration/startup coverage.

### Task keys for released data (`project-task-keys-v1`)

The STARTUP_ONLY migration `20261017_project_task_keys_v1` (`requiredOnStartup`,
prerequisite `20261005_projects_per_folder_v1`) gives released per-folder data
its keys once:

- **Plan.** Projects already holding valid `taskKeys` reserve their prefixes
  first. Unkeyed valid Projects follow in creation order (`createdAt`, then
  `projectId`), each taking the frozen prefix rule plus the smallest free
  suffix, so the older Project keeps the plain prefix. Each Project's valid Tasks
  are numbered from 1 in creation order (`createdAt`, then `taskId`).
- **Frozen shapes.** Candidates are classified only through
  `released-project-files-v2.ts` (the readers at `c600028072`); the prefix rule
  is frozen in `task-key-prefix-v1.ts`. Current `readProjectFile` /
  `readTaskFile` are imported only to validate the output.
- **Writes.** Each write adds `taskKey` (Tasks first) or `taskKeys` (the
  Project's marker, last) to the parsed file, keeps every other key and value,
  and replaces the file atomically. No backups or journal.
- **Dispositions.** An invalid `project.json` or `task.json` is preserved and
  skipped with a warning (it was already not shown); a folder without
  `project.json` or `task.json` is not a candidate. A Task already holding a
  different key fails that Project before anything of it is written.
- **No lockout.** A Project that cannot be keyed keeps no marker, stays
  preserved and hidden (the current reader requires `taskKeys`), and the rest of
  Projects and all new work keep working. A restart retries; Tasks already
  carrying their planned key are recognized, so an interrupted attempt finishes
  with the same keys. A second start after success changes nothing.
- **References (guideline checklist item 8).** `dependsOnTaskIds`, `partOfTaskId` and agent run
  resources reference `taskId`, which the migration never changes; keys are not
  referenced by any stored data.

## Agent Run Resources

Each Task's `<projectId>/tasks/<taskId>/agent_run_resources.json` (for a Task
with no Project, `ad-hoc-tasks/<taskId>/agent_run_resources.json`) is the
**only** record of the delegated runs (agent runs and team runs) that worked on
that Task, and the one record of each delegation (contract §3.1). In code these
are *task execution resources* (`TaskExecutionResource`,
`TaskExecutionResourceService`): the in-memory entry calls the run `execution`,
the Team coordinator `teamCoordinatorAgentRunId`, and the list
`executionResources`; only `task-execution-resource-schema.ts` maps the persisted
names. Startup migration `20261111_delegated_runs_own_runs_v1` (autobyteus-461)
converted the older fields (`hostRoot`, `assignedBy`, role `delegated`).

```jsonc
{ "taskId": "project_task_…",
  "agentRunResources": [
    { "role": "assigned",
      "delegatedFrom": { "delegatingRun": { "kind": "agent", "runId": "<manager run>" }, "delegatorAgentRunId": "<manager run>" },
      "recipientAddress": "/product_team",
      "agentRun": { "kind": "team", "teamRunId": "…", "coordinatorAgentRunId": "…" },
      "linkedAt": "…", "start": "started", "closedAt": null },
    { "role": "subWork",
      "delegatedFrom": { "delegatingRun": { "kind": "agent_team", "runId": "…" }, "delegatorAgentRunId": "…" },
      "recipientAddress": "/image_maker", "agentRun": { "kind": "agent", "agentRunId": "…" },
      "linkedAt": "…", "start": "failed", "startError": { "code": "…", "message": "…" }, "closedAt": null } ] }
```

| Field | Meaning |
| --- | --- |
| `role` | `assigned`: a non-owned run's (e.g. the Manager's) `delegate_task(task_id)`, or, for a Task with no Project, the described `delegate_task` that created it. `subWork`: an open owned run's `delegate_task` without a task_id (formerly `delegated`). `broughtIn`: legacy only: stored entries stay readable; nothing writes new ones. |
| `delegatedFrom` | `{delegatingRun: {kind, runId}, delegatorAgentRunId}`: the run of the agent that delegated (one hop) and that agent. On an `assigned` entry the delegating run is the Task's assigner. Equal to the delegated run's own `delegatedFrom`. |
| `recipientAddress` | The address the run was delegated to, a name in the delegator's space; on every entry. |
| `agentRun` | `{kind: agent, agentRunId}` or `{kind: team, teamRunId, coordinatorAgentRunId}`. |
| `nodeId`, `members` | A run on a peer node only: the peer, and for a team its members by run ID and their own address (`/lead`). |
| `linkedAt` | Written **before** any resource is acquired, so DONE always reaches work that is still starting. |
| `start` | `starting`, then `started` or `failed` (with `startError`). Set once. |
| `closedAt` | `null` while open. DONE sets it on every open entry. Only a [reactivation](#reactivation) sets it back to `null`, on the run's last `assigned` entry. |

Each entry is one **assignment period** of one run for this Task. Entries are
only ever appended, so file order is link order.

Rules for the file:
- Its `taskId` matches its folder.
- A copy may appear more than once (one entry per period, e.g. A → B → A), but
  it has **at most one open entry, and only its last entry may be open**. Every
  rule that acts on a copy within a file (start settle, reopen, the inherited
  link's creator check) acts on the copy's last entry; earlier periods are never
  rewritten.
- A copy may have entries in several Task files: closed in all but its
  **current Task**.
- Write preconditions are evaluated from the content read under that file's
  lock, never from the in-memory view. These cover the creator being open,
  the copy's open entries, and the open set that DONE closes.
- At composition, the server loads every
  `projects/*/tasks/*/agent_run_resources.json` and
  `ad-hoc-tasks/*/agent_run_resources.json` into one in-memory view
  (`TaskExecutionResourceService`; locations are `{projectId: string | null, taskId}`).
- Existing files already satisfy these rules (each copy appears once in one
  file), so they load unchanged. An older build that reads a file holding two
  entries for one copy treats that Task's file as damaged and assumes one Task
  per copy; downgrading after a copy was reused is not supported.

### Current Task of a copy

A copy has one **current Task**: the Task of its open entry, or, when every
entry is closed, the Task of its entry with the latest `linkedAt` (a tie goes to
the greater Task ID). `TaskExecutionResourceService` alone owns this rule;
every ownership question reads it:
- the owner of an agent is decided by the **innermost** copy of its containment
  chain that belongs to a Task, by that copy's current Task (closed sub-work of
  an earlier Task inside a reused Team copy stays closed);
- a copy is open or closed by its current entry;
- a run's children are the runs whose entry names it as `delegatingRun`; a child
  whose current entry is open is a row of its delegating run's tree, and of each
  tree above it (the `DelegationIndex`, built from these entries at startup and kept
  current by every Task change; `RunTreeView` builds the rows; autobyteus-461). No
  run stores this list; a damaged Task contributes none until it is readable again;
- DONE or CANCELLED stops only runs whose current Task is the closing Task.

Two open entries for one copy can only come from damaged data: the latest is
used and `TASK_AGENT_RESOURCE_CONFLICT` is logged.

### Current Task of a Task worker

A **Task worker** is a copy that is its current Task's
[root](#task-roots) (that Task's latest `assigned` entry). Sub-work copies
(`subWork`, legacy `broughtIn`) and converted unowned runs are no Task's root.
`TaskExecutionResourceService.rootTaskLocationOf(execution)` answers a copy's
current Task location only when the copy is that Task's root, from the
in-memory index (no scan of Task files); otherwise null. It never throws.

`ProjectTaskService.currentTasksOfTaskWorkers(workers)` is the only Projects
read built on it (delegated-copy-task-locator). It waits for `load()`, then for
each `{agentRunId}` or `{teamRunId}` reads the Task's change view and answers
`{execution, task: {taskId, projectId, title, description, status} | null}` (`title` null for a Temp task)
(`TaskWorkerTaskResult` / `TaskWorkerTaskView` in `domain/models.ts`;
`projectId` null means a Task with no Project). `task` is null when the copy is
no Task's root, or when its Task or that Task's Project no longer exists. A
closed (DONE or CANCELLED) current Task is still answered. One worker never
fails the batch: an unexpected read error is logged as
`TASK_WORKER_TASK_READ_FAILED` and that worker answers null. The read never
writes, wakes or starts anything. GraphQL exposes it as
[`taskWorkerTasks`](#graphql-and-rest); clients keep the answer live from the
[change feed](#live-change-feed-and-task-roots) (a `task_upserted` whose `root`
names the worker, or any change to the cached Task or its Project, means
re-read), so no new feed message exists for it.

### Damaged file (Q-3)

A damaged file is one that is unreadable, invalid, or whose `taskId` does not
match its folder. It puts its Task in the **damaged set**. The server starts
normally and logs `TASK_AGENT_RESOURCES_UNAVAILABLE` once per damaged file.

The rest of the app keeps working: Chat, the Projects screens, Task
create/edit/delete, changes to an open status (TODO or IN_PROGRESS), and every
Task whose file is readable.

These operations fail with `TASK_AGENT_RESOURCES_UNAVAILABLE`, whose message
names the file and says to fix or restore it and restart:
- assign, DONE and CANCELLED for the damaged Task;
- while the damaged set is non-empty, description-only `delegate_task` by a
  non-owned sender (rejected up front, before planning or resources);
- while the damaged set is non-empty, waking, messaging or restoring a copy
  that is not in the view.

Recovery: there is no self-repair and no automatic reload. Fix or restore the
file and restart.

## Project And Task Agent Tools

Inputs use snake_case; result fields use camelCase. Native tools and Agent
Tools MCP share the parsers, manifest, services and error projection. Each tool
is selected per agent definition; none is added automatically.
A list or object argument (`workspaces`, `context_files`, `depends_on`) written as
JSON text is accepted as the list or object it spells, on both surfaces
([Tool Arguments Written As JSON Text](agent_tools.md#tool-arguments-written-as-json-text));
other text, such as `""` or `"a.md"`, is refused as a wrong type.

| Tool | Exact input / behavior | Result object |
| --- | --- | --- |
| `list_projects` | `{}` only; list all node-local Projects with their linked folders, no selection or mutation | `{projects: [{projectId, name, description, workspaces: [{workspaceRootPath, description}]}]}` (empty fields left out) |
| `list_project_tasks` | Required `project_id`; optional exact `status`: TODO, IN_PROGRESS, DONE or CANCELLED | `{projectId, tasks: [...]}`: short entries |
| `get_project_task` | Required `project_id` and `task_id` (a key in any letter case, or the long ID, of that Project); a worker reads only the Task it works on (see below) | the Task in full `{projectId, taskId, title, status, description, dependsOn, partOf, parts, comments, contextFiles, assignments, closedAssignments}` |
| `search_project_tasks` | Required `project_id` and `query` (a sentence or a few words); optional `limit` 1–30 (default 10). Searches by meaning and by exact text (see [Project Task Search](#project-task-search)) | `{projectId, tasks: [{taskId, status, partOf, parts, title, match, commentCount}], meaningSearch?: {state, note}}` |
| `create_project` | `{name, description?, workspaces?}` (no `project_id`); creates a Project | `{project: {projectId, name, description, workspaces: [{workspaceRootPath, description}]}}` |
| `update_project` | `{project_id, name?, description?, workspaces?}`; patches a known Project, at least one change | `{project: {...}}` (same shape) |
| `create_task` | `{project_id, title, description, context_files?, depends_on?, part_of?}` (**omit status**, no `task_id`); creates a TODO Project Task with the Project's next key; a missing or blank title fails with `TASK_TITLE_REQUIRED` | `{task: {...}}` |
| `update_task` | `{task_id, title?, description?, status?, context_files?, depends_on?, part_of?, add_comment?}` with **no `project_id`**; the Task ID alone (a Project Task's key or long ID, or a Task with no Project's ID) identifies the Task. Its description also tells an agent how to close a Task a description-only delegation created and how to reopen a closed Task | `{task: {...}}` |

`update_project` preserves omitted fields. A blank Project
description clears it; unknown IDs never create. `create_project` rejects
`project_id` as an unsupported argument; `update_project` without `project_id`
returns `PROJECT_TOOL_ARGUMENT_INVALID`. Names are trimmed, nonblank
and unique case-insensitively. Creation defaults to blank description/no links.
`workspaces?: [{workspace_path, description?}]` is a **complete replacement list**,
not append; omission preserves all links and `[]` unlinks without deleting
folders/registrations. Paths must be absolute on the current node, trimmed and
canonicalized without shell expansion, realpath or filesystem-existence checks.
Retained links preserve omitted descriptions; blank description clears it. New
links default to blank description. Registration is not a prerequisite, and a
Project save never registers or creates the referenced folders. `workspaces: "[]"`
(the text) unlinks as `[]` does; `workspaces: ""` is refused, so an empty string
never unlinks every folder. Null/wrong types,
old ID rows, unknown row/top-level keys and canonical duplicate paths fail before
mutation; a create without a name returns `PROJECT_NAME_REQUIRED` and an empty
patch returns `PROJECT_PATCH_REQUIRED`. The acknowledgement
contains committed metadata and path/description links, not Task counts,
availability or a work assessment.

Every result follows the [Tool Result Rule](agent_tools.md#tool-result-rule): a
field with no value (`null`, `""`, `[]`, `{}`) is absent, and the JSON is compact.

`list_project_tasks` stays global: it returns every Task in the Project, with
an optional `status` filter, `projectId` once at the top. By default each Task
is a **short entry**: `taskId` (its key), `title`, `status`, `dependsOn` (the keys
of the Tasks it depends on that still exist), `partOf` (its parent's key),
`parts` (the keys of its parts, in key number order), `commentCount`, and its
open `assignments` (or `assignmentsUnavailable`).

`get_project_task` reads **one Task in full**: the short entry's fields plus the
full `description`, `comments` (their texts, oldest first; no numbers or times),
`contextFiles: [{name, path}]` (the display name and the local path to read it
by) and `closedAssignments`. Its `task_id` is resolved within `project_id`; a Task
of another Project, an unknown one or a Task with no Project fails with
`TASK_NOT_FOUND`. **Scope:** a caller that works on a Task reads only that Task:
the Task its copy works on now, as `ownerOf` answers for the caller's run (a task
agent, every member of a task team, the agents a worker delegated to; a copy
holding several open Tasks works on the latest given to it). Any other Task,
its parent included, fails with `TASK_READ_OUT_OF_SCOPE` ("You work on <key>; you
can read only that Task.") and no data. When the caller's Task can't be told
(damaged run data) the call fails with `TASK_AGENT_RESOURCES_UNAVAILABLE`; it is
never read without a scope. A caller on no Task reads any Project Task. The
member's Task capability (`MemberTaskCapability.ownedTaskOf`) answers the scope on
both routes. A worker's first message for a saved Task names it: `Task: <key> in
Project <projectId>`, and says `get_project_task` reads it again.

Assignments:
- `assignments` (and `closedAssignments` from `get_project_task`): the Task's open `role: assigned`
  entries (`closedAt: null`), from any Manager, and every closed one (one per
  earlier assignment period, in link order). Each names the copy for what it
  is:
  - an Agent copy: `{kind: "agent", agentRunId, assignedBy, outcome}`;
  - a Team copy: `{kind: "team", teamRunId, teamCoordinatorAgentRunId, assignedBy, outcome}`.
  - `outcome` is `accepted` (started), `not_confirmed` (starting) or `failed`.
- `assignmentsUnavailable: true`, when that Task's `agent_run_resources.json`
  is damaged. An empty list is never shown in its place.

The result omits workers' internal `delegated`/`broughtIn` runs, timestamps and
raw lifetime or stop diagnostics. Those runs stay visible in the app's run
views. Acceptance is not completion. The purpose is continuity across chats and
Managers and avoiding duplicate work: message a copy with `send_message_to` and
an agent run ID (`agentRunId`, or a Team's `teamCoordinatorAgentRunId`), and
give the copy that did a DONE Task a follow-up Task with `delegate_task` and its
`teamRunId` / `agentRunId` (see [Follow-up Task to an existing
copy](#follow-up-task-to-an-existing-copy)).

`create_task` and `update_task` return `{task: {projectId, taskId, title, status, dependsOn, partOf}}`
(`taskId` is the key; `dependsOn` lists keys; `partOf` is the parent's key), and
`{task: {taskId, status}}` for a Task with no Project (its ID; no `projectId`, `title`, `dependsOn`
or `partOf`; a `title` for it fails with `TASK_TITLE_INVALID`). When the call attached context files, `task` also has
`attachedContextFiles: [{name, path}]`: exactly the files this call attached,
in argument order, in the same shape as full list entries. When an `update_task` that set a parent to DONE or CANCELLED also closed
its open parts, `task` has `closedParts`: the keys of the parts it closed (absent when none),
and `partsNotClosed`: the keys of the parts it could not close (absent when none). An added
comment adds nothing to the result: a successful call means the comment was added.

`add_comment` (update only, Project Tasks only) is the text of one new comment,
appended at the end of the Task's comments; the description is not changed, and
each call adds one comment. An `add_comment`-only patch is valid. Blank text, a
Task with no Project or a non-string fails (`TASK_COMMENT_INVALID`, or
`PROJECT_TOOL_ARGUMENT_INVALID` for a non-string) and nothing in the call is
written, including a status in the same call.

`depends_on` (create and update) is an array of Task references (keys or long
IDs) of the same Project; on update it replaces the saved list (`[]` clears,
omitted keeps; a `depends_on`-only patch is valid). Each reference is resolved
to its stored ID, then the Projects dependency rules apply (no self, no loop,
updates serialized per Project). A reference that names no current Task of this
Project (unknown, another Project's, a Task with no Project) and `depends_on` on
a Task with no Project fail with `TASK_DEPENDENCY_INVALID`, and nothing is
written. Dependencies only inform: no tool refuses or delays work because of them.

`part_of` (create and update) is one Task reference (a key in any letter case or
the long ID) of the same Project; on update it replaces the parent, `""` clears
it, and omitted keeps it (a `part_of`-only patch is valid). `create_task
part_of=""` is an argument error. The reference is resolved to its stored ID and
the "part of" rules apply; a refusal, and `part_of` on a Task with no Project,
fail with `TASK_PARENT_INVALID` and nothing is written. It is a recorded-business
acknowledgement, not an assessment or proof of a stop. Update resolves the Task
through `ProjectTaskService.updateTaskById`: first a direct read of
`ad-hoc-tasks/<taskId>/task.json` (no scan, no Projects gate), otherwise the
Project Task with that long ID found across Projects, otherwise by key. Create goes through
`ProjectTaskService.createTaskWithLocalContextFiles`. The Projects page's
`createTask` / `updateTask({projectId, taskId, ...})` stay the draft-based,
Project-only boundary; local paths never travel on those GraphQL commands.

`context_files` attaches context files to a Project Task (see
[Task Context Bytes](#task-context-bytes)):
- It is an optional array of absolute local file paths on the current node,
  accepted in both modes. Each file is copied into the Task's saved context at
  call time, with its file name as the display name. The Task never refers to
  the source again, and the source is never changed or deleted.
- It is **additive**: a patch appends the copies to the Task's existing files,
  which are always kept. A patch may consist only of `context_files`. Agents
  cannot remove or replace files; users do that in the app. Attaching the same
  source again saves another copy.
- Each path must be normalized and absolute, and name an existing, readable
  regular file (symlinks to files are followed), as for
  `delegate_task.reference_files`. Paths within one call must be unique.
- Any file type is accepted (autobyteus-101): `.patch`, `.log`, `.zip`, `.ts`, a
  file without an extension. Its recorded type comes from its extension, else
  `application/octet-stream` (see
  [context-file type](../FILE_RENDERING_AND_MEDIA_PIPELINE.md#context-file-type)). There is no size limit (see
  [context-file size](../FILE_RENDERING_AND_MEDIA_PIPELINE.md#context-file-size)).
- All or nothing: if any entry is invalid, the call fails, naming the path, and
  changes nothing (no Task created, no text/status change, no DONE closure, no
  file added).
- A Task with no Project cannot have context files; `context_files` on one
  fails with `TASK_CONTEXT_INVALID`.
- A later `delegate_task({task_id})` hands the saved copies to the worker as
  reference files, like files attached in the app.

Each listed context file is `{name, path}`: its display name and its local
path. `path` is included only when the Task authority validates the physical
saved bytes. It is a server-local path, not guaranteed to be reachable by a
remote consumer. Missing bytes never produce a fabricated `path`.

Task input validation (Project rules are above):
- Presence matters: a null or blank `project_id` or `task_id` is invalid, not a request to
  create. A null, blank or non-string `title` or `description` is invalid
  (`TASK_TITLE_REQUIRED` / `TASK_DESCRIPTION_REQUIRED` for a blank one).
- Unknown input keys are rejected. `project_id` together with `task_id` is an
  unsupported argument (`PROJECT_TOOL_ARGUMENT_INVALID`); create without
  `project_id` fails the same way. Unknown Task IDs fail with `TASK_NOT_FOUND`.
- An empty patch fails with `TASK_PATCH_REQUIRED`, an invalid status with
  `TASK_STATUS_INVALID`, and any status supplied on creation with
  `TASK_CREATE_STATUS_UNSUPPORTED`. A patch whose only change is
  `context_files: []` is empty.
- `context_files` that is not an array (a JSON list written as text counts as the
  list), or has a non-string or blank entry,
  fails with `PROJECT_TOOL_ARGUMENT_INVALID`. A path that is not normalized and
  absolute or is listed twice fails with `TASK_CONTEXT_INVALID`, naming the path. A missing, non-regular or
  unreadable file, or one that cannot be copied, fails with
  `TASK_CONTEXT_FILE_UNAVAILABLE`.
- There is no batch update, workspace discovery/registration, context
  removal/edit tool, or implicit Project binding.

Exposure:
- The tool names are opt-in in both native and session MCP exposure: no task
  tool is in `automaticCollaborationToolNames`, so an agent has `create_task`
  and/or `update_task` only when its definition lists them (every runtime).
  Collaboration texts (`delegate_task`, `send_message_to`, the `@` note,
  reactivation errors) name no task tool; closing and reopening guidance lives
  in `update_task`'s own description.
- They need no collaboration-member context.
- Their first-party names are protected against configured MCP collisions.
- Selecting one does not expose the others. Unselected tools stay absent or
  rejected. No retired task tools and no category-wide exposure are restored.
- Discovery, `delegate_task` and `send_message_to` remain separate operations.

Errors:
- Known domain errors keep the shape `{error: {code, message}}`. Unexpected
  tool failures are logged and redacted as `PROJECT_OPERATION_FAILED`.
- MCP sets `isError` on tool failure and returns matching JSON
  text/structuredContent. Native tools use the same business projection.
- Session and local-admission failures remain transport-owned.
- If a mutation's result cannot be confirmed, `PROJECT_OPERATION_UNCONFIRMED`
  asks the caller to check the saved Project or Task before repeating. An exception is not
  proof of rollback.

See [Agent Tools MCP](agent_tools_mcp_server.md) for session lifecycle and access.

### Project Task Search

`search_project_tasks` and the board search (GraphQL `searchProjectTasks`) share `ProjectTaskSearchService`. It reads
the Project's current Tasks from `ProjectTaskService` on every search, so deleted Tasks never appear and statuses are
current, and returns matches best-first in two tiers:

1. **Exact:** every Task whose title, description or one of whose comments contains the trimmed query, case-insensitively.
   They are ordered by meaning score when meaning search is ready, then latest update first.
2. **Meaning:** the Tasks the [embedding layer](./embeddings.md) finds nearly as relevant as the best one (at most 20,
   and none when even the best one is not clearly relevant), over all of the Project's Tasks, Cancelled ones included.

Only the description is indexed (the title is found by exact text; open Tasks first, then the most recently updated); comments are found by exact text
only, and adding one changes nothing in the index. The first search of a Project, or
the first after a model change, indexes its Tasks in the background; meanwhile, and whenever meaning search is
unavailable, the exact tier still answers. Once the model is on disk, a created or edited Task's Project is also
indexed in the background about 3 s after the write, with no search (see [embeddings.md](./embeddings.md)). An edited Task is found by its new text at once by exact match and by
meaning when it is indexed again (a second or two for the default model); it is never matched by its old text.

The tool returns at most `limit` Tasks: `taskId` is the Task's key, `status` its current status, `title` its title,
`match` `exact` or `meaning`, and `commentCount` when the Task has comments. On first use it waits up to 30 s for
meaning search to be ready. `meaningSearch` is absent when meaning search was used, or `preparing`/`unavailable` with
a `note` saying why and which results are exact text matches only. A blank `query`, unknown arguments and a `limit` outside 1–30 fail
with `PROJECT_TOOL_ARGUMENT_INVALID`; an unknown Project fails with `PROJECT_NOT_FOUND`.

## Saved-ID Delegation And Agent Run Resources

`delegate_task` has three strict input modes. The first two spawn a new copy
from an address; the third gives a saved Task to an existing copy (see
[Follow-up Task to an existing copy](#follow-up-task-to-an-existing-copy)):

- Described work: `{recipient_address, description, reference_files?}`. From
  an agent that is not working on a Task, the copy is assigned to a new Task
  with no Project and the result also carries its `task_id` (see
  [Tasks With No Project](#tasks-with-no-project-ad-hoc)). From Task work, the
  copy is that Task's `delegated` sub-work and no `task_id` is returned.
- Linked saved work: `{recipient_address, task_id}` only, for **Project Tasks**
  only (an ad-hoc Task ID is `TASK_NOT_FOUND`). No `project_id`, description or
  reference_files override is accepted. Blank, unknown or ambiguous Task IDs,
  DONE or CANCELLED Tasks and unavailable saved files fail without spawning anything as a
  fallback.
- Existing copy: `{target_team_run_id, task_id}` or `{target_agent_run_id, task_id}`,
  exactly one copy ID and nothing else.

The result names the copy for what it is (DEC-008, no alias):
- an Agent copy: `{delegated: true, target_kind: "agent", target_agent_run_id, task_id?}`;
- a Team copy: `{delegated: true, target_kind: "team", target_team_run_id, target_team_coordinator_agent_run_id, task_id?}`;
- nothing started (or, for an existing copy, its work was not delivered): `{delegated: false, message}`.

`task_id` is present only when the delegation created a Task with no Project.

Linked dispatch resolves the unique current node-local Task and copies its saved
description and the paths of its saved context files into the ordinary work
packet (on one node the files themselves are not copied; to a copy on another node
they are, [CM-14](../design/collaboration_model.md)), with the Task's comments after the
description as a "Comments:" block of their texts, oldest first, as `- ` bullets
(no block when there are none; the same for an existing copy). Later Task
edits do not rewrite work that was already delivered. Each call allocates a
fresh copy. The TeamRun identity and the coordinator's ingress AgentRun
identity remain distinct, and the result names both. Messages go to an agent
run ID (`target_agent_run_id`, or a Team copy's
`target_team_coordinator_agent_run_id`), never the definition address; a later
Task goes to the copy by `target_team_run_id` / `target_agent_run_id`.

### Folder of a new copy

A new **local** copy runs in a folder chosen by its Task's Project
(`projects/services/project-new-delegated-run-folder.ts`, `projectFolderForNewDelegatedRun`;
autobyteus-97):

- **The Task belongs to a Project with a linked folder:** the copy runs in the
  Project's **first** linked folder. This holds for saved-Task delegation and for
  sub-work (a worker's `delegate_task` without `task_id`, which joins its Task),
  from Agent, Team and Org roots, for catalog copies and an Org's configured
  placements. A Team copy has one folder: its default and every member. The
  delegating run keeps its own folder.
- **The Project has no linked folder, or the Task has no Project** (a Temp task):
  the copy takes the top-level run's folder, as before.
- **The first link is not an existing folder on this node** (moved, deleted, or a
  file): the delegation is refused with `TASK_PROJECT_FOLDER_UNAVAILABLE`, "Project
  "<name>" has the linked folder "<path>", which is not an existing folder on this
  node. Fix the Project's link, or link another folder, then delegate again.
  Nothing was started." No Task entry, no copy and no fallback to another folder.
- `delegate_task` has no folder parameter. Model, runtime and auto-approve choices
  are resolved as before, checked against the copy's folder.
- **Existing copies keep their folder**: a follow-up Task to an existing copy (even
  a Task of another Project) and a restart restore it where it was. A different
  folder means a new copy.
- Remote copies are unaffected: they run in the peer's temp workspace (CM-12).
- The new run is shown as a child of the run that delegated to it. Focusing it
  shows its own folder in Files and Terminal.

### Assignment and linking

- **Link before resources.** The `assigned` entry is written as `starting`
  after identity planning and before any resource is acquired. It then becomes
  `started` or `failed`.
- **Re-read under serialization.** Inside the Task's serialization,
  `ProjectTaskService` re-reads the Task, which must exist and not be DONE or
  CANCELLED (refused with `TASK_AGENT_RESOURCE_CLOSED`, naming the status). A
  concurrent DONE or CANCELLED is therefore either entirely before the link (and the link is
  rejected) or entirely after it (and the link is closed).
- **Indeterminate dispatch.** A dispatch that may already have been accepted
  is reported as indeterminate. Inspect it rather than repeating blindly. A run
  left `starting` by a crash stays `starting`, which the Manager sees as
  `not_confirmed`.

### Ownership

- **Owned runs.** A Task owns its assigned runs, their Team members, and the runs
  its open owned runs create: `subWork` (and stored legacy `broughtIn` helpers).
- **Runs of their own.** Every run of an assignment is a run of its own, related
  to the run that delegated to it by its entry's `delegatedFrom` (one hop). Two
  Tasks of one delegating run stay fully separate.
- **Workers cannot assign.** A Task-owned run may not call `delegate_task` with
  any `task_id` (`TASK_AGENT_RESOURCE_OWNED_SENDER`). Workers delegate sub-work
  without a task_id.
- **Address messaging order:** the sender's own Team instance, then run-wide
  placements, then, for a run that works on a Task, the standing agents of the
  runs that assigned its Tasks (contract §2.3); any other address is not found.
  Messaging never creates a run (CM-4).
- **Borrowed, not adopted.** Existing unowned agents are
  borrowed, never adopted. Unowned agents are never checked
  against Task data. Another Task's run is never a shared helper
  (`TASK_AGENT_RESOURCE_CONFLICT`). Definition or address equality is not
  ownership.

### DONE and CANCELLED

`CANCELLED` runs exactly the same closure as `DONE`; this section says DONE for
both. DONE → CANCELLED and CANCELLED → DONE behave as a repeated DONE.

1. Explicit DONE commits `closedAt` on every open entry of the Task's
   `agent_run_resources.json`, then writes the status to `task.json`.
2. It then stops each of the Task's closed runs that has no other open Task, by
   the run's own identity, through its ordinary Stop (`TaskRunControl.stopForTaskClosure`,
   design DS-5): an agent run's `AgentRunService.stopForTaskClosure`, a team run's
   `TeamRunService.stopForTaskClosure`. A run that has since been given another
   Task is never stopped by this Task's DONE, a repeated one included. A run on a
   peer node is stopped by its node: `PeerRunStateNotices` tells it the run is
   closed, owed on the run's entry (`peerNoticeOwed`) until confirmed (autobyteus-591;
   [Remote Collaboration](remote_collaboration.md#a-remote-runs-delegation-state)). The runs
   it delegated to are not stopped by its Stop: each has its own Task. Where the run's
   gate closes, the stop asks the Task side again (`isOpen`): a reopen or a new
   assignment committed while the stop waited keeps the run running and records
   nothing (`TASK_AGENT_RESOURCE_NOT_CLOSED`, logged).
3. A closed run receives no input except its assigner's continuation, whatever
   happened to its stop. This holds after restart. It leaves its delegating run's
   view (the view lists children with an open entry); its own files,
   conversation and log stay.
   Only a [reactivation](#reactivation) by the assigning run opens one
   assignment again; a deleted Task's work stays closed.

Stop failures and retries:
- **Nothing about the stop is persisted (Q-1).** Failures are kept in memory
  and logged (`TASK_AGENT_RESOURCE_STOP_FAILED`) with taskId, run and error. The platform never reports a stop it did not achieve.
- **Repeating DONE is the retry.** It writes no file change and requests the
  stop again. Already-stopped runs are no-ops; live ones are retried.
- **No automatic retry.** There is no background retry. The run's own Stop or a
  server restart also ends it.
- **If the metadata write fails**, the runs stay closed and the stop is still
  requested. The caller gets the existing "could not be confirmed" error, and
  repeating DONE completes it.

### Reopen and what DONE or CANCELLED never touches

Reopening to TODO or IN_PROGRESS (from DONE or CANCELLED) starts nothing and does not reopen old runs. A
later deliberate delegation (to a new run, or to an existing run by its ID)
adds a new open `assigned` entry. DONE never
deletes outputs, conversations, workspaces, Git worktrees or uploaded
originals. It never stops the Manager, the run that delegated, another Task's
runs or borrowed runs.

### Reactivation

Task status is the agent's responsibility; the software never changes it. To
continue with the same worker after DONE or CANCELLED:

1. The agent moves the Task back to TODO or IN_PROGRESS with
   `update_task` (this alone reopens and starts nothing).
2. The run that assigned the work (the entry's `delegatedFrom.delegatingRun`)
   sends `send_message_to(target_agent_run_id=<the run's agent run ID>)`: an
   agent run's `target_agent_run_id`, or a team run's
   `target_team_coordinator_agent_run_id`.

Reactivation continues the **same** Task and applies only to the run's current
Task (its latest assignment). To give the run a different Task, use
[delegate_task with its ID](#follow-up-task-to-an-existing-copy).

`CrossRunMessageDelivery` reactivates exactly that `assigned` entry (contract §2.2,
`model.py` `_admit`):
- **Eligibility** (`ProjectTaskService.assertReopenable`): the target is an
  assignment's entry agent, the sender is its assigner, the run's latest
  assignment `started`, and its current Task exists and is not DONE or
  CANCELLED.
- **Commit** (`ProjectTaskService.reopenAssignment`): under the run's and then
  the Task's serialization (DONE or CANCELLED takes only the Task's), every
  condition is re-checked and `closedAt` of the run's last entry returns to
  `null`. `task.json` is never written. The `DelegationIndex` updates in the same
  change, so the run is a child of its delegating run's view again.
- The message then follows the cross-run path: the receiver's root re-checks the
  Task side in its gate, restores the run with its conversation and delivers. The
  accepted result's `message` ends with "<run ID> continues with its conversation."
- **A run on a peer node** (autobyteus-591 DN-9) is reactivated the same way, by the
  router's peer-run admission (`CrossRunMessageDelivery.admitPeerRun`), before the
  message takes its path: the same eligibility and commit, no local restorability
  check (its node restores it), then its node is told the run is open
  (`PeerRunStateNotices`, after any notice in flight) before the message goes over
  the link. If its node isn't reached, the entry stays open, "open" stays owed, and
  the answer says to send the message again
  ([Remote Collaboration](remote_collaboration.md#a-remote-runs-delegation-state)).

Helper entries (`subWork`, legacy `broughtIn`) and the Task's other assignments stay
closed; the reactivated worker may start new helpers. Refusals change nothing:

| Case | Code | Message says |
| --- | --- | --- |
| Task still DONE or CANCELLED | `TASK_AGENT_RESOURCE_CLOSED` | This Task is DONE/CANCELLED (its actual status); move it to TODO or IN_PROGRESS first, then message the run ID again |
| An earlier Task of the copy was reopened, but its current Task is closed | `TASK_AGENT_RESOURCE_CLOSED` | The copy's current Task and its status; reopening the earlier Task does not reach it; call `delegate_task` with the copy's `target_*_run_id` and that Task's `task_id` |
| Not the assigner; a helper | `TASK_AGENT_RESOURCE_CLOSED` | Only the assigning run can reactivate, after reopening the Task, by messaging the copy's agent run ID |
| A Team member that is not the coordinator | `TASK_AGENT_RESOURCE_CLOSED` | Message the copy's agent run ID (for a Team copy, its coordinator's) |
| Task deleted | `TASK_NOT_FOUND` | The Task was deleted; its work cannot be reactivated |
| Assignment never started | `TASK_REACTIVATION_UNAVAILABLE` | Delegate the work again |
| Saved conversation missing | `TASK_EXECUTION_CONTEXT_UNAVAILABLE` | It cannot be restored |
| Previous stop not confirmed | `TASK_REACTIVATION_STOP_PENDING` | Try again shortly |

If restore fails after the commit, the entry stays open (like any open, offline
run whose wake failed) and the rejection says the run could not be resumed. A
later DONE or CANCELLED closes and stops the reactivated run again; the cycle can
repeat.

See [Team delegation](agent_team_execution.md#server-owned-task-delegation),
[message resolution](agent_communication.md#task-linked-message-scope) and
[public history](run_history.md#task-linked-history-and-public-projection).

### Follow-up Task to an existing copy

A follow-up Task is best done by the copy that did the earlier work: it knows
the code, what it tried and why it proposed the follow-up. The earlier Task
stays DONE; the delegator creates Task B and gives it to the same copy:

```text
delegate_task({recipient_address: "/review_team", task_id: "A"})
  → {delegated: true, target_kind: "team", target_team_run_id: "team_9f…", target_team_coordinator_agent_run_id: "lead_1a…"}
update_task({task_id: "A", status: "DONE"})
delegate_task({target_team_run_id: "team_9f…", task_id: "B"})   // an Agent copy: target_agent_run_id
  → {delegated: true, target_kind: "team", target_team_run_id: "team_9f…", target_team_coordinator_agent_run_id: "lead_1a…"}
```

**Rule.** A copy may hold several open Tasks (task-agent-several-tasks). It can
be given Task B only by the run that made its most recent assignment, also while
its earlier Tasks are open. Its current Task is its newest open one (sub-work it
starts belongs there); when none is open, its latest one. It is stopped only when
its last open Task is DONE or CANCELLED. The run is named by its own ID: a team run
by its team run ID, an agent run by its agent run ID.

**Path** (`TaskDelegation.toExistingRun`, the same for every root; design DS-6):
1. A sender that works on a Task is refused (`TASK_AGENT_RESOURCE_OWNED_SENDER`).
   Task B is resolved first, so its refusals come before the run's.
2. The run is found from its Task entries; its entry agent is its latest entry's.
   A run on a peer node (autobyteus-591) is named with `node` (autobyteus-587 RF-14) and
   gets the Task's context files copied first (DEC-009); its conversation is checked on
   its node, not here.
3. The Task side checks eligibility (`ProjectTaskService.assertAssignable`), in
   this order of concern: all Task resource data readable; Task B exists, is
   unique and is not DONE or CANCELLED; the run's current entry is an `assigned`
   entry made by the sender; some entry of the run ever started; B is not the
   run's closed current Task (a Task it already holds open is refused by the
   commit: "already works on this Task"). The run's other open Tasks are read for
   the message (`openTaskReferencesOf`, keys, oldest first).
4. The commit (`assignExistingTaskExecution`) re-checks every condition under the
   run's and then B's serialization and **appends** B's `starting` `assigned`
   entry with the same `delegatedFrom` and address. The `DelegationIndex` updates
   in the same change.
5. B's description and context files go to the run's entry agent as a message
   from the delegator (`messageType: "task_assignment"`) through
   `CrossRunMessageDelivery`, which wakes or restores the run with its
   conversation and writes both runs' logs. A run on a peer node is first told it
   is open (`PeerRunStateNotices`, after any notice in flight), then gets the
   message over its link (`deliverMessageToPeerRun`); its new entry keeps its node
   and members. The message starts "New Task assigned
   to you: B." and then, when the run holds other open Tasks, "Your Task A is
   still open; name the Task key in each report." (otherwise "Your previous Task is
   closed; this is the work to do now."). The entry becomes `started`, or `failed`
   when the message was not delivered (the result says how to continue).

**Effect.** B's board root is the copy with its live status; A keeps its own
status (an open A also shows the copy open). Closing one of the copy's Tasks
never stops it while another is open; closing its last open Task stops it like
any DONE (runs with an entry in this Task and no open entry left; a repeated DONE
re-requests the stop). `list_project_tasks` shows the copy under A's
`closedAssignments` and B's `assignments`.

**Back to an earlier Task (A → B → A).** Once A is reopened (TODO or IN_PROGRESS),
the same assigner can give A to the copy again with `delegate_task`, whether B is
DONE or still open. A's file then
holds the copy's earlier, closed period and a new open one; nothing is
rewritten. Messaging the copy instead is refused with a hint naming its current
Task (see the reactivation table).

**Refusals** start nothing and change nothing; the result is
`{delegated: false, message}` with the specific reason:

| Case | Message says |
| --- | --- |
| B is already one of the copy's open Tasks | It already works on this Task |
| The sender did not make the copy's most recent assignment | Only that run can give it a new Task |
| A sub-work or helper copy | Only an assigned copy can be given a new Task |
| A Team coordinator passed as `target_agent_run_id` | It is the coordinator of task agent team X; use `target_team_run_id` "X" |
| A team run ID as `target_agent_run_id`, an Agent copy as `target_team_run_id` | The field to use |
| A Team member | The Team copy's `target_team_run_id` to use |
| Unknown, or a copy of another root | Not a delegated copy in this run |
| Task B unknown, ambiguous, DONE or CANCELLED | The Task's own reason |
| B is already the copy's latest assignment | Reopen B and message the copy instead |
| The copy never started | It has no conversation to resume |
| Saved conversation unavailable, previous stop pending, any Task's data unreadable | The specific reason |

If the work is not delivered after the commit, B's entry is marked `failed` and
the result says the Task was assigned but not delivered (message the copy's
ingress, or mark B CANCELLED / delegate it to a new copy).

Data: existing files are used unchanged (no migration); see
[Agent Run Resources](#agent-run-resources).

## Tasks With No Project (Ad-Hoc)

A Task with no Project makes a description-only delegation closable. The user's
`@` steers the focused agent to `delegate_task`; the same applies to any agent.

1. **Created only by delegation.** `delegate_task({recipient_address,
   description, reference_files?})` from an agent that is not working on a Task
   joins the copy as `{role: "assigned", adHocTask: {description,
   referenceFiles}}`. Inside the existing link step (after identity planning,
   before resources), `ProjectTaskService.linkNewTaskExecution` writes
   `ad-hoc-tasks/<taskId>/task.json` and links the copy `starting` in that
   Task's `agent_run_resources.json`. The result is
   `{delegated: true, target_kind, <the copy's IDs>, task_id}`. A call rejected before the link creates no
   Task; a dispatch failure after the link returns no `task_id` and leaves the
   Task with a `failed` assignment until its run is deleted.
   `create_task` never creates one.
2. **Owned like Project Task work.** The copy, its Team members and its
   `subWork` (and stored legacy `broughtIn` helpers) belong to that Task (the message-scope rules
   above apply). Every entry names its delegating run (`delegatedFrom`).
3. **DONE or CANCELLED.** `update_task({task_id, status: "DONE"})` (or
   `"CANCELLED"`, when the work turned out not to be needed) runs the same
   closure as a Project Task: close every open entry, write the status, stop
   those runs that have no other open Task through their own Stop; the
   delegating run's view leaves them out live and after restart, and
   conversations are kept. Description and status can
   also be patched; there is no other mutation. After the delegator sets the
   status back to TODO or IN_PROGRESS by `task_id`, its message to the copy's
   run ID reactivates the copy exactly as for a Project Task
   ([Reactivation](#reactivation)).
4. **Not Project work.** They are on no Project board, not in
   `list_project_tasks`, and cannot be assigned by `delegate_task({task_id})`.
   The Projects page lists them, read only, as **Temp tasks**
   (`tasksWithoutProject`, from `AdHocTaskStore.list()`; an unreadable folder is
   skipped and logged as `AD_HOC_TASK_UNREADABLE`).
5. **Retention.** When a run is permanently deleted from history, its delete
   owner (`AgentRunHistoryCatalogService.deleteRun`,
   `TeamRunHistoryService.deleteStoredTeamRun`, `AgentOrgRunService.deleteStoredRun`)
   calls `ProjectTaskService.deleteAdHocTasksDelegatedFrom(run)` after the delete
   committed. It removes the folders of the ad-hoc Tasks whose entries name
   that run as their delegating run, using the in-memory view; failures are logged and never fail the
   delete. An Org run's delete does this for the Org run and for each of its unit runs: a unit run
   delegates as its own run (Collaboration Model CM-3), so the ad-hoc Tasks its agents assigned name
   the unit run (autobyteus-685). This is the only dependency from run history to Projects.
6. **No Projects lockout.** Creation, lookup and DONE never touch the Projects
   store, so they keep working while the Projects migration is pending.

## Live Change Feed And Task Roots

The Projects pages follow changes live through one per-node WebSocket,
`/ws/projects` (same remote-access policy as the other sockets). It sends
`{type: "connected"}` on every connection, then:

| Message | When |
| --- | --- |
| `project_upserted {project}` | A Project was created or updated, or one of its Tasks changed (fresh counts). Same fields as GraphQL `Project`. |
| `project_removed {projectId}` | A Project was deleted. |
| `task_upserted {scope, task}` | A Task was created or changed, or its assignments changed (also each dependent cleaned after a delete). `scope` is `{kind: "project", projectId}` or `{kind: "no_project"}`; `task` is the GraphQL view of that scope (a Project Task includes `taskKey`, `dependsOnTaskIds` and `partOfTaskId`). |
| `task_removed {scope, taskId}` | A Task was deleted (a Temp task with its run's deletion). |
| `task_worker_status {scope, taskId, status}` | The root's worker status changed. |

There is no replay: a client re-reads what it shows on every `connected`.

**Publication contract (AR-001).** Only `ProjectService`, `ProjectTaskService`
and committed `TaskExecutionResourceService` writes publish; `load()` never does.
- A write's trigger only *marks* its subject (a Project, a Task, or a Task's
  worker status) on `ProjectChangePublisher`. Marking is synchronous, never
  throws and never reads. A Task mark also marks its Project (counts).
- Reads happen in a flush scheduled with `setImmediate`, after the writer and
  any synchronous runtime dispatch finished. So the first status after a wake
  is read after the overlay cleared (Running, not a transient Initializing).
- Builds are serialized and coalesced per subject: marks during a build cause
  one more build. Each emission reads state at least as new as the previous
  one, so a DONE ends with the DONE view.
- Removal wins over an upsert; a view that reads as missing is published as
  removed. Read or send failures are logged and never fail the write.

### Task roots

A Task's **root** is its latest `assigned` entry: the one agent or team the
Task was handed to. Each Task view has `root` (null when never assigned):
`kind` (agent|team), `recipientAddress` (null for older entries),
`displayName` (its slot's name, as its row and its own view name it; null when its
address was not kept), `ingressAgentRunId` (the agent, or the team's coordinator),
`teamRunId`, `delegatingRun {kind, runId}`, `openTarget {runKind, runId, agentRunId,
nodeId?}` (where the worker opens, as its row does: its agent run, or its team run at
its coordinator; a peer's run names its node; null is a row error, no coordinator
known), `start`, `startError`, `closed`, and `status`.

The root also carries `topRun {kind, runId}`: the run whose view lists the worker's
row, which is where the Task card opens it. It is the top of the worker's delegation
tree (`DelegationIndex.topOf`). When that top is a unit run of an Org (an agent unit
or a Team unit), `topRun` is the Org run, because the Org's view lists its units' rows
(Collaboration Model CM-3; `listedTopRunOf` in
`src/agent-collaboration/delegation/listed-top-run.ts`, autobyteus-696). The Org comes
from the unit run's own file (`containedInOf`, read once and kept), so the value is the
same after a restart. It is computed on each read and never stored, and the change feed
carries the same value.

`status` is the worker's own status (offline, idle, error, initializing,
running), the one the left panel shows:
- A closed (Task DONE or CANCELLED) or `failed` root is `offline` without asking anything.
- Otherwise the run answers by its own identity (`TaskRunControl.ownStatus`):
  its agent's status snapshot, or for a team the shared fold of its members
  (`foldTeamAggregateStatus` in `@autobyteus/collaboration-stream-contracts`).
  The web's Workspaces-tree Team rows build on the same fold but show a
  starting member as busy. Here a starting team stays `initializing`. A root that is not active, not admitting, or does
  not know the run answers `offline`. Reading never wakes or starts anything.
- Each delegated run tells the Task side its own status changes
  (`TaskWorkerStatusNotice` → `RunTaskRecords.statusChanged`, built in
  `src/projects/services/run-task-records.ts`): an agent run's agent status, a team
  run's member status, and its stop. It marks a worker-status change only for a
  Task whose root is that run.

## Workspace Registration Boundary

Projects use WorkspaceManager's pure registered-root snapshot only for read-time
availability, never for mutation admission. Saving links never checks them;
delegation does check the first link before it starts a copy there (see
[Folder of a new copy](#folder-of-a-new-copy)). A copy started in a Project folder
registers that folder like any run start, so a folder not yet registered appears
as a new row in the Workspaces list after the first delegation into it. Views derive AVAILABLE/UNREGISTERED
from path membership and display names from recorded paths. Availability means
registration, not proof of filesystem existence/access. The snapshot does not
activate workspaces or clean up the registry; list/detail requests take at most
one snapshot (none without links). Re-registering a root restores availability.

Create/update form inputs contain `workspaces: [{workspaceRootPath, description?}]`:
- Omission preserves links; a supplied list replaces membership in list order.
- Canonical duplicate paths or invalid absolute paths reject the entire patch.
- Full-form omitted descriptions clear; the tool patch preserves retained omitted
  descriptions. Direct add/update/remove APIs select by `workspaceRootPath`.
- Manual path entry and the existing-workspace picker both submit a path directly.
  Project Save does not call `createWorkspace`, register a root, stat or mkdir.
- Unlinking/deleting a Project never unregisters or removes its workspace folders.

Each saved association contains exactly `workspaceRootPath` and `description`.
The current reader projects those fields from existing files and ignores obsolete
extra keys, without rewriting on read. Ordinary saves emit only current fields;
Tasks, context and assignment files are not rewritten. No new migration or bulk
cleanup is needed. The existing `projects-per-folder-v1` migration retains its
four-field historical output and frozen target reader; its ID, retry/conflict
classification and terminal skip behavior are unchanged.

Deploy the matching server and web contracts together: old `workspace_id` tool
rows and `workspaceId` GraphQL inputs are not aliases for paths. Global workspace
registration IDs outside Project associations are unchanged. Moving a folder
requires explicit link replacement; no symlink identity or remote path translation
is implied. After an ordinary save drops obsolete fields, old ID-required
binaries are not a supported downgrade path. No mixed-version writer or automatic
rollback/data reconstruction is provided.

## Task Context Bytes

Compound Project/Task identity owns the saved files:

- Saved: `<appDataDir>/projects/<projectId>/tasks/<taskId>/context/`
- Drafts: `<appDataDir>/projects/<projectId>/drafts/<draftId>/`

Draft manifests are server-owned. There is no synthetic run owner, arbitrary
client path, locator fetch or run-context fallback.

Uploads use the neutral policy and writer in
`src/context-files/domain/context-file-upload-policy.ts` and
`services/context-file-upload-writer.ts`, shared with existing run uploads:
- any file type and no size limit (see
  [context-file type](../FILE_RENDERING_AND_MEDIA_PIPELINE.md#context-file-type) and
  [context-file size](../FILE_RENDERING_AND_MEDIA_PIPELINE.md#context-file-size)); the upload route answers
  `507` with `{error: {code: "CONTEXT_FILE_DISK_FULL", message}}`. The recorded `mimeType` comes from the extension,
  else the declared type, else `application/octet-stream`;
- safe generated names and exclusive writes;
- rejection of truncated multipart uploads;
- descendant symlinks and traversal fail closed. A configured root symlink is
  allowed under the existing containment convention.

A successful Task metadata Save is the only publication boundary.
- Creation accepts `contextDraft {draftId, storedFilenames}`.
- Edit accepts
  `contextChanges {draftId?, addStoredFilenames?, removeStoredFilenames?}`.
- Explicit deltas are merged with the current references. Text-only or
  status-only updates preserve the files.
- New immutable copies are prepared and validated before the metadata commit.
  Old saved bytes are not deleted before a successful commit.

Agent-attached files (`create_task` / `update_task` `context_files`) use the same
publication boundary without a draft. `ProjectTaskContextStore.importLocalFiles`
first validates every source (path, regular readable file, size; any type is
accepted, its recorded type comes from its extension through
`contextFileMimeType`), writing nothing on failure. It then copies each source exclusively into the Task's `context/`
directory under a generated name and records the copied size. If a copy fails,
it removes the copies it made. Its result enters the same in-lock validation and
metadata commit as a draft's copies, appended to the current list. For DONE the
import runs before the Task's agent runs are closed.

Unproven outcomes keep the prepared copies and drafts rather than assuming an
exception means rollback. After proven success, consumed drafts and removed
copies are cleaned up best-effort. A cleanup failure cannot undo committed
metadata or cause a fake failure or resend. Other Task, Project, run or
workspace files and original uploads are never deleted.

Retention:
- Draft files expire after 24 hours, by per-file mtime.
- Saved references never expire, including on DONE Tasks.
- A failed cleanup can leave inaccessible orphan bytes.
- There is no secure-erasure, global recovery or adversarial filesystem race
  guarantee.

## GraphQL And REST

Project queries and mutations keep their names; there is no Projects capability operation.
`Project` exposes `taskCount` and `openTaskCount`, not its Task list.
`createProject` and `updateProject` additionally accept the optional aggregate
`workspaces`.

- `projectTasks(projectId)` returns full ProjectTask records with
  `taskKey`, `title`, `dependsOnTaskIds`, `partOfTaskId` (nullable), `comments` (`[{id, createdAt, text}]`), `contextFiles` and `root` (see [Task roots](#task-roots)). GraphQL Task reads
  do not list the other assignments.
- `tasksWithoutProject` returns the Tasks with no Project (Temp tasks), latest
  change first: `taskId, description, status, referenceFiles, createdAt,
  updatedAt, root`. There is no mutation for them.
- `taskWorkerTasks(agentRunIds: [String!]!, teamRunIds: [String!]!)` returns
  `[TaskWorkerTask!]!`, one per listed run (agents first, then teams):
  `workerKind` (`agent` | `team`), `workerRunId` and a nullable `task`
  `{taskId, projectId, title, description, status}` (`title` null for a Temp task). It is the batched
  [current Task of a Task worker](#current-task-of-a-task-worker) read used by
  the web app's Workspaces tree; an ID that is no Task's root answers
  `task: null`.
- `createProjectTask({projectId, title, description, contextDraft?, dependsOnTaskIds?, partOfTaskId?})` creates a TODO
  Task with the Project's next key; a blank title fails with `TASK_TITLE_REQUIRED`.
- `updateProjectTask({projectId, taskId, title, description, contextChanges?, dependsOnTaskIds?, partOfTaskId?})` edits
  title, text, context, dependencies (supplied = replace, `[]` = clear, omitted = keep) and the parent
  (an ID = replace, `null` = clear, omitted = keep), preserving status.
  Invalid dependencies fail with `TASK_DEPENDENCY_INVALID`, an invalid parent with `TASK_PARENT_INVALID`. **There is no GraphQL or manual UI
  status mutation.**
- `addProjectTaskComment({projectId, taskId, text})` adds one comment (the server sets its number and time) and
  returns the Task; blank text fails with `TASK_COMMENT_INVALID`.
- `deleteProjectTask({projectId, taskId})` returns a Boolean.
- `searchProjectTasks(projectId, query)` returns `{matches: [{taskId, match: EXACT | MEANING}],
  meaningSearch: {state: READY | PREPARING | UNAVAILABLE, phase: DOWNLOADING | LOADING | INDEXING, done, total,
  reason}}` (see [Project Task Search](#project-task-search)); it never waits for meaning search. A blank query fails
  with `TASK_SEARCH_QUERY_REQUIRED`.
- `retryEmbeddingModel` (mutation) clears an unavailable embedding model and prepares it again at once; it returns
  whether there was one to retry.
- GraphQL context metadata includes the locator, not the native tool's
  `localPath`.
- `ProjectError` maps to `GraphQLError extensions.code` (see
  `domain/project-errors.ts`).
- `prepareAgentRun` / `createAgentRun` (`CreateAgentRunInput`) and
  `createAgentTeamRun` (`CreateAgentTeamRunInput`) accept an optional
  `projectId` that starts the run under the Project (see
  [Runs started under a Project](#runs-started-under-a-project)). The Project's
  runs are read with `projectRunHistory(projectId, limitPerAgent = 6)`, owned by
  [run history](./run_history.md#project-run-history).

Known gap: the gated `projects` and `project` queries surface
`PROJECTS_MIGRATION_PENDING` as a clear message without `extensions.code`. No
current consumer reads that code.

REST routes are mounted under `/rest`, within the existing main-server access
policy (not the loopback Agent Tools MCP listener):

| Method / route | Purpose |
| --- | --- |
| POST `/projects/:projectId/task-context-drafts` | Begin draft, optional known taskId for edit |
| POST `/projects/:projectId/task-context-drafts/:draftId/context-files` | Multipart upload |
| GET/DELETE same file path plus `/:storedFilename` | Read/remove draft file |
| DELETE `/projects/:projectId/task-context-drafts/:draftId` | Discard draft |
| GET `/projects/:projectId/tasks/:taskId/context-files/:storedFilename` | Read currently referenced saved bytes |

A missing Project, Task, reference or set of bytes returns 404. An invalid
domain context returns 400. Reads enforce physical regular-file containment and
compound membership. Responses set nosniff. Supported raster images are served
inline; other MIME types download with an encoded display filename. There is no
directory listing and no arbitrary-path route.

## Testing / Related Docs

Read [workspace TESTING.md](../../../TESTING.md) first.

Coverage:
- `tests/unit/projects`: per-folder store, services, Task agent run resources,
  the runs started under a Project (`project_runs.json` store and service),
  change publication (`project-change-{publisher,publication,hub}.test.ts`),
  Task roots (`task-root-view.test.ts`) and the current Task of Task workers
  (`task-worker-current-tasks.test.ts`).
- `tests/unit/api/graphql/projects/project-tasks-schema.test.ts`: the GraphQL Task
  schema, including `taskWorkerTasks`.
- `tests/unit/agent-collaboration/task-execution-status.test.ts`: the live
  status of task executions in actual Agent, Team and Org roots.
- `tests/app-data-migrations/projects-per-folder-v1/` and `tests/app-data-migrations/project-task-keys-v1/`
- `tests/unit/agent-tools/project-tasks` (including `search_project_tasks`)
- `tests/unit/projects/project-task-search.test.ts` and `tests/e2e/projects/projects/project-task-search.e2e.test.ts`: Task search,
  its delete cleanup and its GraphQL/MCP transports, with a deterministic stand-in model.
- `tests/unit/context-files` (preserved)
- `tests/architecture/others/projects-boundaries.test.ts`
- `tests/e2e/projects/{projects-graphql,project-task-boundaries,project-mutation-node-locality,projects-startup-migration}.e2e.test.ts`.
  The startup-migration e2e covers both startup entrypoints, the gate before
  and after, and retry.
- `tests/e2e/projects/projects/project-run-history.e2e.test.ts` (gated `RUN_AGY_FAILURE_E2E`,
  scripted Antigravity CLI): runs started under a Project, `projectRunHistory`
  (only those runs; a run that only hands out a Project's Tasks is listed
  nowhere), real delegation, the cap, archive and Project Delete, and the
  `## Project` section.
- MCP route, runtime exposure and startup tests.

Real temporary byte fixtures and HTTP, default MCP and native tests are
distinct from injected fault contracts. Run
`pnpm -C autobyteus-server-ts prepare:shared` before source-level server checks.
The node-locality suite requires current server `prebuild` and `build` as well;
see the header of [project-mutation-node-locality.e2e.test.ts](../../tests/e2e/projects/projects/project-mutation-node-locality.e2e.test.ts)
for commands and fixture ownership.

- [Frontend Projects](../../../autobyteus-web/docs/projects.md)
- [Workspaces](workspaces.md)
- [Data migration convention](../design/data_migration_guideline.md)
- [Agent Tools MCP](agent_tools_mcp_server.md)
