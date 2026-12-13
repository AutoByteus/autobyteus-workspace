# Projects Module — Frontend

## Scope And Gating

Projects are node-local durable containers with names, optional descriptions,
described workspace links and embedded Tasks. Tasks have full text, read-only
business status and optional saved context files. Users create/edit/delete;
selected agent tools can create or change text/status. Project Tasks remain
business records, distinct from execution children. Saved-ID delegation starts
fresh copies for a Task, and the server records them as the Task's agent run
resources. Status is TODO, IN_PROGRESS, DONE or CANCELLED; only agents change it
(through `update_task`), and the app only displays it. DONE means the
work is finished; CANCELLED means the Task was dropped as not needed, not
completed. Explicit DONE or CANCELLED closes those runs and asks the platform to
stop only them. Other status writes do not start work. Neither is engineering
acceptance nor proof that the stop has finished.

Projects is **always available on desktop** (projects-always-on). It has no
feature flag, capability query or Settings switch, and `/projects*` routes are
not gated. A value of the retired per-node flag stored by an earlier release is
not read: Settings › Server Settings › Advanced may list it as an ordinary custom
setting with no effect, which the user can delete. Backend CRUD and opt-in agent
tools were always independent of the UI.

Projects are unsupported in the separate mobile runtime. A 390px browser
viewport is narrow-layout evidence, not shipped phone functionality. Different
node-bound desktop windows can have different lists. Node Manager opens
or focuses separate windows; no supported interactive same-window Projects
rebinding/switch recovery/subscription journey is introduced. Existing binding
watchers and captured request guards preserve current-node invariants only.

## Primary Navigation

Projects appears immediately after Agent Orgs in both the
expanded left panel and compact navigation strip. The shared order is Chat →
Agents → Agent Teams → Agent Orgs → Projects → Applications (when enabled) →
Skills → Memory → Nodes. Projects is filtered only by the runtime gate
(`isFeatureAvailableInRuntime('projects')`, which hides it in the mobile
runtime); other entries keep their own capability/runtime filtering, and an
omitted entry never reorders the rest.

`composables/useShellPrimaryNavigation.ts` is the sole order/route/active-state
owner, consumed by `AppLeftPanel.vue` and `layout/LeftSidebarStrip.vue`. Projects
retains its localized label, `/projects` destination and active matching on
`/projects/*`. Its icon is the briefcase (`heroicons:briefcase`), the same icon
Project rows, Project cards, the Projects empty states, the right panel's
Projects tab and the New chat chip's Projects tab use; folders keep the folder
icon. Compact navigation retains its existing fitting-strip
redock and narrow transient-drawer interactions. Mobile support is not added.

## Ordinary Routes / Main Owners

| Route | Surface |
| --- | --- |
| `/projects` | ProjectsList/ProjectCard: grid, New Project, name/description search |
| `/projects/new` | ProjectEditor with optional aggregate workspace rows |
| `/projects/:id` | ProjectDetail, Tasks default; `?tab=workspaces` selects links |
| `/projects/:id/edit` | ProjectEditor; return to originating Project tab |
| `/projects/:id/tasks/new` | ProjectTaskEditor/ProjectTaskDraftEditor |
| `/projects/:id/tasks/:taskId` | Concise ProjectTaskDetail; `:taskId` is a Task reference, canonically the key (see Key URLs) |
| `/projects/:id/tasks/:taskId/edit` | Ordinary Task edit page (key URL) |
| `/projects/temp-tasks` | TempTaskBoard: Tasks with no Project (Temp tasks), read only |
| `/projects/temp-tasks/tasks/:taskId` | TempTaskDetail: one Temp task, read only |

Source pages use `pages/projects/[id]/index.vue`, edit.vue and nested tasks
routes; the obsolete flat `[id].vue` is removed. Primary Project/Task authoring
is not an overlay; floating Task cards and ProjectFormDialog/ProjectTaskDialog/
ProjectWorkspaceLinkDialog are replaced by these pages, continuous rows and
aggregate editor. ProjectDialogFrame remains for destructive Project confirmation.

State owners are `stores/{projectStore,projectTaskStore}.ts`,
`composables/projects/{useProjectTaskDraft,useProjectTaskPage,useProjectNotice,useProjectChangeFeed,useTaskRootNavigation}.ts`,
`services/projects/{projectTaskContextClient,projectChangeFeed}.ts`,
`utils/projects/taskRootPresentation.ts` and shared voiceInputStore.
GraphQL documents, types/project.ts and localized en/zh-CN Projects catalogs
remain transport/presentation definitions. Components do not import Apollo.

## Project Authoring / Workspace Links

The Project form has required unique trimmed name, optional description and
zero or more optional Existing workspace / Folder path rows with descriptions.
Save submits one aggregate membership list; Cancel does not save the Project.
A new Project with no links lands on Tasks; one with links lands on Workspaces.
Editing preserves its originating tab. Short created/saved notices clear rather
than remaining sticky.

Existing candidates are registered non-temp filesystem workspaces, keyed by
root path and excluding exact duplicates selected by other rows. A retained
unregistered path stays editable. The node validates absolute paths and canonical
duplicates under the Project lock; it preserves current Tasks and array order.

**Folder path saves a metadata reference, not a registration or physical folder.**
Both picker and manual input submit `workspaceRootPath` and `description` directly.
No `createWorkspace` call, prior registration or existence check is needed.
Saved entries contain exactly those two fields. Existing saved path/description
entries with obsolete extra keys remain readable without a rewrite; ordinary
saves discard extras. Workspace availability remains registration-based
AVAILABLE/UNREGISTERED, not a filesystem-access guarantee. Unlinking/deleting
never unregisters or removes physical workspaces.
The Workspaces tab shows described root rows/unavailable badges. Add or Edit
navigates to the aggregate Project edit page (with originating tab and router-encoded `workspacePath` row intent);
Unlink still uses the direct remove-link API. No workspace add/edit overlay.

Project cards show **open** Task/workspace counts. Project delete confirmation
performs a fresh read of **all** Task count, including DONE, and blocks Confirm
while loading/error. This is a truthful snapshot, not an expected-revision
freeze. Confirm deletes current embedded metadata and best-effort owned Task
context; workspace registrations/roots and unrelated run data remain untouched.

## Continuous Task Board / Physical Refresh

The Tasks tab has search, **Refresh** and New task, then fixed To Do / In Progress /
Done containers. Each has a continuous semantic list of anchor rows (each Task's
title) and matching count; there are no floating cards. Ordering is server
updatedAt descending then taskId; while searching, each lane lists its matches
best-first instead. Empty lanes and whole-board no-match states
have explicit text/Clear search; status labels are not mutation controls.

Cancelled Tasks stay out of those three lanes and are hidden by default. When the
Project has any, a small **Cancelled (N)** button (`CancelledTasksToggle`, an
`aria-pressed` toggle) sits immediately before Refresh; it shows a **Cancelled**
lane as the last column, after Done, and hides it again. It is absent at 0,
every visit starts hidden, and search and no-match apply only to the Tasks
shown. The right-panel board behaves the same. Labels, pill colours, lanes and
the open count come from `utils/projects/taskStatusPresentation.ts`: the Task
page and right-panel detail show a muted outlined **Cancelled** pill, distinct
from Done's green, and the open count is TODO + IN_PROGRESS.

Cards stay compact however long the description is (task-card-compact-summary).
The bold main line is the Task's title, and the grey preview is the start of the
description (its non-empty lines joined). A first description line that repeats
the title (the case of Tasks titled at upgrade from that line, including a title
cut with "…") is skipped in the preview. A Temp task has no title: its main line
is its description's first non-empty line and the preview the remaining lines.
Each is clamped to 2 lines (`line-clamp-2`, with no `display`
utility beside it that would override the clamp). Each is also bounded to 300
characters before rendering (`utils/projects/taskText.ts`), so a 10,000-word
brief is never laid out in a card. The cut falls at the last word boundary. Text
without spaces, such as CJK or one long token, is cut at the limit, and a long
unbroken token wraps inside the card. One-line labels (the card's accessible
name, dependency and part rows, pickers, the parent marker and the Task delete
confirmation) use the title shortened to 120 characters with "…". Search still
matches the title and the full description, and the Task page (and Temp task
page) shows the full text. The Temp tasks board uses the same row.

### Task keys and "Depends on"

Every Project Task has a readable key (`autobyteus-42`, server-assigned,
permanent; the long `taskId` stays the identity in requests and the change feed).
The key is shown where it links to or refers to a Task: the Task page chip,
dependency rows, the picker, badges and URLs. Board cards and the Workspaces-tree
Task line show no key.
Temp tasks have no key and no dependencies.

- **Key URLs**: Task page and Edit task URLs use the key
  (`/projects/<projectId>/tasks/autobyteus-42`, `…/edit`); every in-app link to a
  Project Task is built by `utils/projects/taskPagePath.ts`. The route parameter is
  a Task reference: `useProjectTaskPage` is its only resolver (key in any letter
  case, or long ID), and the page, its context client, delete and the editor use
  the resolved Task's `taskId`. A long-ID URL (old links) opens the Task and is
  replaced by the key URL, keeping the query. Temp-task URLs are unchanged.

- **Card** (`ProjectTaskRow`): no key line; the card starts with the title
  (keys appear only where they link or refer to a Task, task-keys-declutter).
  On To Do / In Progress cards with dependencies,
  `TaskDependencyBadge` shows "Blocked by <key>" (amber, link icon) while any
  dependency is To Do or In Progress (the lowest key, "+N" for the other open
  ones), otherwise "Dependency cancelled: <key>" (grey, x-circle) when one was
  cancelled, and nothing when all are Done. Done and Cancelled cards never show
  one. The tooltip lists every dependency with its status.
- **Task page / tab Task view**: `TaskKeyChip` (key with a copy button; "✓ Copied"
  for 1.5 s; a failed clipboard write is logged like the app's other copy buttons)
  sits after the status pill (in the tab, at the right of the Description label).
  `TaskDependenciesSection` (labelled "Dependencies") lists **Depends on** (every
  dependency, Done ones too, in key order: key · status pill, Done with ✓ ·
  title), the note "Only informs: work on this Task can start at any time."
  while blocked, and **Required by** (the Tasks that depend on this one);
  an empty list reads "None". Rows link to the Task page; in the tab they open
  the Task inside the tab.
- **New / Edit task**: `TaskDependencyPicker`, "Depends on (optional)" below the
  description. A combobox search ("Add a Task · Search by key or text") lists at
  most 8 Tasks of this Project, newest key first, never the Task itself or one
  already chosen. A Task that already depends on this one, directly or not, is
  greyed with "Depends on this Task" and cannot be chosen (arrows skip it; the
  highlight starts on the first choosable Task, so Enter never adds a greyed one,
  and adds nothing when every listed Task is greyed).
  Enter or a click adds; the list closes after a choice and focus stays in the
  search; Esc closes; "No other Tasks in this Project match." when nothing
  matches. Chosen Tasks are rows with a "Remove <key>" button. Edit starts from
  the dependencies that still exist; Save sends the whole list. A server
  rejection shows in the editor's existing error line.
- **Long keys** (`TaskKey`): shown whole where they fit; otherwise the Project
  part is shortened with "…" and the number stays visible. The full key is the
  tooltip and copies as one string.
- **Derivation** (`utils/projects/taskDependencies.ts`): only `dependsOnTaskIds`
  is stored; the badge, Depends on, Required by and the loop set are computed
  from the Project's Task list the store already holds, so they update live from
  the change feed (a dependency becoming Done clears its dependents' badges). A
  dependency ID that names no current Task is never shown or counted; deleting
  a Task also removes it from its dependents on the server.
- Dependencies only inform: nothing in the app stops starting, delegating or
  finishing a blocked Task. Board search matches descriptions only.

### "Part of"

A Project Task can be part of one other Task of the same Project (its parent),
one level only: a part has no parts and a Task with parts is no part. Only the
part stores it (`partOfTaskId`); a parent's parts and progress are derived in
`utils/projects/taskParts.ts` from the Project's Task list the store already
holds, so they update live from the change feed. A parent ID that names no
current Task is never shown or counted. Temp tasks show none of this.

- **Card** (`ProjectTaskRow`): one wrapping relation line (after the title and
  preview) holds, in this order, the Blocked / Dependency-cancelled badge, a
  parent's progress pill (`TaskPartsProgress`: "2 of 4 done", slate; emerald with
  a check once every counted part is Done; hidden when no part counts; the hover
  title adds "· 1 cancelled") and a part's quiet "↳ Part of <key>" line
  (`TaskPartOfMarker`; hover: "Part of <key>: <title> (<status>)"). The board
  stays flat: lanes, order, search and the Cancelled toggle are unchanged.
- **Task page / tab Task view** (`TaskPartsSection`, between Description and
  Dependencies): a part shows **Part of** with its parent's row (key · status
  pill · title); any other Task shows **Parts**: every part in key order,
  Done ones with ✓ and Cancelled ones included, with "N of M done · K cancelled"
  in the header (M leaves out Cancelled parts; only "K cancelled" when no part
  counts; "No parts yet." when there are none). While a To Do / In Progress
  parent has an open part, a static line says that setting it to Done or
  Cancelled also sets its open parts the same way (the server does that; the
  app only displays status). The page offers **New part**, which opens New task
  at `…/tasks/new?partOf=<task ID>` with this Task chosen; the tab has no New
  part and its rows open inside the tab.
- **New / Edit task**: `TaskPartOfPicker`, "Part of (optional)" above "Depends
  on". It holds one Task: a chosen row (key, title, status, "Remove <key>")
  and a combobox search ("Choose a Task" / "Choose another Task" · "Search by key
  or text") listing at most 8 Tasks of this Project, newest key first, never the
  Task itself. Tasks that are parts are greyed with "Already part of a Task" and
  cannot be chosen (arrows skip them). A Task that has parts shows "This Task has
  parts, so it can't be part of another Task." instead of the search. Edit
  starts from the parent that still exists and always sends it (`null` clears);
  New task sends it only when chosen. `?partOf=` is used only while it names a
  current Task of the Project. A server refusal shows in the editor's error line.
- **Delete**: a parent's confirmation adds "Its 5 parts stay as separate Tasks."
  ("Its part stays as a separate Task." for one); after deleting, its parts stay
  without a parent.

### Comments

A Project Task has a comment thread (task-comments). `TaskCommentsSection`, a card
labelled "Comments" right after the description (before Part of / Parts), lists
every comment oldest first: "#<number> · <relative time>" (the full local time on
hover) and the full text, wrapped as typed. With none it reads "No comments yet."
Under the thread, a text box ("Add a comment"; Enter adds a line break) and an
"Add comment" button, disabled while the box is blank or a comment is being added
("Adding…"), post one comment (`projectTaskStore.addComment` →
`addProjectTaskComment`). On success the box clears and keeps focus; a refusal
keeps the text and shows the error under the box. Comments are only added (no
edit, no delete). The Task page and the right-panel tab's Task view (compact)
both show the card with its add box; open views update live from the change
feed. A comment bumps the Task's last change, so its card moves up in its lane.
Temp tasks have no comments. Board search also finds a Task by its comments'
exact words.

Search finds a Project's Tasks by meaning as well as by the words the user
remembers (project-task-semantic-search). The placeholder invites a sentence
("Describe the task you're looking for"). `useProjectTaskSearch` sends the query
to the server (`searchProjectTasks`) about 250 ms after typing stops; the server
decides the matches, and the board no longer filters on its own. Matches are
every Task whose description or one of whose comments contains the text
(case-insensitive), ranked first, then the Tasks closest in meaning (none when nothing is
clearly relevant). Each lane lists its matches best-first; clearing the search
restores the normal order. The latest request wins: an answer for an earlier
query or Project is dropped, and the previous answer stays shown until the new
one arrives. A Task added, edited or removed (live feed or Refresh) searches
again. The server ranks over all of the Project's Tasks, Cancelled ones
included; the board shows the matches in the lanes on show, so toggling
Cancelled never searches again.

One quiet status line under the toolbar appears only while meaning search is
not ready: "Preparing meaning search… N of M Tasks" (or the model download in
MB) while the server prepares it, during which exact matches show and the board
asks again every 2 s until it is ready; or "Meaning search is unavailable:
<reason>. Exact matches still work." with **Retry**, which asks the server to
try the model again (`retryEmbeddingModel`) and searches again. After a Task
edit the line may show for one 2 s interval while that Task is indexed again. A
failed search request shows "Search failed: <reason>" with Retry. Temp tasks
keep their own description-substring search.

Models and indexes are managed in Settings -> Server Settings -> Embedding
(`settings.md`): download a model ahead of time, choose the active one, and
index or rebuild Projects on purpose.

Search text is transient per Project. Cancel/back/detail preserves it; successful
creation clears it before returning to the full board. Refresh never clears search
or navigates. Lane counts are filtered; Project all/open totals derive from the
complete unfiltered snapshot.

Refresh always starts a new physical `projectTasks` query on the captured node
client (`network-only`, queryDeduplication:false), not a cache read or reuse of an
earlier fetch. The control disables during initial/refresh pending and shows busy
feedback. Failure retains the last successful rows/counts, including a successful
empty list, alongside a persistent actionable error/Retry. A successful retry
replaces the full snapshot. The error stays until a read of the Task list
succeeds, whether the person's Try again or a background re-read, and nothing
dismisses it by time; a read still in flight neither clears it nor hides it
behind a loading state (autobyteus-685 C-3). Refresh stays available, but is no longer needed to
see other writers' changes: the pages follow them live (below).

Read/write/deletion generations and page lifetime eligibility reject older
responses after ordinary Project navigation, local mutation or deletion, so
stale data cannot overwrite writes or resurrect deleted state. Project count
publication is guarded too. These are local async publication guards, not
durable revisions/CAS or a node-switch coordinator.

## Live Pages / Change Feed

Every Projects page (list, board, Task page, Temp tasks) retains the node's
`/ws/projects` feed while mounted (`useProjectChangeFeed`); `ProjectChangeFeed`
keeps one socket while any page retains it, reconnects with backoff (1 s, 2 s, …
capped at 10 s) and reopens on the newly bound node. Messages (see the server's
[Live Change Feed](../../autobyteus-server-ts/docs/modules/projects.md#live-change-feed-and-task-roots))
go to the stores in arrival order:
- `projectStore`: Project upserts (with the server's counts) and removals, once
  the list was fetched.
- `projectTaskStore`: Task upserts/removals/worker status for each **loaded**
  list, keyed by scope (`projectId`, or `no_project` for Temp tasks). A list that
  was never loaded reads fresh when opened.
- **Queue and replay (DS-006).** While a list's read is in flight, its changes
  are queued and replayed onto the arriving snapshot, so a snapshot read before a
  change cannot hide it. Every `connected` (first connection or reconnect)
  re-reads each loaded list and the Project list, because changes may have been
  missed.
- A Task that arrives, or moves to another lane, is highlighted for 2.4 s
  (`liveChanges`; reduced motion keeps only the tint).
- `taskWorkerTaskStore`: the Workspaces tree's
  [Task summaries](#task-summaries-in-the-workspaces-tree). It also retains the
  feed while the tree shows any Task worker, so summaries stay live outside the
  Projects pages.

### Task root line

A Task row and the Task page ("Assigned to") show the Task's **root**: the agent
or team it was handed to, named from the delegated address (`release writer` for
`/release_writer`; older assignments show "Agent" or "Team"), with the worker's
own status, the left panel's dot and word: Running, Initializing, Idle, Error,
Offline. A root that is not live and whose latest turn failed (the failure still
open) reads **Error**, not Offline (autobyteus-83; `displayedRunStatus`). A root that could not start shows
**Couldn't start** with its error. A
closed root (Task DONE or CANCELLED) is Offline with a muted name, whatever its last turn did: a closed Task's
worker is finished work, not a run to continue. There is no "Stopped".

One agent or team can hold several open Tasks (each given to it with `delegate_task`), so
the same root can appear on several Task pages. Under a live root, the Task page's help
line says it stops when its last open Task is Done or Cancelled
(`projects.root.help`). A closed Task's root reads Offline even while the same agent or
team still works on another open Task; that Task's page shows it live.

The one rule (`presentTaskRoot`, AR-002): a root is **openable** only when it
started, is not closed, and its hosting run is listed in the left panel's run
history. Otherwise it has no chevron and is not focusable (starting, failed,
closed, or a deleted hosting run). Opening it (`useTaskRootNavigation`) does what
its left-panel row does:
- Agent run host: the run opens in chat with the worker selected; a task Team
  opens its coordinator with the team expanded.
- Agent Team run host: the member opens in the Team view.
- Agent Org run host: the existing Org inspect action for that execution.

The hosting run is the root's `topRun` from the server: the top of the worker's
delegation tree, and for a worker that an Org's unit delegated (an agent unit or a Team
unit) the Org run itself, because the Org's view lists its units' rows (autobyteus-696).

### Temp tasks

Tasks with no Project (made by a description-only `delegate_task`) appear under
**Temp tasks**: a header button beside New project (with the number of open
ones, neither Done nor Cancelled; hidden at 0), a board with **Open** and **Done**
lanes (Done shows its 10 latest until Show all; search shows every match) plus
the same **Cancelled (N)** toggle and a Cancelled column after Done, and a read-only Task
page (Open, Done or Cancelled pill) with the
description, reference file paths and Assigned to. Only agents create or change
them; there is no edit, delete or status control.

### Projects tab in the right panel

The conversation screens (`/workspace`, `/chat?id=…`) have a **Projects** tab,
first in the right panel's tab row (before Files) and in the collapsed strip and
drawer, on desktop only (projects-always-on SR-003). It shows the same live data
as the Projects pages, through the same stores and change feed, beside the
conversation:
- **Picker** (`ProjectsPanelPicker`): one Project or Temp tasks.
  `stores/projectsPanelStore.ts` remembers the choice per node in `localStorage`
  (`autobyteus.projectsPanel.choice.<nodeId>`). Without one, or when the
  remembered Project was deleted, it shows the most recently updated Project,
  else Temp tasks. With no Projects and no Temp tasks it shows an empty state
  linking to the Projects page.
- **Board**: `ProjectTaskBoard` / `TempTaskBoard` in `compact` mode (no page
  header or New task; lanes stack in the narrow panel). Cards use
  `ProjectTaskRow` `activation="select"`.
- **Worker line**: unchanged; it opens the worker's conversation in the center,
  and the Projects tab stays selected.
- **Card**: opens `ProjectsPanelTaskDetail` inside the tab: the full description,
  context or reference files, and Assigned to, live. A back arrow returns to the
  board with its search kept, and **Open in Projects** opens the full Task page,
  where editing stays.

### Delegated Team disclosure under Agent runs

Teams beneath a standalone Agent run, including Project Task Manager, start
collapsed. Startup/restart, selecting the host, collaboration refresh/reconnect,
and newly appearing Teams do not automatically show their members. Team rows
and Task summaries remain available while collapsed.

The disclosure button opens or closes only that exact Team execution, without
selecting it. Activating its row (click, Enter or Space) toggles that Team and
selects its coordinator; member rows select the exact member conversation.
Choices are independent across copies and hosts and survive same-session
refresh/reselection, but reset after the frontend session restarts. Opening an
explicit [Task root](#task-root-line) still reveals its target Team, not siblings.
Collapsing is presentation only: it never stops workers or changes Task status.
This default does not change Agent Team or Agent Org root disclosure policies.

### Task summaries in the Workspaces tree

Under Agent runs (`AgentRunTaskRows`), Team runs
(`WorkspaceTeamExecutionTree`) and Agent Org runs (`AgentOrgRunMemberTree`,
autobyteus-704), a delegated copy row that is a **Task worker**
(its Task's root) shows a second line under its name: its current Task's title
(a Temp task's first description line; `TaskWorkerTaskSummary`, text from
`taskWorkerTaskLabel`), gray, indigo when the row is selected or on hover. It
shows no Task key; its tooltip and accessible name read "Show Task in Projects: <title>". Team members, sub-work copies and converted
unowned runs keep one line. An Org's own units keep one line too. The
row's elbow and chevron align with the name line
(`WorkspaceHierarchyBranches` `anchor="name-line"`). Summaries show wherever these
trees do, the phone included (autobyteus-277 DEC-010); locating a Task opens it in
Projects, so it acts only where the Projects tab is
(`isFeatureAvailableInRuntime('projects')`).

- **Data** (`stores/taskWorkerTaskStore.ts`): the single client authority for
  "which Task is this worker on". `useTaskWorkerTasks` maps a host's listed rows
  to worker references (a task Agent row → its agent run, a task Team row → its
  team run) and holds interest while they are listed. Newly listed workers are
  read in one batched `GetTaskWorkerTasks` query per microtask (server
  [`taskWorkerTasks`](../../autobyteus-server-ts/docs/modules/projects.md#current-task-of-a-task-worker));
  components never run the query or scan Task lists. The feed decides who is
  re-read: `connected` → every interested worker; `task_upserted` → the worker
  its `root` names and any worker caching that Task (so a follow-up Task
  replaces the Task line, while a rename of an older Task does not steal it);
  `task_removed` → workers caching that Task; `project_removed` → workers whose
  Task is in that Project. A key's answer applies only when it answers that
  key's latest read (per-key epochs), and a node rebinding clears and re-reads.
  A failed read leaves no Task line until the next successful read; there is no
  fallback.
- **Row behavior**: the Task line is its own button. Click, Enter or Space shows
  the Task in Projects and never opens, selects or toggles the row; a row click
  still opens the copy. `aria-current` / `aria-selected` stay on the row, whose
  accessible name adds "Task: …"; the Task line's tooltip and accessible name are
  "Show Task in Projects: …" (`workspace.history.delegatedRunTask.*`).
- **Locate** (`stores/taskLocatorStore.ts`): one request at a time, advanced
  `pending` → `revealed` → `visible` → done by the surface that owns each step.
  `locate` saves the picker choice for the Task's Project or Temp tasks (as a
  manual pick) and places the request. `WorkspaceToolShell` registers while
  mounted and reveals the Projects tab like the strip does (docked, reopening a
  hidden panel, or the drawer; a start surface opens its tools first).
  `ProjectsPanel` leaves an open Task for the board. The compact board for that
  scope waits until no read of its list and no search is in flight, then makes the Task
  visible: shows the Cancelled lane for a Cancelled Task, clears a search whose
  settled results do not include it, and on Temp tasks shows all Done when needed. The `select` card
  then scrolls to the centre (instant under reduced motion), takes focus (Enter
  opens the Task) and completes the request, which highlights only that card
  for 2.4 s with the `task-live` styling. A newer request replaces the previous
  one and its highlight; a request not done within 10 s (for example the Task is
  not on its board) expires.
- **Pages without a right panel** (for example Agents or Projects): with no
  shell registered, the host opens its run first, the way a run-row click does
  (Agent host: `selectAgentRun`, the run's own conversation; Team host:
  `onOpenTeamRun`, which never collapses an already-selected team; Org host: the
  row's own inspect, `onInspectAgentOrgExecution`). The request
  waits for the opened route's shell and continues from the reveal.

### Left panel task rows (F-006)

Clicking a task agent or task Team row under an Agent run always (re)opens that
run as well, so the conversation opens from any page (for example Projects),
also when the run is already the selected run.

Board layout responds to its CSS container, not viewport: one stacked lane
below 752px and three minimum-240px lanes at/above it (16px gaps); while
Cancelled is shown, four equal columns (Temp tasks: two, or three with Cancelled). Below 480px
search takes its own toolbar row; Refresh remains beside New task. Narrow
layouts preserve wrapping/actions rather than certifying phone deployment.

## Projects Mode In The Left Panel

The left panel's run section has one header (`RunSectionHeader`): the view's name
and a `⋯` "View" menu choosing **Runs**, **Workspaces** (the default) or
**Projects**, and nothing else; the section has no add actions (folders are added
in the chat chooser, Projects on the Projects page). The view is remembered per
node (`stores/runSectionModeStore.ts`, `localStorage`
`autobyteus.leftPanel.runSectionMode.<nodeId>`: `runs`, `workspaces` or
`projects`). Choosing a view only changes how the runs are shown: it never opens,
starts or stops a run and never changes the open conversation. In the collapsed
strip the run-section entry keeps its tree icon and is named after the view (see
[Workspace layout](./workspace_layout.md#app-shell-left-navigation)).

**The tree.** `ProjectsRunsTree` → `ProjectHistorySection` (one per Project, in
the Projects list's order) → the shared `RunDefinitionGroups` that a workspace
section also renders. A Project row looks like a workspace row with the
briefcase: its chevron expands it; its name selects the Project on the right
panel's Projects board and expands it; its "+" opens New chat under the Project.
Under it are agent groups and a TEAMS group (with count and "+", which opens New
chat for that agent or team under the Project), each run with its delegated rows and
their [Task lines](#task-summaries-in-the-workspaces-tree). There is no Org group.
A Project lists **exactly the runs started under it** (server
[`projectRunHistory`](../../autobyteus-server-ts/docs/modules/run_history.md#project-run-history)),
so a run appears in at most one Project, and also under its folder in
Workspaces. A run that only hands out a Project's Tasks (for example a Project
Task Manager started in a workspace) is in no Project; it stays in Workspaces.
Agent groups keep the 6 newest runs, as in Workspaces.
A Project is listed only while it has a run the view lists (a run started under
it, or a Team run; an unsent New chat draft does not count:
`projectHasListedRun`); the Projects page lists every Project. A Project's
first run therefore starts from the New chat chip's Projects tab.
States: "Loading Projects…", "Couldn't load Projects." with Retry, two text-only
empty states ("No Projects yet" when the node has none; "No Project has a run
yet" when none has a run), and, when a later read fails, the last good tree with
"Couldn't refresh Projects." and Retry.

**Delegated rows are the Workspaces rows.** Under a listed run all its delegated
runs are shown, as in Workspaces, whatever Project their Tasks belong to (a
Task line can name another Project's Task). Closing a Task removes its copies as
in Workspaces.

**Open run.** Every listed run opens by run id, as in Workspaces. The open run is
marked; switching to Projects mode, or opening a run while it is shown, expands
its ancestry in its Project (`composables/useProjectsTreeState.ts`) and the
shared reveal scrolls to it.
Opening a run does not change the board's Project.

**Actions.** A run's Stop, Archive and Delete are the Workspaces actions. A
group's "Archive all runs" archives only that group's runs listed under the
Project and is refused with "Stop running runs first." while one of them runs.

**Data and liveness.** `stores/projectRunsStore.ts` reads every Project's runs
when the mode is shown (one `GetProjectRunHistory` per Project, in parallel) and
keeps the [change feed](#live-pages--change-feed) open while it is shown.
`stores/projectRunsProjection.ts` builds the nodes with the Workspaces builders
keyed by Project, adds local and draft runs from the agent and team contexts,
overlays their live status, and builds one ancestry per run. Reads are
coalesced per Project (one in flight, one queued), an older answer never
replaces a newer one, and a failed read keeps the last good snapshot. A Project
is read again only when its listing can change:
1. the feed reports `connected` (every Project);
2. a Project is added or renamed (`project_upserted`); a removed one
   (`project_removed`) is dropped;
3. a run is started under it from this window (`noteRunStarted`);
4. the web archives, deletes or **stops** an Agent or Team run it lists. The
   store observes the run history store's archive and delete actions and
   `agentRunStore.terminateRun`, `agentTeamRunStore.terminateTeamRun`;
5. the run history poll shows a run added or removed by anyone (another window
   or client, a Task Agent, the API): every loaded Project is read again when
   the set of root runs in `runHistoryStore` changes while the mode is shown.
   A status change leaves the set as it is, and the first value after showing
   is only the baseline. The run section polls the history every 5 s, and in
   the Projects view it reads every run (no per-agent window), so a run added
   or removed is noticed within one poll, however old (autobyteus-388).

Task events read nothing: delegated rows come from the run streams, as in
Workspaces.

Live status needs no re-read only for runs with a live context in this window:
the projection overlays it as Workspaces does. A run without one (for example a
Team restored elsewhere) shows its status from the last read, which is why Stop
is a re-read trigger.

**New chat under a Project.** See [Chat — Project choice](./chat.md#project-choice).

## Task Authoring / Detail / Context

New/edit pages have a required one-line **Title** input (trimmed, no length limit,
in the Project name input's style) above one description composer with text,
attachment controls and optional local voice. Title and text are required and
trimmed; validation focuses the first missing field ("Give the task a title." /
"Describe the task.").
Creation is TODO; edit preserves identity/status and omitted files. Explicit
Save publishes; no autosave or fabricated transcript. Task detail shows the title
above one full description (the right-panel Task view shows the title as its
heading), read-only status and saved context; no repeated description,
IDs or timestamps. Back to tasks returns to the same board. Edit returns to
detail; successful creation/deletion returns to board with a transient notice.

New/edit share `ProjectTaskDraftEditor` and `TaskDescriptionComposer`: project
context and page title lead directly to the required Title input, then the
required Description label and editor.
There is no explanatory subtitle, inner Task details heading, description-help
paragraph or standing file/voice policy note. The placeholder is “Describe the
task…” (en) / “描述任务…” (zh-CN). Heading-only spacing is removed; card padding,
eight-row textarea and responsive actions remain. Context Files/count, attachment/
drag-paste-upload affordances, save shortcut and conditional voice feedback remain.
The label names the textarea; `aria-describedby` references only the existing
required-error node while invalid. Save/file/voice errors remain actionable.
Read-only Task detail retains its Task details heading.

Task deletion is inline on detail, with Cancel-first focus, Escape cancellation
and focus return. Missing Task/Project/file states remain explicit/actionable;
only a saved file reference is opened/downloaded through the captured client.

`useProjectTaskDraft` owns text, saved references, uploaded additions and explicit
removal masks. `projectTaskContextClient` captures endpoint/credential and
compound Project/Task identity. REST starts a server-owned draft on first upload;
Save passes a draft reference for creation or add/remove delta for edit. Removing
an existing file is only a draft mask until Save; Cancel leaves saved context
unchanged, cancels matching voice and discards draft bytes best-effort. Failed
save retains entered content/context for action; late responses cannot navigate
or publish to another active page. A captured server save may already commit
after the page closes; local guards are not server rollback.

`useProjectTaskDraft` uploads every picked file: a context file has no size limit
(autobyteus-673) and any type (autobyteus-101). The server's `507` (the node's disk is full), a lost
connection and any other upload failure are shown as the message composer's localized lines (disk full,
interrupted, other), never the server's own text. A failed file does not stop the others from uploading.

The server prepares immutable copies before metadata commit and preserves
omitted context on text/status writes, including DONE. Drafts expire after 24h;
saved references do not. Cleanup failure can leave inaccessible orphan bytes,
not fake rollback. Project/Task deletion cleans only scoped owned context;
original uploads, physical workspaces and unrelated run files remain untouched.
See [server Projects](../../autobyteus-server-ts/docs/modules/projects.md) for
per-type size/MIME limits, exact GraphQL/REST routes, containment and commit proof.

## Optional Local Voice Destination

`components/voiceInput/VoiceInputButton.vue` is generic: the initiating surface
supplies a VoiceTranscriptTarget `{key, isCurrent, appendTranscript}`. Project
create/edit descriptions and Task drafts receive editable text; `useComposerVoiceTarget` adapts the actual composer
context without looking up/inventing an active AgentContext. Voice never saves
a Project or Task, starts a run or stores recorded audio as Task context automatically.

ProjectEditor owns a stable target for each mounted editor and appends dictation
to the latest description, including text typed during recording. Its own pending
voice operation disables Save until it settles; Stop remains available. Cancel
or leaving the editor invalidates that target, so delayed text cannot reach a
new editor. Dictation never submits the form: review/edit, then explicitly Save.
Project and workspace descriptions remain optional, including blank values;
there is no migration or historical-description backfill.

`components/voiceInput/VoiceTargetStatus.vue` (formerly `ProjectVoiceStatus`) is the one
voice status line for every voice target: Project and Task descriptions and Memory
search ([Memory Search](./memory.md#memory-search)). It shows target-scoped starting,
recording/transcribing, cancellation, error and no-speech feedback. Successful
dictation leaves only editable text, with no success banner or reserved status
gap. Its synchronous result snapshot retains useful terminal feedback before
the voice store releases target ownership; it does not own text or saving.
Task attachment controls and manual persistence are unchanged.

This computer's Voice Input (installed, on and ready on the desktop's own node) and device/
permission availability are prerequisites. Browser or unavailable capability
keeps typed/file authoring usable; no sample/fake transcript fallback. One
shared starting/recording/transcribing lifecycle blocks competing capture.
Matching-target Cancel/unmount invalidates late delivery and disposes capture;
an uncancellable transcription request remains busy until settlement. Late text/errors are ignored
for an invalid destination. Settings tests use their own source without a
Project/Task/composer text sink. See [capture ownership](electron_packaging.md#capture-startup-and-ownership).

Repository capture/worker doubles prove contracts, **not** an installed official
extension, microphone/permission/device or live transcription capability.

## Agent Tools / Scope Exclusions

`list_projects`, `list_project_tasks`, `search_project_tasks`, `get_project_task`, `create_project`, `update_project`, `create_task`, `update_task` are selected
independently per agent/node; none is added automatically (not even where `delegate_task` is). `create_project` creates a
Project with a required name; `update_project` patches a known project_id: omitted fields persist, blank description clears.
Optional workspaces [{workspace_path, description?}] reference absolute folder paths
on the selected node: a supplied list replaces all links, [] unlinks only, omission
preserves. Retained descriptions persist if omitted. Registration and folder
existence are not prerequisites; no folder/registry changes happen on Save.
The saved acknowledgement contains Project metadata and workspaceRootPath/description,
not workspace IDs, per-link timestamps, Task counts or availability. List requires explicit Project ID after discovery;
create (`project_id` + a required title + text, no Task ID) makes a TODO Task with no status; update takes
the Task ID alone (no `project_id`) and patches title, text and/or exact status; unknown ID fails.
`list_project_tasks` returns short entries (title, status, relations, comment count, open
assignments); `get_project_task` (opt-in) reads one Task in full, and a worker reads only its own Task;
`search_project_tasks` returns each hit's `title`.
Every tool result leaves out fields with no value.
For a Project Task the agent-facing Task ID is its key: results show it as `taskId`, and
`task_id` accepts the key (any letter case) or the long ID. Both create and update take
optional `depends_on` (Tasks of the same Project, by key or ID); results show `dependsOn` as keys.
They also take optional `part_of` (the parent, by key or ID; `""` clears it on update); results
show `partOf`, list and search results also `parts`, and an `update_task` that closed a parent's
open parts lists them in `closedParts` (and any it could not close in `partsNotClosed`).
`update_task` also takes `add_comment` (one new comment on a Project Task; the description is
not changed); `list_project_tasks` shows each Task's `commentCount` (and `get_project_task` the comment
texts) and `search_project_tasks` its `commentCount`. Delegating a saved Task sends its comments after the description.
Both modes take optional `context_files` (absolute node-local file paths). The server
copies each file into the Task's saved context under the same upload policy as the
Task page (allowed types by extension; no size limit), so agent-attached files appear in
Context Files exactly like UI uploads (image preview included) and outlive their
sources. Patches append and never remove; any invalid entry fails the whole call
with no change (including no DONE closure); Tasks with no Project refuse files.
A description-only `delegate_task` creates a Task with no Project for its copy; such
Tasks are on no Project board and not in `list_project_tasks` (the Projects page
lists them read only as Temp tasks), and marking one DONE or CANCELLED by its ID removes the
copy from the run tree. Full text and saved context references
are available from listing. Each Task also carries its current (open)
assignments `{targetAgentRunId, kind, assignedBy, outcome}` for follow-up, or
`assignmentsUnavailable: true` if that Task's run file is damaged. Omitted
fields and files persist. A mutation returns a compact recorded-status
acknowledgement, not raw resource diagnostics or a work assessment (plus
`attachedContextFiles` only when the call attached files). There is no batch tool
and no separate attachment tool; files are never removed through agent tools. See the
[server tool contract](../../autobyteus-server-ts/docs/modules/projects.md#project-and-task-agent-tools).

No Project manager agent is shipped with the app. Any Agent that selects the
Project tools can manage Projects through existing Chat/`@`, for example the
agent repository's Project Task Manager when that repository is configured as an
agent package root; no Project-page chat or assignment panel is added. Such an
Agent selects real saved Tasks, delegates with `{recipient_address, task_id}`,
follows the exact returned ingress run ID and explicitly updates status. The
feature does not supervise physical resources or guarantee worker completion
reports. Linked dispatch loads saved Task text/context internally;
caller description/reference overrides are rejected, and later edits do not
rewrite delivered work. See the server's
[saved-ID / agent run resources contract](../../autobyteus-server-ts/docs/modules/projects.md#saved-id-delegation-and-agent-run-resources).

The Projects pages follow agents' writes live and show each Task's root and its
worker status. There is no scheduler, auto-DONE, mobile delivery,
client/script/skill, or feature-default change.

Reopening a Task to TODO or IN_PROGRESS starts nothing. A later deliberate
delegation adds new runs, and old ones stay closed, unless the agent that
assigned one messages its run ID after reopening the Task: that reactivates
exactly that worker with its conversation, and its rows reappear (see the
server's [Reactivation](../../autobyteus-server-ts/docs/modules/projects.md#reactivation)). Task and Project Delete
remove metadata and context only. They do not cancel work, and they keep the
Task's `agent_run_resources.json` and the run history.

Errors appear through the existing surfaces only; there is no new UI:
- **Migration pending.** While the one-time Projects migration has not
  completed, only the Projects screens show the server's
  `PROJECTS_MIGRATION_PENDING` message ("restart the app to finish"). The rest
  of the app keeps working.
- **Damaged Task run file (Q-3).** The web UI has no status mutation, so DONE
  and assignment come only from agent tools. When a Task's
  `agent_run_resources.json` is damaged, assign and DONE for that Task fail
  with the server's `TASK_AGENT_RESOURCES_UNAVAILABLE` message ("fix the file
  and restart"). The agent receives it as the tool result and relays it in
  chat. A rejected message or wake shows as the existing rejected-command
  result. The Projects screens and every other Task keep working.

## Testing

Follow [workspace TESTING.md](../../TESTING.md). Colocated coverage includes
Project stores/components, composables/projects, Task draft/file masks, count/read
ordering and shared voice/composer lifetimes. Capability/middleware/localization
and existing workspace-boundary tests remain distinct preservation coverage.

`pnpm -C autobyteus-web test:e2e:projects` starts disposable real backend nodes
and Nuxt, drives **PT-E2E-001–016**, records each result and cleans owned processes/
data. Coverage includes current ordinary forms/detail/rows, native external write
→ physical Refresh/error/retry, ordinary navigation with late response, real
context bytes/process restart/deletion, all counts, mixed statuses and modest
120-row correctness. PT-E2E-001 checks a fresh node shows Projects (after Agent
Orgs) and opens `/projects`; PT-E2E-015 stores the retired flag as `false` on a
node and checks Projects still opens, Basics has no Projects switch, and Advanced
lists the key as an ordinary setting the user deletes (projects-always-on). The TODO-only 120-row fixture is not mixed-status or capacity/
performance certification. No obsolete overlay/focus-trap or injected same-window
switching journey. `--skip-server-build` requires a current built server;
`--output-dir=<path>` retains evidence. Clear inherited ENABLE_* flags when
running development servers; the probe owns isolated flags/profiles.

Projects mode in the left panel has unit and component coverage beside
`stores/{projectRunsStore,projectRunsProjection,runSectionModeStore,chatDraftProjectChoice}.ts`,
the history components (`ProjectsRunsTree.spec.ts`), the chip menu
(`ChatWorkspaceMenu.projects.spec.ts`) and the group archive of a Project's
listed runs. Its browser probe,
`pnpm -C autobyteus-web test:e2e:projects-left-navigation --output-dir <dir>`,
runs PLN-01…PLN-10 on a probe-owned stack (built server, Nuxt dev, headless
Chrome) with the scripted Antigravity CLI, so delegation, Task closure, the cap,
a backend restart and Stop are real; prerequisites are in its header.

PT-E2E-005/006 additionally assert concise New/Edit copy and placeholders in
en/zh-CN at wide/narrow sizes, retained labels/controls, error-only ARIA, reclaimed
heading space, Ctrl/Meta saves, upload failure/retry and save failure/retained-draft
retry. The read-only detail heading and existing preservation journeys remain.

Add `--voice-input` to exercise six additional Project create/edit and Task
voice journeys, including quiet success, manual persistence, optional blank
reload, retry, cancellation and late navigation response. This uses actual
browser capture/AudioWorklet, voice store and HTTP/SQLite; the extension
availability read and the transcription request are fixtures (answered at the
network), with a synthetic microphone and test-granted permission. It does not
certify physical devices, the real voice runtime and models or the packaged
desktop shell.

`pnpm -C autobyteus-web test:e2e:project-manager-ux --output-dir <fresh dir>`
(needs a current server build; `--cases PMU-001,…` selects cases) drives the
live pages with scripted AGY agents calling the actual tools.

**PMU-001–007** cover:
- live Project/Task arrival and counts;
- the root line: live status, move highlight, DONE → Offline;
- opening Agent-, Team- and Org-hosted roots and a task Team's coordinator;
- AR-002 with a deleted hosting run;
- Temp tasks and F-006;
- reconnect after a real backend restart, and narrow layout.

**PMU-008–012** cover:
- the left panel kept across Chat, Projects, the board and the Task page, with
  run, Team-member and Org rows opened from Projects;
- a Temp task through DONE, reopen and reactivation, then its chat deleted;
- "Couldn't start" from a real start failure, then re-delegation;
- two windows on one node;
- an Org-hosted root opened before the Org run is hydrated.

**PMU-013** covers compact cards with real-length fixtures (a ~10,000-word
paragraph and a long multi-line brief) on a Project board and on Temp tasks at
1440 and 1024 px:
- each main line (the title, or a Temp task's first line) and preview renders
  within 2 lines, and the card height is bounded;
- accessible names are short, and the delete confirmation uses the shortened
  main line;
- short text is unchanged;
- search finds words beyond the visible lines;
- both Task pages show the full description.

**PMU-014** covers compact-card edges at 1440, 1024 and 390 px:
- long text renders exactly 2 lines;
- CJK text is hard-cut at 300 characters;
- a 5,000-character unbroken token wraps without horizontal overflow;
- a long Task keeps its context-file line and worker line visible;
- a short main line appears in full in the delete confirmation.

**PMU-015–016** cover the right-panel Projects tab:
- it is the first tab, with a live board beside the chat;
- a worker opens in the center and the tab stays selected, in Agent, Team and
  Org conversations;
- card → detail → back;
- the picker choice is remembered after reload;
- at a constrained width, the collapsed strip and the drawer list Projects
  first, and the drawer board does not overflow.

**PMU-018–019** cover the collapsed strip's Workspaces icon after a worker is
opened from a Task card (Agent, Team and Org hosts), plus the other ways a run
is opened while the panel is collapsed. See [Workspace Layout — Collapsed
strip](./workspace_layout.md#collapsed-strip-pages-and-workspaces) and
`TESTING.md`.

**PMU-020–025** (`project-manager-ux-task-locator-cases.mjs`) cover the
[Task summaries](#task-summaries-in-the-workspaces-tree):
- summaries under Agent- and Team-hosted Task workers (agent, task Team and
  Temp-task copies), one line for members, sub-work and converted unowned runs,
  and batched reads with no Task-list reads;
- locate docked: picker switch, centred/focused/highlighted card, search kept or
  cleared, keyboard, only the latest highlighted, a row click still opening the
  copy;
- reveal variants: a hidden panel reopened, the 900×800 drawer with reduced
  motion, and the New chat start surface;
- pages with no right panel (Agents, Projects) opening the run first;
- live rename, reconnect, follow-up Task, Cancelled lane, Task and Project
  delete, without reload;
- zh-CN names and tooltips.

Fixture probes that render the Workspaces tree route the `taskWorkerTasks`
query and `/ws/projects` through `tests/e2e/fixtures/task-worker-boundaries.mjs`.

A raw `/ws/projects` client records message volume. The wire contract itself is
covered by the server's `tests/e2e/projects/projects/project-change-feed.e2e.test.ts`
(see `TESTING.md`).

Composer mention probes are separate renderer fixtures with doubled candidate/
upload/admission/scope boundaries, not live Team/Manager/full-product journeys.
Injected fault/binding tests prove explicit guards, not runtime failure incidence.
Browser width/screenshot checks are not a full VIS/pixel/phone certificate; actual
Electron shell/hardware validation uses isolated worktree builds, never user data.

## Related Documentation

- [Server Projects](../../autobyteus-server-ts/docs/modules/projects.md)
- [Server Workspaces](../../autobyteus-server-ts/docs/modules/workspaces.md)
- [Settings](settings.md)
- [Electron / Voice Input](electron_packaging.md)
