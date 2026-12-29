# Agent Management Module - Frontend

## Scope

Shows agent definitions in the native Agents surface, supports shared-agent creation, supports edit/detail flows for discoverable shared and application-owned agents, and prepares direct agent launches from persisted definition defaults. Team-local agents are primarily managed from their owning Agent Team detail page and are excluded from normal Agents browse/search discovery.

For live execution/session behavior beyond definition management, see `agent_execution_architecture.md`.

The Agents list can also present a server-configured **Featured agents** section. Featured placement is owned by the `AUTOBYTEUS_FEATURED_CATALOG_ITEMS` server setting and managed from Settings -> Server Settings -> Basics -> Featured catalog items; it is not derived from agent `category` values or agent package metadata.

## Main Files

- `stores/agentDefinitionStore.ts`
- `components/agents/AgentList.vue`
- `components/agents/AgentCard.vue`
- `components/agents/NodeAgentsEmpty.vue`
- `components/agents/AgentDetail.vue`
- `components/agents/AgentEdit.vue`
- `components/agents/AgentDefinitionForm.vue`
- `components/agents/AgentExtensionsField.vue`
- `components/agents/ExtensionKitChips.vue`
- `utils/extensionKit.ts`
- `components/launch-config/DefinitionLaunchPreferencesSection.vue`
- `components/launch-config/RuntimeModelConfigFields.vue`
- `utils/catalog/featuredCatalogItems.ts`
- `utils/catalog/agentDefinitionOriginGroups.ts`
- `utils/definitionOwnership.ts`

## Agent Definition Model

The frontend agent definition shape now includes:

- ownership provenance:
  - `ownershipScope`
  - `ownerTeamId`
  - `ownerTeamName`
  - `ownerApplicationId`
  - `ownerApplicationName`
  - `ownerPackageId`
  - `ownerLocalApplicationId`
- persisted launch defaults:
  - `defaultLaunchConfig.llmModelIdentifier`
  - `defaultLaunchConfig.runtimeKind`
  - `defaultLaunchConfig.llmConfig`

`defaultLaunchConfig.llmConfig` stores explicit schema-driven runtime/model
parameters for the selected model. This includes thinking settings such as
`reasoning_effort` and runtime-specific non-thinking settings such as Codex
`service_tier: "fast"` for models whose catalog schema exposes **Fast mode**.
Launch-time UI may display valid schema defaults as effective values, but those
defaults are not stored in `llmConfig` merely because the form renders them.

## Ownership Behavior

| Scope | Shown in generic Agents list | Editable from generic agent detail/edit | Generic delete action |
| --- | --- | --- | --- |
| `SHARED` | Yes | Yes | Delete allowed |
| `TEAM_LOCAL` | No in normal browse/search; use owning Agent Team detail | Direct known-id routes remain available, but primary edit is in Agent Team detail | Not allowed in the generic shared workflow |
| `APPLICATION_OWNED` | Yes | Yes when backed by a writable source | Not allowed in the generic shared workflow |

The list/detail/card surfaces show provenance badges and owner labels so users can distinguish standalone agents from application-owned definitions. Direct known-id team-local detail/edit routes still show team provenance, but normal discovery for team-local definitions lives in Agent Team detail.

For team-local agents whose owning team belongs to an application bundle, direct detail surfaces and team-member details show both the owning team and the owning application/package provenance when available.

Team-local agents are owned by one Team. Teams are flat, so there are no
team-local subteams. A team-local agent's canonical id encodes its owner team id,
so lookups by owner team use that Team's canonical id.

## Browse Layout

When the search box is empty, `AgentList.vue` renders the agent catalog as origin-aware browse sections in this order:

1. **Featured agents** from `AUTOBYTEUS_FEATURED_CATALOG_ITEMS`, after filtering out team-local definitions.
2. **Application agents**, grouped by owning application.
3. **Shared agents**, shown as the global standalone section.

Featured agents are removed from the later origin sections to avoid duplicate cards. Application-owned groups use the owning application/package label. Shared agents remain the global fallback section for normal standalone definitions. Team-local definitions are filtered before featured splitting and origin grouping so they do not appear as normal catalog cards.

With no agents and no search text, another node's window (any window but this computer's own; a kept computer With
AutoByteus is the usual one) shows `NodeAgentsEmpty.vue`: "<node name> has no agents yet", that it is a separate
AutoByteus with its own agents, and New agent, which opens the create view (autobyteus-808 UIS-006). This computer's own
window, and a search with no matches, keep the plain empty state.

Search mode intentionally hides all browse grouping, including featured placement, and returns a flat filtered catalog. Search still matches discoverable definition name, description, tool/skill names, the names of ticked extensions and of their tools and skills, and provenance fields such as owning application (its shown name and its own, see [Applications](./applications.md#names-in-autobyteuss-language-autobyteus-1001)) and package id. `TEAM_LOCAL` definitions are excluded before search, even if their name, owning team, or application provenance matches the query.

## Default Launch Config

`AgentDefinitionForm.vue` now round-trips `defaultLaunchConfig` during create and update through the shared `DefinitionLaunchPreferencesSection.vue` surface.

Those values are used in two places:

- direct native agent launches, and
- application-authored backend flows that may reuse persisted definition defaults when an application backend decides to start runtime work.

Definition editors can leave runtime blank to mean “choose when launching”, while start surfaces (New chat, the Org launch page) resolve to an effective runtime immediately.
Model pickers show the backend's offered choices. For an exact model ID seeded
from a persisted definition but absent from offered rows (such as a proven
redundant Claude `default`), the editor and direct Run setup request a separate
exact-current descriptor for its label and schema. Displaying or reselecting
that current-only value keeps the saved ID; only choosing an offered row changes
it. An unknown current ID remains visibly unavailable rather than becoming a
new choice.

### Fresh-run automatic approval

Fresh definition-based Agent launch setup defaults automatic approval to **on**
on desktop and mobile, including a fresh application session after restart.
On desktop, **Run** opens New chat and `chatDraftStore` supplies this initial
value; on mobile the shared frontend constructor `useDefinitionLaunchDefaults.ts`
does. It is not a persisted definition preference or a backend default.
Where the selected runtime permits it, the user can turn approval off before
launch. Ordinary model/workspace edits and runtime changes that permit false
retain that explicit choice. Antigravity keeps its existing always-on/locked
policy: a default-on setting is not the same as forcing approval on.

Saved run settings and editable seeds copied from existing runs retain their
explicit approval values, including false. New Chat and the Org launch page use
the same on default. Automatic approval lets runtime-supported tool/access
requests proceed without manual confirmation; it does not grant new capabilities
or guarantee completion without unrelated interruptions. This frontend default
does not change direct API callers, backend enforcement or storage.

Start surfaces and launch config do not expose a launch-time skill-access selector.
Runtime skill exposure is defined by the agent definition's `skillScope`:

- `CONFIGURED` (default): the configured `skillNames` are available to the run,
  and an agent with no configured skills exposes no AutoByteus-managed skills.
- `ALL_INSTALLED`: every enabled installed skill is available at run start. The
  form's **Use all installed skills** checkbox sets it and disables the skill
  picker; cards and detail views show "All installed skills".

The former launch-time all-installed-skill option is not available in the run
config UI or generated GraphQL enum; the scope belongs to the definition.

### Semantic Memory

Every agent has its own folder of reusable knowledge, shared by all its runs, and
every run is told its path (autobyteus-554); there is no switch in the form. The
detail page's **Semantic memory** card says "The agent keeps its reusable knowledge
in this folder:" above the folder (`semanticMemoryPath`, selectable). The folder's
files are shown read only on the Memory page ([memory.md](./memory.md)). Server side:
[agent_memory.md](../../autobyteus-server-ts/docs/modules/agent_memory.md#semantic-memory).


## Store Ownership

`agentDefinitionStore` owns:

- fetch and reload of the full agent catalog,
- create/update/delete mutations,
- ownership-aware getters such as `sharedAgentDefinitions`, `teamLocalAgentDefinitions`, `getTeamLocalAgentDefinitionsByOwnerTeamId(...)`, and `getApplicationOwnedAgentDefinitionsByOwnerApplicationId(...)`,
- cache invalidation via `invalidateAgentDefinitions()`, and
- `reloadIfLoaded()`, the live-refresh entry: a network-only reload that runs only when the list was already loaded, de-duplicates in-flight reloads, and keeps the previous list while reloading and on error.

### Mutation Response And Catalog Cache Contract

Create and update share `AgentDefinitionMutationFields`, which selects
`loadIssue { code reason definitionPath packageRoot }` alongside the definition
fields. The response must satisfy the full catalog query when the existing
store publishes it into Apollo's cache; normalization of an older row must not
mask an incomplete update response. Healthy saves return the server's explicit
`loadIssue: null`. Returned issue values remain authoritative—this is response
completeness, not warning suppression, fabricated defaults, or a cache-refetch
workaround. Existing diagnostic badges and save/navigation behavior are unchanged.

Saving a changed tool list also changes the definition's runs that already exist; the user
does not stop or restart them. AutoByteus, Claude and Antigravity runs take the new list at
once, Codex and Grok runs at their next message, a stopped run when it is restored, and each
run shows a "Tools updated" card. A removed tool is refused from the save on. A save without a
tool change shows nothing. See the server's
[Tool List Updates](../../autobyteus-server-ts/docs/modules/tool_list_updates.md) and the card
in [agent_execution_architecture.md](./agent_execution_architecture.md).

## Live Agent Package Definition Refresh

`app.vue` retains the node's `/ws/agent-package-definitions` feed
(`services/agentPackages/agentPackageDefinitionChangeFeed.ts`, on the shared
`services/nodeChangeFeed/nodeChangeFeed.ts` socket lifecycle) while the app is
ready. The feed reconnects with backoff and is reopened when the window is bound
to another node. An `agent_package_definitions_changed` frame names the changed
lists (`changedLists`), and each loaded store reloads:

| Changed list | Reloads |
| --- | --- |
| `agents` | Agents list and Agent definition problems |
| `agent_teams` | Teams list and Team definition problems |
| `agent_orgs` | Orgs list and Org definition problems |
| `agent_packages` | Settings → Agent Packages rows |

Every `connected` frame (first connect and each reconnect) re-reads all loaded
lists. A definition created, edited or removed in a package folder, by
another client, or by an agent's tool therefore appears on the Agents page and
in `@` mentions without a Reload. The server already names dependent lists,
for example an agent change also reloads Teams and Orgs. See the server's
[agent package definitions](../../autobyteus-server-ts/docs/modules/agent_package_definitions.md).

### Load Issue Badge And Definition Problems Notice

- `AgentCard.vue` shows `DefinitionLoadIssueBadge.vue` when the agent has a
  `loadIssue` (passed as a one-item list), meaning a later edit could not be read and the card is
  showing the last working version. The badge text is "Using last working
  version", or "Package folder unavailable" when the package folder is missing.
  Expanding it ("Show what is wrong") lists the definition, the file and the
  reason.
- `AgentList.vue` shows `DefinitionProblemsNotice.vue` for `AGENT` when some
  agent definitions cannot be used at all, for example a new agent whose first
  version is invalid. The notice is titled "N agent definition(s) could not be
  loaded" and lists each with its file and reason. Its data comes from
  `definitionProblemsStore` (`definitionProblems(kind)`).
- Team-local agents are not listed on this page, so their issues show on the
  owning Team card (see [Agent Teams](./agent_teams.md#definition-and-package-refresh)).
- Application-package agents and Teams are not agent package definitions. The
  server reads them on demand, does not watch them and does not announce their
  changes, so they get no load issue badge and no live update. A malformed one
  is logged on the server and left out of the list. Importing an application
  package that contains a malformed agent is refused by the existing package
  validation.

## Extensions

An extension can bring agents tools and a skill
([server contract](../../autobyteus-server-ts/docs/modules/extensions.md#tools-and-skills-for-agents)). The user gives
them to one agent at a time:

- The editor's **Extensions** section (`AgentExtensionsField.vue`, above Skills) lists the installed extensions that
  bring something, each with its tools and skills (a ticked row is expanded). One that is turned off is greyed and says
  where to turn it on; it can be unticked, not newly ticked. A ticked id that is not installed is listed, says so, and
  can be unticked. The editor and the detail page say "not installed" only of a list that was read: before the node has
  answered, and after a failed or refused read, such a row shows the id alone.
- The detail page shows an Extensions card for an agent with ticks, the list card names them on an **Extensions** line,
  and the list's search finds the agent by those extensions' names and by the names of their tools and skills.

## Personal Settings

For an agent from an agent package, or a built-in agent (Daily Assistant, Model
Router), tools, skills, extensions, avatar and default runtime/model are personal settings:
the server keeps them on this node outside the definition's files, so package
updates, restarts and AutoByteus updates keep them (server contract:
[personal_settings.md](../../autobyteus-server-ts/docs/modules/personal_settings.md)).
A Team from a package has three: tools, avatar and default runtime/model; an
Org has two: avatar and default runtime/model.

- Every definition carries `personalSettings` (the settings that are personal)
  and `personalSettingsBase` (`PACKAGE`, `BUILT_IN`, or `null` for the user's
  own definitions). The editors read them; nothing else changes: lists, launch
  defaults and pickers already get the effective values from the server.
- The editors keep sending full values; the server splits a save into personal
  settings and file changes.
- `components/definitions/PersonalSettingsNote.vue` shows one note line at the
  top of the agent and Team editors (and in the Org editor) when
  `personalSettingsBase` is set.
- `components/definitions/PersonalSettingMark.vue` shows "Personal" and the
  reset link ("Reset to the package's setting" / "Reset to the built-in
  setting") next to each personal setting: tools, skills, extensions and avatar in
  `AgentDefinitionForm.vue`; the avatar in `AgentTeamDefinitionForm.vue` and the
  Team's tools in its `form/AgentTeamToolsSection.vue`; and
  runtime/model in `DefinitionLaunchPreferencesSection.vue`.
- A reset is saved at once through the store's `resetAgentPersonalSetting` /
  `resetAgentTeamPersonalSetting` / `resetPersonalSetting` (Org). The editor
  takes the reset setting's value from the server and keeps the user's other
  unsaved edits (`composables/usePersonalSettingReset.ts`).
- The agent and Team editors refill their fields from the loaded definition only
  when its values changed. Every saved change is announced and reloads the
  lists, so the same definition often arrives again; that keeps the user's
  unsaved edits.

## Avatars

An agent, team or org shows one picture everywhere: its definition's
`avatarUrl` as the server computes it (autobyteus-669). The order is the
user's picture (a personal setting, or the config's `avatarUrl` of the user's
own definition), then the package's picture (its config's `avatarUrl`, else
the `avatar.png`/`.jpg`/`.jpeg`/`.webp` in its definition folder,
[server contract](../../autobyteus-server-ts/docs/modules/agent_packages.md#package-pictures)),
then the fallback: initials for an agent, the team icon for a team, the org icon
for an org, also when a picture cannot be loaded.

- `components/common/DefinitionAvatar.vue` is the one avatar: it fills the slot
  the caller sized and shaped (`class`), with the picture (`object-cover`) or
  its fallback (`#fallback` slot for a caller's own initials). Conversation
  messages, run headers, the run-target switcher, catalog cards and details,
  the Runs view, the Workspaces tree and the phone's run list all use it.
- `composables/useAvatarObjectUrl.ts` resolves a node-relative `/rest/...`
  address against the window's bound node (`nuxt dev`, the installed `file://`
  window and the phone alike). Where the node's credential must be sent (a
  paired phone; `/rest/definition-avatars/` is a protected prefix in
  `utils/remoteAccess/authorizedResourceUrl.ts`), the picture is read once per
  address and credential by an authorized fetch (`Authorization` header, no key
  in the address) into one object URL every avatar of that address shares,
  revoked 60 s after the last one went away. A failed read or an `<img>` error
  is remembered for the session; a new picture version is a new address. A late
  error of a picture since replaced changes nothing.
- `stores/definitionAvatarStore.ts` keeps each definition's address by kind for
  the rows that know only a definition ID (`avatarOf(kind, id)`): one light
  query per kind (`graphql/queries/definitionAvatarQueries.ts`) on its first
  use, read again when the definitions feed announces that kind and after this
  window's own save or reset. A failed read leaves the last addresses (or none, so the
  fallback shows) until the next announcement, save or reset, or a reload: an
  aborted first read of a kind's pictures shows fallbacks that way, by design. Run-tree rows carry their own `definitionId`, so
  ten copies of one definition show its one picture; a peer node's row has none
  and shows the fallback.
- The editors (`AgentDefinitionForm.vue`, `AgentTeamDefinitionForm.vue`,
  `AgentOrgAvatarEditor.vue` in `AgentOrgExperience.vue`) fill and save only
  `userAvatarUrl`, the user's own picture. With none, the preview shows the
  package's picture captioned "From the package", and there is no Remove;
  Remove is offered only for the user's own picture and saves `null`. After an
  unsaved Remove the preview shows the fallback until the save, whose refill
  shows the package's picture again.

### The person's picture

The person's own messages ("You") show their picture, set in Settings → Profile
(autobyteus-674), else today's sky person icon, also when the picture cannot be
loaded. It is per node ([server contract](../../autobyteus-server-ts/docs/modules/person_profile.md)).

- `components/common/PersonAvatar.vue` is that avatar: the picture or the icon
  in the slot the caller sized (`class`), accessible name "You", read through
  `useAvatarObjectUrl` as a definition's picture is (`/rest/files/` is a
  protected prefix, so a phone sends its credential in the `Authorization`
  header).
- `stores/personProfileStore.ts` keeps the address: one `personProfile` read
  per page (desktop and phone) on first use, and this window's own save. A
  failed read leaves the icon.
- `AgentEventMonitor.vue` gives the address to its feed
  (`AgentConversationFeed.vue`, `EventMonitorLatestRow.vue`), which passes it to
  `UserMessage.vue` (36 px, round; 22 px on the phone), with the node that runs
  the run when another node runs it (`peerRunNode`, `remoteRunFileNode(runId)`).
  Agent runs, Team members, Org members and stored runs all render through it.
- Only the person's own messages show the picture and "You" (autobyteus-677).
  A message another node's owner wrote into a run of this node carries
  `peerOwnerNode` (from the live pending entry, a Team or Org member input, a
  reload and an earlier page, its history frame's `sender_peer_node`): `UserMessage.vue` names it "Owner of node
  <name>" with the default icon. A delegation's work packet is a "New task"
  notice row, not a user message.
- In a run another node runs (autobyteus-685 D2) the rule reads the other way:
  only the node whose delegation started a run can post an owner message into
  it or read it (the server's `admitsOwner` back-link check, proven on every
  peer route by RC-35). So a message that node marks with `peerOwnerNode` was
  written by this node's person ("You", with the picture), and an unmarked one
  by that node's owner ("Owner of node <its name here>", with the icon). If the
  access model ever admits another poster into a peer's run, this rule must
  change with it.

## Package Refresh Behavior

Agent package import, removal, local reload, and managed GitHub update flows
invalidate and reload Agents together with Applications and Agent Teams. This
keeps embedded application-owned definitions visible, refreshed, or removed in
the same session immediately after a package mutation.

For definition updates outside the editor, edits to definition files in a
registered agent package are applied automatically while the package row shows
**Auto-refreshing** (see [Settings](./settings.md#settings-agent-packages-auto-refresh)).
**Settings → Agent Packages** stays the source-aware package lifecycle surface.
Local path packages remain user-owned: edit or pull the folder outside
AutoByteus, and press the package row's **Reload** only when the row is not
auto-refreshing or to force a full rescan.
GitHub package rows (a public repository, or a private one through the node's GitHub connection) can **Check again** for default-branch drift and
**Update** the AutoByteus-managed package when an update is available (a
package whose installed revision is unknown cannot be updated; remove and import
it again). These actions refresh the local agent catalog
from configured package sources and perform a network refetch; they do not copy
definitions between nodes.

## Featured Agents

`AgentList.vue` joins the loaded agent catalog with `AUTOBYTEUS_FEATURED_CATALOG_ITEMS` entries whose `resourceKind` is `AGENT`.

- Featured placement is user/operator-selected through Settings; fresh server startup does not auto-feature Daily Assistant or any other agent.
- Daily Assistant (`autobyteus-daily-assistant`) is a platform-owned server built-in: its files in the shared agents folder are replaced from the shipped template on every server startup, so edits saved to it in the agent editor revert at the next restart. It is the default Chat agent and can be added to Featured agents through Settings if desired.
- An agent card's Run action (and the detail page's) opens New chat (`/chat`) addressed to that agent with its default launch config, through `useRunStart().runAgent`; the first message starts the run in Chat (`/chat?id=<runId>`). See [Chat](./chat.md#new-chat-draft).
- Featured agents render with the same `AgentCard` component and the same view-details and run actions as the origin-grouped browse sections.
- When the featured section is visible, the same agent is removed from later origin sections to avoid duplicate cards.
- Search mode hides featured and origin grouping and searches the discoverable agent catalog, excluding team-local definitions.
- Unknown or removed definition ids in the setting are ignored on the catalog page; Settings keeps unresolved rows visible for operator cleanup.
- Frontend code must not hard-code featured agent ids. Change featured placement through the server setting instead.

## Notes

- The generic create flow still creates shared standalone agents.
- Application-owned agents are surfaced for inspection/testing and in-place editing, not for shared-path duplication or destructive management.
- Team-local agents are inspected and edited from the owning Agent Team detail page; direct known-id `/agents` detail/edit routes remain available for debugging but are not normal discovery.
- The generic Agents surface no longer exposes Duplicate/Fork. To customize package-managed content, update the source package and reload it; to create unrelated standalone content, create a new shared agent explicitly.
- When a shared/global agent member is opened from Agent Team detail, the Agent Detail route may include `returnToTeam=<teamId>`; its back action returns to `/agent-teams?view=team-detail&id=<teamId>` when that context is present and otherwise keeps the normal Back to Agents behavior.
- Search in the list includes provenance fields such as owning application and package id for discoverable agents, while excluding team-local definitions.
