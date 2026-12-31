# Design Spec: The Page Agent Builder (part 3 of autobyteus-927)

A page of the app where the user talks to the builder: New chat's page with another title, all agents and teams beside it, and its
conversations below its menu item. The tools (part 1) are in [design-spec.md](design-spec.md).

## Solution And Approval Basis

- Current solution revision ID: SR-088 (what to do at the merge with autobyteus-1050 added; before that SR-087: words of one refusal added, DEC-065; before that SR-086: SR-085 with the five findings of ARCH-REV-007 corrected: AR-019 to AR-023)
- Approved requirements baseline: part 3 of [requirements-doc.md](requirements-doc.md) at SR-084, approved by the user on 2026-12-31 (DEC-064)
- Behavior-defining supplement, approved with it: the Product Team's `ui-ux-spec.md` and 59 pictures, `autobyteus-web-design`, `personal` at `623d5625`, `tickets/done/evaluations-927/`. Called "the UI spec" below. Pixels, words and motion are there and are not repeated here
- Design status: `Ready for Review`, round 2
- Investigation notes: [investigation-notes.md](investigation-notes.md), E-59 to E-70
- Authorities read (2026-12-31): `references/design-principles.md`, headings of `design-examples.md` with Cases 6, 9, 10, 11; project `DESIGN.md`; both `AGENTS.md`; `docs/design/data_migration_guideline.md`; `docs/design-cases.md` 98 to 101
- Conflicts with project principles: none

## Intended Change

The app gets one page, `/agent-builder`, and one stored fact: **which conversations belong to the Agent Builder**. Everything else is what the app
has: a conversation there is an ordinary Agent run or Team run of the agent or team with the category `agent-builder`, started by the same
launch as New chat, shown by the same views, stopped and deleted by the same calls. The page does not know how the builder creates or evaluates (REQ-019).

## Change Scope

- **In scope:** UC-001, UC-002, UC-003, UC-004, UC-007, UC-009, UC-011, UC-016; UC-005, UC-006, UC-008, UC-010, UC-015 only as far as the page carries the conversation (the rest is the builder's, part 2).
- **Areas:** server: a new small area `src/agent-builder/`, one port in `run-history/domain`, run creation (Agent, Team), the two history services, their GraphQL types. Web: the page; the draft and launch of New chat (made usable for a second page); the lists in the left panel; the menu; the right side's tab row; Settings → Agent Packages (address filled in).
- **Derived consumers of the changed facts:** every reader of the run history rows. Listed in "Who reads the lists" with a verdict each.
- **Deliberately left alone:** how a run is stored, streamed, opened, stopped, deleted; `build-studio-server.ts`; the phone app; the Projects view; Agents and Agent Teams pages; New chat's behavior and storage keys; the builder's package (FU-011); evaluation instances.
- **Found while designing:** a Team's title in the left list is overwritten by the open member's first message (`patchTeamMember`). Part of this ticket, because without the fix a conversation loses its name when it is opened.
- **Found while proving the page (IMP-43):** the words with which part 1's tool refuses on a full node. Part of this ticket, because without them AC-007 fails: the second conversation gives up its test. See "A Full Node" below.
- **Project documents:** `docs/design-cases.md` gets the case of AR-019 and AR-020.
- **Follow-ups:** none new.

## Task Size And Architectural Risk

- Task size: `Large`. One new page with eight components, a second user of New chat's draft and launch, the left lists, and a small server part. About 27 new and 53 changed files, tests not counted
- Architectural risk: `High`. A new stored file, new API fields, and a refactor of the path on which every New chat starts
- Escalation trigger: a needed change in how runs are stored or opened, or a changed behavior of New chat

## Terminology

- **Agent Builder:** the page and its menu item. **Builder:** the agent or team he talks to there: a definition of the top level with the category `agent-builder`.
- **Conversation of the Agent Builder:** a top-level run started on this page. Being *of the builder* is not enough: a normal chat with the Agent Package Creator Team stays an ordinary chat (UC-012), so the start is recorded, not derived.
- **Subject:** the agent or team he put into the field. **Ordinary runs:** all other top-level runs.

## Current-State Read

- New chat: `chatDraftStore` (545 lines) holds several drafts and also all rules for editing one: model defaults, member settings, workspace, Project. `chatLaunchService` starts the run of a draft, but calls that store and writes New chat's last model itself. `ChatNewSurface.vue` holds the field with its controls and the members line. None of it can serve a second page as it is.
- A run's title is the first non-empty `summary` in its history row; later messages never replace it (E-59). An Agent run can already be created with one (`initialSummary`); a Team run cannot.
- The rows in the left panel come from two history reads, all folders and one folder (both into `runHistoryStore.workspaceGroups`), through `topLevelRunSources`, into the navigation projection (Workspaces) and `runListStore` (Runs).
- Precedent for "a run was started from X": the runs started under a Project (`project_runs.json`, `ProjectRunService`, the port `run-project-context.ts`).
- The category is stored, served and kept by the app today (E-22); nothing reads it.

## Architecture Investigation Evidence

| Evidence | Observation | Supports |
| --- | --- | --- |
| E-59 | A title given at creation stays after the first message (probe, real server code) | No field for the name |
| E-60 | One unknown key in one row of `run_history_index.json` makes the whole list empty; in `team_run_history_index.json` it makes the read throw (probe) | An own file instead of a field in these rows |
| E-61 | The user's node, read only: 555 Agent rows, 678 Team rows, no `agent-builder` folder; 4 of 23 agent-and-folder groups hold more than the 6 listed runs | Own runs must not count in the limit; no migration |
| E-62 | The builder's wait for an evaluation instance runs in a foreground command, so its run is active the whole time | "Working" needs nothing new |
| E-63 | A mention sent from the page would delegate; the page passes no mention source | DEC-060 |
| E-64 | `patchTeamMember` replaces a Team's title with the open member's first message; `patchStandalone` keeps a stored one | The fix in the lists |
| E-65 | A definition of the API does not say which package it is from; the builder's ID is `agent-package-creator-team` | "Ours first" |
| E-66 | A removed folder leaves Workspaces; its runs stay stored, and the Runs view lists them still | A conversation stays in the list (REQ-010), as in the Runs view |
| E-68 | A message that did not reach the run comes back from `message.draft.requirement` (`localUserSubmission.ts:172`) | The composed text is also the draft |
| E-70 | The planned imports, tried with stub files: no web file joins an import circle | The two stores without imports |
| E-67 | The UI reference's own store and `isBuilderRun` prefix are stand-ins for the facts of this design | What not to copy |

## Data Contract

### Stored

`<app data>/agent-builder/agent_builder_runs.json`, new:

```json
{ "runs": [ { "kind": "agent_team", "runId": "agent_package_creator_team_5b1e…" } ] }
```

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `runs[].kind` | `agent` or `agent_team` | `AgentBuilderRunService.recordStart`, once, before the run's own records | same service, at the server's start |
| `runs[].runId` | The top-level run that was started on the page | same | same; asked by both history services |

Rules: only appended, atomically, under the file's lock. An entry whose run was deleted or never came to be is harmless: the file is only asked about runs that exist. An invalid entry is skipped with a warning, and is gone with the next write. A file that can't be read at all is moved aside
(`agent_builder_runs.unreadable-<time>.json`) and logged at the server's start: conversations then appear under Workspaces, nothing is lost, and new ones start normally.

### API

| Where | Field | Meaning |
| --- | --- | --- |
| `CreateAgentRunInput` (used by `prepareAgentRun`), `CreateAgentTeamRunInput` | `startedInAgentBuilder: Boolean`, optional | The run is started on this page. Absent = no |
| `CreateAgentTeamRunInput` | `initialSummary: String`, optional | The run's title, as Agent runs have it today. Absent = the first message, as today |
| `RunHistoryItem`, `TeamRunHistoryItem` | `startedInAgentBuilder: Boolean!` | List it under Agent Builder |

Example, an agent in the field: `createAgentTeamRun({ teamDefinitionId: "agent-package-creator-team", …, startedInAgentBuilder: true, initialSummary: "Documentation Writer" })`.
Without a subject no title is sent, so the row is named by what he wrote (UI spec, "Rows").

No other contract: the order is an ordinary first message, the builder an ordinary definition, the state the state every run has.

### On this device (browser storage, as New chat's)

`autobyteus.agentBuilder.lastModel`, `.builder` (kind and ID), `.list` (Agents or Agent Teams), `.toolsOpen`. Unreadable or unknown values count as absent.

### Data Contract Validation

| UC | Step | Served? |
| --- | --- | --- |
| UC-002 | Agent in the field, send, look at the menu | Yes: title at creation (E-59), flag in the row |
| UC-003 | Own words only | Yes: the first message is the title |
| UC-007 | Three at once, of the same agent | Yes: one run each; rows may share a name, the age tells them apart (UI spec) |
| UC-009 | Restart; also after the builder became an agent instead of a team, or left the node | Yes: the file names runs, not builders |
| UC-009 | More than six of one agent builder in one folder | First version: the seventh would drop out of the list. Now own runs are listed always and do not use up the limit |
| UC-011 | Delete one | Yes: the run's own records go; the entry stays and matches nothing |
| UC-012 | A normal chat with the builder | Yes: not recorded, listed in Workspaces |
| - | An older app opens the same data folder | It ignores the file and lists the conversations in Workspaces. With a field in the index rows it would have shown no conversation at all (E-60) |

Changes the validation caused: `subjectName` and `linkedAt`, both in the first version, were dropped: the title exists, and nobody reads the time.

## Persisted Data / State Transition Decision

`No Migration`. New data only; no stored shape changes. The guideline's checklist (section 2):

1. Need: none; there are no conversations of this page before the page. 2. Availability: a missing or broken file never blocks a start. 3./4. Source shapes and disposition: none (E-61: no such folder). 5. Commit: the atomic writer of `store-utils.ts`; a repeated record is a no-op. 6. Current-only: one shape, no version field. 7. Cost: one small file read at the start. 8. References: run IDs into run history; a dangling one is harmless.
9. Evidence: the tests in "Guidance" 1. 10. Lessons: `project_runs.json` was followed; its behavior that an unreadable file blocks later starts was not.

## Use Cases And Production Paths

| UC | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 Opens the place | New | New chat | menu → page: builder found by category, draft, list of all definitions | DS-101 |
| UC-002, UC-003 Improve; create | New | a chat with the Creator | field → order → launch → recorded run → its conversation | DS-102 |
| UC-004, UC-007 Follows; several | New | Workspaces | history rows with the flag → rows below the menu item, live | DS-103, DS-106 |
| UC-009 Comes back | New | Workspaces | row → the app's own opening of a run | DS-104 |
| UC-011 Stops, deletes | New | Stop; delete refused while it works | row's bin → stop, leave, delete | DS-105 |
| UC-016 No builder | New | none | sentence → GitHub, or Settings with the address | DS-101 |
| UC-012 Normal chats | Passing through | unchanged | no flag, so every list as today | DS-103 |
| UC-005, 006, 008, 010, 015 | New (builder) | - | text in an ordinary conversation | DS-102 |

## Data-Flow Spine Inventory

| Spine | Scope | Start | End | Governing Owner |
| --- | --- | --- | --- | --- |
| DS-101 Opening the page | Primary | menu item | page ready to talk, or the sentence | `agentBuilderStore` |
| DS-102 Start of a conversation | Primary | Send | the conversation is open, its row stands | launch: `chatLaunchService`; the fact: `AgentBuilderRunService` |
| DS-103 Listing | Primary | history read | rows under Agent Builder, or in Workspaces and Runs | `topLevelRunSources` (which list), `agentBuilderRunListStore` (which rows) |
| DS-104 Opening | Primary | click on a row | the app's run view | existing selection actions |
| DS-105 Delete | Primary | bin | run gone, main page if it was open | `useBuilderConversationDeletion` |
| DS-106 Live changes | Bounded local | a run's event | dot, title, age of its row | the projection that holds the run |

```text
DS-102  field → agentBuilderStore (subject, own words → order, title) → chatLaunchService
             → agentRunStore | agentTeamRunStore → prepareAgentRun | createAgentTeamRun (startedInAgentBuilder, initialSummary)
             → run service → AgentBuilderRunService.recordStart → run records, history row with the title → run ID
             → agentBuilderRunsStore.noteStarted(run ID) → the context appears → first message → route of the run
DS-103  listWorkspaceRunHistory | workspaceRunHistory (rows with the flag) → load action: rows into runHistoryStore
             → agentBuilderRunsStore.noteListed(rows) → lists rebuilt: topLevelRunSources
             → ordinary    → navigation projection → Workspaces, Runs
             → of the page → second projection, same builder → agentBuilderRunListStore → BuilderWorkRows
```

### Narratives

**Start.** `launchAgentChat` and `launchTeamChat` stay the one way a draft becomes a run. What was New chat's own in them comes in with the call:

```ts
interface DraftLaunchDeps {               // every field required; both pages pass all of them
  navigate(route): Promise<unknown>
  message(context): OutgoingUserMessage   // New chat: draftMessage(context). Agent Builder: the same, with the composed order as
                                          // `text` and as `draft.requirement`, and no mentions
  agentBuilder: { title: string | null } | null   // New chat: null
  rememberModel(choice): void
  finishSent(draft): void                 // the draft that was sent, which need not be the open one any more
}
```

The marks for "is being sent" are not New chat's own: `chatLaunchService` sets them on the draft it was given, through `markDraftStarting(draft)` and `clearDraftStarting(draft)` of `runDraftEditing.ts`. It calls neither page's store.

`agentBuilder` goes into the run config (`AgentRunConfig`, `TeamRunConfig`) exactly like `projectId`, and from there into the create call. On the page the field holds only his own words; the message is the composed text. It is also the message's `draft`, because a message that was not delivered comes back into the conversation's field from there: he gets the whole order back and can send it again. The Agent path takes the title from `agentBuilder.title`, and only without one from the message as today.
The run store notes the new ID in `agentBuilderRunsStore` right after the create answer and before the context is registered under it, so that the run never shows in Workspaces while the history has not been read again. For the short time before, an Agent run's temporary context has a `temp-*` ID; the launch notes that ID as well.
Recording comes first on the server. If it fails, the run is refused with the error, as with a Project; a run is never started without its mark.

**Editing a draft.** Each rule of `runDraftEditing` gets the draft it is for. This matters to New chat, which works on drafts that are not the open one: the defaults of a draft he left are still filled in, and one draft can be on its way while he writes another. After each wait a rule asks the holder `isKept(draft)`, and stops when the draft is gone or its model was chosen meanwhile. New chat answers from its list; the page compares with its one draft. The actions of New chat's store keep their names and work on the open draft, by calling the rules with it.

**Listing.** History rows come from two reads: the full one (`fetchRunHistoryTree`) and the one of a folder he unfolds in Workspaces (`fetchWorkspaceHistoryForStore`). Both ask for the flag. Right after either has written its rows, and before the lists are rebuilt, it calls `agentBuilderRunsStore.noteListed(rows)`, as the full read calls `reconcileHistoryRead` today. The store is told and asks nobody, so it imports no other store. A run once known as the page's stays so: where it was started never changes.
`topLevelRunSources` answers two sets instead of one: `{ ordinary, agentBuilder }`. A run is in the second when `agentBuilderRunsStore.has(runId)`. Where the page is not available (`isFeatureAvailableInRuntime('agentBuilder')` is false: the phone), the second set is empty and every run is ordinary, so the phone lists them as today.
`runHistoryStore` builds a projection from each set with the one existing builder; the page's gets an empty list of Org runs, since a builder is an agent or a team. Folder rule, order, team rows and ancestors come out right in both without a filter in any reader. A live change goes to the projection that holds the run; a standalone run held by neither rebuilds both, as today.
`agentBuilderRunListStore` gives `BuilderWorkRows` its entries through the existing `buildRunListEntries`, and which of them stand (UI spec): on the page the newest five, the working, the waiting and the open one, the rest behind "Earlier"; elsewhere the working, the waiting and those of the last 24 hours. "Working" is what the row's dot shows. It has the shape `useRunListDisclosure` and `useWorkspaceHistorySelectionActions` need, so opening, folding and members are the app's own code.

**Opening.** A conversation opens at the address every conversation has (`/chat?id=…`, `/workspace`), not at `/agent-builder/<id>` as in the UI reference. The user sees no difference: menu, title, right side and rows follow from the run, not from the address. The reference's `[id]` page would be a second way to open, select and leave a run.
`useShellPrimaryNavigation` says which place an open run belongs to: for one of this page `isWorkspacesActive` is false. In the open panel its row is highlighted, not the menu item. In the closed strip, where no rows are, the icon Agent Builder is lit, and it carries the hand when one of its conversations waits; the icon of the run section counts only ordinary runs.

**Delete.** Ask (UI spec) → if active, stop and wait for the answer → if it is the open one, go to `/agent-builder` → delete by the existing store action. A refusal of the server (for example, delegated work still runs) is shown as today and the row stays. Going first means `pages/chat.vue` and the Team view never see their run vanish.

**Right side.** The tab Builder exists only while the main page is open and has a builder. That is one value, `closed`, `missing` or `ready`, in a store of its own, `agentBuilderPageStore`, which imports no other store. Only `pages/agent-builder.vue` writes it: when it is mounted, when a builder appears or goes, and when it is left. `useRightSideTabs` and `useStartSurfaceTools` read only this store; the store of the draft would tie the tabs of every run view to the draft and run code. It replaces the reference's two loose refs in `utils/builderRuns.ts`.

**No builder.** Known only after both definition lists were read; until then the field's place is empty (UI spec). Definitions already arrive live when a package is imported (E-14), so the page turns ready by itself.
In an old conversation the same sentence stands where he would write: `AgentEventMonitor` shows it when the run is one of this page and no builder is there.

## Ownership Map

```text
AgentBuilderRunService (autobyteus-server-ts/src/agent-builder/services/agent-builder-run-service.ts; planned)
- Decides: which top-level runs were started in the Agent Builder. Only writer of the file; loaded once, at the composition
- Used through: the port run-history/domain/agent-builder-runs.ts (recordAgentBuilderRunStart, isAgentBuilderRun)
- Does not own: that the run exists, its title, its list

agentBuilderStore (web; planned)
- Decides: which definitions are builders, which one is chosen; the page's one draft with its subject and sentence; what is dragged
- Does not own: how a draft is edited (runDraftEditing), sent (chatLaunchService), listed

agentBuilderPageStore (web; planned)
- Decides: nothing; holds what the page shows now: closed, missing or ready. Only writer: the page

agentBuilderRunsStore (web; planned)
- Decides: is this run one of the Agent Builder. Told by the two history reads (noteListed) and by the run stores at a start (noteStarted)
- Does not own: rows, order. Imports no other store

agentBuilderRunListStore (web; planned)
- Decides: which rows stand below the menu item now

runDraftEditing (web; planned, taken out of chatDraftStore)
- Decides: the rules for one draft: model and its defaults, members, workspace, Project, approval, starting
- Every rule takes the draft it is for, open or not; it holds none and asks the holder whether the draft is still kept

chatDraftStore (web; existing)
- Before: many drafts, their rows, and all editing rules. After: only the drafts of New chat, which one is open, their rows

chatLaunchService (web; existing)
- Before: starts a New chat. After: starts the run of a draft, for the page that asks

topLevelRunSources (web; existing)
- Before: the runs of every list. After: the same, and to which of the two places each belongs
```

### Ownership Overlap Check

| Pass | Item | Owners | Verdict |
| --- | --- | --- | --- |
| 1 | "Started from a certain place" | `ProjectRunService`, `AgentBuilderRunService` | Separate: a Project's runs per Project with a check that it exists and a context for prompts; here one set. A shared base would hold two lines |
| 1 | Hiding or showing runs in lists | `ApplicationRunVisibility`, internal agents, `topLevelRunSources` | Separate: the first two decide on the node whether a run is listed at all; these are listed, only elsewhere, and the client decides where |
| 1 | Rules for a draft | `chatDraftStore`, the page | One owner after the extraction |
| 1 | Field with its controls | `ChatNewSurface`, `BuilderMain` | One component, `RunDraftComposer`; the reference copies it |
| 1 | Last model on this device | `chatLastModelPreference` | One implementation with a key; two keys |
| 1 | A run's title | history `summary` | One; the page only gives it at the start |
| 2 | Is it a conversation of the page | `config.agentBuilder`, `agentBuilderRunsStore` | The config carries the wish into the create call and is read nowhere else |

## Who Reads The Lists

| Reader | After | Why |
| --- | --- | --- |
| Workspaces tree, Runs view, "Show older", "Archive older" | without them | built from `ordinary` |
| "Archive all" of an agent in a folder (server) | skips them | it would put away rows that don't stand there |
| Listing limit (server `newestAndWaiting`); "left the list" window (`runHistoryRetiredRuns`) | they neither use up nor suffer the limit | E-61 |
| Projects view and a Project's page | unchanged: a conversation started under a Project stands there too | He chose this Project in the field; it is a view of the Project's work |
| Title, owner and status lookups over `workspaceGroups`; the refresh of the Projects view | unchanged, all rows | They ask about one run |
| Hand in the closed strip | split, see "Opening" | A mark needs its row (design case 100) |
| Phone | unchanged, all rows | Page not available there |
| `search_memory`, episodic catalogs, token statistics | unchanged | Ordinary runs |

## Interfaces And Dependencies

| Interface | Responsibility | Identity |
| --- | --- | --- |
| `recordAgentBuilderRunStart({ kind, runId })` | record before the run's records; throws when no Agent Builder is composed or the write fails | kind and run ID |
| `isAgentBuilderRun(runId)` | the answer from memory; false when none is composed (tests, tools), which is right because nothing can be recorded there | run ID |
| `createRunDraftEditing({ isKept })` | the editing rules. Each takes the draft first: `setModel(draft, …)`, `retarget(draft, …)`, `seedTeamMembers(draft)`; `fillStartModel(draft, order)` takes also the page's own order of models ("Two Rules Of The Page") | the draft |
| `createRunDraft(…)`, `markDraftStarting(draft)`, `clearDraftStarting(draft)` | a new draft; the marks of the launch. Plain functions of the same file | the draft |
| `agentBuilderRunsStore.noteListed(rows)`, `.noteStarted(runId)`, `.has(runId)` | membership; the first takes the rows of a history read as they came | run ID |
| `agentBuilderPageStore.state` | `closed`, `missing`, `ready` | - |
| `builderOrder({ subject, ownText }, t)` | the first message (UI spec, "What is sent") | - |

| From | To | |
| --- | --- | --- |
| `agent-execution` and `agent-team-execution` (run creation), `run-history/services` | port `run-history/domain/agent-builder-runs` | Allowed; both already depend on run history |
| `compositions/agent-builder-runs-composition.ts` | `agent-builder/*`, the port | Allowed: the only binding |
| `agent-builder/*` | run execution, run history services, definitions | Forbidden: it is a list of IDs |
| `components/chat`, `services/chat`, `stores/chatDraft*`, `runDraftEditing` | `agentBuilder*` | Forbidden: New chat must not know the page |
| `types/chat/RunDraft`, `runDraftEditing`, `chatDraftProjectChoice`, `chatLaunchService` | `chatDraftStore` | Forbidden: the shared part must not know its first user. `RunDraft` with its target and Project choice is a type file |
| `stores/{topLevelRunSources,agentRunStore,agentTeamRunStore,runHistoryLoadActions,runHistoryWorkspaceHistoryActions}`, `useShellPrimaryNavigation`, `AgentEventMonitor` | `agentBuilderRunsStore` | Allowed |
| `agentBuilderRunsStore`, `agentBuilderPageStore` | any other store | Forbidden: both are asked from code that the run stores import |
| `useRightSideTabs`, `useStartSurfaceTools` | `agentBuilderPageStore` | Allowed; `agentBuilderStore` forbidden |
| `useWaitingMarks` and the menu | `agentBuilderRunListStore` | Allowed |
| `AgentEventMonitor` | `agentBuilderStore` | Allowed: it asks whether a builder is there (AR-024) |
| any | the category as a way to tell a conversation of the page | Forbidden (UC-012) |

The recording points: `AgentRunProvisioningService.prepareAgentRun`, beside the Project's; `TeamRunService.createTeamRun`, after the plan has the run ID and before the manager creates it (`agent-team-run-manager.ts` has 501 lines and needs nothing).
Team recording outside the manager's lock is safe: the ID is new.

## File Mapping

### Server (`autobyteus-server-ts`)

| File | Change | Responsibility |
| --- | --- | --- |
| `src/agent-builder/stores/agent-builder-run-store.ts` | Add | read, append, move an unreadable file aside |
| `src/agent-builder/services/agent-builder-run-service.ts` | Add | the owner, in memory after the start |
| `src/run-history/domain/agent-builder-runs.ts` | Add | the port |
| `src/compositions/agent-builder-runs-composition.ts` | Add | load, bind, release |
| `src/compositions/collaboration-composition.ts` | Modify | one call beside `composeProjectRunLinks`. Both hosts run it, the app's server and the standalone application host |
| `src/agent-execution/services/{agent-run-service,agent-run-provisioning-service}.ts` | Modify | input field; record |
| `src/agent-team-execution/services/team-run-service.ts` | Modify | input fields; record; title into `recordTeamRunCreated` |
| `src/run-history/domain/{agent-run-history-index-types,team-run-history-index-types}.ts` | Modify | the item's flag (not the stored row) |
| `src/run-history/services/{agent-run-history-service,team-run-history-service}.ts` | Modify | flag; limit; group archive |
| `src/api/graphql/types/{agent-run,agent-team-run,run-history}.ts` | Modify | fields |
| `docs/modules/agent_builder.md`; `docs/modules/{README,run_history}.md` | Add; Modify | the contract; the limit rule |

### Web (`autobyteus-web`)

| File | Change | Responsibility |
| --- | --- | --- |
| `pages/agent-builder.vue` | Add | the page in the tool shell; only writer of `agentBuilderPageStore` |
| `components/builder/{BuilderMain,BuilderTitle,BuilderInfo,BuilderIdeas,BuilderList,BuilderPackage,BuilderWorkRows,BuilderDeleteDialog,BuilderAvatar}.vue` | Add | as the UI reference, with the owners of this design |
| `stores/{agentBuilderStore,agentBuilderPageStore,agentBuilderRunsStore,agentBuilderRunListStore}.ts` | Add | see Ownership Map |
| `composables/builder/{useBuilderSide,useBuilderConversationDeletion,agentBuilderComposerTarget}.ts` | Add | right side of the page; DS-105; send |
| `utils/builder/{builderIdeas,builderOrder}.ts` | Add | sentences; the order |
| `localization/messages/{en,zh-CN}/agentBuilder.ts`, `assets/fonts/fraunces-latin.woff2`, `public/THIRD_PARTY_NOTICES/fraunces.txt` | Add | from the reference |
| `types/chat/RunDraft.ts`, `stores/runDraftEditing.ts` | Add | taken out of `chatDraftStore.ts` |
| `stores/chatDraftStore.ts` | Modify | loses the editing rules and the two marks for starting; its other public actions stay |
| `stores/chatDraftProjectChoice.ts` | Modify | works on `RunDraft`; its types move into `RunDraft.ts`. `startDraftUnderProject` stays New chat's |
| importers of the moved types: `composables/{chat/useChatDraftRows,runSettings/useRunStart}.ts`, `components/chat/ChatModelMenu.vue`, `components/settings/model-routing/modelRouterLaunchControls.ts` | Modify | import only |
| `components/chat/RunDraftComposer.vue` | Add | taken out of `ChatNewSurface.vue`: field, controls, members line |
| `components/chat/{ChatNewSurface,ChatComposer,ChatMessageInput}.vue`, `components/chat/chatDraftModelControls.ts`, `composables/chat/chatDraftComposerTarget.ts`, `services/chat/chatLaunchService.ts` | Modify | use the above; `sendable`, `focusEnd`; `DraftLaunchDeps` |
| `utils/chat/chatLastModelPreference.ts` | Modify | a preference per key |
| `types/agent/{AgentRunConfig,TeamRunConfig}.ts`, `stores/{agentRunStore,agentTeamRunStore}.ts` | Modify | carry the mark; note the new run |
| `graphql/queries/runHistoryQueries.ts` (`ListWorkspaceRunHistory` and `GetWorkspaceRunHistory`), `generated/graphql.ts`, `demo/graphql/runHistory.ts` | Modify | `startedInAgentBuilder` in both reads (the row types are written by hand, so no compiler finds a missing one); the create mutations take the new inputs without a change of their text |
| `stores/{runHistoryLoadActions,runHistoryWorkspaceHistoryActions}.ts` | Modify | `noteListed` after the rows are written |
| `stores/runHistoryTeamHelpers.ts` | Modify | `buildTeamNodes` says in the Team's node whether its title is stored; `patchTeamMember` then leaves it. Applies to every Team |
| `stores/{topLevelRunSources,runHistoryNavigationStoreActions,runHistoryStore,runListStore,runHistoryRetiredRuns,runHistoryNavigationPatches,runHistoryTypes}.ts` | Modify | two sets, two projections; window; a stored Team title wins |
| `composables/userActionRequests/useWaitingMarks.ts`, `components/layout/LeftSidebarStrip.vue`, `composables/useShellPrimaryNavigation.ts`, `components/AppLeftPanel.vue`, `utils/mobileFeatureGates.ts` | Modify | menu item, rows, marks, highlighting |
| `composables/{useRightSideTabs,layout/useStartSurfaceTools}.ts`, `utils/layout/workspaceSurfaceOrder.ts`, `components/layout/{RightSideTabs,WorkspaceToolShell,WorkspaceRightToolDrawer}.vue`, `components/tabs/TabList.vue` | Modify | tab Builder, pinned; the page's own open or closed; the drawer steps aside while he drags (a prop from the shell, not the store) |
| `components/workspace/{agent/AgentEventMonitor,agent/AgentWorkspaceView,team/TeamWorkspaceView}.vue` | Modify | missing builder; ＋ leads to the page |
| `components/settings/AgentPackagesManager.vue` | Modify | `?source=` fills the address in |
| `docs/agent_builder.md`; `docs/{chat,workspace_layout}.md`; root `GLOSSARY.md` | Add; Modify | the page; draft and launch; the terms above |

The two marks leave `chatDraftStore` because only the launch sets them; the tests that call them there call the functions instead, and expect the same.
`runHistoryStore.ts` has 557 lines: the second projection's code goes into `runHistoryNavigationStoreActions.ts`, the store gets only the state and one getter.

**Not taken from the reference:** `plugins/`, `prototype/`, `HtmlPreviewer.vue`, `utils/builderRuns.ts` (prefix and loose refs), the store's invented data, `pages/agent-builder/[id].vue`, `useWaitingForYou`, and its older spacing of the field's buttons (the app's is newer, autobyteus-848).

**Removal plan:** nothing in use goes away; the moved rules leave their old files. **Backward compatibility:** none (project rule 9).

## Two Rules Of The Page

- **Ours first** (DEC-021): among several builders the one with the ID `agent-package-creator-team` comes first, the others by name. One constant, used only for this order. If the package renames its folder, the order falls back to the name; nothing else depends on it.
- **First model:** his last one here; else the builder's own default; else New chat's last one; else the first of the default runtime. The members get their own defaults as in New chat.

## A Full Node (DEC-065)

`EVALUATION_INSTANCE_LIMIT_REACHED` said "Stop one first", also to a conversation that has none. `EvaluationInstances.start` knows the calling root and counts its instances. The text becomes:

> This node already has 6 evaluation instances, N of them from this conversation. Stop one of those when its test is done. If you have none to stop, wait: the others go when their tests are done. Try again every few minutes, for up to an hour, and tell the user that you are waiting. A full node is no reason to give up the test.

The start tool's description says: "At most 6 instances can run on a node, for all conversations together, so start only those you use now. When the node is full, wait and try again." Limit, code and behavior stay; there is no queue (that is autobyteus-1051).

| File | Change |
| --- | --- |
| `autobyteus-server-ts/src/evaluation-instances/evaluation-instances.ts` | the refusal's text with the count of the calling root |
| `src/agent-tools/evaluation-instances/evaluation-instance-tool-contract.ts` | the description |
| `docs/modules/evaluation_instances.md` | the row of the code |

Proof: a unit test with instances of two roots, and the two real conversations of IMP-43 again: both tests give a result. If the second still gives up although it read this text, come back to the Solution Designer; don't tune the words further.

## Meeting autobyteus-1050 At The Merge

autobyteus-1050 (evaluation instances run in a light sandbox) is in `origin/personal` since `e787c92280`; this ticket merges second. Tried with `git merge-tree` on 2026-12-31: two files conflict.

| File | Result |
| --- | --- |
| `autobyteus-server-ts/src/agent-tools/evaluation-instances/evaluation-instance-tool-contract.ts` | both sides: 1050's sentences on `workFolder` and the sandbox, then ours on the 6 for all conversations together (DEC-065) and on stopping. "So several can run at once" stays; the limit still holds |
| `autobyteus-web/components/workspace/agent/AgentEventMonitor.vue` | both sides: 3 lines of `d50eca9062` and our sentence for a missing builder |

- **Release notes:** two lines are out of date: "not a locked box … with your rights" and "not tried on Windows". 1050's `release-notes.md` and `handoff-summary.md` have the right words.
- **Where the two meet, to be checked after the merge:** one real evaluation from the page, on macOS, in a sandboxed instance; and two at once with a full node (IMP-43). The page itself does not touch the sandbox.
- **The builder's skill does not know the sandbox yet** (1050's FU-001). It puts a run's folder outside the home folder. On macOS that folder can still be reached. On Linux and in the Windows app the instance does not see the caller's `/tmp`, so a test that needs files there would fail. The skill has to be changed right after the release that has the sandbox. That is the Agent Package Creator's work, not this ticket's: FU-020, decided by the user (DEC-066).

## Options Not Taken

| Option | Why not |
| --- | --- |
| A field in the history index rows | An app version that does not know it shows no conversations and then overwrites the list (E-60) |
| A field in the run's own records | The list would have to open them for every row |
| Telling the conversations by the builder's category | A normal chat with the builder would vanish from Workspaces, and old ones when the builder changes (UC-012, REQ-021) |
| Storing the agent's name, or cutting it out of the first message | The app has a title for every run |
| The page's draft as one more draft in `chatDraftStore` with a mark | New chat's rows, "open draft" and every start would have to ask for the mark: a second thing told apart inside the first |
| Copying New chat's field and rules, as the reference does | Two places for every later change of the field |
| One projection with a filter at each reader | Folder rule, ancestors and indexes would still count the hidden runs; each new reader could forget the filter |
| An address of its own for a conversation | See "Opening" |
| Cards for progress and results | DEC-019, DEC-057 |

## Limits To Tell The User

1. When a single-agent builder's first message fails before the app has made the conversation (for example, the server is not reachable), its page shows the error and his message is back in the field, but it has no row until it is sent, as a New chat in the Runs view. With a team he stays on the main page with his text.
2. An older app version on the same data shows these conversations in Workspaces.

## Risks

| Risk | Handling |
| --- | --- |
| The extraction changes New chat | First step, alone, with New chat's existing tests unchanged in what they expect. Written before it, because it is missing: a team draft he left still gets its members' defaults (`seedTeamMembers`, MP-007). Then the page |
| Two projections cost time on nodes with many runs | The second holds only the page's runs. Measure the build with the 1233 rows of E-61 before and after |
| The builder's skill is written for Git repositories | Not the page. Tried with the finished page (AC-002, AC-005, AC-018); DEC-048, FU-011 |

## Design Walk

| UC | Walk | Result |
| --- | --- | --- |
| UC-001 | Two windows open: each has its own draft; the last model is shared through this device | Complete |
| UC-002 | Send with an agent and no word: `hasSendableDraft` is false for an empty text; `sendable` opens the button, and the launch gets the composed text | First walk stopped at the Agent path, which takes the title from the message; it now takes `agentBuilder.title` first |
| UC-002 | The first message is not delivered (E-68) | First walk failed: only his own words came back, here none, and the order was lost. Now the composed text comes back into the conversation's field |
| UC-002 | A package agent, a team, Chinese | Only the text differs |
| UC-003 | A new agent appears in the list beside the field | Existing live definitions; the list reads the same stores |
| UC-004 | The reviewer works, the coordinator waits | The Team's dot is the highest state; the row counts as working |
| UC-004 | He opens the reviewer first: the row's name must stay "Documentation Writer" | First walk failed (E-64); the stored title now wins |
| UC-007 | A conversation started in another window | Next history read brings the flag. If its live events come first, the run is not in this window's contexts and shows nowhere until then, as today |
| UC-009 | Restart | The file is loaded before any run is restored or listed |
| UC-009 | Builder now a single agent; old Team conversations | Rows follow the run's kind, not the builder's |
| UC-011 | Delete the open one while it works; delete another one; stop fails; delete refused | Stop, leave, delete; stay; a message and nothing deleted; back on the page, row still there |
| UC-011 | Archive or delete from another client | Leaves the list with the next read; the open page goes to `/workspace`, as today |
| UC-007 | He unfolds a folder in Workspaces that holds conversations | The folder's own read brings the flag too and tells `agentBuilderRunsStore` first: none shows there (AR-019) |
| UC-009 | He removes the folder a conversation works in | It stays in the list, as in the Runs view |
| UC-012 | New chat: he leaves a draft while its defaults load, or writes another while one is sent | The rules and the marks work on the draft they were given; `isKept` says whether it still counts (AR-021) |
| UC-012 | A normal chat with the builder, a Task delegated to it | No flag: unchanged |
| UC-016 | Import in Settings, back | Definitions arrive live; the page's state turns from `missing` to `ready`, the tab Builder appears |
| UC-016 | The package goes while a conversation is open | Sentence in place of the field; Stop still works from the row's bin |
| all | The server's standalone application host | Composes it as well, with its own data folder: no file there, so no run has the mark. It has no page that would start one |

## Guidance For Implementation

1. Server with its tests: store (missing, broken file, broken entry, repeated), recording before the run's records for both kinds, failed recording refuses the start, title of a Team run, flag, limit with more than six, group archive.
2. First the missing test for the members of a draft he left. Then the extraction in the web (`runDraftEditing`, `RunDraftComposer`, `DraftLaunchDeps`) without any change of behavior. Commit it alone.
3. Membership with its test for both reads, two sets, two projections, the title fix; rows and menu.
4. The page, from the UI reference: take look and words, replace its data. Then right side, Settings, missing builder.
5. Proof with the built app and the real package: every journey UXJ-101 to UXJ-110 as far as the page carries it; AC-001, 003, 007, 008, 011, 014, 015, 016, 019, 021, 022; New chat and Workspaces unchanged; both languages; the phone still lists the conversations. AC-002, 005, 018 once with a real model in an isolated app. Compare the page with the 59 pictures.
