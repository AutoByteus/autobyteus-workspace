# Agent Orgs - Frontend

## Scope

The `/agent-orgs` experience authors and runs coordinator-free organizations
made from direct Agents and reusable flat Teams. Configured composition is fixed
depth: Org -> Team -> Agent, with optional direct Org Agents. Teams remain
independently launchable and keep their own coordinator and Team-local handoffs.

## Catalog, Detail, And Authoring

`AgentOrgExperience.vue` provides list, detail, create, and edit views.

- Catalog cards render through `AgentOrgCatalogCard.vue`. Each card shows
  `DefinitionLoadIssueBadge.vue` for `org.loadIssues`. The list covers the
  Org and every nested definition it owns: Org-owned Agents, Org-owned Teams
  and their Team-local Agents, because none of these has a card of its own.
  The badge text is "Using last working version" when every entry still has a
  working version and "Some members couldn't be loaded" when any entry has
  none. Expanding it lists each entry's name or folder, file and reason. An Org
  whose nested definition breaks stays usable on the last working version.
- The list shows `DefinitionProblemsNotice.vue` for `AGENT_ORG` ("N org
  definition(s) are not available", with reasons and "Depends on: …"). This
  includes an Org whose ID exists in more than one package.
- The Orgs list refreshes live from `/ws/agent-package-definitions` (the
  `agent_orgs` list, which agent and Team changes also name). **Reload** runs the
  `reloadAgentPackageDefinitions` mutation (a full server reload of every agent
  package) before re-reading the list. See
  [Agent Management](./agent_management.md#live-agent-package-definition-refresh).

- Catalog member chips use the readable Org-local `memberName` role (or localized
  type fallback) as their only label source. They do not read referenced Agent or
  Team definitions, and Reload updates a role label only when the refreshed Org
  membership changes.
- Member selection has separate Agent and Team tabs.
- A referenced Team remains a reference to the admitted Team definition; the Org
  editor does not copy or mutate it.
- Detail uses the same Org-local roles for direct Agents and mounted Teams. When
  mounted Team topology is present, one admitted Org endpoint-catalog read supplies
  Team-local coordinator and nested endpoint roles. Loading or failure of that
  secondary topology never changes a direct member label or exposes a definition ID.
- Org-owned handoffs use explicit **From**, **To**, and ordered **When**
  conditions.
- Handoff sources are exact Agents. Destinations may be an Agent or a mounted
  Team; a Team destination resolves through its direct coordinator.
- Handoff cards, selected previews, and endpoint options show complete readable
  role/Team labels without exposing rooted canonical addresses. Duplicate labels
  receive the shortest distinguishing non-rooted placement suffix. Exact
  canonical addresses remain the native option values and persisted routing
  identities. Long labels wrap and narrow direction cards stack; unavailable
  endpoints remain readable, while malformed addresses use the localized generic
  endpoint label.
- Save is atomic and retains a failed draft for correction. Orgs from a
  registered agent package are saved into their package folder, like that
  package's Agents and Teams.
- Mutation members contain only `memberName`, `ref`, `refType`, and `refScope`;
  Apollo response metadata such as `__typename` is not echoed into input.
  An omitted optional update remains omitted rather than resetting stored intent.

### Mutation Response And Catalog Cache Contract

Create and update share `AgentOrgDefinitionFields`. It selects the catalog's
`loadIssues` entries with `kind`, `definitionId`, `name`, `code`, `reason`,
`definitionPath`, `packageRoot`, and `usingLastGood`. The existing store can
therefore publish complete mutation responses into the full catalog cache;
an older normalized row is not a substitute for a complete update response.
Healthy saves return the server's explicit empty list. Diagnostic values are
preserved rather than replaced with synthetic defaults or hidden, without
changing warning generation, expected revisions, input omission, members,
handoffs, save navigation, or cache ownership.

Canonical `org-config.json` and `team-config.json` output has no `schemaVersion`.
Org input validation remains strict. Referenced Team inputs use the supported-field
reader described in [Agent Teams](./agent_teams.md); unused metadata and absent
launch defaults do not bypass required fields or scoped Agent admission.

Startup no longer converts, relocates or cleans authored Team/Org definitions,
including server-owned definition files. Maintainers own any needed conversion;
invalid nested Teams remain unavailable and no Org definition is synthesized.
Ordinary explicit authoring saves and transaction recovery are separate. Stored
Org continuation uses persisted enclosing scope, while individual Agent restore
still requires its appropriate Agent definition.

AgentOrg has no coordinator field, initial recipient, or implicit first member.

`avatarUrl` remains optional presentation metadata: omission and null in stored
packages mean no avatar and do not affect admission or exact owned-member
discovery. Org catalog/detail shows the supplied image, falling back to initials
when absent or broken. Sidebar Org definition headers instead fall back to the
Org building glyph; Team headers use the Team group glyph. Agent and Team
catalog cards/details keep their existing image-or-initials behavior. Inspection
requires no package rewrite or runtime activation.

### Org Avatar Editing And Package Deletion

Create/Edit supports image upload, preview and Remove through the existing upload
service. Save waits while upload is pending; failed upload/save retains the draft
for correction or retry. Cancel does not save the avatar reference, and a late
upload from a retired editor cannot update another Org. An unchanged edit omits
`avatarUrl`; the editor holds only the user's own picture (`userAvatarUrl`), and
an explicit removal sends `null`, which clears it (autobyteus-669; see
[Avatars](./agent_management.md#avatars)). An Org with no picture of the user's
previews its package's picture, captioned, with no Remove. Removing a reference does not
delete the uploaded media file. Existing members, handoffs and hidden metadata
retain their normal save semantics.

For an Org from an agent package, the avatar and the default runtime/model are
[personal settings](./agent_management.md#personal-settings).
`AgentOrgPersonalSettings.vue`, under the avatar editor in Edit, shows the note,
the avatar's "Personal" mark with "Reset to the package's setting", and — since
the editor has no runtime/model field — a personal runtime/model (captured from
an edit of the package's `org-config.json` at a GitHub update) with its reset.

Detail **Delete** captures the selected Org identity and asks for named,
irreversible confirmation. It removes that definition package, including
physically owned Agent/Team definitions inside it—not shared referenced
definitions, runtime/history records, attachments or media. It does not Stop a
runtime or recursively delete referenced packages. Source writability and server
transaction guards remain authoritative. Cancel leaves the package unchanged;
pending confirmation prevents duplicate submission, and an error/false result
retains the item with a retryable error. Only confirmed success removes catalog
and cache membership and returns to the catalog. Deleting required definitions
does not guarantee that affected history can subsequently launch or restore.


### Exact Owned References

Authored Org-local references use `org_local`; GraphQL/internal ownership tags
keep their separate existing vocabulary. Cold Org Edit, enclosing Org launch,
and Org-return Team detail resolve exact owned Team and Agent references
independently of shared-catalog eligibility.
Saving waits for complete, identity-correlated references and preserves ordered
handoffs, member values, optional-field omission and expected revision. Exact
owned reads stay fresh without inserting owned Agents into the shared catalog.
Org → Team → Agent detail and Back retain the explicit Org-return context;
ordinary standalone routes remain unscoped.

## Org Launch Page

An Agent Org has no coordinator or initial recipient, so it is never a chat
target: it is never chatted with, never receives a first message, and New chat
never starts one. Orgs start only from the **Org launch page**:

- **Run** on an Agent Org (list or detail);
- **+** on a running or stored Org run (prefilled from that run);
- choosing an Org in the heading switcher of New chat or of another Org's page.

The page keeps the existing route
`/workspace?rootSubjectKind=agent_org&definitionId=<id>&mode=configuration[&sourceOrgRunId=<orgRunId>]`.
`pages/workspace.vue` renders `components/run-settings/OrgLaunchPage.vue` for
it inside `WorkspaceToolShell start-surface` (not inside
`WorkspaceAdaptiveLayout`). Every start goes through
`composables/runSettings/useRunStart.ts` (`runOrg`, `copyOrgRun`,
`switchTarget`), which starts the draft and pushes the route; a reload calls
`agentOrgLaunchDraftStore.ensureForRoute` and starts a matching draft.

The page has:

- the Org name as the heading switcher (`RunTargetSwitcher`, the same one New
  chat uses);
- one settings card with the chat controls (Workspace, Model, Thinking, any
  other model settings such as Codex **Fast mode**, Tool approval) and a round
  play-icon **Run** button in its lower-right corner; there is no message box;
- a status line under the card (preparing, launching
  "Starting {Org} on {runtime}…", the amber blocking reason, or the red failure);
- the members line and the Member settings drawer (below);
- the "Show tools" icon (see [Chat](./chat.md#start-surfaces)).

States: an unknown Org or one whose references cannot be read shows "This Agent
Org isn't available. Choose another Agent Org." with **Back to Agent Orgs**. A
failed launch keeps the page and its values and shows "Couldn't start this Agent
Org. Try again."; the server's validation message goes to the console. No raw
member address appears in user-facing copy.

### Draft And Launch Owners

`stores/agentOrgLaunchDraftStore.ts` (formerly `agentOrgRunConfigStore`) owns
the Org launch draft:

- phases `preparing` (load the Org's exact references and, for **+**, read the
  source run) → `ready` ⇄ edits → `launching` → cleared after navigation, or
  back to `ready` with an error. Each start gets a new key, so late results of
  an older start are dropped;
- the Org card's settings: a `RunWorkspaceChoice`, runtime, model, model config
  and tool approval;
- sparse overrides: `teamOverrides` (a placed team's model/thinking/approval),
  `teamWorkspaces` (a placed team's workspace, kept only where it differs from
  the Org's) and `agentOverrides` (direct agents and placed-team members);
- the member tree projection (`utils/runSettings/runMemberTree.ts`) and
  readiness.

`services/agentOrgExecution/agentOrgLaunchService.ts` owns the launch side
effects and holds no state: it resolves or creates the root and placed-team
workspaces (each folder once), serializes the placements
(`toAgentOrgPlacementLaunchConfiguration`), calls `agentOrgRunStore.launch()`
with no focused recipient, refreshes the new history row and records the model
as the last chat model. The page never calls it or `agentOrgRunStore` directly;
Run calls `agentOrgLaunchDraftStore.launch(navigate)`, which then opens the
launched Org run view (`mode=active`).

Effective values resolve as:

```text
direct Agent: Agent override -> Org root
Team Agent:   Agent override -> Team override -> Org root
```

Referenced Agent/Team definition defaults never change Org choices silently.
On a fresh **Run** they seed visible, editable member rows instead (below).

Initial settings follow one rule for every start page:

- **Run:** the Org's default launch config; if it has no usable model, the last
  model used in chat, then the default runtime's first model. Workspace is the
  temp workspace. Tool approval defaults to **Auto-approve**, as for Agents and
  Teams (the Antigravity lock still applies). Each placed team is then seeded
  from its Team default, and each agent (direct or inside a placed team) from
  its agent default, when that default is usable (`orgMemberSeedTargets` and
  `seedMemberLaunchDefaults` in `utils/runSettings/memberLaunchDefaults.ts`). The
  effective order is agent default → its placed team → Org → the root seed. A
  seeded row is customized and pinned like a Team member row; an unusable
  default leaves the row following its parent, with a note. See
  [Member Launch Defaults](./agent_teams.md#member-launch-defaults).
- **+:** the source run's settings and member overrides. A placed team keeps its
  workspace only where it differs from the Org's. If the run cannot be read or
  copied, the Org defaults are used. A copied start is not seeded.
- **Heading switcher:** the carried workspace, approval and model config; member
  overrides reset. Then the placed teams and agents are seeded and pinned exactly
  as on **Run** (`agentOrgLaunchDraftStore.prepare`: a carried model on a start
  that is not copied runs `seedMembers`). Switching from this page to a Team seeds
  that Team's members the same way (see
  [Member Launch Defaults](./agent_teams.md#member-launch-defaults)).

Copied and carried settings are kept as they are; their runtimes' availability
and model catalogs (the Org card's and every override's) load before Run is
offered.

### Member Settings

The members line under the card reads "All {N} members use these settings ·
Customize members", or "● Not all members use these settings · Edit · Reset".
It opens the right-side **Member settings** drawer (`RunMemberSettingsDrawer`,
`role="dialog"`), shared with Team New chat. The drawer is resizable between 400
and 960 px (the page keeps at least 360 px), remembers its width in
`autobyteus.chat.memberPanelWidth`, and is full width below `sm`.

The drawer lists placed teams, their members and direct agents. A row can
override **model + runtime, thinking, other model settings and tool approval**;
a placed team can also override its **workspace**. Only fields that differ from
the parent are stored, so a field set back to the parent's value follows the
parent again. Each row shows the model, runtime, Thinking level (when on),
other active model settings and tool approval. A placed team shows its
workspace first. Expand it to see each member’s settings. Use Reset on a
field or row with its own settings, or **Reset all** to return every member
to the shared settings.

Desktop and phone rows use `useRunSettingsPresentation.settingSummary`
even when collapsed. For example, if the team uses Medium and a member uses
High, the member’s row shows **Thinking: High**. The server uses the Codex
display name (or model ID) without appending the default effort. The Thinking
control reads that default from the model schema when no level is selected.

### Readiness

Run is disabled until the draft is ready. One readiness rule,
`utils/runSettings/launchReadiness.ts` (`resolveScopesReadiness`), serves both
start surfaces (New chat and this page). It walks the effective scopes (the Org
card and every member of the projected tree) and reports the first blocking
reason, in this order:

1. the Org is unavailable, or its topology cannot be launched (the topology
   diagnostic is logged to the console once);
2. a scope's runtime is disabled ("{Runtime} is unavailable. Choose another
   runtime.");
3. a scope has no model ("Choose a model to start.").

While runtime availability is still unknown, nothing is blocked on it. The
reason shows in amber under the card and as the Run tooltip/label.

Runtime kinds are inventoried separately from per-kind capability verification.
Verified Codex can be selected while another runtime is still being discovered.
The model menu shows each runtime's catalog loading or failure state with a
**Retry**. See
[Independent Runtime Readiness](../../autobyteus-server-ts/docs/modules/agent_execution.md#independent-runtime-readiness).

### Authoritative New-Row Publication

After Run returns the new Org ID, history reads that exact Org row. Later
context, execution-tree and accepted external-message updates refresh the
affected row through the same scoped query. Freshness guards keep older scoped
or full responses from replacing newer accepted state; unrelated mixed history
and normal selection/expansion remain intact. Navigation compares displayed
fields and Org row references instead of whole-subtree JSON equality.

Full loading/resynchronization and backend structural admission remain. Launch
still opens a recipient-free workspace and does not submit inference. Faster
configuration/publication is not a provider inference-speed, model-quality or
absolute latency guarantee, and does not require a persisted-data migration.

Server launch validation remains authoritative after the UI readiness check.

## Launch And Focus

`agentOrgRunStore` creates one full Org run and hydrates its AgentOrg V1
execution tree. Launch intentionally has no focused recipient. The workspace
asks the user to choose an exact Agent or Team before using the composer.

The full configured scope is available, but unused direct and mounted-Team Agents
remain genuinely unstarted, provider-unbound and Offline. Only supported work
starts the required execution. Root availability and Agent activity are different
facts; choosing a recipient does not itself start that Agent. Restore also makes
the full scope available without preparing configured workers. After a server
restart, sending to one retained Agent continues that conversation while
unrelated direct and mounted-Team Agents stay Offline. Existing history and
provider bindings are retained, not reset; later legitimate human or peer work
can activate another member. Delegated children start shut down after a
restart and wake on the next same-root message.

- Selecting a direct Agent focuses that exact Agent.
- Selecting a Team focuses its direct coordinator.
- Missing or stale focus fails closed; there is no first-member fallback.
- Desktop and narrow layouts preserve exact Team/Agent focus and avoid horizontal
  overflow.

## Workspace, Streaming, And Commands

`agentOrgContextsStore` owns hydrated contexts.
`agentOrgStreamingService` owns the root WebSocket and applies strict shared
collaboration frames. Each command carries the exact root and member execution
identity.

Opened Org roots and their exact member contexts are retained for the current
application session. Switching to another Org, Agent, Team, configuration view,
or other supported workspace surface—and unmounting the Org view while doing
so—does not release the root. Returning to the exact member therefore restores
its independent unsent composer text and selected context files, including a
delayed upload captured before navigation. Successful send keeps its existing
clear/finalize behavior; rejected send keeps its existing untouched-draft
recovery and newer-edit precedence; Stop also retains the draft. Only successful
archive/delete cleanup (or session teardown) releases this local state.
Unsent drafts are not persisted across reload/restart, and the existing draft-file
TTL is unchanged.

Supported commands are message, interrupt, tool approval, and tool denial.
Context attachments use exact Org-root plus AgentRun-owned URLs. Message
references keep their separate AgentOrg-rooted reference route; the Org task
reference route is removed.
Unknown roots, stale AgentRun IDs, wrong member addresses, and cross-root
targets are rejected rather than guessed.

If a valid current stream fails strict admission, the workspace retires that
exact connection generation and recovers automatically. Recovery preserves the
exact selected Team or Agent, verifies the replacement snapshot against durable
checkpoints, and prevents the stale socket from regaining ownership. There is
no manual **Reconnect** action. The client keeps trying, at most 30 s apart,
while the page is visible. It pauses while the page is hidden and tries again at
once when the page is shown. After five failed attempts in a row it leaves the
stream non-ready and shows exactly one localized notice, and it keeps trying
(see [Live Run Stream Reconnection](./agent_execution_architecture.md#live-run-stream-reconnection)). A network
or inspection failure does not prove that the Org is inactive: retain last-known
activity until exact-root observation establishes its current state.

A mounted Team uses the same Team workspace panel and communication
presentation as a standalone Team. A delegated child's monitor continues to
update without requiring focus-away/refocus.

Every selected Org Agent has a **Messages** facet in the shared collaboration
surface; there is no Tasks facet. This includes configured direct and mounted
Agents, delegated task Agents, and Agents inside delegated task Teams; a direct
Agent does not need a synthetic Team context. `AgentOrgExecutionViewIndex`
correlates the exact AgentRun, physical host, delegation binding (with its
nullable `delegatorAgentRunId`), and captured source.
Logical addresses alone do not identify a task instance: repeated delegations
to the same address remain separate executions.

**Messages** projects only committed ordinary root messages in which the exact
selected AgentRun is sender or receiver. All admitted configured/task endpoint
pairs share truthful sent/received direction, counterpart identity, content,
time, and message-owned references. The receiver's center monitor receives one
inbound member input from the same committed message before its reserved input
is released. Live updates, history, and Restore retain the same root-owned
identity; there is no second Team ledger or configured-only presentation gate.
References stay on the AgentOrg-rooted message route.

Delegated children appear in the Workspaces Org rows under their plain name;
there is no visible `Task:` label and no visible "Started by" line. The starter
("Started by <delegator>") of direct task-Agent and task-Team rows is kept in
the aria-label. Children without a recorded delegator (created before the
resource lifecycle) have no starter, and task-Team members have none. Shut-down children use
the standard `offline` status. Participant links open the exact AgentRun,
never the configured source at the same address.

A delegated task-Team row (including a task Team delegated inside another task Team) that has
members or nested task executions shows the same chevron as a mounted Team row
and starts expanded. Activating the row by pointer or Enter/Space toggles its
descendants and inspects its coordinator, as the mounted Team row does. The row
exposes `aria-expanded` only while it has children. Collapse state is keyed by
the delegated execution (`rootRunId` + `teamRunId`), not by address. A
same-named mounted Team and every other delegation of the same Team keep
independent state. A manual collapse survives live tree updates. The state is
local UI state that resets on reload, and selecting a hidden member elsewhere
does not reopen a user-collapsed task Team.

Messages keeps compact readable counterpart/type/direction/time/content and
reference rows, without a permanent address or Task/ID badge. Exact counterpart
address, AgentRun and host/execution identities remain available in an
on-demand detail disclosure. Disclosure state resets on item, reference or scope
changes; readable labels never replace identity keys.

The delegation work packet (the only task-system input) appears in the
recipient event monitor, not as ordinary Messages. Fresh messages, statuses and
the Org tree's changes (a newly delegated run is the tree's next change,
`run_tree_changed`) update already-mounted views without refocus; snapshots are
the recovery path, not a substitute for normal live publication.

When a Task becomes DONE, the runs whose last open Task it was leave the Org's
tree, with the rows under them, as the tree's next change (with a short fade; at
once under reduced motion). The Org's tree is built on the server, so a listed Org
read before its context hydrates shows the same rows (see
[Run trees](agent_execution_architecture.md#run-trees-autobyteus-461); it replaced
`closed_task_executions` and its events). When the delegating agent reactivates a
closed run (it reopens the Task, then messages the run's ID), its row comes back
as the tree's next change; its still-closed helpers stay out. A selected run whose
row left hands selection to the Org agent that delegated it (CR-461-109). The Team
tab keeps messages with closed runs.

The left **Workspaces** hierarchy remains mounted across configuration, active,
focused, and stopped/history states. Within each Workspace it retains the
existing Agent and **Teams** groups and places **Orgs** (**组织** in zh-CN) as
the distinct sibling group immediately below **Teams**. This is history-heading
copy only; main-navigation **Agent Orgs**, domain/API names and category membership
are unchanged. Switching between an Org member and
a standalone Agent/Team makes the destination the sole URL, center, and current
row owner: standalone selection uses query-free `/workspace`, while an Org
selection uses its exact `rootSubjectKind=agent_org`, root-run, and mode query.
The transition retires the other selection family rather than keeping a stale
Org center or two highlighted rows.

Explicit user navigation owns one ephemeral selection intent in
`agentSelectionStore`. Selecting hydration/focus and its outer navigation,
loading and error completion may commit only while that intent is current.
Background task/member publication and temporary-ID promotion do not create a
new user intent: live data continues to update without becoming a selection
command or discarding the selected context's draft. Existing identity, activity
and request-generation checks still apply. Current real publication and explicit
leave/return journeys pass; the writer responsible for the historical single
publication-related redirect remains unassigned, so this is not a causal claim
about that incident or a guarantee against every future timing interleaving.

For a focused configured direct Agent or Agent inside a mounted Team, the header
gear opens the enclosing AgentOrg's complete canonical run configuration. The
shared launch/existing form shows the Org root, direct Agents, mounted Teams and
their configured Agents in the familiar hierarchy. Runtime, tool approval and
skill policy remain locked. Workspace stays locked on the Org root, direct Agents
and individual Team Agents. In an eligible stopped Org, the mounted Team's
**Workspace Directory** selector supports Existing or New directories. One explicit
**Save** updates that Team's default and every configured child, including Agents
with custom model/runtime settings or a previously distinct workspace. Sibling
Teams, direct Agents and historical task snapshots are unchanged. Model and
workspace edits are saved together; a Team workspace draft never resets models.
No project files, conversation history or provider sessions are moved or reset.
Fresh delegation uses the updated configured source, except its folder when the
delegated Task's Project has a linked folder: then the new copy runs in that
Project's first linked folder (autobyteus-97; server `projects.md` "Folder of a
new copy"). If the saved workspace's
metadata cannot be loaded, Files shows unavailable feedback rather than the old
workspace or an unrelated launch draft; reopening Settings retries canonical
metadata without repeating Save. Existing launch drafts are preserved.
While the enclosing Org is stopped, explicit **Save** can also change compatible
same-runtime models (all distinct backend-offered catalog choices; an AutoByteus model with a
smaller or unknown context window starts a fresh session that continues from the work journal) and schema-valid parameters across configured
scopes. Parent-linked scopes follow root or Team edits until directly edited;
pre-existing and directly edited overrides stay independent.
The Org picker consumes each scope's backend current/replacement descriptors:
an exact saved Claude `default` can remain current-only after the backend omits
its redundant alias from new offers, without rewriting an unaffected scope.
Active/unknown, archived and application-owned roots stay noneditable; task
inspection does not acquire configuration editing. A failed or uncertain Save
never reports success; an uncertain outcome requires explicit canonical refresh.
The Org manager serializes one whole-root aggregate command with restore,
validates every configured target, changes only model fields, writes once and
verifies the entire canonical result by strict readback. Validation failure is
all-or-none. Inspect/Save does not start an Agent/provider or rewrite history.
**Back** retains the same member/context; reopening reads canonical values.
Normal Send still restores the canonical root using saved values, with lazy
member startup. **New (+)** reads the enclosing Org through inactive-capable
inspection and opens a new editable configuration seeded with its root, Team and
Agent settings. It does not add a member, activate or alter the retained run.
The source run ID is navigation provenance only; ordinary Create allocates new
identities without copying tasks, history, attachments or provider bindings.

Seed initialization waits for exact current definition references and installs
once per navigation intent. Parameters (including null, 0 and false), sparse
immediate-parent overrides, tool policy and supported workspace paths are retained.
Changed placement identities or non-authorable skill/per-Agent workspace values
block initialization instead of silently substituting defaults. Load failures
have explicit Retry. Catalog Run without a source retains normal default mode.

Empty model selections remain blocking but show neutral scope-specific required
hints. Nonempty unavailable models and real runtime/catalog/schema failures stay
visible errors. Metadata refresh does not silently erase saved source selections;
deliberate runtime/model edits retain their normal clearing/inheritance behavior.

### Cold Exact Inspection

A participant link can open before the narrow history drawer mounts. If the
Org-family row is not loaded, the existing history action awaits an authoritative
Org-family refresh, propagates its error, and resolves the exact root before
navigation. It does not infer a row from a live context or trigger Restore as a
read fallback. Normal emitted-route Back/Refresh preserves the exact retained
AgentRun in active and inactive read-only inspection, without opening the drawer,
reactivating the task, or replacing it with a same-address execution.

## Status And Hierarchy

Each Agent row shows its exact runtime status. A direct mounted Team row shows the
presentation-only universal Team status over its listed members; a delegated Team
row, also one delegated inside another, shows that team run's own status, computed
on the server from its own agents (autobyteus-461 SR-086 G-A4):

```text
busy (running or initializing) > error > idle > offline
```

A mounted Team counts its own members only. Direct Org Agents, sibling Teams,
ancestors, and the Team container itself do not. Empty/unknown input is offline. The Org counts as alive only while its
status authority is `live`; otherwise every Team row in it is offline (gray).
The Org root row is not a Team and keeps its own dot (Running or Stopped), except
that it reads Error while one of its units is offline with its latest failure open
and none is working (autobyteus-83; `agentOrgRunShowsError`). A Team's row reads
Error the same way: when it is idle or offline and a member's failure is open. The Team status remains
visible while the Team is collapsed and does not own polling, lifecycle, focus,
readiness, or command authority. The rule owner is described in
[Agent Execution Architecture](agent_execution_architecture.md).

Delegated Agents and Teams are runs of their own, shown as rows of the Org's tree.
They can be nested by task delegation without changing the fixed configured Org
topology.
A task Agent row shows the member marker (solid status dot and initials); the
starter is kept in the accessible label, not as a visible line. The Org context has no
collaborator concept: runs that earlier releases recorded as collaborators were converted at
startup into ordinary delegated runs. Every copy (`delegate_task` to a configured placement or to a
listed catalog Agent or Team; `send_message_to` never creates one) is a run of its own, and its
row's `launch.source` is where its launch came from. `AgentOrgExecutionViewIndex` holds the Org's
own parts only (its configured agents and mounted Teams, each with its placement as `source`); a
Team copy's row opens at its coordinator by the row's `openTarget`. This replaced the per-copy
`copyAgentSourceOf` / `copyTeamSourceOf`.

A copy's row is under the agent or member that delegated it in the Org's tree
(autobyteus-461), at any depth. A copy of a mounted Team reaches its own members,
not the mounted Team's (REQ-007). Each row's status is its own run's, by the run ID
the server names; no client walks the Team structure for statuses.

### The Org Follows Its Definitions

A running Org follows its Org definition, and each of its Teams follows its Team
definition, on the server
([Org Container](../../autobyteus-server-ts/docs/modules/agent_orgs.md#org-container-since-org-teams-follow-definition)).
The Org view shows the change as the Org tree's next change, without a reload:

- **A new unit or member** (a Team mounted in the Org definition, an Org agent
  added to it, or a member added to a Team's definition) appears in the Org tree,
  Offline until its first message.
- **A removed unit or member** leaves the tree. While it is still finishing its
  turn, its row stays, tagged **Leaving** (title "Removed from the team; finishing
  its current turn"), as a Team's leaving member is in the Team view
  ([Agent Teams](./agent_teams.md#team-runs-follow-their-definition)).
  `AgentOrgRunMemberTree.vue` shows the tag from `leaving` on the run-tree row. The
  row goes once the unit or member stops.
- The Org view otherwise looks as before: its Teams and agents are now runs of their
  own on the server, but the tree, messages and focus are unchanged for the user.

## History, Restore, And Stop

AgentOrg history is a distinct root family projected into the same unified
Workspaces hierarchy. AgentTeam and AgentOrg roots keep explicit root kinds and
family-specific loaders; a failure in one family retains the other family and
the last good slice instead of blanking the entire navigation tree.

History publication is independent for the workspace family (standalone Agents
and Teams) and the Org family. `runHistoryLoadActions` accepts each response and
synchronously refreshes the existing navigation projection through
`refreshRunNavigationTopology`; changing a raw history array alone is not the
render boundary. Ready rows do not wait for the other family, definition/avatar
enrichment, or active Agent/Team reconnection. Existing workspace-descriptor
visibility rules still apply; this does not invent rows for unresolved workspaces.

The full fetch still awaits both branches and workspace enrichment/reconnection
before settling loading and performing its final topology refresh. Usable rows
can therefore coexist with an ongoing loading indicator. There is no detached
background replacement for the existing lifecycle work. Full and focused Org
requests retain latest-initiated generation ownership before publishing state,
errors or retained-recovery effects. A failed family retains its last accepted
slice and family error; a successful empty result is not a pending/failed result.
Normal quiet refresh, selection, disclosure and stopped-run non-activation remain
unchanged. This is a frontend scheduling change, not a migration, backend index
redesign, fixed latency guarantee or measurement of a particular user's startup.

In the Workspaces view each Org run row has two sibling controls: its arrow
(autobyteus-751) and the primary summary control with the lifecycle dot and
summary. The arrow only folds or unfolds that run's hierarchy: it opens,
selects, inspects, stops and activates nothing, so it can collapse active or
stopped, selected or unselected runs. The primary control keeps its own action:
pointer or Enter/Space activation toggles the hierarchy, then opens the run once.
The two expose `aria-expanded`, and `aria-controls` while the hierarchy is
rendered; the arrow is named "Expand/Collapse <name>". A mounted Team row follows
the same rule: its arrow only folds or unfolds the Team, and the row itself
(pointer or Enter/Space) selects the Team and toggles it
([run-row arrows](./workspace_layout.md#run-row-arrows)). Collapse preserves the
selected conversation and draft, mounted-Team expansion and sibling run state.
History refresh does not undo a manual collapse.
Stop remains a separate isolated sibling action; explicit member navigation can
reveal its owning hierarchy. Expansion state is local UI state, not persisted
across application restart.

An inactive top-level AgentOrg row also exposes Team-aligned **Archive** and
**Delete** actions. Archive is non-destructive: it hides the row from default
history only after the server has durably updated the AgentOrg tree and index.
Delete opens an AgentOrg-specific confirmation and permanently removes only the
exact stopped run package after authoritative success. Active roots remain
Stop-only. Both action buttons are independently focusable and named, stop row
click propagation, and disable conflicting work while pending.

After a successful Archive or Delete the client prunes only that root, retires
its exact retained context, refreshes history, and leaves `/workspace` only when
the removed root owns the current route. A rejected or failed command preserves
the row, route, selection, context, and all siblings and shows failure feedback.
These actions never delete an Org definition, referenced Agent/Team definitions,
workspace registration, providers, or unrelated history. No archived-history
browser, unarchive path, migration, or mounted-member lifecycle action is added.

Each AgentOrg definition group header also has an **Archive all runs** icon. It
uses the shared group-archive policy described in
[Agent Execution Architecture](./agent_execution_architecture.md#archive-all-from-a-group-header).
A running root blocks the whole group. Otherwise the user confirms, and the
client archives each listed root with the same per-root Archive path. It then
refreshes history once and leaves the Org route if that route belonged to an
archived root.

- A new AgentOrg row displays `New - <AgentOrg name>` until the first
  successfully accepted non-empty external user message reaches an exact
  configured direct Agent or an Agent inside a mounted Team.
- That first message becomes the stable one-line summary after the server's
  authoritative AgentOrg-only history refresh. Whitespace is compacted and the
  title is limited to 100 characters (97 plus `...` when truncated).
- The client never patches the submitted text optimistically. Correlated
  accepted acknowledgements trigger a `network-only` Org-family refresh, and a
  monotonic request generation prevents an older response from replacing the
  newest slice.
- Later messages, task-scoped recipients, inter-Agent/task/system traffic,
  approval or interrupt commands, and rejected or failed sends do not set or
  replace the summary. (The same first-message rule titles Agent and Team runs:
  for a run a peer node started by delegation, its first message is the
  delegated task description, which the server records as its title when the
  work packet is accepted; autobyteus-269. A peer never starts an Org.) A failed refresh retains the last authoritative rows and
  family-scoped error.

- Stopped history retains the AgentOrg execution tree (including delegated
  children), messages, member memory, and provider bindings. Older packages may
  still hold an untouched, unread task-records file.
- Read-only inspection uses `getAgentOrgRunInspection` and exact retained
  AgentRun selection. It reads the current strict package without activating,
  restoring, migrating, or repairing it. Missing/unreadable records are errors,
  not fabricated empty history. Configuration comes from the captured launch
  snapshot and projections use the actual execution/provider binding, never a
  same-address configured Agent's transcript or the Org-root memory path.
- Delegated children stay in the tree after idle shutdown with `offline`
  status. In an active Org, sending to a shut-down child wakes it on the
  server. In an inactive Org, delegated children are read-only (no composer,
  tool decisions or interrupt authority). Inactive configured Agents may expose
  a continuable
  composer: inspection itself remains observational, while deliberate Send
  restores the exact root and waits for strict stream readiness before dispatch.
  Inactive contexts initialize offline. Editing a new draft or discarding it
  does not activate runtime; failed continuation does not overwrite a newer
  draft. Restore acceptance alone is not interaction readiness.
- Restore rebuilds the same logical placements and preserves supported provider
  conversation identity.
- A stopped Team can restore independently through its own Team root journey.
- **Stop Org** terminates only the selected Org root and all materialized
  descendants; another standalone Team root remains unaffected.
- Terminal Agent rows become offline and no reconnect control is synthesized.
- Migration/recovery errors are surfaced explicitly; clearing recovery state
  requires a verified successful restore.

### Stop, Read Freshness And Retained Focus

Successful root termination immediately publishes inactive activity through the
existing history/navigation owner, retaining the same selected conversation
rather than redirecting to a launch screen. Failed Stop does not optimistically
mark the root stopped. Final history and inspection acquisition disables Apollo
in-flight query deduplication only on the relevant Org history and root inspection
requests; a newer logical generation must not consume an
older physical response. Generation, exact identity and activity-revision
checks still govern atomic publication. No global Apollo setting, timer, polling
or permanent stopped overlay is introduced. Root lifecycle, Agent statuses and
mounted-Team aggregates remain separate authorities.

### Attachments And Follow-Up Scope

The shared chooser captures exact Org/AgentRun ownership before asynchronous
work. Preparation, draft finalization, Open, removal and captured Send use that
owner, not whichever Agent is later focused. Original recorded non-media
attachment facts survive initial, cold and earlier-page hydration; files from
another sender remain owned by their original execution. Friendly upload labels
do not alter saved names/URIs or genuine custom names.

The collaboration follow-up keeps one canonical reactive local UserMessage in
both the visible conversation and the submission handle. Final attachment
descriptors therefore update the already-mounted chip, rather than a raw alias.
Current standalone AutoByteus/DeepSeek first text Send and immediate real chip
Open return the final file with original bytes; narrow and ordinary same-input
reopen also pass. Separate text/JSON link opening and saved ownership remain
unchanged. This does not extend acceptance to additional media/providers or a
new Electron-shell build.

The archived AORG ticket's accepted failures and original evidence remain
historical, read-only records. The follow-up validates fresh-unused Offline,
current publication/selection behavior, and immediate text attachment access
independently; it does not rewrite those old results or assign the original
navigation incident's cause. See the current follow-up ticket's validation
report for the exact acceptance scope.

## Store And Component Ownership

- `agentOrgDefinitionStore.ts`: admitted catalog and definition CRUD.
- `agentOrgLaunchDraftStore.ts`: Org launch draft (phases, references/seed,
  sparse overrides, readiness) and `launch`.
- `services/agentOrgExecution/agentOrgLaunchService.ts`: stateless Org launch
  side effects (workspaces, placement serialization, launch, history refresh).
- `agentOrgRunStore.ts`: create/restore/terminate and selected Org.
- `agentOrgContextsStore.ts`: hydrated execution contexts and owned read-only
  inspection requests.
- `services/agentOrgExecution/agentOrgExecutionViewIndex.ts`: derived
  execution/delegation identity index; not another persistence or lifecycle
  owner.
- `services/agentOrgExecution/agentOrgCommunicationPerspective.ts`: root-owned
  Messages facet.
- `utils/agentOrgHistoryRows.ts`: Org Workspaces rows, including delegated rows
  with their delegator (for the accessible label), and
  per-`teamRunId` task-Team disclosure
  (`hasChildren`/`expanded`; descendants are emitted only while expanded).
- `composables/useWorkspaceHistoryTreeState.ts`: local Org run, mounted-Team
  (by address) and delegated task-Team (by `teamRunId`) expansion state.
- `services/agentOrgExecution/agentOrgStreamingService.ts`: stream protocol.
- `services/agentOrgExecution/agentOrgContextHydration.ts`: initial/reopen
  hydration of the Org's context from its execution view. A member's conversation
  and Activity come from its own stream (autobyteus-688 C-6), and applying that
  stream's snapshot reads the member's recorded Agent Artifacts
  (`getAgentOrgMemberFileChanges(orgRunId, memberAddress, agentRunId)`, read
  inside that org run only; `services/runHydration/runFileChangeHydrationService.ts`).
  This includes members of nested Teams, so member Artifacts lists are complete
  after a reload and on historical runs. A failed artifact read is logged and does
  not fail the Org open; the next snapshot reads again.
- `components/agentOrgs/AgentOrgExperience.vue`: catalog/detail/authoring and
  captured-identity Delete confirmation.
- `components/agentOrgs/AgentOrgAvatar.vue` and `AgentOrgAvatarEditor.vue`:
  Org image/initials presentation (through `DefinitionAvatar`) and draft
  upload/preview/remove of the user's own picture.
- `components/run-settings/OrgLaunchPage.vue`: the Org launch page (heading
  switcher, settings card with Run, status line, members line).
- `components/run-settings/ExistingRunSettings.vue` (view) behind
  `components/workspace/config/ExistingRunConfigEditor.vue` (container): saved
  Org run settings, see [Settings](./settings.md#existing-run-configuration).
- `components/workspace/history/WorkspaceAgentOrgHistoryCollection.vue`:
  AgentOrg rows within the unified Workspaces projection. The separate
  `AgentOrgRunHistoryPanel.vue` history owner was removed.
- `components/workspace/collaboration/CollaborationOverviewPanel.vue`: shared
  Messages-only collaboration panel.
- `components/workspace/org/AgentOrgWorkspaceView.vue`: focused/unfocused and
  stopped workspace states plus the enclosing-Org config/Back adapter.
- `components/workspace/history/RunSectionPanel.vue` and
  `WorkspaceHistoryWorkspaceSection.vue`: always-mounted mixed-family
  Workspaces hierarchy and sibling Agent/Team/AgentOrg groups.

Backend contract details are in
[`autobyteus-server-ts/docs/modules/agent_orgs.md`](../../autobyteus-server-ts/docs/modules/agent_orgs.md).

### Retained Org Recovery After Transport Loss

An already-mounted Org remains read-only while the server's state is unknown.
Disconnected stream recovery first uses the same exact-root, read-only inspection
reader as manual inspection. A validated inactive view is fully hydrated and
published by the Org contexts store before the old service is retired. Matching
AgentContext objects, current focus, drafts and tracked submissions are retained;
configured members become Offline and continuable. Observation never restores a
root, starts a provider, replays input or treats a query failure as inactivity.

An active inspection does not make the stream ready: existing checkpoint-before,
CONNECTED/snapshot, and checkpoint-after validation still applies. Stop invalidates
the old transport before awaiting termination. A rejected Stop preserves last-known
activity and identity but requires fresh observation and synchronization before input.

Successful current-generation full or Org-only history loads can request another
bounded recovery cycle for already-retained unsynchronized roots. Returned row IDs
are only a trigger; inspection, not a history status string or absent row, determines
Org liveness. Scheduled/in-flight recovery and local stop/continuation remain
coalesced under their existing owners. Standalone Team history reconciliation is
unchanged. Root observation and member readiness remain separate responsibilities.


## Catalog Lookups Versus Exact Org References

`agentTeamDefinitionStore.getCatalogAgentTeamDefinitionById` and
`getCatalogAgentTeamDefinitionByName` synchronously search the current catalog
snapshot. A `null` result is a catalog miss, not proof that a definition is absent
from storage. These getters do not query or add owned definitions to the catalog.

Org editor, Org-owned Team detail and enclosing Org launch use
`loadAgentOrgDefinitionReferences` for exact, scope/owner-validated references.
Its required `AgentOrgReferenceCatalogLookup` callbacks,
`getCatalogAgentById` and `getCatalogTeamById`, supply only eligible catalog
matches; owned references use exact reads. The selected reference graph remains
local to its view and does not change shared/application catalog membership.
Reading a definition does not grant shared visibility, independent mutation or
new standalone run permissions. This boundary does not change the existing
independent Run/Edit policy for owned Teams.

Read-only Org detail does not use the full definition graph for labels. Direct
rows retain their owning membership objects, while mounted Team coordinator and
handoff roles come from `agentOrgEndpointCatalog(id)`. Agent and Team catalogs
are loaded by the Agent Org experience only for create/edit selection and full
draft validation, not for list/detail browsing.
