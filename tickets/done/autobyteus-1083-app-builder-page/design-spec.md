# Design Spec: the App Builder page (autobyteus-1083)

Paths: `S/` = `autobyteus-server-ts/src/`, `W/` = `autobyteus-web/`, `D/` = the approved design as code,
`/Users/normy/autobyteus_org/autobyteus-web-design`, branch `personal` at `83086760` (the approved `ca8d5829` plus the corrected rows of SR-006 and the word Improve).

## Solution And Approval Basis

- Current solution revision ID: `SR-010`
- Approved requirements: `requirements-doc.md`, SR-006 (SR-003 plus REQ-018, REQ-019; AC-021 to AC-024). Approved by the user on 2027-01-02; the quote and its scope are in its status.
- Behavior-defining supplements: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/app-builder-page-1083/ui-ux-spec.md` with its pictures, and `D/` as running code, approved with it. They settle look, texts and behavior; the stores and `prototype/` files in `D/` are a stand-in and are not copied.
- User approval of the design: Obtained (the user, 2027-01-02) for the page and its behavior. This technical design needs no further decision of his.
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read: `references/design-principles.md`, project `DESIGN.md`, 2027-01-02; `references/design-examples.md` Example 12, Cases 3 to 12
- Conflicts between project and general principles: none

## Current-State Read

Agent Builder (autobyteus-927) is one page with its own stores. About 20 web files outside them ask "was this run started in Agent
Builder?" and then name that page. The server keeps the mark in `agent-builder/agent_builder_runs.json` and sends it as a Boolean.
A second page of the same kind would double each of these places.

An installed app and a Project know nothing of each other. The app catalog knows each package's folder (`S/application-bundles/domain/models.ts`,
`packageRootPath`); a Project knows its workspaces; the web has the Tasks with their worker's state (`W/types/project.ts`, `TaskRootView`).
The catalog changes at one point, `ApplicationBundleService.commitPreparedCatalogSlice`; no window is told. The running-applications
feed already reaches every window and the phone, and sends its whole message whenever it differs from the last.

Messages are Markdown. In a conversation an absolute path becomes a file action before anybody can treat it as a link
(`W/composables/useMarkdownSegments.ts`, `decorateInlineTokens`).

## Task Size And Architectural Risk

- Task size: `Large`. About 15 server and 60 web source files; a new page, one shared rule for two pages, links in messages, all app entries.
- Architectural risk: `High`. Three GraphQL contracts and one feed message change; the run lists of every user pass through the changed
  rule; deleting a conversation stops other runs; the entry into every application changes.
- Escalation trigger: a need to change how runs stop, wake or are deleted on the server, a stored shape other than the one new file, or an
  Agent Builder test that fails for another reason than a name.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
| --- | --- | --- |
| `contract-check.mjs` (notes, "Contract check"), run on two built apps of this repository and on made-up folders | The nearest folder above the package that holds the app's own `application.json` is the app's project, also with another output folder; null for an unpacked package; never the repository's root | `projectFolder`, equality with a Project's folder |
| same | 12 notes composed and read back unchanged, with spaces, colons, Chinese, Windows paths, quoted notes; also below a mention note | The app note |
| `S/application-bundles/services/application-bundle-service.ts:322` | Install, reload, remove and a refused version all pass `commitPreparedCatalogSlice` | One source of the event |
| `S/application-platform/runtime/create-application-orchestration-services.ts:211` | The feed is built where `input.bundleService` is at hand | Feed reads the revision there |
| `S/run-history/.../DelegatedWorkGuard`; `collaboration_model.md` CM-5, CM-7 | Deleting a run is refused while a run it delegated to works; stopping it stops nothing else; a related message can wake a stopped run | Stop order in DS-006, no server change |
| `W/stores/delegatedLaunchDraftStore.ts:307`, `DelegatedStopButton.vue` | The stop of a child row calls that run's own terminate | Reused on delete |
| `W/services/runSubmission/localUserSubmission.ts` | A message with `draft: null` leaves the conversation's own field alone and throws to its sender on failure | Sending into an existing conversation |
| `W/stores/agentRunStore.ts:216-245` | With `draft: null` attachments are dropped, and uploads are looked up under the run's own draft | Two small changes there |
| `W/utils/application/applicationLaunchReadiness.ts` | The phone already reads from saved settings whether an app can be entered, starting nothing | Reused by the desktop |
| `W/middleware/mobileFeatureGate.global.ts:18` | On the phone `/applications/<id>` opens the list of apps | It opens that app instead |
| `S/projects/services/task-assignment-eligibility.ts:57` | An open Task can be given to a new team; only a missing or closed one is refused | UC-012 leaves the part open and workable |
| `W/docs/agent_execution_architecture.md`, "Task closure" | When a part is done its team leaves the tree, and an open member hands over to the App Builder's conversation | Nothing to build for that rule of the specification |
| `DESIGN.md` rules 9, 10 | No support for mixed versions; a file whose meaning stays keeps its name | Clean change of the Boolean; Agent Builder's file stays |

## Intended Change

Add the App Builder page beside Agent Builder by making "builder page" the shared subject. Let the server say in which folder an app was
built and when the installed apps changed. Let messages lead into apps, and apps open directly.

## Change Scope

- In scope: UC-001 to UC-008 and UC-010 to UC-015; UC-009 is kept. Server: app catalog fields, feed field, mark of builder conversations.
  Web: the page, the shared builder parts, run list sources, menu, side tabs, message links, app entry, Applications card and page.
  Docs: `W/docs/{agent_builder,agent_execution_architecture,agent_teams,chat,workspace_layout}.md`,
  `autobyteus-server-ts/docs/modules/{README,agent_builder,run_history,applications}.md`, `GLOSSARY.md`, `TEST-CATALOG.md` (the section `agent-builder`: moved code and test folders, and the new page).
- Derived consumers: `generated/graphql.ts`, `demo/graphql/runHistory.ts`, the phone's run tree (`topLevelRunSources`), `runHistoryRetiredRuns`.
- Deliberately left alone: how runs stop, wake and are deleted on the server; Projects and Tasks; the devkit and `install:app`; the Applications
  page's install parts; the phone's own app screens; the desktop's `/chat` route for conversations (the prototype's `/app-builder/<id>` is a stand-in).
- Companion work: the App Builder's text and avatar in `autobyteus-agents` (requirements, Scope Guardrail).
- Follow-ups: FU-001.
- Project documents: `DESIGN.md` needs no change.

## Terminology

- **Builder page:** a page that starts and lists conversations with one kind of builder: Agent Builder or App Builder.
- **Built app:** an installed app whose `projectFolder` is a folder of a Project.
- **Open part:** a Task of that Project that is TODO or IN_PROGRESS.

## Use Cases And Production Paths

| UC | Current Path | Target Path | Spines |
| --- | --- | --- | --- |
| UC-001, 002 | New chat with the agent chosen | Page field, `launchAgentChat` with the builder start, app note in the message | DS-001 |
| UC-003 | None | Catalog and Project stores, one derived line per app | DS-002 |
| UC-004, 008, 010 | Applications page, Enter | One opening rule for card, list and message | DS-004, DS-005 |
| UC-005, 013 | Run lists | Rows of the page from the shared run list, the app's own child rows | DS-003 |
| UC-006, 007 | None | `presence` of the page's builder; a button on the Applications page | DS-001 |
| UC-009 | Agent Builder's stores | The same stores, now told which page | DS-001, DS-003 |
| UC-011 | None | Page field to the conversation that handed out the open part | DS-001b |
| UC-012 | Refused by the server | Stop conversation, stop its teams, delete | DS-006 |
| UC-014 | Own actions only | Catalog revision on the running-applications feed | DS-007 |
| UC-015 | None | One composable on the menu | DS-008 |

## Relevant Supplemental Task Artifacts

| Path | Purpose | Relationship |
| --- | --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/app-builder-page-1083/ui-ux-spec.md` and `visual-references/` beside it | Look, texts, behavior, journeys UXJ-001 to UXJ-010 | Normative; its sections "Only examples" and "Not real in the reference" name what is not |
| `D/`, `localization/messages/{en,zh-CN}/` | The exact texts; the page running | Normative for texts |
| `contract-check.mjs` | The check of the data contract | Evidence |
| `design-review-1.md`, `design-review-2.md` | Reasons behind the behavior | Context |

## Task Design Health Assessment

- Change posture: `Feature`
- Current design issue found: `Yes`
- Structural triggers: duplicated policy. "Which runs belong to Agent Builder" is one owner, but every consumer names the page
  (`topLevelRunSources`, `runHistoryStore`, `useShellPrimaryNavigation`, `useWaitingMarks`, `LeftSidebarStrip`, three run views). Response: the owner answers
  which builder page a run belongs to, and consumers pass it on.
- Deliberate deviations: none
- Root cause classification: `Shared Structure Looseness` (a Boolean for what is a choice of page)
- Refactor needed now: `Yes`. Otherwise each of these places gets a second copy.
- Design response: `BuilderPageId` and one table of the pages' facts; stores made per page from one definition; shared page parts take their texts and lists as props.
- Deferrals: none

## Data Contract

- Contract location: this section. Shown to the user on 2027-01-02, with the result of the check; no decision of his is needed.

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `Application`, `UnavailableApplication` | GraphQL | `projectFolder: String` or null | The folder the app was built in: the nearest folder above its package that holds the `application.json` with the same id. Null when there is none | Catalog provider, when the catalog is read | Built apps; link resolution |
| `UnavailableApplication` | GraphQL | `localApplicationId: String!` | The app's short id, as `Application` has it | Catalog provider | Built apps |
| `RUNNING_APPLICATIONS` | `/ws/applications/running` | `payload.installedApplicationsRevision: number` | Goes up by one with each change of the installed apps; starts at 0 with the node | The feed, from the catalog | `runningApplicationsStore` |
| `CreateAgentRunInput`, `PrepareAgentRunInput`, `CreateAgentTeamRunInput` | GraphQL | `builderPage: BuilderPage` or null, in place of `startedInAgentBuilder` | The page the run is started on. Enum `AGENT_BUILDER`, `APP_BUILDER` | Web | Run creation |
| Agent and team rows of the run history | GraphQL | `builderPage: BuilderPage` or null, in place of `startedInAgentBuilder` | The page it was started on; null for an ordinary run | Run history, from the record | Web run lists |
| `<app data>/app-builder/app_builder_runs.json` | File, new | `{ "runs": [{ "kind", "runId" }] }` | Runs started on the App Builder page | `BuilderPageRunService` | the same |
| App note | End of a message's text | `[App]`, `- Name: <name>`, `- Folder: <folder>` | Which app the message is about | The page | The App Builder; hidden by the web |
| App link | The App Builder's Markdown | `[Open <name>](/applications/<short id>)` | Opens that app. A full id is taken too | The App Builder | The web's messages |

- Identities: an app by its full id; a Project by its id. Link between them: `projectFolder` equals a Project's `workspaceRootPath`. Both
  are absolute, normalised by the server; the web compares strings and knows no path rules. Nothing stores the link.
- Short id to app, in this order: the full id; else the apps with that short id, those with a `projectFolder` before the others; exactly one is
  the app, several lead to `/applications`, none is plain text.
- Lifecycle: the mark is written before the run's own records and never removed; an entry without a run matches nothing (as for Agent Builder).
  The revision lives in memory; together with `nodeInstanceId` it tells a window whether its list is old.
- Invariants: a run has at most one builder page. The note is the last thing the page writes; the server may put its mention note behind it, but this page sends no mentions.

Examples:

```text
Add a quiz for verbs.                            what he wrote
Vocabulary Trainer: Add a quiz for verbs.        what the chat shows (new conversation)

[App]                                            what the App Builder also gets
- Name: Vocabulary Trainer
- Folder: /Users/sample/AutoByteus-Apps/vocabulary-trainer/app
```
```json
{"type":"RUNNING_APPLICATIONS","payload":{"applications":[],"stoppedApplicationIds":[],"nodeInstanceId":"…","installedApplicationsRevision":3}}
```

### Data Contract Validation

| UC | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-002 | App in the field, sent | `projectFolder`, Project | note, mark | Yes |
| UC-003 | One line per app | `projectFolder`, Tasks with `root` | | Yes |
| UC-003 | A refused app | `UnavailableApplication.projectFolder` | | No at first: the field was planned for `Application` only. Added |
| UC-004, 010 | Link with a short id | `localApplicationId`, `projectFolder` | | No at first: the web's list query lacks `localApplicationId`. Added to the query |
| UC-011 | Conversation of the open part | `root.delegatingRun`, run history | | Yes |
| UC-014 | Broken version, removal | revision | | Yes: the same commit point |
| UC-005, 009 | Rows after a restart | `builderPage` | | Yes: Agent Builder's file unchanged |

- Checks run: `node contract-check.mjs` in this folder, result in the notes; read-only on this repository, rest in a temporary folder.
- Changes the validation caused: the two marked above; the event moved from the package commands to the catalog's commit point.

## Persisted Data / State Transition Decision

- Stored subject: `agent-builder/agent_builder_runs.json`, `{ "runs": [{ "kind", "runId" }] }`, one entry per conversation; the new sibling file.
- Decision: `Directly Usable — No Migration`. Agent Builder's file keeps name, shape and meaning; its tolerant reader stays. The new file starts empty.
- Going back to an older AutoByteus: it does not open the new file and lists these conversations as ordinary runs; nothing is lost.

## Data-Flow Spine Inventory

| ID | Scope | Use Cases | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | 001, 002, 006, 009 | - | The page's field | A new conversation | `chatLaunchService` |
| DS-001b | Primary | 011 | - | The page's field | The conversation of the open part | `sendDraftToRun` |
| DS-002 | Primary | 003, 004 | - | Installed apps and Projects | One row per app | `builtAppsStore` |
| DS-003 | Return-Event | 005, 009, 013 | DS-001 at run creation | The mark | Rows below the page's menu item | `builderRunsStore` |
| DS-004 | Primary | 004, 008 | - | Open | The app, or its page | `useApplicationOpening` |
| DS-005 | Primary | 004, 010 | - | A link in a message | DS-004 | `useApplicationLinks` |
| DS-006 | Primary | 012 | - | Delete | Conversation gone | `useBuilderConversationDeletion` |
| DS-007 | Return-Event | 014 | DS-002, DS-005 at the app list | Catalog commit | The window's list read again | `ApplicationBundleService` |
| DS-008 | Bounded Local | 015 | The left menu | Page change | The row in sight | `useOpenNavRowInSight` |

## Primary Execution Spines

- DS-001: `AppBuilderMain -> appBuilderComposerTarget -> launchAgentChat -> agentRunStore -> prepareAgentRun(builderPage) -> provisioning -> recordBuilderPageStart -> run`
- DS-001b: `AppBuilderMain -> appBuilderComposerTarget -> builtAppsStore.readOpenConversation -> sendDraftToRun -> openAgentRun -> agentRunStore.sendUserInputAndSubscribe(draft: null) -> /chat?id=`
- DS-002: `AppBuilderMain (retain) -> builtAppsStore -> reads and holds applicationStore, projectStore, projectTaskStore, runHistoryStore -> AppBuilderApps, AppBuilderMain`
- DS-004: `Open -> useApplicationOpening -> (running?) -> readApplicationLaunchReadiness -> useApplicationEntry.enterApplication | /applications/<id>`
- DS-005: `Markdown token -> data-application-link -> useApplicationLinks (reads the app list when it was never read) -> resolveApplicationLink -> DS-004`
- DS-006: `BuilderWorkRows -> useBuilderConversationDeletion -> stop the conversation -> stop each open delegated run -> leave -> delete`

## Return Or Event Spines

- DS-003: `BuilderPageRunService -> run history -> builderPage -> builderRunsStore -> topLevelRunSources -> builderRunListStore(page) -> BuilderWorkRows`
- DS-007: `commitPreparedCatalogSlice -> onCatalogChanged -> RunningApplicationsFeed -> runningApplicationsStore -> applicationStore.fetchApplications(true)`

## Spine Narratives

| Spine | Narrative |
| --- | --- |
| DS-001 | The page's draft starts a run as New chat does. The start says the page and a title (the app's name, or nothing: then the message's own words). With an app in the field the text is `<Name>: <words>` and the note follows it. What would come back after a failed delivery is the text without the note |
| DS-001b | While the app in the field has an open conversation (`builtAppsStore`), the field shows no folder, approval or model. Sending reads that app's Tasks once more and decides from the answer, whatever the field showed; with no open conversation it goes on as DS-001. If the Tasks can't be read, nothing is sent: words, files and app stay and the reason is shown. Otherwise it opens the run without selecting it, sends the words and the note with `draft: null`, and goes there after delivery. On failure the page keeps its draft and shows why |
| DS-002 | An app is in the list when its `projectFolder` is a folder of a Project. `AppBuilderMain` retains `builtAppsStore` while it is mounted, so nothing depends on the tab Apps, which a narrow window unmounts. What that reads and holds stands under "Who Reads And Holds The Data". The line follows the table below |
| DS-003 | Both pages' rows come from one run history. A run is in the set of its page or in the ordinary one, never in two; on the phone every run is ordinary. Whether a conversation works also depends on the runs it delegated to; the rows and the heading hold the trees they ask about |
| DS-004 | A running app is entered as it is. Otherwise its saved settings are read; only with nothing missing it is entered. When something is missing or cannot be read, the app's page opens |
| DS-005 | A link `/applications/<one segment>` in a conversation is never a file. It is drawn as button, link or plain text by what the app list says now, and again when the list changes. While the list was never read it is drawn as a link; the first one shown has it read. A click before the answer waits for it; when the list can't be read, the click reads it again, and after a second failure opens `/applications`, which says why |
| DS-006 | The conversation stops first, so that it hands out nothing while its teams are being stopped. (A team's stop itself sends it nothing.) Then every live run it delegated to directly is stopped through the stop its own row has. Then the page is left and the conversation deleted. If the server refuses a step, it says so and the row stays |
| DS-007 | One number. A window whose last number or node differs reads its list again, unless it never read it |

State of an app, first match wins:

| Line | When |
| --- | --- |
| none | Its Tasks could not be read, or not yet |
| Building: title | An open part has an assignment that is not closed and whose worker is running, initializing or idle; or the app's open conversation is working itself |
| Can't be opened | The app is in the list of refused apps |
| Stopped: title | There is an open part |
| Ready | There is a Task and none is open |
| New | There is no Task |

**The open conversation of an app**, one rule, owned by `builtAppsStore` and named by DS-001b and the table: of the open parts that were handed
out, take the one with the highest Task key; the top run that handed it out is the app's open conversation, when it is in the run history and is a run
with an App Builder. An open part that nobody has handed out yet has no conversation; with none left, a message begins a new one.

The title is the Task of that worker, else the open part in IN_PROGRESS, else the one with the lowest key. Cancelled Tasks count as not open.

## Who Reads And Holds The Data

| Data | Needed By | Who Reads And Holds It | From When To When | Until It Is Known |
| --- | --- | --- | --- | --- |
| Apps, Projects, the Tasks of built apps' Projects, run history; `/ws/projects`; the run states of open conversations | DS-002, DS-001b: the list, the field, its sentences | `builtAppsStore.retain()`, called by `AppBuilderMain`. It reads what was never read, holds the Project feed, and reads the Tasks of each matching Project when it first matches, also one that appears later. Tasks read earlier are read again by `projectTaskStore` when the feed connects. Counted, as in `taskWorkerTaskStore` | The main page is mounted, with the tab Apps in sight or not | The app has no line; the field offers the sentences for an app without a line and the settings of a new conversation. Sending decides on its own read (DS-001b) |
| Trees of the page's conversations, with the states of their runs | DS-003: which rows stand, the row's dot, the delete question | `BuilderWorkRows`, through `runTreeStore.hold`, for its conversations that delegated something (`hasCollaboration`) and are active, or open, or among the newest five, or of the last day. This set does not ask whether the team works, so there is no circle. A conversation started by a person stays active until it is stopped or the node ends, so a longer part is covered | The left menu's rows are mounted | The conversation's own state |
| Tree of the open conversation | DS-003: dot and word in the heading | `AgentWorkspaceSurface`, for a run with a builder page | The conversation is shown, also with the menu folded to its strip | Its own state |
| The list of apps, for a link; `/ws/applications/running` | DS-005 | `useApplicationLinks`: reads the list once when it was never read, holds the feed. On the desktop `ApplicationFullModeHost` has usually read it already; on the phone nobody has | A message with such a link is mounted | Drawn as a link; a click waits |

## Spine Actors / Main-Line Nodes

Page field, launch service, run store, run creation, run history, builder runs, run list; app catalog, built apps, app opening.

## Ownership Map

```text
BuilderPageRunService (S/builder-pages/services/builder-page-run-service.ts; existing AgentBuilderRunService, modified)
- Decides: on which builder page a top-level run was started
- Holds or writes: Now: one set and agent_builder_runs.json. After: one store per page, each with its own file
- Creates, Starts, Publishes to: none
- Used by: run creation (DS-001), run history (DS-003), through the port S/run-history/domain/builder-page-runs.ts
- Does not own: which page exists in the web; the run's own records

ApplicationBundleService (S/application-bundles/services/application-bundle-service.ts; existing, modified)
- Decides: which apps are installed, runnable or refused
- Holds or writes: the catalog in memory. After: also its revision
- Publishes to: After: listeners of onCatalogChanged, at the end of commitPreparedCatalogSlice
- Does not own: what windows are told (the feed)

RunningApplicationsFeed (S/application-orchestration/services/running-applications-feed.ts; existing, modified)
- Publishes to: every connected window. After: with installedApplicationsRevision, read from the catalog
- Does not own: the list of installed apps

builderRunsStore (W/stores/builderRunsStore.ts; existing agentBuilderRunsStore, modified)
- Decides: the builder page of a run (After: pageOf(runId)), null where the page is not available (phone)
- Does not own: rows, selection

builderPageDraft (W/stores/builderPageDraft.ts; planned, taken out of agentBuilderStore)
- Decides: which of this page's builders (`buildersOf`) is the chosen one, the page's draft, its sentence and what is in the field
- Used by: agentBuilderStore, appBuilderStore
- Does not own: what can be put into the field (each store)

appBuilderStore (W/stores/appBuilderStore.ts; planned)
- Decides: what the App Builder page shows: presence missing / older / ready, the app in its field
- Creates: its draft through builderPageDraft
- Does not own: the apps and their state (builtAppsStore), the conversations (builderRunListStore)

builtAppsStore (W/stores/builtAppsStore.ts; planned)
- Decides: which installed apps are built apps, the state of each, and its open conversation
- Holds or writes: no data of its own; derived from the app, Project, Task, run history and status stores. retain() reads and holds them
- Used by: AppBuilderMain (retain), AppBuilderApps, appBuilderStore
- Does not own: the rules of the line (pure: W/utils/appBuilder/builtAppState.ts)

useApplicationOpening (W/composables/useApplicationOpening.ts; planned)
- Decides: into the app or to its page
- Does not own: entering (useApplicationEntry), what is missing (readApplicationLaunchReadiness)

applicationLink (W/utils/application/applicationLink.ts; planned, pure)
- Decides: whether an address is an app link, and which app it means
```

Existing owners kept as they are: `launchAgentChat`, `useApplicationEntry`, `projectStore`, `projectTaskStore`, `runTreeStore`, `delegatedLaunchDraftStore.stop`.

## Thin Entry Facades

`agentBuilderComposerTarget` and `appBuilderComposerTarget` fit a page's draft to the message field; the launch belongs to `chatLaunchService`.

## Off-Spine Concerns

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| App note (`W/utils/appBuilder/appMessageNote.ts`) | DS-001, 001b | The page; `presentSentUserMessage` | The one owner of its wording: compose and parse |
| `projectFolderOf` (`S/application-bundles/utils/application-project-folder.ts`) | DS-002 | Catalog provider | Finds the folder above a package |
| `builderConversationStatus` (`W/stores/builderConversationStatus.ts`, beside `runRowStatus.ts` for the same reason) | DS-003 | Row, heading, run list store | The highest state of a conversation and of the runs it delegated to, from the held trees. It holds nothing |
| `buildersOf(page, definitions)` (`W/utils/builder/buildersOf.ts`, pure) | DS-001, 001b | `builderPageDraft`, `builtAppsStore` | The one rule which definitions are a page's builders: its category. It is given the definitions and types them by the two fields it reads (`id`, `category`), so it imports no store |
| Side panel, tabs (`useBuilderSide`, `useRightSideTabs`) | DS-001 | The page | The tab Apps, kept open or closed per page |

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Found | Decision |
| --- | --- | --- | --- |
| Which runs are a page's | `startedInAgentBuilder`, `builderRuns` in both packages | `agentBuilderRunsStore`, `AgentBuilderRunService` | Extend: page instead of Boolean |
| Tell windows that apps changed | `change-feed-hub`, `/ws/`, `notifyChanged` | `definitionChanges` (agents' tools), `RunningApplicationsFeed`, `agentActivityRevision` in it | Extend the feed. Agents' notice has another meaning and misses nothing but is raised per command |
| Can the app be entered | `LaunchReady`, `readiness` | `readApplicationLaunchReadiness` (phone) | Reuse |
| State of a Task's team | `TaskRootView`, `task_worker_status` | `projectTaskStore` with the feed | Reuse |
| Hidden text in a message | `[Mentioned agents]`, `presentSentUserMessage` | Mention note, composed by the server | New note, same reader. The server does not know the field |
| Stop a delegated run | `terminateDelegatedRun`, `DelegatedStopButton` | `delegatedLaunchDraftStore.stop` | Reuse |
| Message from outside a conversation's field | `draft: null` | `activeContextStore` (answer cards) | Reuse, with attachments |
| Rows of a delegated team | `AgentRunTaskRows` | Run list, Workspaces | Reuse |
| App picture | `ApplicationIconTile` | sizes row, bar, page, card | Extend by `list`; the prototype's `AppTile` is not taken over |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same Everywhere | Action |
| --- | --- | --- | --- | --- |
| Agent Builder or App Builder as a place | builder page | Yes | Yes | Add to `GLOSSARY.md` |
| The folder an app is built in | `projectFolder` | Yes | It is the folder, not the Project (`projectId`) | Say so in the field's description |
| App made on this page | built app | Yes | Yes | |
| Going into an app | open (words), enter (code of 732) | Yes | The code keeps `enter` for the step itself | Texts change, `enterApplication` stays |

## Ownership Overlap Check

| Pass | Item | Owners | Verdict | What Changes |
| --- | --- | --- | --- | --- |
| 1 | Installed apps changed | `definitionChanges` notice; feed; catalog | One owner: the catalog | The feed listens to it; the commands' notice stays for agents' tools |
| 1 | Page facts (category, path, gate, storage keys, file) | constants in `agentBuilderStore`, `useShellPrimaryNavigation`, `useStartSurfaceTools`, four run views | One owner: `W/utils/builder/builderPages.ts` | They read the table |
| 1 | "Conversation works" | `agentBuilderRunListStore.isWorking`, the row's dot, the heading | One owner: `builderConversationStatus` | All three ask it |
| 1 | "Can be entered" | `ApplicationShell` with its unsaved drafts; `readApplicationLaunchReadiness` | Separate: the shell also counts unsaved edits. Both use `buildLaunchSetupGateState` | none |
| 1 | App link text | agent's text; `applicationLink` | The web owns the form; the agent's text quotes it | Form is fixed in this contract |
| 2 | "Team at work" (line) and "working" (dot) | `builtAppState`; `builderConversationStatus` | Separate: the line says the part is in hands (idle counts), the dot says that somebody computes now. A change of the dot's rule touches no line | none |
| 2 | Which definitions are a page's builders | `builderPageDraft`, `builtAppsStore` | One owner: `buildersOf` | Both call it |
| 2 | An app's open conversation | DS-001b, the state table | One owner: `builtAppsStore` | Both name it |
| 2 | Draft texts and ideas | `agentBuilderStore`, `appBuilderStore` | One owner: `builderPageDraft`; the sentences belong to each page | none |
| 3 | nothing new | | | |

## Ownership Boundaries

- The web never looks at an app's folder beyond comparing it and passing it on. The server never learns of the note.
- Consumers of builder runs ask `builderRunsStore.pageOf`; none reads `builderPage` from history rows except `noteListed` and `runHistoryRetiredRuns`.
- Run creation and run history reach the record only through the port in `run-history/domain`.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden |
| --- | --- | --- | --- |
| `useApplicationOpening` | readiness, running state, route | card, list, link, Applications page | Calling `enterApplication` from a new place |
| `builtAppsStore` | the join with Projects and Tasks | `AppBuilderApps`, `appBuilderStore`, `AppBuilderMain` | Comparing folders elsewhere |
| `RunningApplicationsFeed` | message form | windows | A second socket for installed apps |

## Dependency Rules

| From | To | Used By | |
| --- | --- | --- | --- |
| `S/run-history`, `S/agent-execution`, `S/agent-team-execution` | `S/run-history/domain/builder-page-runs.ts` | DS-001, 003 | Allowed |
| `S/compositions/builder-page-runs-composition.ts` | `S/builder-pages` | binding | Allowed |
| `S/builder-pages` | run history services | | Forbidden |
| `S/application-orchestration` feed | `Pick<ApplicationBundleService, "catalogRevision" or "onCatalogChanged">`, by constructor | DS-007 | Allowed |
| `S/application-bundles` | feed, orchestration | | Forbidden |
| `W/stores/runningApplicationsStore` | `W/stores/applicationStore` | DS-007 | Allowed; not back |
| `W/stores/applicationsPageStore` | `W/stores/runningApplicationsStore` | SR-010 | Allowed: reads the catalog's revision; not back |
| `W/stores/appBuilderStore` | `builderPageDraft`, `builtAppsStore` | DS-001 | Allowed |
| `W/stores/builderPageDraft`, `W/stores/builtAppsStore` | `W/utils/builder/buildersOf`, the definition stores | DS-001, 001b | Allowed |
| `W/utils/builder/*` | any store, also for a type | | Forbidden: tabs, menu, gates and `builderRunsStore` read the page table |
| `W/stores/builderRunListStore`, `BuilderWorkRows`, `AgentWorkspaceSurface` | `W/stores/builderConversationStatus` | DS-003 | Allowed |
| `W/stores/builderConversationStatus` | `runTreeStore`, `runStatusStore`, `runRowStatus` | DS-003 | Allowed; not the run list store |
| `W/stores/*` | `W/composables/builder/*` | | Forbidden |
| `W/stores/builtAppsStore` | app, Project, Task, run history and status stores; `W/services/projects/projectChangeFeed` | DS-002 | Allowed; not `appBuilderStore` |
| `W/composables/useApplicationLinks` | `applicationStore`, `useApplicationOpening`, `runningApplicationsStore` | DS-005 | Allowed |
| `BuilderWorkRows`, `AgentWorkspaceSurface` | `runTreeStore` | DS-003 | Allowed |
| `BuilderWorkRows` | `agentRunCollaborationStore`, `workspaceCenterViewStore`, `appLayoutStore` | SR-006 | Allowed. `appLayoutStore` only to close the menu after an agent's selection that keeps the address: from a member back to its conversation, or the other way. `AppLeftPanel` and the layout close it only when the address changes |
| `W/stores/builderRunsStore`, `builderPageStore` | other stores | | Forbidden (they stay leaves, as now) |
| `W/composables/useMarkdownSegments` | `applicationLink` (pure) | DS-005 | Allowed; no store |
| `W/utils/conversation/sentUserMessage` | `appMessageNote` (pure) | DS-001 | Allowed |

`builtAppsStore` knows an App Builder conversation by `buildersOf('appBuilder', definitions)`, not through `appBuilderStore`, so there is no circle.
Before a commit that adds or moves files, run `scripts/module-cycles/check.mjs`; it must name no new pair. The process-wide binding of the record stays as it
is today (bound once at composition, a start without it is refused).

## Interface Boundary Mapping

| Interface | Responsibility | Identity | Notes |
| --- | --- | --- | --- |
| `recordBuilderPageStart(page, run)`, `builderPageOf(runId)` | The mark | page; `{ kind, runId }` | In place of the two Agent Builder functions |
| `ApplicationBundleService.catalogRevision()`, `onCatalogChanged(listener)` | Changes of the catalog | none | Listener errors are caught one by one, as in the feed |
| `builderRunsStore.pageOf(runId)` | Page of a run | run id | |
| `useBuilderRunListStore(page)` | Rows of a page | `BuilderPageId` | One store per page from one definition (ids `builderRunList:agentBuilder`, `builderRunList:appBuilder`) |
| `builtAppsStore.retain(): () => void` | Keeps its sources read and fresh | none | Counted; the last release lets the feed go |
| `builtAppsStore.readOpenConversation(applicationId): Promise<runId or null>` | The app's open conversation from a fresh read of its Tasks | full app id | Throws when they can't be read |
| `sendDraftToRun(draft, { runId, text, navigate, finishSent })` | DS-001b | agent run id | Combines open, skill instruction, send, uploads, navigation |
| `sendUserInputAndSubscribe(message, runId?, { attachmentDraftOwner }?)` | unchanged | run id | With `draft: null` it now also sends attachments; the option names where they were uploaded, as the team's send has it |
| `resolveApplicationLink(id, apps)` | `app`, `several` or `gone` | full or short id | Pure |

Every interface has one responsibility and an explicit identity; the short id is the only ambiguous one, and `several` is its answer.

## Subsystem / Capability-Area Allocation

| Area | Owns | Decision |
| --- | --- | --- |
| `S/builder-pages` (from `S/agent-builder`) | Records of both pages | Extend, renamed |
| `S/application-bundles` | Folder and revision | Extend |
| `W` builder (`components/builder`, `composables/builder`, `utils/builder`) | What both pages share | Extend |
| `W` app builder (`components/appBuilder`, `utils/appBuilder`) | Apps, their states, sentences, note | New |
| `W` applications | Opening, links | Extend |

## Reusable Owned Structures Check

| Structure | File | Must Not Become |
| --- | --- | --- |
| `BuilderPageId` and the table of page facts (GraphQL value, path, category, own builder's id, feature gate, side tab, storage keys, text scope) | `W/utils/builder/builderPages.ts` | A place for behavior |
| `BuilderStart { page, title }` in place of `AgentBuilderStart` | `W/types/agent/AgentRunConfig.ts` | |
| `BuilderPageRunRoot { kind, runId }` | `S/run-history/domain/builder-page-runs.ts` | |

Each field has one meaning; `builderPage` replaces the Boolean and does not stand beside it.

## Target Subsystem / Folder / File Mapping

Server (`S/`):

| Path | Change | Responsibility |
| --- | --- | --- |
| `agent-builder/services/agent-builder-run-service.ts` | Move to `builder-pages/services/builder-page-run-service.ts` | The page of each run, over one store per page |
| `agent-builder/stores/agent-builder-run-store.ts` | Move to `builder-pages/stores/builder-page-run-store.ts` | One page's file; folder and file name by constructor |
| `run-history/domain/agent-builder-runs.ts` | Move to `run-history/domain/builder-page-runs.ts` | The port and `BuilderPage` |
| `compositions/agent-builder-runs-composition.ts` | Move to `compositions/builder-page-runs-composition.ts` | Binding of both files |
| `compositions/collaboration-composition.ts`, `agent-execution/services/{agent-run-provisioning-service,agent-run-service}.ts`, `agent-team-execution/services/team-run-service.ts` | Modify | Pass the page |
| `run-history/domain/{agent,team}-run-history-index-types.ts`, `run-history/services/{agent,team}-run-history-service.ts` | Modify | `builderPage` on rows; the list limit and the group archive leave out both pages' runs |
| `api/graphql/types/{run-history,agent-run,agent-team-run}.ts` | Modify | Enum `BuilderPage` |
| `application-bundles/utils/application-project-folder.ts` | Add | `projectFolderOf(packageRoot, localApplicationId)`; an unreadable file on the way up is passed over |
| `application-bundles/providers/file-application-bundle-provider.ts`, `domain/{models,application-catalog-snapshot,unavailable-application}.ts` | Modify | The field on catalog entries and refusals |
| `application-bundles/services/application-bundle-service.ts` | Modify | Revision and listeners; joins the new fields |
| `application-orchestration/services/running-applications-feed.ts`, `application-platform/runtime/create-application-orchestration-services.ts` | Modify | The revision on the message |
| `api/graphql/types/application.ts` | Modify | New fields |
| `application-packages/**`, `projects/**`, `DelegatedWorkGuard`, `api/websocket/running-applications.ts` | Keep | |

Web (`W/`):

| Path | Change | Responsibility |
| --- | --- | --- |
| `utils/builder/builderPages.ts` | Add | Page facts; data only |
| `utils/builder/buildersOf.ts` | Add | A page's builders among given definitions |
| `stores/agentBuilderRunsStore.ts` | Move to `stores/builderRunsStore.ts` | `pageOf`, `noteStarted(runId, page)`, `noteListed` |
| `stores/agentBuilderRunListStore.ts` | Move to `stores/builderRunListStore.ts` | Rows per page |
| `stores/agentBuilderPageStore.ts` | Move to `stores/builderPageStore.ts` | Which builder page is open, and its state |
| `stores/builderPageDraft.ts` | Add | Shared draft, chosen builder, sentence, drag |
| `stores/builderConversationStatus.ts` | Add | State of a conversation with its delegated runs |
| `stores/agentBuilderStore.ts` | Modify | Its agents and teams; the rest moves to `builderPageDraft` |
| `stores/appBuilderStore.ts`, `stores/builtAppsStore.ts` | Add | See Ownership Map |
| `utils/appBuilder/{builtAppState,appMessageNote,appIdeas}.ts` | Add | Pure rules |
| `stores/{topLevelRunSources,runHistoryStore,runHistoryNavigationStoreActions,runHistoryLoadActions,runHistoryWorkspaceHistoryActions,runHistoryRetiredRuns,runHistoryTypes}.ts`, `graphql/queries/runHistoryQueries.ts` | Modify | Sets and navigation rows per page instead of `agentBuilder` |
| `stores/{agentRunStore,agentTeamRunStore}.ts`, `types/agent/{AgentRunConfig,TeamRunConfig}.ts`, `composables/useDefinitionLaunchDefaults.ts`, `composables/chat/chatDraftComposerTarget.ts`, `services/chat/chatLaunchService.ts` | Modify | `BuilderStart`; attachments with `draft: null` |
| `services/chat/sendDraftToRun.ts` | Add | DS-001b |
| `composables/builder/{agentBuilderComposerTarget,useBuilderSide,useBuilderConversationDeletion}.ts` | Modify | Page as a parameter; stop of delegated runs |
| `composables/builder/appBuilderComposerTarget.ts` | Add | See above |
| `components/builder/{BuilderInfo,BuilderTitle,BuilderIdeas,BuilderDeleteDialog,BuilderWorkRows,BuilderMain}.vue`, `components/workspace/agent/BuilderPackage.vue` | Modify | Texts, lists and page as props; rows of delegated runs |
| `components/builder/builderRows.css` | Add | SR-006: no motion in the rows of both builders |
| `components/builder/BuilderPageFrame.vue` | Add | What both main pages share: height rules, drop area, field, chip, sentences |
| `components/appBuilder/{AppBuilderMain,AppBuilderApps}.vue`, `pages/app-builder.vue` | Add | The page and its list |
| `components/AppLeftPanel.vue`, `components/layout/{LeftSidebarStrip,RightSideTabs,WorkspaceRightToolDrawer,WorkspaceToolShell}.vue`, `composables/{useShellPrimaryNavigation,useRightSideTabs}.ts`, `composables/layout/useStartSurfaceTools.ts`, `composables/userActionRequests/useWaitingMarks.ts`, `utils/{mobileFeatureGates,layout/workspaceSurfaceOrder}.ts` | Modify | The item, the tab Apps, marks and gate, by page |
| `composables/layout/useOpenNavRowInSight.ts` | Add | DS-008, from `D/` |
| `components/workspace/agent/{AgentEventMonitor,AgentWorkspaceView,AgentWorkspaceSurface}.vue`, `components/workspace/team/TeamWorkspaceView.vue` | Modify | `pageOf(run)` for the package hint, ＋ and heading |
| `composables/useApplicationOpening.ts`, `composables/useApplicationLinks.ts`, `utils/application/applicationLink.ts` | Add | DS-004, DS-005 |
| `composables/useMarkdownSegments.ts`, `components/conversation/segments/renderer/MarkdownRenderer.vue` | Modify | App links in conversations |
| `utils/conversation/sentUserMessage.ts` | Modify | Hides the note |
| `stores/{applicationStore,runningApplicationsStore}.ts`, `graphql/queries/applicationQueries.ts`, `types/runningApplications.ts`, `services/runningApplications/runningApplicationsFeed.ts` | Modify | New fields; list read again; of two reads under way the later one counts |
| `components/applications/{ApplicationCard,ApplicationCardMenu,ApplicationIconTile,ApplicationShell}.vue`, `components/applications/fullMode/ApplicationControlsMenu.vue`, `pages/applications/index.vue`, `localization/messages/{en,zh-CN}/applications.ts` | Modify | Part two of `D/` |
| `localization/messages/{en,zh-CN}/{appBuilder,shell,index}.ts` | Add, modify | Texts |
| `middleware/mobileFeatureGate.global.ts` | Modify | `/applications/<id>` opens that app on the phone |
| `demo/graphql/runHistory.ts`, `generated/graphql.ts` | Modify | Generated or sample data |
| `components/workspace/history/{AgentRunTaskRows,WorkspaceDelegatedRunRow,DelegatedStopButton}.vue`, `composables/useApplicationEntry.ts`, `utils/application/applicationLaunchReadiness.ts` | Keep | |
| `components/applications/ApplicationShell.vue`, `MobileApplicationHost.vue` (phone), `composables/mobile/useMobileApplicationOpening.ts`, `stores/applicationsPageStore.ts` | Modify | SR-010, see "A Refused App's Page, And The Open Applications Page" |

`agentRunStore.ts` and `agentTeamRunStore.ts` have 494 lines. The change there is a rename and a few words; if one would pass the limit,
take the preparation of the run (lines 156 to 205) out into its own service first.

## Folder Boundary Check

Shared builder parts and App Builder parts stand in separate folders; `components/builder` holds nothing that knows apps. Risk low.

## Legacy Removal Policy

No wrappers or second paths are kept.

## Removal / Decommission Plan

| Item | Why | Replaced By |
| --- | --- | --- |
| `startedInAgentBuilder` in GraphQL, types, queries, samples | A choice of page | `builderPage` |
| `recordAgentBuilderRunStart`, `isAgentBuilderRun`, `configureAgentBuilderRuns` | same | `builder-page-runs.ts` |
| `getAgentBuilderTeamNodes`, `agentBuilderNavigationProjection`, `agentBuilderRunId`, `anyAgentBuilderWaits` | same | the same by page |
| Card's "opens its page first", texts Enter and Configure | DEC-004 | `useApplicationOpening`, Open and Settings |
| `hasMenu` in `ApplicationCard` | Every card has Settings | none |

## Backward-Compatibility Rejection Log

| Candidate | Decision |
| --- | --- |
| Keep `startedInAgentBuilder` beside `builderPage`; accept a feed message without the revision | Rejected, `DESIGN.md` rule 9 |
| One file for both pages with a page field | Rejected: an older AutoByteus would list App Builder conversations under Agent Builder after going back |

## Concrete Examples

| Topic | Good | Avoided |
| --- | --- | --- |
| Which app was built here | `app.projectFolder === workspace.workspaceRootPath` | "package path starts with the Project's folder": every sample app of a repository would count |
| Two pages | `builderRuns.pageOf(runId)` | `isAgentBuilder(runId) \|\| isAppBuilder(runId)` in each view |
| Link | `/applications/vocabulary-trainer`, resolved when shown and when clicked | The agent writes `bundle-app__2f55…` |

## Change / Refactor Sequence

1. Builder page instead of Agent Builder, server and web, no visible change; AC-018 passes.
2. `projectFolder`, `localApplicationId`, revision on the feed, list read again.
3. Open directly, Applications texts and card (part two), phone route.
4. Links in messages.
5. The page: list, states, field, new conversation, note, side tab, menu item and order.
6. Existing conversation, delegated rows, working state, deletion, menu in sight.
7. Docs, glossary, full run with a real app and the changed App Builder text.

## Key Tradeoffs

- The app list follows a number on an existing feed rather than carrying the apps in it: a window already knows how to read its list.
- The link between app and Project is worked out each time, not stored: it stays right when a Project is deleted or its folder changed.
- The stop on delete is done by the window in steps, not by one server command: the server's rule that runs are independent (CM-7) stays. If
  the window closes midway, the worst case is a stopped conversation that is still listed.

## Risks

- A home folder behind a symbolic link: the installer may name the real path and the Project the linked one; the app is then missing in the list.
  Not seen on this Mac. The real-app test covers the normal layout.
- A conversation begun in New chat is known only while the run history lists it (the newest six per agent and folder). With older ones a new
  conversation starts.
- Six steps touch many files of Agent Builder; its tests are the guard, so step 1 stays free of visible change.

## Design Walk

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001, 002, 006 | Fixed | A returned message would have shown the note in the field: it comes back without it (DEC-014). "Older package" needs a sign: our Agent Builder team is there, no definition has the category `app-builder` |
| UC-003 | Fixed | Between two parts nobody is assigned while the App Builder prepares the next one; its own state counts then. Review round 1: nobody was named to read and hold the Tasks; the page does now, not its tab |
| UC-004, 008, 010 | Fixed | Phone: the route rule opened only the list of apps |
| UC-005, 009, 013 | Fixed (review round 1) | With the menu folded nobody held the team's states; the heading holds its own. Rows hold by a rule that does not ask what they want to know |
| UC-010, on a phone | Fixed (review round 1) | Nobody read the app list there; the first link does |
| UC-007 | Pass | The button stands for every window; the page itself says when the package is missing |
| UC-011 | Fixed | Sending decides on a fresh read, never on what the field happened to know (review round 1). Attachments were dropped with `draft: null`; an unsent text in that conversation would have been lost without it |
| UC-012 | Fixed | Stopping the team first could make the conversation hand the part out again: the conversation stops first |
| UC-014 | Fixed | The commands' notice comes only after success; the catalog's commit point also covers a refused version and a rollback |
| UC-005, 009, 013 (SR-006) | Fixed | The user met both in the design: rows that were hidden slide in from the top of the window, and the row's click didn't unfold. See "Folding And The Row's Click" |
| UC-015 | Pass | |
| Overlap, dependencies, inventory | Pass | `builtAppsStore` does not import `appBuilderStore`. Review round 1 found two circles; the two pieces moved |

## Folding And The Row's Click (SR-006)

Realizes REQ-018, REQ-019. Only `BuilderWorkRows.vue`, one new CSS file and `builderRunListStore` change; `AgentRunTaskRows`, `WorkspaceTeamExecutionTree`,
`treeRowLeave.css` and the run lists don't. In `D/`: `components/appBuilder/AppBuilderWorkRows.vue`, `components/builder/builderRows.css`.

**Cause of the jump.** Vue's `TransitionGroup` moves a row from its old to its new position. A row hidden by `v-show` has the old position 0, the top of the
window. autobyteus-390 turned the move off with a rule inside `.run-list-scroll`, where the builders' rows don't stand. Measured in `D/`: 422 px before, 0 after.

| Point | Design |
| --- | --- |
| No motion | `W/components/builder/builderRows.css`, loaded scoped by `BuilderWorkRows.vue`. (1) No `transition` on `.tree-row-move`. (2) The leaving rows of a tree are hidden at once when no row of kind `task_team` or `task_agent` leaves in it. (3) They are hidden at once as well when a row was folded, see below. Otherwise a part, or work that a member handed on, is finished, and its rows fade |
| Complete at once | `AgentRunTaskRows` for every agent conversation, `v-show` by the folded state, `:has-collaboration="row.entry.run.hasCollaboration === true"`, as in `RunListRow.vue`. Today it is built anew at each unfold (`v-if`), so its Task line comes late. No new reads for conversations that delegated nothing |
| What is unfolded | For agents: `unfolded` (by run ID) in `builderRunListStore(page)`, not in the component, which is built anew with the menu in a narrow window. In memory only. Teams stay with `useRunListDisclosure`, as today |
| The row's click, agent | Open itself and with rows below: toggle only, no selection, no `run-selected` (that closes the menu), and the center shows the chat. Otherwise: `unfolded` = true, then `selection.onOpenAgentRun`. Open itself and without rows: as today |
| Open itself | `builderRunId === runId` and `useAgentRunCollaborationStore().selectedChild(runId)` is null |
| The row's click, team | Unchanged: `onSelectTeam` opens and unfolds, and toggles the open one |
| `open-run` of `AgentRunTaskRows` | Opens the conversation only. It must not go through the row's click, or the Task line would fold the row |
| In sight after a page change (DS-008) | The deepest open row that is shown; when the open member is folded away, at whatever level, the conversation's own row, known by its run ID. A folded team between them is not looked for: nothing marks it, and it stands close below. `WorkspaceDelegatedRunRow` gets no key for it |
| Marking | An agent's row has the grey background and `aria-current` when it is open itself, also while unfolded; today unfolding takes the background away. Teams as today |
| Screen reader | `aria-expanded` on the row's button when it has rows below, for both kinds |

**Folding told from finishing (DR-006).** Work that a member has handed on is a row of kind `task_team` or `task_agent` too and leaves when its team or that member is
folded, so (2) alone would let it fade. A fold keeps its row, and the first leaving row stands right after it, at a deeper level; a finished part leaves with its own row.
So (3) is `.builder-rows :deep([role='tree']:has(> [data-tree-depth='N'][aria-expanded='false'] + .tree-row-leave-active:not([data-tree-depth='0'], ..., [data-tree-depth='N'])) > ...`,
written out for N = 0 to 7: the leaving row is deeper than N, not exactly N+1. Vue takes hidden rows away one after the other; once the first is gone, the next one may
stand two levels deeper, and with N+1 the rest came back and faded (measured by the implementation engineer, 26 px). Both row components carry the two attributes. `D/` has only (1) and (2), because no member there has handed work on. Below depth 8 a fold would fade, which harms nothing.

| What happens | Its rows |
| --- | --- |
| The team is folded, with or without handed-on work of a member | gone at once |
| A member is folded, at any depth, and its handed-on work goes with it | gone at once |
| A part, or handed-on work, is finished, also beside a folded one | fade in 200 ms |

Rejected: a mark set by the rows' leave hook from the run tree ("still in the tree, so folded"). It is exact at every depth, but changes the shared tree components of
Workspaces, Projects and Runs for two rows of CSS here. It is the way to go if FU-006 is taken up.

## A Refused App's Page, And The Open Applications Page (SR-010)

From CRR-004. This design assumed that an app's page says why it can't open. For a refused app it can't: the server answers null for it, on the desktop and on the phone.
The reason is already in the window, in `applicationStore.unavailableApplications`. No server or feed change, no new words, no new layout.

| Point | Design |
| --- | --- |
| Desktop, `ApplicationShell` | For a refused app the existing error panel: the app's name as its first line, below it the sentence of `useApplicationRefusalReason`, and for the owner only the node's detail. Read from the shared list, so the page follows when the app is refused or repaired while it is open; a repaired one reads its detail record again. "Application not found" stays for an app that isn't installed |
| Phone, `useMobileApplicationOpening` | Only what it hands to the existing state `open_failed`: title with the app's name, the same sentence, no detail. A refused app asks for no readiness. Try again reads the list anew. `MobileApplicationHost.vue` takes the name for its heading and its picture from the same place, so a refused app has both |
| Open Applications page, `applicationsPageStore` | While the page is open it follows the catalog's revision, which `runningApplicationsStore` shows read-only. In an owner's window it then reads the packages and `listing.read(false)`; elsewhere neither. The apps themselves are read by the feed's store, as now. A notice that comes while such a read is under way leads to one more read after it, since the running one may hold the old state. Closing the page ends it |

## Guidance For Implementation

- Reproduction to start from: none.
- Look and texts: take them from `D/` and change `data-testid` to the product's `data-test` where the product uses it. Not from `D/`: everything in
  `prototype/`, `plugins/00.prototype-state.client.ts`, the prototype's routes `/app-builder/<id>`, `FIRST_MODEL`, and its check in `useApplicationOpening`.
- Phone: opening there is always the address `/applications/<full id>`, which the changed rule turns into the phone's own app screen; that screen
  already says what is missing; for a refused app it gets the reason from the list of apps (SR-010). Its word Configure stays, as the specification leaves the phone alone.
- Missing model and switched-off runtime: `resolveChatLaunchReadiness`, as in New chat (DEC-010).
- App pictures: `ApplicationIconTile`. Apps sorted by name in the window's language.
- Links: only where a message is shown in a conversation (`enableEventMonitorFileActions`); a document's preview keeps its own rule. Retain the
  running-applications feed while such a link is shown, so the phone hears of changes too. While the list was never read, draw a link, not plain text.
- The new app fields go into the fragment both app queries share (`ApplicationCatalogFields`) and into `toCatalogRecord`. In the list query alone, an app would leave
  the App Builder's list after its page was opened, and no compiler would say so.
- A refused app has no Open and is grey, also while its line says Building.
- Deletion: read the direct delegated runs from `runTreeStore`; the question's title comes from their Task (`useTaskWorkerTasks`).
- When the app in the field is removed or renamed, the chip goes or follows.
- SR-006, tests: `BuilderWorkRows.spec.ts` for the table of AC-022 and the state after the component is mounted again; for AC-021 a browser check that
  records the rows' positions per frame, built on autobyteus-390's (`tests/e2e/run-list/run-expand-motion-probe.mjs` and its page), with a case where the rows
  were hidden before, and a member that has handed work on: fold the team, fold that member, finish the handed-on work; record until the last row is gone, not only the first frames. Show that it fails without the CSS rule. A unit test can't see this motion.
- Tests: the pure rules (`builtAppState`, `appMessageNote`, `applicationLink`, `projectFolderOf`) as units; the record with both files and a restart against the built
  server; the feed with install, new version, broken version and removal through `install:app`; Agent Builder's tests unchanged except for names.
  The page at 870x738 with the tab Apps closed again, the heading with the menu folded, and a link on a phone that never opened Applications.
  A real run with two apps of the same name, a message with files into an existing conversation (DS-001b), a working team and its deletion (DS-006), in an isolated instance, never the user's. Codex has little of its weekly
  allowance left until 8 January.
