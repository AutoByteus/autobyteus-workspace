# Chat

Chat is the default entry surface of the web app and the only center view for
standalone agent runs. New chat is also the start surface for Agents and Agent
Teams: every Agent/Team **Run** and **+** opens it, except the **+** of a
conversation of the [Agent Builder](./agent_builder.md), whose page has the same
field and starts its builders only. Team and Agent Org runs keep their own
`/workspace` views; Agent Orgs start on the Org launch page (see
[Agent Orgs](./agent_orgs.md#org-launch-page)) and are never a chat target.

## Routes

| Route | Surface |
| --- | --- |
| `/` | Redirects to `/chat` ("Opening Chat..."). |
| `/chat` | New chat surface (`ChatNewSurface.vue`). |
| `/chat?id=<runId>` | Chat run view: the product workspace frame (`WorkspaceAdaptiveLayout`) with the standalone agent run view (`AgentWorkspaceView`), including an unsent-yet-registered `temp-*` run. |
| `/workspace` | Team and Agent Org runs. A committed standalone-agent selection change redirects to `/chat?id=<runId>`; the redirect never fires on mount or while an Agent Org route is shown. |

`pages/chat.vue` resolves the id: a mounted context is selected and shown; an
unmounted permanent id is opened through `openWorkspaceExecutionLink` (showing
"Opening chat..."); an id that cannot be opened shows the missing-chat state;
an unregistered `temp-*` id returns to `/chat`. An archived, inactive run is not
re-opened: the open coordinator raises `ArchivedAgentRunOpenError` and Chat goes
to the `/workspace` empty view. When the displayed stored run is archived or
deleted while it is open, Chat also leaves to the `/workspace` empty view and
selects no other run (see "Workspace History Archive And Delete Actions" in
`agent_execution_architecture.md`). Agent execution links
(`buildWorkspaceExecutionRoute`, `resolveSelectionRoute`) build the chat route,
and `/workspace` execution-link queries accept team links only. The route id is
read with `chatRouteRunId` (`workspaceNavigationService.ts`), the same parser
the shell highlight and the Workspaces tree use.

**Highlight.** Chat means New chat. The strip's Chat icon and the docked Chat
row are lit only on `/chat` with no run id. While a chat run is shown
(`/chat?id=…` with a registered context), the strip's Workspaces icon is lit
instead (the Agent Builder's for one of its conversations; see
[Workspace Layout — Collapsed strip](./workspace_layout.md#collapsed-strip-pages-and-workspaces)).
Clicking the Chat row or its pencil still opens a fresh New chat.

## New Chat Draft

`stores/chatDraftStore.ts` owns the New chat drafts (`drafts`, in start order)
and the one open draft (`openDraftId`; `draft` is the open one). Each `ChatDraft`
is a `RunDraft` (`types/chat/RunDraft.ts`: a run not started yet) with a `listed`
mark for its row. The rules that change a run draft (its model and defaults,
workspace, Project, approval, target, Team members, the starting marks) are
`stores/runDraftEditing.ts`, which holds no draft: each rule takes the draft it is
for, open or not, and the store's actions apply them to the open draft. The
[Agent Builder](./agent_builder.md#the-field) holds a draft of its own under the
same rules. A draft
has a stable `id` (`chat-draft-<n>`, never the context run id, which changes on
promotion), an unregistered `temp-*` `AgentContext` (text, files,
skills, mentions, runtime, model, model config) plus the chat-only choices: the
target (an agent or a team; never an Org), a `RunWorkspaceChoice`, auto-approve,
a Team's member overrides (`teamAgentOverrides`, by member address), `starting`
and `sentText`. Drafts are session-only Pinia state; nothing is persisted, so a
reload starts with none. The store never sends or routes: `chatLaunchService`
launches and `composables/runSettings/useRunStart.ts` routes. Every start intent
goes through `useRunStart`, and every start opens a fresh draft (see
[Draft rows](#draft-rows) for what happens to the one being left):

| Intent | `useRunStart` | Draft action | Initial settings |
| --- | --- | --- | --- |
| Chat nav, left-panel pencil | `newChat` | `startNewChat()` | Daily Assistant; last chat model (`autobyteus.chat.lastModel`) → Daily Assistant default launch config → the AutoByteus runtime's first model |
| Workspace tree `+` | `newChatInWorkspace` | `startNewChat({ agentDefinitionId, workspaceRootPath })` | as above, in that workspace |
| Projects tree `+` on a Project or one of its groups | `newChatInProject({ projectId, target? })` | `startDraftUnderProject` (`stores/chatDraftProjectChoice.ts`): New chat or `startForDefinition(target)`, then the [Project choice](#project-choice) | as the workspace `+` for that kind; the Project's folder |
| Agent / Team **Run** (list, detail) | `runAgent`, `runTeam` | `startForDefinition(target)` | the definition's default launch config → last chat model → default runtime's first model; temp workspace; Auto-approve |
| **+** on an Agent run view | `copyAgentFromConfig(config)` | `startForDefinition(target, { copied })` | the displayed agent's workspace, runtime, model, model config and approval |
| **+** on a Team run | `copyTeamRun` | `startForDefinition(target, { copied })` | the run's root settings and member overrides; team defaults if the run cannot be read |
| Heading switcher | `switchTarget` | `retarget(target)` (or a new draft from the Org page) | workspace, approval and model config carried; member overrides reset |
| Draft row | `openChatDraft(id)` | `openDraft(id)` | the kept draft exactly as it was left |

A carried start (the heading switcher, `+` on a run) carries no Project.

Copied and carried settings stay as they are; their runtimes' availability and
catalogs load before Send is offered. The Agent **+** copies the agent on screen:
the view passes its displayed `AgentRunConfig`, so the run's own agent and a
delegated child copy alike, with no lookup by run id.

### Project choice

A draft can start its run **under a Project** (see
[Projects mode](./projects.md#projects-mode-in-the-left-panel)). The draft holds
`projectChoice: { projectId, folderPicked }` (`stores/chatDraftProjectChoice.ts`;
`runDraftEditing` offers its two rules as `setWorkspace` and `setProject`):

- **The chip.** New chat's workspace control is one chip. When the node has at
  least one Project its menu has the left panel's **Workspaces | Projects** tabs
  and opens on the tab of what the chip shows. The Projects tab lists the
  Projects (briefcase) and **No project**. Under a Project the chip shows the
  briefcase and the Project's name, or "Project · folder" when the folder is not
  the Project's own (aria "Project: …"); otherwise the folder icon and folder.
  In the Workspaces tab, the Project's folder is marked **Project folder**.
- **Folder rule.** Choosing a Project sets the folder to the Project's first
  linked folder, else the temp workspace, unless the user already picked a folder
  on this start (`chooseDraftFolder` sets `folderPicked`), which is kept.
  **No project** makes it a plain start and keeps the folder. Nothing changes
  while the first send is in flight.
- **Launch.** `chatLaunchService` passes the draft's `projectId` with the start
  (`prepareAgentRun` / `createAgentTeamRun`). The server records the start in the
  Project's `project_runs.json`, refuses a deleted Project, and gives the run a
  `## Project` section in its instructions. The run is listed under the Project
  at once and under its folder in Workspaces. After the first send the run view
  shows no Project chip; the choice is fixed once the run exists.

### Draft rows

A New chat becomes a Draft once it has typed text. `chatDraftHasText` is the one
rule: the trimmed text of `chatDraftText(draft)` (`sentText ?? context.requirement`)
is non-empty and is not a lone `/command` still being typed. Attachments, skills,
mentions, target and settings alone do not make a Draft. The store sets
`listed` at the first text.

- **Leaving.** Every start and `openDraft` first leaves the open draft. A
  draft with text stays kept; one without text is removed unless it is
  `starting`. There is no single-draft mode.
- **Rows.** `components/chat/ChatDraftRows.vue` renders one row per kept draft
  directly under the Chat row in `AppLeftPanel.vue`, newest first, as a list
  named "Drafts". `composables/chat/useChatDraftRows.ts` owns the projection
  (read-only over the store): which drafts are rows, preview (text with
  whitespace collapsed, one line, truncated), tooltip (text and target name),
  accessible name ("Draft: text — target"), `selected` and `rowSelected`.
- **Selection.** On the New chat surface (`/chat` without `id`) the open draft's
  row is selected (`aria-current="page"`), and the Chat row is then not active.
  While it is shown, a listed draft whose text was cleared stays a row that reads
  "Empty draft"; it is dropped once left. Off the New chat surface, rows without
  text are hidden.
- **Open.** Clicking a row calls `useRunStart().openChatDraft(id)` (`openDraft`,
  then `/chat`) and closes the narrow left drawer. `RunDraftComposer` keys the
  composer by `draft.id`, so the draft's text, attachments, skills and mentions
  come back as they were.
- **Discard.** The row's × (`discardDraft`) removes the draft without
  confirmation. A draft being sent is never discarded. If it was the open
  draft, a plain fresh New chat opens. Focus moves to the next row, else the
  previous row, else the Chat row. × shows on hover, focus and the selected row,
  and always on touch (`hover: none`).
- **Motion.** Rows fade and change height over 150 ms (`TransitionGroup`), with
  no motion under `prefers-reduced-motion`.
- **Strings** are `shell.components.AppLeftPanel.drafts` / `draft` /
  `discard_draft` / `draft_empty` (en, zh-CN).

Dropped or discarded drafts leave their server-side draft attachment uploads
in place, as replacing the draft did before.

The displayed name does not change the default definition ID
`autobyteus-daily-assistant`. New Chat uses the current Daily Assistant definition
and prompt after server startup; existing conversation history is not migrated,
reset or relabeled. Previously captured names may still show the earlier
label General Agent.
Daily Assistant can discover accessible specialists when appropriate and use its
own available skills or direct tools; it is not required to delegate every request.

Every draft model set records an explicit `llmConfig` (`explicitChatModelConfig`):
the model schema's non-thinking defaults through
`applyModelConfigSchemaDefaults` (`utils/llmConfigSchema.ts`, the same function
`ModelConfigSection` uses), plus the default thinking state
from `getDefaultThinkingConfig` (`utils/llmThinkingConfigAdapter.ts`) unless
the preset already carries thinking keys. A model with a schema is never
recorded as `{}` or `null`, so the live ⚙ shows the values the run started
with; a model without a schema keeps `null`. A Team launch copies the same value
to its root config. Changing the model resets thinking and the other model
settings; changing either of those keeps the other.

The composer (`ChatComposer.vue`) works on a `ComposerTarget`
(`composables/agentInput/useComposerTarget.ts`). The New chat target has
`access: 'draft'` and dispatches send to the agent or team launch path; a run
target has `access: 'live'`. Footer order is: workspace menu, approval toggle,
then model menu, Thinking, one chip per other model setting (for example
"⚡ Fast" for Codex `service_tier`, icon-only below `sm`), mic and the primary
send/stop action last. Only the model name truncates; the other controls keep
their size. Send is disabled with the shared launch readiness reason as its
label (see [Agent Orgs](./agent_orgs.md#readiness)): the target is gone, a
scope's runtime is unavailable, or a scope has no model ("Choose a model to
start."). For a Team every member's effective settings are checked too.
Send and Enter also need something to send: typed text or a skill tag.
Context files alone never enable Send; they go with a message. The one rule
is `hasSendableDraft` (`services/runSubmission/agentPrimaryAction.ts`), used
by this composer, the New chat surface, the run-view composer
(`AgentUserInputTextArea.vue`) and `activeContextStore`. It matches the
server, which rejects run input with empty text.

While a run works, the run-view composer's button is Stop when there is nothing to send and Send otherwise, so a message
reaches the running turn; Enter only sends (autobyteus-925; see
[Agent Execution Architecture](./agent_execution_architecture.md)).

- `/` opens the skill menu. For an `ALL_INSTALLED` agent it lists enabled
  installed skills; otherwise the agent's configured `skillNames`. An agent with
  ticked extensions is also offered their skills (GraphQL
  `agentExtensionSkills`, `composables/chat/useExtensionSkillOptions.ts`). Chosen
  skills become removable chips on `AgentContext.requestedSkillNames` and are
  prefixed to the message by `utils/skills/skillRequestInstruction.ts`; sent
  user messages parse that prefix back into chips.
- `@` is mention-only, as in a live run (below): it inserts a mention
  ("Delegate to an agent or team") and never changes the target.
  Candidates come from `utils/collaborators/draftMentionEligibility.ts`, which
  mirrors the server's `CollaboratorCandidatePolicy` for the would-be run:
  shared Agents (the Daily Assistant too; never the Model Router, which
  `utils/collaborators/collaborationIneligibleAgentDefinitionIds.ts` keeps out as
  the server's registry marks it `collaborationEligible: false`), then shared Agent
  Teams, never Orgs, minus only the target's own definition (a Daily Assistant
  draft does not offer the Daily Assistant; a Team target's shared members are
  offered). After
  "@", the hint reads "to delegate to an agent or team." The first message keeps
  its mentions.
- The workspace menu accepts an existing workspace or an absolute folder path
  (`~` is rejected); the folder is loaded at send time. It lists only places to run: workspaces of kind `filesystem` and the
  temp workspace (`isRunnableWorkspaceKind`, the one rule the run-history sidebar, this menu and the mobile launch picker
  share), so a skill's or a semantic memory folder's workspace, which is a view, never appears. Its search box (the
  model-menu search styling, placeholder "Search workspaces") is always shown and
  focused on open, and sits outside the listbox. `filterWorkspaceOptions`
  (`utils/chat/chatComposerMenus.ts`) filters the temp workspace and user workspaces by
  case-insensitive name or path. No match shows an empty state, while "Open
  another folder…" stays available. ArrowDown moves from the search box into the
  results, ArrowUp moves back, Enter picks the highlighted or first match (never
  during IME composition), and Escape closes without changing the selection. The
  query resets each time the menu opens. It lists every registered folder, also
  one the left panel does not list. Each user folder (not Temp workspace) has a
  "Remove" button (28px, at the right of the row; on hover or focus from `md`,
  always below it) that asks first ("Remove folder") and then unregisters the
  folder (`removeWorkspace`, `useWorkspaceHistoryWorkspaceRemoval`): it leaves
  every chooser and every view of the left panel; files, memories and run history
  stay. The server refuses while a run is running there ("Stop active runs before
  removing this workspace."). Removing the chosen folder moves the chip to Temp
  workspace.
- On a node with [Shared File System](./settings.md) on, the menu also has a **Shared File System** group
  (`ChatSharedFolderOptions.vue`, `stores/fileSharesStore.ts`, GraphQL `fileShares`, read each time the menu opens): each
  shared folder's name, then where it is (`This computer` for the node's own share, else the computer's name) or why it
  cannot be used now. Choosing one takes its path as the workspace. A share that is already a workspace or the chosen
  folder is not listed again. A start in a share that cannot be used is refused with a sentence that the chat shows
  ([file_shares.md](../../autobyteus-server-ts/docs/modules/file_shares.md#a-run-in-a-share)).

### Thinking menu

`ChatThinkingControl.vue` renders the menu model built by `buildChatThinkingMenu`
(`components/chat/chatThinkingMenu.ts`). The rule that some settings only apply
while thinking is on is owned by `utils/llmThinkingConfigAdapter.ts`:
`hasThinkingSwitch`, `getThinkingDependentParamKeys`, `applyThinkingParamChoice`
(menu choices) and `applyThinkingDependentEdit` (form edits).

- **Schema with an on/off switch** (Claude `thinking_enabled` — the AutoByteus
  Claude rows Opus 5, Sonnet 5, Sonnet 5.5 and Haiku 5.5, which default to On — and
  DeepSeek-style `thinking_type`): one
  "Thinking" list. It is `Off` followed by each effort level (for example Off ·
  Low · Medium · High · Xhigh · Max), or `Off · On` when there is no effort list.
  Exactly one row is checked, and it matches what will be sent. Picking a level
  turns thinking on at that level in one action; Off turns thinking off (the
  AutoByteus runtime then sends the model's off shape and no effort). Re-picking the stored level while Off
  also turns thinking on. Any other dependent settings appear below a divider,
  and changing one also turns thinking on. Claude rows offer no thinking display
  setting.
- **Trigger.** It reads "Off" when thinking is off, the active level when the
  model has an effort setting, and "On" otherwise. The bulb is muted when off.
- **Other schemas** (for example Codex `reasoning_effort` with no switch, the
  effort-only Claude Opus 5.5, Fable 5 and Fable 5.1, whose thinking cannot be
  switched off, or the Claude Agent SDK runtime, which offers effort only) keep the
  per-parameter menu, and a pick changes only that parameter. An effort with no
  schema default (the SDK runtime's) reads "Default" until a level is chosen and
  writes nothing to the run's settings.

## Start Surfaces

New chat and the Org launch page share one vocabulary
(`components/run-settings/*`, built on the chat controls):

- **Heading switcher** (`RunTargetSwitcher`). The heading is the target name
  (avatar only when the definition has one). Clicking it opens one "what to run"
  menu: search "Search agents, teams and orgs", sections Agents (Daily Assistant
  first), Agent teams and Agent orgs, with the current target checked. An Agent or
  Team retargets New chat; an Org opens the Org launch page. Workspace, approval
  and model config carry across; member overrides reset; typed text is kept only
  between Agent and Team. The switcher is disabled while a run is starting.
- **Members line and Member settings drawer** for a Team (and an Org). See
  [Agent Orgs](./agent_orgs.md#member-settings). A Team member can override model
  + runtime, thinking, other model settings and tool approval, but not the
  workspace.
- **Show tools.** One small icon in the top-right corner opens the right tools
  (Files, Terminal, …), docked when there is room, otherwise as the drawer. They
  are closed by default; the choice is remembered in
  `autobyteus.chat.startToolsOpen` (`useStartSurfaceTools`), holds across
  switches, and a run started from the page keeps the panel open. Files and
  Terminal use the workspace chosen on the page. No icon strip is shown on start
  surfaces (`WorkspaceToolShell start-surface`). The Agent Builder's page keeps
  its [own choice](./agent_builder.md#the-right-side).

There is no "Files are saved in …" line; the workspace control names the
workspace (path on hover). While starting, the line under the composer reads
"Starting {name} on {runtime}…".

### New chat placement

`ChatNewSurface.vue` centres the heading and `RunDraftComposer.vue` between
two flexible spaces. The upper one starts at 14vh and the lower at 2.5rem;
they share the remaining height equally. This keeps room above the composer
for its menus. The hint uses the space above the heading without moving it
or the field. If the hint needs more space, the heading and field move down
just enough and the page scrolls.

Pages using `RunDraftComposer.vue` can put chips in the field and pass
`sendable` when they have something to send even with an empty field.

### Ready-made agents and agent teams

When the node lacks the [AutoByteus agent package](https://github.com/AutoByteus/autobyteus-agents),
New chat shows `ChatPackageHint.vue` at the top of the page, above the heading.
The two centred sentences stay visible for any agent or team, including while
the first message starts. The package name opens GitHub in a new tab.
**Import it in Settings** opens **Settings → Agent Packages** with the address
filled in and leaves the draft intact. Only pressing **Import Package** there
starts the import.

`ChatNewSurface.vue` asks `agentPackagesStore.readOnce()` for the node's list
without delaying the draft. Until the list is known, including after a failed
first read, there is no hint. An import or removal updates the hint without
a reload, including changes from another window via the package change feed.
A GitHub repository (including a fork) or local folder named `autobyteus-agents`
counts regardless of version. This is different from asking whether the node
has an [Agent Builder](./agent_builder.md).

### New chat menu placement

On windows 640px wide or more, the New chat `@`, `/`, Workspace, Model and
Thinking menus always open upward and never flip down. Each menu passes
`{ placement: 'above' }` to `useAnchoredPopover`
(`composables/popover/useAnchoredPopover.ts`).

- **Position.** `@` and `/` sit 6px above the composer card and may cover the
  heading and subtitle. Workspace, Model and Thinking sit above their trigger.
  No menu covers the line under the composer.
- **Height.** Max height = min(preferred height, space above the menu's
  containing block − 6px gap − 16px margin), measured when the menu opens.
  Preferred heights: `@`/`/` 300px, Workspace 420px, Model 360px, Thinking
  240px. There is no minimum height. The containing block is the popover root
  when it is positioned, otherwise its offset parent (the composer card for `@`
  and `/`).
- **Scrolling.** The menu's list scrolls while header, search and footer rows
  stay visible, including the Model menu's runtime-row list.
- **Model runtime flyout.** It sits beside the Model menu, outside the scrolling
  list, so neither clips it. It is bottom-aligned with its runtime row and grows
  upward. Its list is limited to 320px or the space above that row, whichever is
  smaller. Scrolling the runtime list closes it.
- **Narrow windows.** Below 640px all five menus stay a bottom sheet.
- **Default policy.** Without the option the composable uses `auto`: below when
  the preferred height fits, otherwise the side with more room, with a 220px
  floor. The running-conversation `/` skill menu (`useSkillTagMenu.ts`) uses
  `auto`.

### Unavailable runtimes in the Model menu

A runtime whose availability is `enabled: false` stays in the runtime list but
is not selectable (`aria-disabled`, skipped by the arrow keys, no flyout). Its
row shows the neutral label "Unavailable" on the right and the server's reason
under the runtime name (small gray text, at most two lines; the row tooltip has
the full text). Without a reason only the label shows. The menu never claims a
runtime is "not installed"; the reason text names the cause, for example
"Not signed in on this node. Run `agy` to sign in.".

`useChatModelCatalog.ensureAvailability` loads availability once and, on each
later menu open, re-checks only the runtimes currently shown as unavailable
(`runtimeAvailabilityStore.fetchRuntimeAvailability(kind, true)`). A runtime
fixed meanwhile, for example after signing in, becomes selectable without an
app reload; a row keeps its last state until its re-check answers. Available
runtimes are not re-checked on open.

### Model labels

Model lists stay current without a restart. Opening a model picker re-reads that
runtime's list in the background (`llmProviderConfig.refreshCatalog`): the list
already shown stays usable, a new model appears when the read answers, and a failed
read keeps the last list and shows an error with Retry. Every picker also has a
**Refresh models** action (`ModelListRefreshControl`, shared by the chat model menu,
the launch-config and application launch-profile selectors and the phone's model
sheet; `refreshModelList` also re-discovers the AutoByteus runtime's discovered
providers) and a busy state while it reads. Concurrent refreshes of one runtime share
one server read, and every picker showing that runtime updates from the one store
snapshot. A saved run's model menus re-read that run's options through
`existingRunConfigStore.reloadModelOptions` and
`delegatedLaunchDraftStore.reloadOptions`, provided to the menus by the editor
(`useLockedModelOptionsRefresh`). Both read the server's options per scope and
merge the answer row by row (`mergeReloadedOptions`): a readable row replaces its
row; a row the server could not read (`modelListReadable: false`, mapped to an
`unavailable` state with the server's message by `optionsStateOfAnswer`) never
replaces options already shown and otherwise shows as `unavailable`; the reload
then resolves `false`, so the menu shows "Couldn't refresh models" with Retry. The
saved model is marked "No longer offered" only for a readable answer without it,
never for an unreadable list.

Chat names models the same way on every surface that uses the chat model menu (D-16). `useChatModelCatalog.toChatModelOption` is the only place Chat builds a row's `label`, `secondary` and `recommended`, using `utils/modelSelectionLabel.ts`:

| Runtime | `label` | `secondary` |
| --- | --- | --- |
| Claude Agent SDK | canonical name | display name · description |
| AutoByteus | identifier | description |
| Other runtimes (Codex and the rest) | display name | description |

- **Label source.** The runtime catalog record; a model without one is labeled by its identifier. (The run settings editor labels existing-run choices with the shared `existingRunChoiceLabelInput`.)
- **Order.** Claude Agent SDK rows are Recommended first (`compareRecommendedFirstBy`).
- **Layout.** The label and the Recommended badge share one line, with `secondary` in gray below. Rows and the footer trigger never wrap; the full text is in `title` / `aria-label`.
- **Search.** One predicate, `matchesModelQuery`, matches the identifier, label, display and canonical names, the secondary text, the provider and the runtime, across the enabled runtimes.
- **Selection.** The stored selection is always `llmModelIdentifier`.

## Launch

`services/chat/chatLaunchService.ts` owns launch. It starts the run of a
`RunDraft`; what belongs to the page that asks comes with the call as
`DraftLaunchDeps`: where to go (`navigate`), the first message (`message`), where
the model is remembered (`rememberModel`), what happens to the sent draft
(`finishSent`) and whether the run is started on a builder page
(`builderStart`, with its title; `null` for New chat). New chat's are set in
`createChatDraftComposerTarget` (`composables/chat/chatDraftComposerTarget.ts`);
the builder pages' in `composables/builder/{agentBuilder,appBuilder}ComposerTarget.ts`. See [App Builder](./agent_builder.md#app-builder) for sends to existing runs.

Agent launch order: mark the draft `starting` → resolve the workspace →
`agentContextsStore.registerDraftRun(context)` (registers and selects without
shell navigation) → await send → route to `/chat?id=<selected id>` →
`finishSentDraft(draft)`. A successful first send promotes the temp id, so the
route carries the permanent id and the model is remembered as last-used. A
failed first send lands on `/chat?id=<temp>` with the message and error kept;
the message now belongs to that run, so the draft is finished as if sent. A
workspace failure before registration leaves the New chat and its row
untouched.

`finishSentDraft` removes the sent draft and its row. It opens a plain fresh
New chat only if that draft is still the open one; a draft the user opened
during the send stays open. While a draft is `starting`, `sentText` holds the
text being sent (the agent send clears the composer first), so its row keeps
that text until the draft is finished. A launch failure that keeps the draft
(`clearDraftStarting`) clears `sentText`, and the draft returns to its typed text.

Team launch (`launchTeamChat`): a team config with the draft's runtime, model,
model config, auto-approve and workspace for every member, plus each customized
member's own settings (`buildChatTeamLaunchConfig(definition, root,
teamAgentOverrides)`). The model catalog of every effective runtime is loaded
before the Team launch draft is created in `teamRunConfigStore`, focused on the
coordinator. The first message goes to the coordinator through
`sendMessageToFocusedMember`, with its `@` mentions and the chat draft as the
explicit attachment owner, then the app routes to `/workspace` and finishes
the sent draft. On failure the orphan team draft and selection are removed and
the New chat and its row stay intact.

`composables/useDraftRunPromotionRouteSync.ts` (used by `pages/chat.vue`)
replaces `/chat?id=temp-*` with the permanent id whenever the displayed context
is promoted, on every send path. The phone's route follows the same promotion
through the same composable (`composables/mobile/useMobileRouteRunSync.ts`
replaces its `row`).

## Run View (D-17)

After the first message a chat is a normal agent run. `/chat?id` renders the
product workspace frame, `WorkspaceAdaptiveLayout` in `WorkspaceToolShell`, the
same as the Team and Org views: a full-height right tabs column, the resize
handle, the strip and the drawer, and a 57px header line. The center pane is
`AgentWorkspaceView` → `AgentWorkspaceSurface`.

- **Header.** Avatar, the run title (the run summary: the first message, else
  the history summary, truncated to 42 characters via `useStandaloneRunTitle`),
  `AgentStatusDisplay`, ⚙ and ＋.
  - ＋ calls `useRunStart().copyAgentFromConfig(displayed config)`: New chat
    for the agent on screen (the run's own agent or a delegated child),
    prefilled with its workspace (temp when it has none), runtime, model, model
    config and approval. In a conversation started on either builder page ＋ opens
    `/agent-builder` or `/app-builder` instead.
- **Box.** The product `AgentUserInputForm`, with mic and send/stop inside the
  textarea. `AgentWorkspaceView` passes a `skillTagging` capability
  (`composables/agentInput/useSkillTagMenu.ts`): `/` opens `ChatSkillMenu`, and
  a chip row (`SkillTagChips`) edits `requestedSkillNames`. Team and Org boxes
  receive no capability and are unchanged.
- **⚙ run settings** (`RunConfigPanel` → `ExistingRunConfigEditor` →
  `ExistingRunSettings`): workspace and approval are fixed; the agent runtime, model,
  thinking and other model settings are locked while the run is live and
  editable when it is Offline (a Team's or Org's own agent runtime stays fixed); Save applies at the next resume. See
  [Settings](./settings.md#existing-run-configuration).
  - A `temp-*` context (a New chat whose first send failed) has no saved
    settings: ⚙ is hidden. It keeps its error and the composer retry.
- **Right panel.** `useRightPanel` keeps one visibility preference, open by
  default and shared with the Team and Org views. The contextual default tab
  is owned by `useRightSideTabs`: Activity for a standalone run, Team members
  for a collaboration scope. It is applied only when the scope differs from the
  last one it was applied for, and a strip click opens exactly the clicked tab.
  A tab the user picks while no run is shown yet (a run still opening, or an
  empty workspace) stays when the next run's scope arrives; a tab picked while
  a run is shown is an ordinary pick, so a run of another scope opened after it
  gets its default (autobyteus-685 REQ-H1).

The New chat footer (model, thinking, workspace, approval) exists only before
the first message (`chatDraftModelControls.ts`).

## A Start Refused By Old Skill Links

A start that an old workspace skill link refuses arrives as an error with the code
`OLD_SKILL_LINKS`: the send's answer for a single agent, an error event for a Team
or Org member. `ErrorSegment.vue` titles it "Old skill links are in the way" and
shows the node's text line by line (old location, new location, the skills).
`OldSkillLinksAction.vue` adds **Use new location** where the user can write to the
run (`activeContextStore.canContinueFailedTurn`: not in a read-only view, a
peer's run or an application's run), on the desktop and the phone. The button
calls `replaceOldSkillLinks(agentRunId)`; the card then says to send the message
again, or why nothing was replaced. See
[Old skill links](../../autobyteus-server-ts/docs/modules/skills.md#old-skill-links).

## `@` In A Live Run (Delegation)

In every sendable live-run composer (standalone Agent run, Team member, Org
member, and any task child), `@` at a word start opens the run variant of
`ChatTargetMenu` above the box ("Delegate to an agent or team"; zh-CN
"委派给智能体或团队"). New chat `@` works the
same way, with draft candidates (see New Chat Draft); there is no "Chat with"
target mode.

- **Options** come only from the server: `collaboratorMentionCandidates`
  (`services/collaborators/collaboratorCandidatesService.ts`), refreshed each
  time the menu opens. Shared
  Agents (the Daily Assistant too, except in its own run; never the Model
  Router), then shared Agent Teams, including
  ones already in the run (configured members); only the run's own
  definition is left out, and Agent Orgs are never offered. In a standalone Agent
  run the options depend on the focused agent. The host's composer never offers
  the host. A task child's composer (a member of a delegated Team or Agent copy)
  offers the host, the run's own agent, plus the host's own options. Candidates
  are cached per focused agent. The footer reads
  "{agent} gets your message and delegates the work", naming the focused agent.
  For a mention already in the run, the note marks it "already in this run" and
  tells the agent it can message that instance with `send_message_to` or delegate
  a separate copy. A mention of the host from a child is marked "the run's own
  agent", and the note tells the child to use `send_message_to` with the host's
  address (no `delegate_task` alternative). The message reaches the existing host
  run.
- **Scope.** `useComposerTarget` sets `mentionScope` from the active target
  (`composables/agentInput/runMentionScope.ts`); launch drafts and read-only
  views have none and show no menu. Agent-root scopes carry `focusedAgentRunId`:
  the host's `runId`, or the task child target's `agentRunId`.
- **Discovery.** A mention-capable empty run editor uses the native placeholder
  "Ask anything · @ for an agent or team" (zh-CN: "随便问 · @ 选择智能体或团队")
  inside the message box below Context Files. It disappears when typing and is
  never draft content. It takes priority over custom/skill run placeholders;
  without mention capability the existing placeholder chain stays unchanged.
  Removing the slash cue does not remove actual `/` skills or skill chips.
- **Choosing** (`useComposerMentionMenu`, shared by New chat and run
  composers; the caller supplies candidates through `useMentionCandidates`) writes `@Name ` into the text and records
  the chosen kind/definition id/name in `AgentContext.requestedMentions`, with
  the caret after the trailing space. There is one quiet highlighted inline
  `@Name`, no separate top mention row or remove button. ↑/↓, Enter/Tab and
  Escape work as in New chat; Enter with no match is swallowed. The textarea
  exposes combobox semantics while a menu is open.
- **Native editing.** Deleting `@` leaves plain `Name` and deactivates the
  mention; deleting the whole token removes the name; editing its name
  deactivates it. Undo/restoring the exact previously chosen token reactivates
  that selected definition. Arbitrary typed names do not create selected
  identities. `mentionsPresentInText` filters active identities for both
  highlighting and send; native edits do not prune retained choices or erase
  unrelated text/attachments.
- **Renderer ownership.** `ComposerMentionMirror.vue`, used by both
  `AgentUserInputTextArea.vue` and New chat's `ChatMessageInput.vue`, is a
  decorative, `aria-hidden`, noninteractive background mirror using `splitMentionText` and
  escaped Vue interpolation. The native textarea remains the only editor and
  accessibility surface, retaining caret, selection, paste, IME and undo.
  Shared typography/padding plus client dimensions (excluding scrollbars),
  scroll offsets and a scoped `ResizeObserver` keep wrapped highlights aligned;
  observer/window listeners clean up on unmount. Context changes derive the
  decoration from that context's own draft and choices. Forced colors uses a
  system-color outline with transparent decorative glyphs over readable native
  text. The former `MentionChipRow` and chip-only removal helpers are deleted;
  no rich-text model, persisted spans or migration replaces them.
- **Sending.** The Agent, Team, Org and Agent-collaboration stores send
  `mentions` (`{kind, definition_id}[]`) with SEND_MESSAGE. The server adds
  **nothing** to the run on send: it resolves each mention's address and appends
  a `[Mentioned agents]` note to the stored message (one line per mention, decided
  for the focused agent: delegate a task to it, talk with it, or "in your team" /
  "that is you"). Messages saved with the earlier `[Mentioned collaborators]`
  note still display the same. When the agent delegates, a
  delegated (task) row appears; it disappears once the agent marks that
  delegation's Task DONE (or CANCELLED) with `update_task` (for example when the user
  asks it to), live and after reopen. It returns (live, as the run tree's next
  change) when the agent sets that Task back to TODO or IN_PROGRESS and then messages
  the copy's run ID, which reactivates it. Notes saved by earlier releases still
  parse; `UserMessage` strips it and shows each `@Name` as an inline
  chip, and run summaries drop it (`utils/collaborators/collaboratorMentionText.ts`).
  **Only a send with mentions is held** (AR-007,
  `services/runSubmission/localUserSubmission.ts`): the composer keeps the draft
  and no local message is shown until the root accepts the send
  (`acceptLocalSubmission`; the standalone store waits for the SEND_MESSAGE ack,
  `AgentStreamingService.sendMessageAwaitingAdmission`). A Team send settles on
  its identity (`agent_run_id`, `message_id`, `dedupe_key`), never on content
  (CR-003). Sends without mentions keep their immediate local echo.
- **Failure notice.** A send rejected with `COLLABORATOR_ADD_FAILED` (every
  transport maps it to `CollaboratorAddRejection`,
  `services/collaborators/collaboratorAddFailures.ts`) posts nothing: the draft
  text, selected definitions and attachments stay, and
  `CollaboratorAddFailureNotice` (above the box) shows
  "Couldn't mention <name>" with the reason from
  `AgentContext.collaboratorAddFailure`. It can be dismissed and is replaced by
  the next send. Success has no notice. The notice now only appears for a
  definition that is not eligible in the run; whether the agent can run it is
  checked when it delegates, and the agent gets the reason.
- **Delegated-run rows.** An agent reaches a listed catalog Agent or Team only with
  `delegate_task` (server: `list_available_agents`, see the server
  `agent_communication.md`); `send_message_to` never creates a run. Every such copy is a run
  of its own, a row of the run's tree (Offline until its first message) with its launch and
  origin as its run has them (the row's `launch`). Runs that earlier releases recorded as
  collaborators were converted at startup into ordinary delegated runs, so the web has no
  separate collaborator rows, `collaborator_added` event or collaborator list. A new copy arrives
  as the tree's next change ([Run trees](./agent_execution_architecture.md#run-trees-autobyteus-461);
  it replaced `task_execution_started` / `TASK_EXECUTION_STARTED`).
- **Launches in the conversation.** On desktop and phone, a successful new
  `delegate_task` shows each agent's runtime, model and source below the call.
  “Chosen by” names the agent that chose it. Expand **Team launches** to inspect
  a group of more than three; smaller groups start open. The list and any usage
  notes come from the tool result, including after reopening. Assigning work to
  an existing run creates no launch, and older calls without a list stay that way.
- **Delegated-run Artifacts.**
  - A delegated run's recorded Agent Artifacts load when that run is opened as its
    own run, together with its projection, by its own subject (`getRunFileChanges`
    for an agent run, `getTeamMemberFileChanges` for a delegated team's member; a
    peer's run on its node). The rows themselves never fetch any run's artifacts.
  - They are committed with its Activity and conversation in one step, as for any
    run when it opens.
  - Newer live `FILE_CHANGE` rows are kept.
  - An artifact fetch failure fails that run's load, as a projection failure does.
    The failure is logged with the run's identity, and opening the run again
    retries.
- **Names (F-03).** Rows, the Team/Org tab and "From <Sender>:" use one formatter,
  `utils/collaboration/memberDisplayName.ts` (`product prototyper`, and
  `Product Prototyper` in sentences). In a standalone run's Messages tab the run's own
  agent reads in the title-case form (`Research Assistant`, as in "From Research
  Assistant:", VIS-013); delegated runs keep the row form.
- **Messages (autobyteus-565).** Every standalone run that has a collaboration view (every run but an
  application-owned one) offers Messages: the desktop's right-panel tab "Messages" (Activity stays the tab it opens
  on) and the phone's ⋮ menu. It lists every message the run's own agent sent or received, whatever the other side:
  its task agents and teams (open or closed Task), other runs on this node, and runs on other nodes, newest first, 50
  at a time with "Load more" at the end of a longer list. Live messages appear without a reload. An agent of another
  run is named by its address (`project task manager`), an agent on another node also carries a chip with this node's
  name for that node (`RemoteNodeChip`); an older message whose other agent is unknown shows its run ID. A run it
  delegated, selected under it, shows that run's own Messages.
- **Agent-to-agent messages (RD-004).** A `send_message_to` delivery shows its
  sender with `InterAgentMessageSegment` ("From <Sender>:") inside the receiving
  agent's message block, live (the receiving run's own `INTER_AGENT_MESSAGE` row in
  its turn, autobyteus-688 C-3; a member's on its own stream, C-6), after reopen and on
  earlier pages (the same `INTER_AGENT_MESSAGE` history frame, C-1, C-4). Older stored
  deliveries without a recorded sender stay user-style. The node separates the delivery
  header from the body and reads the sender run ID from it (`interAgentMessageRowPayload`,
  `parseTeammateMessage`), for the current header (`from the agent with [sender address
  "<address>" and ]sender run id "<id>"`) and the released earlier one (`sender name`,
  optional `sender address`, `sender id`), so stored history keeps rendering. The
  "From <Sender>:" label never comes from the header text: it comes from the sender's run ID
  (the app's lookup by run ID, else a readable form of the run ID).
- **Tool cards on earlier pages** are the live cards (autobyteus-688 C-4): a page is the stored turns' history frames,
  folded by the same handlers, so a card shows the same one-line summary (`getToolDisplaySummary`,
  `TOOL_SUMMARY_ARGUMENT_KEYS`) and status, where a call the user stopped reads "Stopped" with a stop icon, as it does
  live and in the Activity panel (autobyteus-609).
- **Standalone runs** gain children: rows under the run row
  (`AgentRunTaskRows`), a child's own conversation (titled by its name, with the
  ⚙ and ＋ header controls and the mention-aware input described above), the run row
  returning to the run's own agent, and a "Team" tab once the run has
  children. `stores/agentRunCollaborationStore.ts`
  reads a stopped run's stored view with `agentRunCollaboration` (never restoring
  it) and attaches `/ws/agent-collaboration/:runId` only while the host runs or
  when the user sends to a child.

## Attaching Files: Limits, Progress, Cancel

The message composer (`ContextFilePathInputArea.vue`, on desktop and the phone) attaches files by the
`+` button, drop or paste.

- **Size.** A context file has no size limit (autobyteus-673): the composer sends any file it accepts, reading
  no limits first. The node's free disk is the bound: a full disk refuses the file and leaves nothing on the
  node. With no limit, an upload shares the node's disk with the node's own data.
- **Progress and cancel.** An uploading item shows `NN%` and a cancel control (accessible name
  "Cancel upload of <name>"). Cancel stops the transfer, removes the item without an error message, and
  the node removes the partial file. Send stays blocked while any upload runs.
- **Messages.** Failures appear in the same place as before, one localized line per reason, naming the files:
  a full disk on the node ("the node has no free disk space for this file"),
  interrupted connection, and a generic "couldn't attach" line. Any file type can be attached
  (autobyteus-101): logs, patches, archives; a file the app can't preview shows its icon and name. A failed removal names the file only. The
  server's own error text is never shown (it goes to the console).
- **Opening an uploaded file** (`contextAttachmentPresentation.openAttachment`, autobyteus-101). A file the viewer
  can show (`utils/fileExplorer/fileTypePolicy.ts`: image, PDF, text such as `.log`, `.patch` or `.diff`, audio,
  video, spreadsheet) opens in the in-app file viewer, read-only, on the desktop and in a browser; its text is read
  with the window's credential. Any other file (`.zip`, `.tar.gz`, `.exe`, a name without a type) is never previewed:
  it downloads under its name (`utils/contextFiles/contextFileDownload.ts`; on the desktop, the system's save
  dialog). The phone page opens its own file viewer; a file it can't show says so, with **Download** in a phone
  browser (in the phone apps, Download is for PDFs and images only).
- **Large files and the agent.** The agent receives the absolute path to the full file in `Reference files:`.
  The native runtime does not send a local media file larger than 25 MB inline to the model.

## Tests

- `stores/__tests__/composer/chatDraftStore.spec.ts`
- `components/chat/__tests__/composer/RunDraftComposer.spec.ts`
- Package hint: `components/chat/__tests__/composer/ChatNewSurface.spec.ts`,
  `stores/__tests__/agent-packages/agentPackagesStore.spec.ts`,
  `utils/agentPackages/__tests__/autobyteusAgentPackage.spec.ts`
- Browser: `pnpm -C autobyteus-web test:e2e:chat-composer-menus-open-upward --cases U07`
  checks Settings prefill, draft preservation, changes from another client and
  placement with and without the hint. It imports a local fixture by default;
  set `RUN_CHAT_PACKAGE_GITHUB=1` to import the public repository instead.
- `services/chat/__tests__/chatLaunchService.spec.ts`
- `composables/runSettings/__tests__/useRunStart.spec.ts`, `useRunStopAction.spec.ts`;
  `utils/runSettings/__tests__/launchReadiness.spec.ts`, `modelOptions.spec.ts`,
  `runMemberTree.spec.ts`, `startModelDefaults.spec.ts`;
  `components/run-settings/__tests__/OrgLaunchPage.spec.ts`, `RunMembersLine.spec.ts`
- Browser probe: `pnpm test:e2e:run-settings-live`
  (`tests/e2e/run-settings/run-settings-live-probe.mjs`): Agent/Team/Org Run and **+**,
  member overrides, Fast mode, first-send `@`, saved-run stop/Cancel/Save with
  server readback, start-surface tools and control geometry. It runs in an owned
  temp data root and needs Chrome, logged-in `claude` and `codex` CLIs and a
  prior `pnpm -C autobyteus-server-ts build`.
- `composables/__tests__/composer/useDraftRunPromotionRouteSync.spec.ts`
- `components/chat/__tests__/composer/ChatComposer.spec.ts`, `chatComposerMenus.spec.ts`
- `components/chat/__tests__/run-settings/ChatThinkingControl.spec.ts`, `chatThinkingMenu.spec.ts`,
  `ChatWorkspaceMenu.spec.ts`; `utils/__tests__/run-settings/llmThinkingConfigAdapter.spec.ts`
- Browser probe: `pnpm test:e2e:chat-composer-polish` (`tests/e2e/composer/chat-composer-polish-probe.mjs`)
- `composables/popover/__tests__/useAnchoredPopover.spec.ts`;
  `components/chat/__tests__/composer/ChatMessageInput.spec.ts`, `ChatModelMenu.spec.ts`
- Browser probe: `pnpm test:e2e:chat-composer-menus-open-upward`
  (`tests/e2e/composer/chat-composer-menus-open-upward-probe.mjs`). It needs Chrome, a
  logged-in `claude` CLI and a prior `pnpm -C autobyteus-server-ts build`.
- `composables/chat/__tests__/run-settings/useChatModelCatalog.spec.ts`,
  `useChatModelCatalog.refresh.spec.ts`; model-list refresh:
  `components/common/__tests__/ModelListRefreshControl.spec.ts`,
  `components/chat/__tests__/run-settings/ChatModelMenu.refresh.spec.ts`,
  `components/mobile/newRun/__tests__/MobileRuntimeModelRows.refresh.spec.ts`,
  `composables/__tests__/run-settings/useLockedModelOptionsRefresh.spec.ts`,
  `services/runConfigEditing/__tests__/existingRunModelOptionsState.spec.ts`,
  `stores/__tests__/run-settings/existingRunModelOptionsActions.spec.ts`,
  `stores/__tests__/collaboration/delegatedLaunchDraftStore.spec.ts`
- Browser probe: `node tests/e2e/llm-providers/model-list-journeys-probe.mjs --output-dir <fresh dir>`
  (the Claude CLI changes while the app runs: new-run picker, a stopped Team
  member's settings, the saved run's locked menu, discovered-provider refresh, a
  failing CLI at refresh and at first open). `--cli scripted` (default) needs no
  credentials; `--cli real` needs the test vault, two Claude Code versions and a
  prior `pnpm -C autobyteus-server-ts build`.
- `components/workspace/agent/__tests__/workspaces/AgentWorkspaceView.spec.ts`
- `components/agentInput/__tests__/AgentUserInputForm.skillTagging.spec.ts`
- `components/workspace/config/__tests__/RunConfigPanel.spec.ts`,
  `ExistingRunConfigEditor.workspace.spec.ts`
- `composables/__tests__/web-shell/useRightSideTabs.contextualDefault.spec.ts`
- `pages/__tests__/web-shell/chat.spec.ts`, `pages/__tests__/workspaces/workspace-chat-redirect.spec.ts`
- `components/agentInput/__tests__/AgentUserInputTextArea.runMentions.spec.ts`,
  `utils/collaborators/__tests__/collaboratorMentionText.spec.ts`,
  `services/collaborators/__tests__/*.spec.ts`,
  `services/agentCollaboration/__tests__/agentRunCollaborationContext.spec.ts`,
  `stores/__tests__/collaboration/agentRunCollaborationStore.spec.ts`,
  `services/runSubmission/__tests__/localUserSubmission.spec.ts`,
  `components/agentInput/__tests__/CollaboratorAddFailureNotice.spec.ts`,
  `utils/collaboration/__tests__/memberDisplayName.spec.ts`
- Browser probe: `pnpm test:e2e:cross-scope-agent-mentions`
  (`tests/e2e/collaboration/cross-scope-agent-mentions-live-probe.mjs`): `@` in standalone,
  Team and Org runs, briefing with `send_message_to`, "From <Sender>:" live and
  on replay, the add-failure notice and the Agent-root lifecycle. It runs in an
  owned temp data root on a real runtime. It needs Chrome, a logged-in runtime
  CLI and a prior `pnpm -C autobyteus-server-ts build`; case F01 needs LM Studio.
- Browser probe: `pnpm test:e2e:composer-mention-discoverability`
  (`tests/e2e/composer/composer-mention-discoverability-probe.mjs`): native selection,
  editing/undo/paste, keyboard menus, completed upload-client retention,
  rejection/acceptance, context switching, wrapping/scroll/resize, English/zh-CN
  and forced colors. It needs installed dependencies, Nuxt preparation, built
  workspace contract outputs and Chrome/Chromium. It starts owned Nuxt/HTTP
  fixtures on free ports and removes its temporary page/closes its processes.
  Candidate/upload endpoints and the owning run-store transport outcome are
  doubles; production editor, upload client and local submission are real.
  This is renderer evidence, not live-provider/full-desktop or real OS IME proof.
