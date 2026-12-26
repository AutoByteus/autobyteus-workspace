# Settings

## Overview

This document describes the Settings pages and the server, runtime and node settings behind them (the person's profile, provider credentials, server settings, nodes, notifications, agent runtimes, model routing, agent packages), and how a saved run's configuration is shown and changed (Existing Run Configuration). How Agent, Agent Team and Agent Org executions run in the frontend is in [Agent Execution Architecture](./agent_execution_architecture.md).

## Settings: Profile

The first section of Settings (autobyteus-674): the person's picture on this
node, shown beside their messages on the desktop and the phone
(`components/settings/profile/ProfileSettings.vue`; `?section=profile` opens it).
The texts are "Your picture" and "Shown beside your messages on this node, on
the desktop and the phone." (en, zh-CN).

- The preview is `PersonAvatar` (the default icon without a picture).
- **Upload picture** (or **Change picture** once one is set) opens a file
  picker for PNG, JPEG or WebP; another type is refused before uploading. The
  file goes through `/rest/upload-file` and the address is saved with
  `setPersonAvatar`; the preview and every open conversation of this window
  show it at once.
- **Remove picture** saves null; the default icon returns.
- A failed upload or save says "Your picture could not be saved. Please try
  again." and keeps the last picture.
- The section reads the profile when it opens. Another window shows a change
  after its next page load.

The phone has no Profile section (no phone upload); it shows the picture the
node keeps. The demo node's person has none.


## Settings: Key Vault

Open **Settings → Key Vault** (`?section=vault`) on the node you want to configure.
The owner sees labels, purposes and state, never saved values. A locked vault
shows a reason, not an empty list. A narrow Settings window uses one scrolling
panel at a time; the back bar and browser Back return to the previous list and
scroll position. Narrow layout does not grant Settings access to a paired phone.

- **API keys.** Add a labelled key, click its name to rename it, or use **Use**
  to select it. **Add key** is shown wherever this node may add keys, also
  before the first one, when a row named **Default** is already open. Each click
  opens one more row; a row is saved or cancelled on its own, removing a saved
  key leaves open rows alone, and leaving the provider drops unsaved ones.
  Labels must be unique within the keyring. Confirm removal;
  removing the selection leaves no key in use. A running agent keeps the key
  it took until stop or refusal. New runs and stopped runs continued later take
  the current choice. After a refusal, correct the choice and continue.
  Qwen's endpoint and Vertex Search's serving configuration travel with their
  respective keys. A custom provider keeps one local key; its replacement
  must pass the provider check. Model discovery is separate from saving keys.
- **Others.** Replace one application field, MCP secret or connected integration
  token without resetting the other fields. GitHub must accept a replacement
  before it is saved. An existing Claude relay login token is listed only;
  there is no login-token editor. Changing an MCP secret can interrupt a gateway
  call. The next gateway use starts the updated server. Active native runs
  keep their instance; new runs get the replacement.
- **Sharing.** Off by default. On the node with the keys, turn sharing on and
  create a separate access key for each trusted node. Copy it when shown;
  it cannot be displayed again. On the other node enter the sharing node's
  HTTPS address and the full access key. This gives it read access to **all**
  keyrings, not just one provider. It can choose its own key in use but
  cannot change the shared keys. Its own keyrings stay stored and unused,
  not a fallback. Disconnect to use them again. Use **Check again** after a
  connection failure. Remove a grant on the sharing node to revoke it.
  See [cache and revocation](../../autobyteus-server-ts/docs/modules/secret_management.md#sharing-and-connection).

The remote AutoByteus LLM provider has been removed: Settings shows no
`AutoByteus` provider row and no "AutoByteus LLM Hosts" endpoint card. A saved
model selection that names one of its former models stays visible as
unavailable until the user picks another model. A leftover
`AUTOBYTEUS_LLM_SERVER_HOSTS` value appears under Server Settings as an ordinary
custom setting that can be deleted. The native AutoByteus runtime is
unaffected.

The "AutoByteus VNC Hosts" endpoint card and its `AUTOBYTEUS_VNC_SERVER_HOSTS`
setting are retired: the Computers tab reaches a Docker node's desktop through
the node's own server, so there is nothing to configure. A value saved
earlier shows under Server Settings as an ordinary custom setting that can be
deleted. The endpoint cards are LM Studio and Ollama.

Custom OpenAI-compatible provider drafts still accept an API key for the probe
and create transaction, but only non-secret provider metadata is persisted in
the strict V3 custom-provider JSON file. The server derives an immutable
readable ID from the normalized name (for example `provider_alibaba_cloud`) and
atomically rejects invalid names or canonical-name/ID collisions; the browser
does not submit an ID. The credential is stored separately, and deleting the
custom provider through the provider-entity lifecycle removes both its
credential and metadata.

An upgrade from legacy UUID providers deliberately resets provider records,
Base URLs, and credentials after migrating only exact allowlisted selector
prefixes. The user recreates each desired provider through the same custom
provider form with name, Base URL, and a new key. Reusing the same canonical
name regenerates the readable prefix embedded in migrated selectors; a changed
name or missing model suffix requires manual reselection. During the
provider-absent interval, saved selectors remain visible as unavailable and
block launch/resume instead of silently clearing or falling back. In
particular, application agent launch profiles retain the raw missing value and
show unavailable guidance until the user selects an advertised model.

See `autobyteus-server-ts/docs/modules/secret_management.md` for encrypted-vault,
migration, runtime resolution, Claude authentication, and real-E2E operator
contracts.

## Server Settings: Working-Context Compaction

Settings -> Server Settings -> Basics contains the node-bound Compaction card:

- trigger ratio, active-context token override and detailed logs are the card's
  settings;
- there is no compaction model choice: compaction always summarizes with the
  agent's own model, because a different model can never reuse the agent's prompt
  cache. A value saved earlier under `AUTOBYTEUS_COMPACTION_MODEL_SETTINGS` has no
  effect and is not shown on this card.

Stale node responses must not replace current drafts. A failed initial settings
read exposes Retry rather than claiming a clean usable configuration.

Save sends changed valid fields sequentially through the existing per-setting
mutation, stopping on the first failure. Prior successful writes remain saved;
failed/unsent fields stay dirty for remaining-only retry. This is not a transaction
across all controls.

There is no strategy or compactor-agent selector. The active-context token override has an explicit
public numeric-setting exception; other credential-name checks stay in force.
Old strategy settings are not imported. The retired built-in Memory Compactor's installed folder is deleted at
startup (`20261118_remove_retired_built_in_agents`); its runs stay.
The card retains full-width controls and stacked navigation on narrow screens.

See [core memory design](../../autobyteus-ts/docs/agent_memory_design.md) for
summary format, retry ownership and current storage boundaries.

## Server Migrations: Status Evidence

Settings -> Server Migrations consumes the server-owned migration-record
projection. A completed attempt exposes one nullable plain-text summary in the
canonical form `Scanned N; migrated N; skipped N; failed N.` together with its
status, attempt/timing metadata, concise error, and detailed-log path. A record
with no terminal attempt may have no summary.

The table renders that summary as opaque text; it does not parse counts, accept
the released `summary_json` shape, or expose expandable item details. The
runner's per-attempt filesystem log remains the detailed evidence destination:
it contains the four counts and every item diagnostic returned by the
migration definition, while the database, GraphQL response, store, and Settings
table stay independent of source cardinality. The displayed `logPath` is a
reference only; the frontend does not read or validate historical log files.

## Server Migrations: Recovery Actions

Settings -> Server Migrations renders recovery policy supplied by the server;
it does not derive policy from migration IDs, statuses, or execution metadata.
Each migration status carries one action:

- `MANUAL_RETRY`: Retry is enabled and dispatches the existing retry mutation;
- `RESTART_TO_RETRY`: Retry stays disabled, no mutation is dispatched, and the
  card shows localized guidance that AutoByteus must be restarted for another
  ordinary startup attempt; or
- `NONE`: no retry action or restart promise is presented.

The restart-only guidance is available in English and zh-CN. It describes the
actual startup runner path, not a frontend workaround: a failed or stale
required startup-only migration may run on the next ordinary application
startup, while direct manual execution remains unavailable. Transport and UI
state retain the non-null server action; `canRetry` remains true only for
`MANUAL_RETRY`.

## Server Settings: Live Response Streaming

Settings -> Server Settings -> Basics contains a node-bound **Live response
update interval (ms)** card. It controls the sole normal WebSocket content
cadence on the server selected by the current window; it is not a per-agent,
per-team, runtime, provider, or frontend-renderer preference.

- `getEffectiveStreamingContentFlushIntervalMs` returns the bound server's
  effective value. An absent or invalid direct configuration resolves to the
  recommended default of 500 ms without writing configuration merely because
  the card loaded.
- Save accepts only whole milliseconds from 100 through 2,000 and persists the
  canonical `AUTOBYTEUS_STREAMING_CONTENT_FLUSH_INTERVAL_MS` setting through the
  existing server-setting mutation. Reset writes 500 ms.
- A successful change affects the next newly opened content window on active
  and future streams without restarting the application or server. A window
  already in flight keeps the interval captured when it opened.
- The value configures the pipeline's one content scheduler only. The same
  per-connection pipeline also forwards first/changed `AGENT_STATUS` payloads
  and suppresses exact repeats by enriched standalone/member/task identity;
  that status policy is not a user-tunable cadence setting. Reconnect creates a
  fresh status baseline, and canonical runtime subscribers remain unfiltered.
- Smaller values display live progress more frequently; larger values reduce
  transport and UI update work. The frontend adds no second cadence timer.
- Loading, mutation, validation, and unavailable-node failures remain explicit.
  Rebinding the window reads the newly bound server's effective value, so two
  nodes can legitimately retain different settings without cross-node leakage.

## Server Settings: Received File Size Limit

`AUTOBYTEUS_RECEIVED_FILE_MAX_MB` (autobyteus-587) is the largest file this node accepts from another node with a
message or delegation, in whole MiB: default 2048 (2 GiB), allowed 1–4096. The sending node asks for it before it sends
anything and refuses a larger file; this node enforces it again on every piece. Terms are in
[GLOSSARY.md](../../GLOSSARY.md) "Received Files". It is an ordinary predefined server setting, set like the context
file limits below.

## Server Settings: Claude Runtime

Settings -> Server Settings -> Basics contains a node-bound **Claude runtime**
card (`components/settings/ClaudeRuntimeCard.vue`), placed after the Codex full
access card. Its one switch, **One-hour prompt cache**, asks Claude Code to keep
the conversation cache for an hour instead of 5 minutes when Claude Code is
billed through API credits or an API key.

- The switch reads `CLAUDE_AGENT_SDK_ONE_HOUR_PROMPT_CACHE` from the
  server-settings store. Never saved (absent) or any value other than `false`
  shows it on, matching the server default.
- Toggling saves `true` or `false` through `serverSettingsStore.updateServerSetting`
  at once. The switch is disabled while saving; on failure it returns to the
  previous state and shows the error under the notes.
- The card explains the cost trade-off in plain words (writing costs a bit more,
  reading the same; it saves money when agents wait more than 5 minutes), notes
  that agent conversations on a Claude subscription do not change, that a
  `promptCacheTtl` in the user's own Claude Code settings takes precedence, and
  that the change applies to Claude agent sessions started afterwards.
- Server behavior, precedence and the Claude Code variable are described in
  [LLM Management: Claude Agent SDK Prompt Cache Lifetime](../../autobyteus-server-ts/docs/modules/llm_management.md#claude-agent-sdk-prompt-cache-lifetime).

## Server Settings: Internal Agents

Settings -> Server Settings -> Basics contains an **Internal agents** card
(`components/settings/ShowInternalAgentsCard.vue`) with one switch, **Show
internal agents**. Internal agents are the system's own helpers, such as the
Model Router (an agent definition with `"internal": true`).

- The switch reads `AUTOBYTEUS_SHOW_INTERNAL_AGENTS` from the server-settings
  store; never saved (absent) shows it off, matching the server default.
- Toggling saves `true` or `false` at once, then reloads the agent definitions
  (`agentDefinitionStore.reloadAllAgentDefinitions`) and the run history
  (`runHistoryStore.refreshTreeQuietly`), because the server applies the setting
  on the next read. On failure the switch returns to its previous state and
  shows the error.
- While on, the Agents page marks internal agents with an **Internal** badge
  (`AgentCard.vue`).
- Server rule and the surfaces it covers:
  [Agent Definition: Internal Agents](../../autobyteus-server-ts/docs/modules/agent_definition.md#internal-agents).
- Tests: `components/settings/__tests__/settings/ShowInternalAgentsCard.spec.ts`,
  `components/agents/__tests__/AgentCard.spec.ts`;
  `tests/e2e/agent-definitions/internal-agents-probe.mjs` (`pnpm test:e2e:internal-agents`, after a
  server build) drives the Agents page, featured picker, run history and the
  switch in a real browser against a real node with a file-authored internal
  agent.

## Server Settings: GitHub (moved)

GitHub is no longer set up in Settings: Server Settings → Basics has no GitHub
card. Integrations (GitHub first) are imported, connected and given to agents on
the [Integrations page](./integrations.md).

## Nodes: Manage Nodes (sections)

Vocabulary ([Glossary](../../GLOSSARY.md#nodes)): a *node* is one server with its node ID
(`nodeId`, `srv_…`); a *peer* is a remote node registered with this node; an *entry* is this
desktop's (or phone's) own record of a node it can open, with its own entry ID (`entryId`).
In the web code `nodeId` always means a node's ID; windows, registry changes and the phone
session refer to an entry by `entryId`.

Nodes -> Manage Nodes (`components/settings/NodeManager.vue`, tabs Manage Nodes, Memory Sync,
Phone Setup, Docker Guide) is where the owner sees every node once, controls a node
with its access code, and pairs nodes so their agents work together (one-nodes-tab; since
autobyteus-661 the approved structure of the design repository's
`tickets/done/extensions-ui-516/ui-ux-spec.md` and `tickets/done/private-network-661/ui-ux-spec.md`).
There is no Remote Collaboration tab; `?nodeTab=remoteCollaboration` opens Manage Nodes. The
server side is described in the server's `docs/modules/remote_collaboration.md`. Its look is
the approved design repository's `tickets/done/manage-nodes-professional/ui-ux-spec.md`
(autobyteus-363); behavior, states and copy are those of 268 and 305. The two node lists, their
rows, texts and widths are those of the design repository's
`tickets/done/controlled-paired-nodes-950/ui-ux-spec.md` (autobyteus-950), which replaces 363's row.

- **Layout.** Sections top to bottom, each a white card (`border-slate-200`, `rounded-2xl`), each
  node in exactly one: This node · Asking to pair (only while someone asks) · Controlled nodes ·
  Paired nodes · Found on your private network, or Found on your VPN (only while joined) ·
  Found on your local network.
  The two node lists are CSS size containers (`.nodes-card`, `container-type: inline-size`), and
  their column headings and rows share one set of columns, set in `NodeList.vue` and used by
  `NodeRow.vue`, by the card's width, not the window's: from 60 rem Node · Version · Auto-update ·
  Pairing · actions (Paired nodes: Node · Owner · Agents · actions), from 44 rem the same table
  tighter, and below 44 rem no headings, the name and actions on the first line, the address under
  them, then each value with its label. The other parts lay out by their own card's width too,
  never the window's (the window's width says little about a card: the app's sidebar takes
  320 px): stacked below 36 rem of the card, side by side from 36 rem. They are This node's
  private-network line and access-code panel, Asking to pair, both Found lists and Pair by address
  (container queries in `PrivateNetworkCard.vue`, `NodeCodePanel.vue`, `LocalNetworkFoundCard.vue`,
  `PairByAddressPanel.vue`; autobyteus-661 F-PC-01, UI-001). The add band follows the same rule at
  its own breakpoints (below).
- **One control per action, one note shape** (extensions-ui-516, autobyteus-950): Pair is the only
  pairing control and Unpair the only way to end a pairing; Remove gives up control. There is no
  collaboration switch, no trust switch and no disconnect icon. Actions are words (blue to do,
  dark grey to end). Every line under a row is one note (`NodeRowNote.vue`: a colored dot, the
  text, its link right after it): there only when something needs a look, can be done, or was just
  done, so a healthy row has none. Words carry the meaning.

- **This node** (`components/settings/nodes/ThisNodeCard.vue`): the window's node (name, type,
  address); its private-network line (`PrivateNetworkCard.vue` part `thisNode`). It shows only the
  network providers installed on the node (autobyteus-737 REQ-014; `extensionsStore.networkProviders`,
  found by `provides: "private-network"`, never by id): with none, "No network provider is installed
  on this node." and "Install one in Extensions" (to the Extensions page's "Network providers"
  group); with one, "Provider: Tailscale" and its state (installed but off, the network's own
  message while not ready) with "Open Tailscale", or, joined, the network named by the provider
  ("On Tailscale · <account>") and "Visible on my private network". Installing a provider happens on
  the Extensions page only; "Visible on my local network" (`LocalNetworkVisibility.vue`,
  asking to allow the local network first, `LocalAllowPrompt.vue`). While on, it shows "Visible as
  <name> at <address>": this node's local-network address with the port of the window's node (its
  URL's port), never the app page's own port.
  A **routed** provider (the extension's `networkKind: "routed"`, today **Your VPN**; autobyteus-736,
  `stores/ownVpnStore.ts`) uses the VPN the node's computer is already on, so the same card says what
  it sees there: no VPN; one VPN with "Use this network"; several VPNs, one offer each; a different
  VPN than the one used before, offered and never used by itself; or the VPN app disconnected (the
  node uses it again by itself when it returns). In use it reads "On Your VPN · <VPN address>", with
  "Visible on my VPN". While joined (either kind of provider) with another network provider installed,
  the card links "Switch to <name>": `ProviderSwitchDialog.vue` lists what changes (peers paired over
  the old provider, nodes this computer reaches over it, a window that would lose the node, the VPN to
  choose when several are connected), and the node finishes the switch even if this window loses it. In owner windows (the
  desktop's own node, or a node this desktop holds a key for) also:
  - **Controlled by** (`ThisNodeControllers.vue`, `stores/thisNodeAccessStore.ts`): the node's
    owner credentials (`GET /rest/node-access/owner-credentials`): name, since, last used;
    "This AutoByteus" is the entry the node marks `current` (on the desktop's own node, the
    launch credential, listed first). Revoke (any other entry) asks inline, then
    `DELETE …/owner-credentials/:id`.
  - **Create access code** (`NodeCodePanel.vue`), shown only when the node reports an address
    another computer reaches (`GET /rest/node-access/access-codes/address`): the node makes the
    code (`POST /rest/node-access/access-codes`), shown with its QR, Copy, a 30-minute countdown
    and the password warning; "Used" once a new entry appears in Controlled by. While Your VPN is in
    use, a line says the code carries the node's VPN address. The panel shows the code's default
    address; the code also names the node's addresses on the local networks it accepts
    (autobyteus-944).
- **Asking to pair** (`PrivateNetworkCard.vue` part `requests`): requests from nodes this
  AutoByteus does not control, by account over the private network or "<name> at <address>" by
  plain address; Accept / Reject.
- **Two lists** (`stores/nodeListStore.ts`, `components/settings/nodes/NodeList.vue`,
  `NodeRow.vue`), each node in one, by **control**, whatever its pairing record says
  (autobyteus-950): **Controlled nodes** (a desktop entry: controlled, or added by address and
  still needing a code, or a computer made here; Add a node above it) and **Paired nodes** (a
  peer of this node only; Pair by address above it, `PairByAddressPanel.vue`, with this node's
  requests by address: waiting with Cancel, declined with Pair again and Remove). A browser
  window has no desktop list: it says so instead of saying that he does not control the nodes,
  and has no Control, Open or automatic update there.
  Two stored lists keep their owners: the desktop's list (`nodeStore`, the
  windows this desktop can open, addresses as the desktop reaches them) and this node's peers
  (`remoteCollaborationStore`, the nodes its agents may use, addresses as this node's server
  reaches them). The page joins them by node ID (`srv_…`): a desktop entry remembers its
  node's ID (`NodeEntry.nodeId`, learned by the window's identity probe of
  `/rest/remote-access/status` and stored with the registry change `identify`). The desktop's
  list is stored in `userData/node-registry.json` (in browser mode, the browser key
  `autobyteus.node_registry`); each entry has its own `id`, the entry ID that windows and
  registry changes refer to as `entryId`. A node never
  reached is its own row until it is reached. A row's name is the peer name when the node is
  a peer, the desktop label otherwise. Two desktop entries of one node join into one row.
- **A node this app controls is the owner's own** (autobyteus-950). A pair made by a request says
  `teammate`; when the page reads a listed, paired node with this app's access, the connector
  corrects both records to `own` (`markOwn` in `nodeCollaborationConnector.ts`,
  `markPeerNodeOwn` on each node), beside the row, which does not wait for it.
- **A row** (`NodeRow.vue` places its parts; `composables/useNodeRowState.ts` works out its
  facts). Name column (`NodeRowName.vue`): a dot (reachable now, not reachable, a different node,
  checking, a stopped computer), the name (click to rename; the embedded node's is not editable),
  "computer" with its state for a computer with AutoByteus (made here, or said by the pairing
  record; the server's [Computers](../../autobyteus-server-ts/docs/modules/computers.md)), and
  the address.
  - In **Controlled nodes**: the server version and automatic update (below), the pairing cell
    (`NodeRowPairing.vue`: "Paired · Unpair" with what the node shares under it, or "Not paired ·
    Pair"), and **Open** (where the app can open windows) and **Remove**. Every such row has both,
    whatever its pairing record or state says, except that this computer's own node has no
    Remove, nor has a computer made here in this computer's own window (the app would add it
    again; Delete in Computers removes it).
  - In **Paired nodes**: the **Owner** ("You" for an `own` record or the owner's own account,
    else the account, else "–"; `nodeOwnerOf` in `stores/nodeRowStatus.ts`), what the node
    shares, **Control** and **Unpair**. Control (`NodeTakeControl.vue`, desktop windows, hidden
    only when the account is known to be another person's) opens the access-code field under the
    row. The row stays in Paired nodes until the node accepted the code, then stands in
    Controlled nodes, still paired, in view and focused, and says once that it is controlled
    (`hold`, `release` and `showMoved` in `nodeListStore`). Add node with a paired node's code
    does the same and says so before the click.
  - **Pairing.** Pair on a controlled node is one click, both sides, no confirmation
    (`nodeChangeDialogStore.pairDirect`). The address this window uses for the other node decides
    the network (autobyteus-944). This node is asked about it
    (`GET /rest/node-access/local-network`): on one of its local networks, the pair goes by that
    address, and while this node does not accept connections from that network, the row asks to
    allow it first (`LocalAllowPrompt.vue`; `allowLocalNetworkFirst` in
    `services/nodeCollaboration/nodeChangePlan.ts`). For any other address, when both nodes are
    joined to the same private network (each node's own `privateNetwork` read fresh from its
    server: this node's machine, and the other node's machine in this node's list), the grant
    names this node's machine and this node pairs at the other's machine, through its network
    relay, so both records keep the other's machine (autobyteus-661 PC-F2); otherwise the pair
    goes by plain address. A pair over a private network says "Paired over Tailscale" (the
    provider's name from the extension list, else its id) in the tooltip of "Paired" and in the
    connection details, and "Tailscale is not on" under the row, with a hollow dot, while that
    provider is not the one on (autobyteus-737 REQ-016).
  - **Unpair** asks under the row, in two lines: what ends, and what can be done after it
    (`NodeUnpairQuestion.vue`). `nodeChangeDialogStore.unpair` then unpairs both sides of a
    controlled node, or removes this node's record of another one, which tells it. A node that does
    not answer cannot be told and keeps its own record of this one until the two are paired again.
    While Pair, Unpair or Remove runs, the row shows only that. After an Unpair that did
    everything, what the other node answered before is dropped, so the row says "Not paired"
    without asking again; any other end asks the row again.
  - **Before node keys** (`peer.paired` false): "Paired before the update" with Pair again (a
    controlled node: one click; another one: their Accept). In Paired nodes it can also be
    unpaired, except while Pair again waits or runs.
  - **Needs connecting** (a listed node this desktop holds no key for): a note with its
    access-code field (`NodeAccessNotice.vue`, `NodeCodeForm.vue`; a bare setup code from an
    older node is still accepted). "How to get one" opens the three ways: in its own AutoByteus
    window, `autobyteus-docker access-code --name <node>` for a Docker node (whose name
    `autobyteus-docker status` lists; the app's own name for the node is not the launcher's, so
    it is never put into the command, autobyteus-22), and the server install's command.
  - **The line of a row** (`stores/nodeRowStatus.ts`, by priority): a step not finished [Try
    again]; not reachable with its cause [Check again]; a different node [Change address]; paired
    only by the other node (information, the action is the row's Pair); a pairing the other node
    does not know [Pair again]. A node that is simply not paired has no line.
  - When the pair works, what the node shares opens one panel under the row with the offer list
    and the connection details (`NodeConnectionDetails.vue`): both directions with the address
    each side uses, Change address, the node ID and Check again.
- **When nodes are asked.** Every row when the tab opens, when a request to pair is accepted (here
  or on the other node) and after the private network's provider is switched. One row when it is
  added, on Check again, and after a change to it: an access code, a new address, a pair made on a
  controlled node's row, or a Remove or Unpair that does not finish. A finished Unpair asks nothing:
  what the other node answered is dropped and the row says "Not paired" (a row still being read is
  asked again).
  No row is polled, except a row's server update line while an update runs (below). "This node → it" is this node's server asking the peer
  (`remoteCollaborationOffersStore`, `peerNodeOffer`, with the unreachable reason); the
  window reads the other node's peers through its own settings API
  (`services/nodeCollaboration/nodeCollaborationApi.ts` over `directNodeApolloClient.ts`),
  and asks it `peerNodeAvailability(this node)` for "it → this node". Each ask takes a token
  per row; a stale answer is ignored.
- **A remote node's server and its in-place update** (`components/settings/nodes/NodeServerUpdate.vue`,
  `stores/nodeServerUpdateStore.ts`). For each controlled remote row the window reaches, the
  version column shows the node's server version from its `GET /rest/node-update` (DESIGN.md rule
  9 exception, C1), with "Update to …" or its progress under it; results, refusals and blockers
  are a note under the row. The component renders both parts (`part="cell"`, `part="notice"`);
  only the cell asks the node, so it is asked once per row. It is asked when the tab opens and when this app's version becomes known; idle rows are
  not polled. When the node is older than this app, the cell offers **Update to
  `<version>`** (tooltip "Same version as this app"). When it is newer, it says "Newer than this app.
  Update this app." The click sends `POST /rest/node-update` at once, as the approved
  scenario has it (no confirmation dialog), and nothing else starts an update.
  - While an update runs, the cell shows its step (checking, downloading, preparing,
    restarting), asking every 2 s. While the node does not answer during its restart, it
    shows "Restarting…" for up to 5 minutes, then "Not reachable. Last known: updating to
    `<version>`." and asks every 10 s, so it recovers by itself.
  - It then shows "Updated to `<version>`." or "The update to `<version>` did not
    happen." with the node's own reason, in English as the node sends it. A
    `NEEDS_NEW_IMAGE` refusal adds a Copy command button for
    `autobyteus-docker upgrade --all --tag <version>`.
  - A node whose server has no starter cannot update in place, so it shows no button. A
    desktop app's node shows its version: the app starts its server with its own
    release (`AUTOBYTEUS_RELEASE_VERSION`), which `GET /rest/node-update` answers as `version`
    (autobyteus-685 E3-2). A server with no version given (a development server) shows
    "Unknown". When a Docker node's starter does not answer, the cell shows "Unknown", and a
    note shows the server's message.
  - A node that cannot update in place shows its version, no button, and the node's reason
    (`updateBlocker`). For example, a node made by an older launcher has no server-packages
    volume: "Reinstall the launcher, then run: autobyteus-docker upgrade --all".
  - A node whose server has no `/rest/node-update` route shows "–" (read as "Not reachable.")
    in its reachable row, with no special case for old releases. That includes any Docker node on
    an image from before in-place updates (before v1.5.11-beta.6), until the owner moves it
    to a newer image (`autobyteus-server-ts/docker/README.md`, "Update a node's server in
    place").
  - The embedded node's version shows "–"; the desktop updater updates it.
  - **Update automatically** (`NodeAutoUpdate.vue`, `stores/nodeAutoUpdateStore.ts`,
    autobyteus-356): a switch in the Auto-update column, desktop windows only, shown when
    the node can update in place or while it is on. It is the desktop registry field
    `NodeEntry.autoUpdate` of the row's first entry (`set-auto-update`, remote entries only),
    never a node setting. With it on, the desktop's main process updates the node to this app's
    version when the node is older (`electron_packaging.md`, Automatic Node Updates). A note
    under the row then says "Updated automatically to `<version>`" (only on the visit on which it
    is new; after that the version says it) or "Automatic update failed. Nothing was changed."
    with the node's reason (IPC `node-auto-update:get-state`,
    `node-auto-update:mark-read`, broadcast `node-auto-update:changed`); the server's note does
    not repeat that result. A failure for a version the node already runs, or has
    passed, does not stay (autobyteus-412): whenever the cell has a new answer from the node
    while the outcome is a failure, it asks the desktop to check again (`node-auto-update:recheck`,
    switch on or off). The main process asks the node about the failed version and drops the
    failure if the node has reached it; the row then shows no automatic outcome, and the
    server's note shows as it would without one (for example "Updated to `<version>`." after the
    cell's own update).
- **Add a node** (`AddNodePanel.vue`, the band under the Controlled nodes header): Address, Name,
  Access code, Add node in one form. The band lays out by the Controlled nodes card's width, not
  the window's (the card is a CSS size container, `.nodes-card`; autobyteus-685 C-2, 661 F-PC-01):
  one column below 36 rem of the card; from 36 rem the address takes the whole line, the name and
  the access code share the next, Add node beneath; from 56 rem one line, the address the widest.
  Each input shows its whole placeholder wherever the band has more than one column. An access code
  (`utils/accessCode.ts`) names a default address and may name others, the node's local-network ones
  (autobyteus-944). Pasting a code fills the default into an Address field the owner has not typed in.
  A typed address is used when the code names it; one it does not name is refused with the code's
  addresses, and nothing is sent. An empty field means the default. Add node checks the code (not a
  code, expired, an address it does not name, already listed), makes
  sure the node at that address is the code's node, lists it and exchanges the setup code inside
  for this app's owner credential (`composables/useAddWithAccessCode.ts`, "Reaching the node at
  …", "Connecting to … as its owner…"; a used code removes the entry again, and the list leaves
  the entry out until the node accepted the code). While the address that
  will be used is a private-network one, Add waits until this computer's node has joined
  (`NodeJoinFirstNotice.vue`). A "Needs connecting" row uses its own address, which the owner put
  into the list himself, not the code's, and "join first" goes by it.
  The exchange, like every request the desktop's main process sends to a node (the revoke on
  Remove, the owner check, node update status), takes the windows' route
  (`electron/privateNetwork/nodeRequestFetch.ts`, its own in-memory session whose proxy
  `PrivateNetworkProxy` sets): a private address of this computer's node's network goes through
  that node's relay, every other address DIRECT. A node that is not reached reads in plain words
  ("No answer from that address.", "No answer within 20 seconds."), never "fetch failed"
  (`connectRefusalText`). Without a code the node is listed and its row asks for one.
- **A credential the node no longer accepts** (another desktop revoked it in Controlled by): a
  window that gets 401 `NODE_CREDENTIAL_INVALID` (or the viewer's 4403 `NODE_CREDENTIAL_REVOKED`)
  only reports it (`nodeAccessStore.reportRefused`); the main process checks with its own owner
  request (`GET /rest/node-access/owner-credentials`) and forgets the credential only on that 401
  (`NodeConnectService.checkCredential`; a timeout or 5xx keeps it). The row then needs connecting
  (its code box, no Pair), and the node's window shows "This desktop is not connected to this
  node. Connect it on the Nodes page." instead of the raw 401. The same text replaces the 401
  `NODE_CREDENTIAL_REQUIRED` its later requests get (no credential is held any more, or the node
  was never connected), also after a reload and in the viewer (4401); that answer is not reported.
  Only a desktop window on a remote node does this; the embedded node's window, a browser and a
  phone keep their own handling. An address already in the list,
  whatever its node's state, or another address of a listed node (by node ID) is not added
  again: "This is X, already in your list." Adding does not open the node's window and does not
  pair it: the row's Pair does.
- **Found on your private network / your local network** (`PrivateNetworkCard.vue` part
  `found`, `LocalNetworkFoundCard.vue`; `stores/privateNetworkNodesStore.ts`): nodes in neither
  list. Someone else's node: Pair, then "Waiting for … to accept" with Cancel, or "… declined" with
  Pair again. A machine of your own account that this AutoByteus does not control is flagged
  ("You did not add this node…") and comes under control only with its access code (Control, the
  code inline). A node found on both networks is in both lists, each row with that network's address:
  the row clicked says which network Pair and Control use (autobyteus-944). The row's address is the
  one saved, and nothing switches it to the other network later: a node controlled or paired from its
  local-network row is reached only where that address works, so take the private-network row for a
  node to be reached away from this network. On a local-network row,
  Control needs a code that names that address, and Pair asks first to allow the local network while
  this node does not accept it. The two lists are looked for apart, neither waiting for the other.
  When the local card appears, and at its arrow, it asks this node 5 times, one after another (each
  about 1 s), and stops when the card goes. While one row of a node is asking, its Pair in the other
  list is disabled; a new request replaces one still waiting from the other list.
- **A VPN the owner runs** (the extension's `ownerRun`, today **AutoByteus VPN**; autobyteus-945). While
  it is not started or joined, its Extensions card reads "Not set up" (grey) and the Nodes card "Not set up
  yet." with "Open <name>"; installing it in this window opens its settings. Everything is done on the
  extension's own page, phones included; its bridge can open Phone Setup or the Nodes page (`openPage`) and save
  a `.conf` file (`saveFile`; `services/extensions/extensionPageBridge.ts`). Set up, the Nodes card reads "On <name> ·
  <VPN address>" with "Visible on my VPN", on by default, and **Found on your VPN** lists the network's other
  nodes with Control and Pair. Switching to it before it was set up does not wait for a network: its settings
  open afterwards, and a window that reaches the node only through the other provider cannot switch. Switching
  away from a running server names the devices the VPN ends for. Turn off and Remove show the extension's own
  warnings.
- **Found on your VPN** (`VpnFoundCard.vue`, routed providers; for a VPN the owner runs see above): nodes in neither list that turned on
  "Visible on my VPN", found by asking every address of a VPN range of /24 or smaller on ports 29695
  and 8000. A VPN says nothing about whose node it is, so each row offers Control (access code) and
  Pair (its owner accepts). A larger range, or one the VPN does not say, shows how to add a node by
  its access code or pair by address instead.
- **A link to one extension** (`/settings?section=extensions&extension=<id>`; the application notice of autobyteus-72,
  a Windows share link, the first start on Windows): its card comes into view as soon as the list knows it, for Computer
  Engine its Shared folders when they are on the page. An installed extension's settings open first; one that becomes
  installed later opens and comes into view again. A poll of the list in between scrolls nothing. With `add=phone` or
  `renew=<device>` beside it (Phone Setup on a VPN the owner runs; autobyteus-951), the named extension's page frame
  reads them once, takes them out of the address and tells the page to open that panel (`open` in its first message,
  `ExtensionPageFrame.vue`).
- **Extensions that give agents something** (`ExtensionCard.vue`, `ExtensionKitUse.vue`): the card of an installed
  extension that brings tools or skills says what it gives ("Gives agents: 6 tools and 1 skill") and which agents have
  it ticked ("Used by", from the agent definition store). Other cards show neither line. Ticking is done on the agent
  ([Agent Management](./agent_management.md#extensions)).
- **Extensions → Network providers** (`ExtensionCard.vue`): one provider is on per node, so turning a
  second one on opens the switch dialog above. On a node in a container, Your VPN is "Not available on
  this node": the container cannot see the computer's VPN.
- **Extensions → Shared File System** (`ExtensionCard.vue`, autobyteus-834; not in a group): one folder of one computer,
  used at the same path on the owner's other computers (macOS and Linux; not on Windows or a node in a container). The
  card holds the extension's own page (`ExtensionPageFrame.vue`), where the owner shares a folder, connects to one, stops
  sharing or disconnects; each computer asks for its administrator password once. **Turn off** asks first when the
  extension says what will stop, and **Remove** says that the files stay on the computer that shares them
  (`ExtensionDialogs.vue`). Server side:
  [extensions.md](../../autobyteus-server-ts/docs/modules/extensions.md#shared-file-system-shared-file-system) and
  [file_shares.md](../../autobyteus-server-ts/docs/modules/file_shares.md).
- **Extensions → Desktop Control** (`ExtensionCard.vue`; not in a group): lets agents see and operate the desktop of
  the user signed in on this computer (Linux x64, GNOME on Wayland; extension contract 8, so an older AutoByteus shows
  "Needs a newer AutoByteus"). The card holds the extension's own page. **Allow control** opens the desktop's own
  window, where the user turns on "Allow Remote Interaction" (off at first) and keeps "Allow Clipboard Access" and
  "Remember This Selection"; anything left off is named on the card. While an agent uses the screen the card names it
  and offers **Stop**, as the desktop's own sign in the top bar does; after a stop no agent reconnects until **Resume**.
  Control also ends after 2 minutes without use and when the screen locks. **Forget permission** and **Remove** revoke
  the permission. Where the user's desktop is not one the extension declares (from 2.0.1 GNOME 48 or newer with
  Wayland), the card has no Install and says what it works on and what this computer runs, or that AutoByteus sees no
  desktop here (in the Windows app's own window: that it runs Windows). A missing system package is named with its
  install command and **Check again**; in an installed one another or too old
  desktop reads "Not available on this desktop", and a node in a container "Not available on this node". Only agents
  with Desktop Control ticked under Extensions can use it (the Computer Use Operator has it), never an application's
  agents. The desktop tools and their skill are the extension's own
  ([extensions.md](../../autobyteus-server-ts/docs/modules/extensions.md#tools-and-skills-for-agents)).
- **Extensions → Computer Engine** (`ExtensionCard.vue`, autobyteus-770; not in a group, like Voice Input): the
  extension agents' computers run in, a small virtual machine on this computer with Docker inside (server side:
  [computers.md](../../autobyteus-server-ts/docs/modules/computers.md#the-computer-engine)). Its card states what
  Install downloads and the disk it may use before Install, shows the download's progress, and then reads "Stopped:
  starts when a computer starts" while the engine is stopped, even if kept computers exist. Above its page are two panels
  (autobyteus-808, `components/settings/sharedFolders/`): **Shared folders** (`SharedFoldersPanel.vue`,
  `stores/sharedFoldersStore.ts`: AutoByteus-Shared plus up to 10 added folders) and **Computers**
  (`ComputersManager.vue`, `stores/managedComputersStore.ts`: the kept computers with
  New computer, Open, Start, Stop, Edit and Delete, and the agents' temporary computers with Close; a computer With
  AutoByteus also offers Open its AutoByteus, which adds its node to this app's nodes with an access code and opens
  its window, `composables/useControlledComputerNodes.ts`; Delete, and the engine's Remove once it succeeded, remove
  that node from Controlled nodes through the list's own removal, with this app's credential). In another node's
  window, the panels explain that computers are managed in that node's own app.

  In the Windows app's own window (autobyteus-792) the panels also show without the engine, and start with
  **Your AutoByteus**, the app's own WSL Linux: its version, disk use and drive, **Open** (its screen) and
  **Restart**. A Windows folder is shared with that Linux first
  ([Electron Packaging](./electron_packaging.md#windows-autobyteus-in-its-own-linux)). After the app's first
  setup, the first opening of this page installs the Computer Engine when a build is offered.

  In **Shared folders**, choose **Open** to put files in AutoByteus-Shared, or **Add folder** to pick an existing
  folder. A computer gets only the folders requested for it. The default access is **Read**. Choose **Read, write**
  to allow changes and deletions. The panel explains why a folder such as `~/.ssh` is refused. The
  [sharing rules](../../autobyteus-server-ts/docs/modules/computers.md#shared-folders) describe where writing is allowed.
  A new subfolder in AutoByteus-Shared can be used immediately. If a change shows **Waiting for the Computer
  Engine to restart**, choose **Later** to apply it when the last computer stops, or **Restart now** to review
  which computers will close or stop and confirm. Use the row menu for **Copy path** or, for an added folder,
  **Remove from list**. Removal keeps the folder and its files. Running computers keep access until they stop.

  Off, Update and Remove stop the kept computers and remove the
  temporary ones; Update asks first and names what stops; a failed Update (the item's `updateFailure`) shows the
  retry steps under the card's message line (`EngineUpdateSteps.vue`, in the card's `notice` slot: nothing was deleted,
  the computers and their files are kept; Update again; if it fails again, restart this computer and Update again; if
  it still fails, copy the line above when asking for help. They name only the version tried: after a replacement the
  installed version reads "Not set up" until an Update succeeds, SR-025); Remove names the kept computers it forgets. Where no build exists (an Intel Mac) the card says so with its platforms; in the Windows app's own window
  it reads "The Computer Engine is not available for this computer yet." until the engine has a build for the
  app's WSL Linux (`linux-x64`), with the panels still there; on a node in a
  container it is "Not available on this node": "This node runs in Docker; Computer Engine works for AutoByteus
  running directly on a computer." (the container reason takes the extension's name, so it serves Your VPN too).
  An agent's `create_computer` refused with `COMPUTER_ENGINE_UNAVAILABLE` points the user here.
- **Changes on both nodes** (`NodeChangeDialog.vue`, `stores/nodeChangeDialogStore.ts`): Pair
  on a row runs its plan directly, Unpair after its question under the row; a line's fixing button
  (Pair again, Try again) and Remove confirm in the dialog. Remove says in two lines what is lost
  ("You lose control of it, and the pairing ends."; for a node that needs connecting, "It leaves
  your list…") and that adding it again takes a new access code. This app's access is revoked on
  the node (`nodeConnectService.nodeRemoved`); the dialog lists its steps only when one fails. `services/nodeCollaboration/nodeCollaborationConnector.ts`
  plans only the needed steps (Pair: remove a pair left on one side only, then one `pair` step
  that stores both records, each with the other's node key; Unpair and Remove: remove here,
  remove there, remove from the list, and for Remove in the desktop app, revoke this app's
  access) and runs them: this node through its own stores, the other node through its settings
  API, the desktop's list through `nodeStore`. The `pair` step
  has the other node make a grant and this node pair with it at the address this window reaches
  it at (or, when both are joined to one private network, at its machine through the network
  relay). Names follow the peer name rule and get " 2", " 3" when taken there. Pair stops at
  the first failure and keeps what was done (Try again runs what is left); Unpair and Remove
  carry on and say what could not be removed.
  A removal step means "the record is absent" (autobyteus-685 E3-1). A node answering that it
  has no such peer (`PEER_NOT_FOUND`) has it already: this node's unpair tells the other node,
  which removes this node first, so "remove there" then finds nothing. That step is done. A
  failed step says what happened: "<node> refused the change: <reason>" when the node answered,
  the cause ("No answer…") only when it did not. The summary under a failed "remove there" says
  so: "refused to remove this node (<reason>)", or "could not be reached" for no answer only. In
  the desktop app Remove ends with "Revoke this app's access on <node>". The registry IPC
  (`upsert-node-registry`) removes the entry first, then waits for the revocation and answers its
  outcome (`NodeRegistryChangeResult.revocation`). Revoked, or no credential held, is done;
  otherwise the step fails with the node's words or its cause. The list change stands either way.
  Rename (no dialog) renames the peer, then the desktop entry, and stops on a refused name.
- **Causes and the Docker hint** (`utils/nodeConnectionErrorText.ts`): refused, timed out,
  name not found (from here or from the other node), not an AutoByteus node, a different
  node, and a node that refuses the name in the address (`PEER_HOST_REFUSED` or the attempt
  result `host_refused`: "The node at this address doesn’t accept the name {{host}}. Add {{host}}
  to AUTOBYTEUS_ALLOWED_HOSTS on that node, or use its IP address."); "fetch failed" is never shown.
  The window's own probe (`utils/nodeIdentityProbe.ts`, autobyteus-435) reads a node's 403
  `REMOTE_ACCESS_HOST_REFUSED` where it can (the desktop window: Electron does not subject its
  `file://` requests to CORS) and gives `host_refused`, with the words above. A browser window
  cannot read that refusal (it carries no CORS headers, so the request fails): when its readable
  request fails for a reason other than time, it asks the same address once more without reading
  the answer (`no-cors`), and an answer gives `window_refused`: "Something answers at {{host}}, but
  it doesn’t accept requests from this page. If it is an AutoByteus node, allow this page’s address
  (AUTOBYTEUS_ALLOWED_ORIGINS) or the name {{host}} (AUTOBYTEUS_ALLOWED_HOSTS) on it." When a node in a container cannot find an address and
  the first one it tried was loopback, the hint suggests `host.docker.internal:<port>` with
  Use this and a link to the Docker Guide tab. The add form never shows it.
- **The offer.** A paired row's summary ("7 Agents · 2 Agent Teams", "No agents shared", or "Connection
  details" while the offer is not known; `NodeRowPairing.vue`, under "Paired" for a controlled node
  and in the Agents column for another one), with the names as its tooltip, opens the row's panel:
  `RemoteCollaborationOfferList.vue` (Agents and Agent
  Teams side by side from `md` up; a search box when either kind has more than 6) with the
  connection details below it.

## Server Settings: Feature Capabilities

No feature of Settings -> Server Settings -> Basics is switched on or off per
node any more: Applications is always on (autobyteus-774; `ENABLE_APPLICATIONS`
is retired) and Projects has no capability (see `projects.md`). Basics keeps
`ApplicationRunsCard.vue`, the "Show application runs" switch alone (see
`applications.md` › Always On).

`stores/capabilities/createBoundNodeCapabilityStore.ts` remains the store
factory for a node-bound capability: it builds the Pinia store from a store id,
the capability query/mutation documents and their root field names, and a
label. It owns resolution after `waitForBoundBackendReady()`, caching per
`windowNodeContextStore.bindingRevision` (invalidated on rebinding; stale
responses discarded), and `setEnabled`, which applies the server-returned
capability and restores the previous state on failure. Feature policy does not
belong in the factory; a new per-node capability is another factory instance,
never a copied store. Its one instance today is **Update checks**
(`ENABLE_UPDATE_CHECKS`, on when absent):
`stores/capabilities/updateChecksCapabilityStore.ts` with its own
`UpdateChecksCard.vue`, the Basics inner-row card without a status badge (see
Notification Center below).

## Notification Center (Update Notifications)

The quiet place where updates of the app, imported GitHub agent packages,
imported GitHub skill sources and (in the desktop's own window) installed agent
runtimes are shown. Nothing opens by itself. Nothing is updated without the
user's Update, except a kind whose **Update automatically** switch the user
turned on (packages, skill sources, runtimes, and the app itself; each Docker
node has its own switch on the Nodes page).

- **Entry.** `components/layout/SidebarNotificationsEntry.vue`: a word pill
  ("3 updates") on the right of the sidebar's Settings row
  (`AppLeftPanel.vue`), or an icon with a count badge above the cog in the
  collapsed strip (`LeftSidebarStrip.vue`). The count is the number of waiting
  (not handled) rows, the app included. When nothing waits but an automatic
  update is unread, the pill reads "N updated" (it stays while the panel is
  open). Solid `sky-700` while any is unread, soft `sky-100` once all are read,
  absent otherwise. Hover or focus lists the kinds and "N updated
  automatically". It shows where Settings does
  (`isFeatureAvailableInRuntime('desktopSettings')`): desktop and browser
  windows, not the mobile client.
- **Panel.** `components/notifications/NotificationCenter.vue` (mounted in
  `app.vue`, teleported, `z-[90]`), fixed on the right side of the whole window
  from the top (368 px, grey `slate-200` surface, a fixed title row with ✕),
  from either entry. One white card per kind (`NotificationSection.vue`:
  Software update first, then by newest waiting update), one row per update
  (`NotificationRow.vue`: waiting rows newest first, then handled), first three
  rows then "Show N more". A row's name or change line toggles its details:
  repository · branch and "See changes on GitHub" (the compare page of the two
  revisions); for the app, the release notes and the Release page; for a
  runtime, that Update runs its own update as Settings → Agent Runtimes does.
  ✕, Esc or a click outside closes it; ✕ and Esc return focus to the entry.
  Opening marks every waiting row and every unread automatic update read on the
  node and in the shell; the "New" dots stay until the panel closes.
- **Automatic updates.** `components/notifications/AutoUpdateSwitch.vue` sits
  under the header of the packages, skill sources and runtimes cards and in the
  Update checks card: one node setting per kind, both places read and write the
  same `stores/updateAutomationStore.ts`. Turning packages or skill sources on
  first opens a danger confirmation (local changes are replaced without asking
  and cannot be restored); runtimes turn on at once. Once on, the card says how
  many waiting updates will be installed within about a minute; with Update
  checks off it says it has no effect. The Software update card has the app's
  own switch (`kind: 'app'`, autobyteus-356): kept by the desktop shell
  (`AppUpdateState.automaticUpdate`, IPC `app-update:set-automatic` through
  `appUpdateStore.setAutomaticUpdate`), off by default, no confirmation, "The app
  restarts by itself" in its explanation, and "only a check you start installs
  new versions" while the app's own checks are off. The same switch is on
  Settings → Updates. Confirmations opened from the panel use
  `ConfirmationModal`'s `layerClass="z-[100]"` so they sit above it, and the
  panel leaves outside clicks and Esc to them.
- **Outcomes** are rows of their kind: "Updated automatically to …" (green,
  unread until seen, with the compare link, or "From <version>" for a runtime
  and the app, and Clear); an automatic failure keeps the row waiting with a red
  box "Automatic update failed. Nothing was changed." and the reason, plus Update
  (Download for the app). The app's outcome comes from the shell's record
  (`AppUpdateNotification.outcome`, `outcomeReason`); an unread `AUTO_UPDATED`
  app row keeps the entry visible and counts in its "N updated" like the other
  kinds (the store's `automaticOutcomeRows` is the one set). A runtime
  whose agents run shows Update at 50 % (`aria-disabled`) and "Update unavailable
  while N agents are running." (with the switch on: "It will be updated
  automatically once no agent is running.").
- **Row actions** run the existing explicit update of their kind:
  `agentPackagesStore.updateAgentPackage`; for a skill source, the shared
  `components/skills/SkillSourceUpdateConfirmation.vue` (also used by the skill
  sources dialog) and then `skillSourcesStore.githubOperation('update')`; for a
  runtime, `updateAgentRuntime` through `useAgentRuntimes`; for the app,
  Download (`appUpdateStore.downloadUpdate`) → progress → Install and restart. A
  failure shows "Update failed. Nothing was changed." with the reason (a
  runtime: the vendor's output) and Try again; a handled row shows "Updated to
  …" and Clear. There is no dismiss or skip.
- **Agent runtimes** show only where the node checks its agent runtimes and
  this window may update them (`showsAgentRuntimeUpdates` in
  `utils/ownNodeWindow.ts`): the node reports `checksAgentRuntimes`, and the
  window is the desktop's embedded window or the node installs its own agent
  runtimes (`agentRuntimeInstallMode` `NODE`, read with the automation
  settings; autobyteus-344), the rule Settings → Agent Runtimes uses for Update.
  While the panel shows runtime rows, `NotificationRuntimeReader.vue` reads the
  runtimes with `useAgentRuntimes({ checkOnRebind: false })` (it never starts a
  check) and lends the readings to the store: running agents, an update
  running anywhere, and how the row's own update ended.
- **Data.** `stores/updateNotificationsStore.ts` is the only place that combines
  the bound node's records (GraphQL `updateNotifications`,
  `markUpdateNotificationsRead`, `clearUpdateNotification(kind, sourceId)`) with
  the shell's app record (`AppUpdateState.notification`, IPC
  `markAppUpdateNotificationRead` / `clearAppUpdateNotification`). The
  `/ws/update-notifications` feed
  (`services/updateNotifications/updateNotificationChangeFeed.ts`, retained
  app-wide by `useUpdateNotificationChangeFeed`) re-reads the records on
  `update_notifications_changed`, the automation settings on
  `update_settings_changed`, and both on `connected`. Both stores drop their
  data when the window is bound to another node. A browser window has no app
  row. `stores/notificationCenterStore.ts` owns open/closed, the "New" dots and
  whether a confirmation opened from the panel is showing.
- **Setting.** Settings → Server Settings → Basics → **Update checks**
  (`UpdateChecksCard.vue`, last card, full width): the node's switch for
  background checks with what it contacts (github.com for packages and skill
  sources; for runtimes GitHub (Codex), downloads.claude.ai, Antigravity's
  updater, xAI (Grok); nodes that manage their own runtimes check npm,
  nodejs.org, Antigravity's installer and xAI (Grok); GitHub downloads and each runtime's own update command
  for automatic updates; no account; the node's GitHub token goes only to
  GitHub, only for private repositories; nothing sent to AutoByteus), an
  amber banner while GitHub asks the node to wait (a wait changes no setting and
  is announced by nothing, so the card re-reads the settings when it opens and
  drops the banner when the time passes) or while checks are off, "How
  often to check" (`UpdateIntervalField.vue`: a whole number and minutes or
  hours, 15 minutes to 24 hours, saved on blur, Enter or a unit change, "Saved"
  for about 2 s; 30 / 30 / 60 minutes by default) and "Automatic updates" (the
  three switches). Runtime parts show only where the panel shows runtimes. On a
  node that installs its own agent runtimes the card names what that node
  contacts for them (the npm registry, nodejs.org, Antigravity's installer and xAI for Grok),
  labels the interval "Agent runtimes (this node)", and the runtime switch
  explains that the node installs the newest version beside the one in use,
  checks that it starts and skips one that does not (on by default there).
  Server behavior: `autobyteus-server-ts/docs/modules/update_notifications.md`.
- **Settings → Updates** (`AboutSettingsManager.vue`) keeps all app update
  controls (the former self-opening `AppUpdateNotice` is gone). It also holds
  the app's own automatic check (`AppUpdateState.autoCheck`, owned by the
  desktop shell, see `electron_packaging.md`): a switch (on by default) and an
  interval (60 minutes by default, 15 minutes to 24 hours, the same
  `UpdateIntervalField`), the line "Automatic checks: every …/off" under Last
  Checked, the status "Check failed" after a failed check and "Automatic checks
  are off" before any check while off. A failed periodic check is quiet (no
  toast, `isQuietBackgroundAppUpdateError`) and adds "The last automatic check
  failed. The next one runs at the interval." A found app update is only
  announced; Download and Install stay the user's actions, unless **Update
  automatically** (below the channel, `AutoUpdateSwitch` `variant="settings"`)
  is on. On [managed Ubuntu](linux-managed-desktop.md), an eligible verified
  update installs and reopens the app immediately, even during agent work.
  An intentional quit stays closed.
  Other desktop installs follow their [native update policy](electron_packaging.md#automatic-app-updates). Windows without the
  shell's checks (browser windows, disabled updates) have no such section.

## Server Settings: Embedding

Settings -> Server Settings -> **Embedding** (`?section=server-settings&mode=embedding`;
sub-navigation Basics · Embedding · Advanced · Migrations) manages the bound
node's embedding models and its Projects' meaning-search indexes. Everything is
node state; nothing is Electron-specific. `ServerSettingsManager` renders the
panel before its raw-settings loading gate, so it has its own loading and error
states.

- `composables/settings/useEmbeddingSettings.ts` owns the data: one read-only
  GraphQL document (`embeddingModelsStatus` + `projectTaskIndexes`,
  `graphql/queries/embeddingSettingsQueries.ts`), read on open and polled every
  2 s while a download, a model preparation or indexing runs and every 10 s
  otherwise, until the panel unmounts. Indexing the server starts on its own
  after a Task write (`embeddings.md`, Index after writes) shows at the next
  10 s refresh and is then polled every 2 s (DEC-015); opening the section
  shows the current state at once. The latest request wins; a rebinding
  starts over with the new node. Reading never starts work. The actions
  (`graphql/mutations/embeddingSettingsMutations.ts` and the existing
  `retryEmbeddingModel`) read the status again at once. A refused or failed
  action shows the server's message (or "Couldn’t reach the server." when the
  request got no server answer) in one red `role="alert"` line above the
  cards until the next action (REQ-010); the pressed buttons come back as soon
  as the action is answered; Download failed, Unavailable and the
  load error keep their own surfaces. Completions are announced in a polite
  live region ("<model> downloaded.", "<model> is ready.", "<Project> indexed.").
- `components/settings/embedding/`: `EmbeddingSettingsPanel` (loading, load
  error, the switch dialog and focus after a switch), `EmbeddingModelCard`
  (models with state, language label, size in decimal MB, on-disk total; Download,
  Cancel, Use this model, Remove with an inline confirmation, Retry),
  `ProjectIndexesCard` (Index all Projects, filter tabs, a name filter above 8
  Projects, Index now, Rebuild with an inline confirmation) and
  `EmbeddingSwitchDialog`. Copy lives in
  `localization/messages/{en,zh-CN}/embeddingSettings.ts` (`settings.search.*`);
  failure reasons come from the server.
- The active model's row shows the server's display state: Ready, Preparing…
  (download bytes or loading), Not downloaded with **Download** (which prepares
  it; no Cancel), or Unavailable with the reason and **Retry**. While the model
  is unavailable every Project shows Unavailable without actions.
- `tests/e2e/llm-providers/embedding-settings-probe.mjs` (`pnpm test:e2e:embedding-settings`)
  drives the section against a real node on a fresh data root, with real
  downloads of the small LEAF-IR model.

## Settings: Agent Runtimes

Settings -> **Agent Runtimes** (`?section=agent-runtimes`, after Key Vault)
lists Codex, Claude, Antigravity, Grok and DeepSeek Harness for the node the
window is bound to.
On a desktop or a server run from source the user installs runtimes; AutoByteus
shows what it finds, checks for newer versions, and starts the vendor's own
update and login commands. A node that runs the AutoByteus server image installs
and updates its own agent runtimes (**node installs**, autobyteus-344; see
below).

- **Rows.** For each runtime the page shows its installed version or **Not
  installed**, its update state (Checking for updates…, Up to date, Update
  available (version X), Check failed), and **Accounts**. Codex, Claude,
  Antigravity and Grok show the emails their own programs report. Where an
  email is unknown the account can still be used. A matching organization
  or workspace helps distinguish two lines with the same email. DeepSeek
  Harness shows the selected key or a link to **Key Vault**. Relayed nodes
  show only the sign-in state. Neither offers local account actions.
- **Finding runtimes.** The page uses the same lookup AutoByteus uses to run
  agents (PATH and the existing per-runtime command settings), so it shows
  exactly what agent runs will use. A runtime that is not installed shows
  "Install instructions" (the vendor's official page) and "After installing,
  restart AutoByteus.", because a runtime installed while AutoByteus runs may
  not be found until a restart. This applies to user installs; see **Node installs** below.
- **Checks.** Opening the page and **Check again** start one check per
  runtime. Each one reads `--version`, the sign-in state and the vendor's
  newest version on its own, so a slow or failing source only marks its own
  row ("Couldn't reach the update source. <Runtime> still works."). Checking
  never switches the account.
- **Grok update channels.** “Up to date on the stable channel” can be true
  for Grok 1.x even when Grok 2.x is available on `unified`. If Grok names
  no channel for a user install, the row simply says “Up to date”. On
  both user and node installs, the row shows a note for `stable` or
  `alpha` when it finds a version newer than that channel's latest
  on `unified`. If that lookup fails, the regular status still applies.
  Update, automatic updates and notifications follow the installed channel.
- **Switch to 2.0.25** (example). Finish running Grok agents and any other
  operation on the row first. The row shows progress and checks again.
  - **Node installs:** click Switch in any window of the node, even a remote
    one. The node installs the version shown from xAI. A new level 4 Docker
    image already includes Grok 2.x on unified, so normally there's no Switch.
  - **User installs:** on the desktop's own node, Switch runs
    `grok update --channel unified`. You need to be signed in (`grok login`);
    check with your administrator first if your organization manages Grok.
    If Grok refuses, the row shows its message and you can try again.
    In a remote window, run the command shown on that node's computer
    instead.
    See [Grok's release notes](https://docs.grok.com/build/whats-new).
- **Update** for user installs (the desktop's own node only) runs `<runtime> update` (for
  DeepSeek Harness, `npm install -g @deepseek-ai/dsh@latest`). The row
  shows the command and the vendor's latest output line. Then it shows
  "Updated from X to Y." and checks that runtime again. A failure, or an exit
  without a newer version, shows the vendor's message and **Try again**.
  Update stays visible but cannot be pressed while that runtime has running
  agents, with the reason "Update unavailable while N agents are running.".
  Application agents count too.
- **Sign in** runs the vendor's login command in a terminal under the row.
  Finish in the browser or follow the terminal prompt. Leaving the page
  does not cancel it: return to the same node, even from another window.
  The close button stops the command; it also stops after ten minutes.
  Sign in on a line to renew it. **Add account** signs in separately,
  lists a new account only after confirmation and never switches to it.
  A duplicate is not added. The application's setup button, where
  available, signs in on the line in use.
- **Switch** changes the account for that runtime on this node. The line
  in use is green when signed in. All agents of that runtime stop. Those
  that were working (in a turn, or with a background task of their own
  running), and those that had stopped at the old account's usage limit,
  then continue by themselves on the selected account; the note says so. Any
  other agent continues at its next message. Each goes on in a new
  session that starts from its work journal. An application's agent is left
  to its application. An agent that could not be stopped is counted in the
  note and keeps the old account until it is stopped; it takes no message
  before that. MCP servers configured in Claude Code stay with their account.
- **Remove** is available only on an added account not in use. Confirm to
  sign it out and delete its local folder. Your chats stay and continue on
  the account in use. The node refuses if an agent still runs on it and
  could not be stopped.
- **Node installs** (`agentRuntimeInstallMode` `NODE`). The description says
  the node installs and updates them itself. **Update** installs the newest
  version beside the one in use and switches to it once it starts; a version
  that does not start is skipped, and the row shows "Version N skipped: it did
  not start on this node." with no Update for it. Update waits while that
  runtime's agents run.
  A missing runtime shows "This node installs it at its next check while
  automatic updates are on (Settings → Update checks)." instead of the install
  link, then "Installing…" and "Installed version X." (or "Install failed. This
  node tries again at its next check."). These are offered in every window of
  such a node, remote ones included.
- **Remote and Docker node windows** show the same rows and statuses, with no
  Update unless the node installs its own agent runtimes (then the note reads
  "That node installs and updates its own agent runtimes; you can update them
  from here.", after the sign-in sentence when the node can open a browser). Each node's server reports whether its runtimes' logins can open a
  browser on its own desktop (`agentRuntimeSignInBrowserAvailable`). A Docker
  node from the AutoByteus server image says yes: its logins open in the
  node's Chromium, visible in the workspace's **Computers** tab. Finish
  there; links in a remote terminal do not open a local browser. On a
  remote node without a browser there is no Sign in or Add account.
- **Layout.** The five-column table appears when the runtime list itself is at
  least about 58 rem wide (a CSS container query). Below that, rows stack with
  visible labels. The rule follows the list's width, not the window's, so the
  table never overflows beside the Settings menu. Windows narrower than about
  1250 px show stacked rows.
- **Data flow.** `composables/settings/useAgentRuntimes.ts` reads the
  `agentRuntimes` query (with the node's `agentRuntimeSignInBrowserAvailable`) every 2 s while a row is checking or an operation is
  running, and every 10 s otherwise. The 10 s read also refreshes running-agent
  counts, so a blocked Update becomes available by itself. Reading never starts
  work, and rebinding the window starts over with the new node. Completed
  updates, switches and sign-ins are announced in a polite live region. Views:
  `components/settings/agent-runtimes/` (`AgentRuntimesManager`,
  `AgentRuntimeRow`). Copy: `localization/messages/{en,zh-CN}/agentRuntimesSettings.ts`.
- **Privacy.** The vendor manages its credentials. The account list and
  identities stay on the node; Settings and failed-turn cards look up
  emails there. The terminal keeps only recent output in memory for
  reconnecting windows, never a saved transcript.
- `tests/e2e/runtime-management/agent-runtimes-settings-probe.mjs`
  (`pnpm test:e2e:agent-runtimes-settings`) drives the section in a real
  browser against a real server on a fresh data root, with scripted runtime
  CLIs and vendor sources (`tests/e2e/fixtures/agent-runtimes-vendor-sources.mjs`).

Server side: [Agent Runtimes](../../autobyteus-server-ts/docs/modules/agent_runtimes.md).

## Settings: Model Routing

Settings -> **Model Routing** (`?section=model-routing`, right after Agent
Runtimes) turns Model Routing on or off for the node this window is bound to and
shows what its Model Router was asked and how it answered (server side:
[Model Routing](../../autobyteus-server-ts/docs/modules/model_routing.md)).

- **Header.** The one switch (`setModelRoutingEnabled`, autobyteus-675), with a
  description of when the router proposes a model: a delegation without a
  usable default or a run at its usage limit. The switch defaults to off
  unless a model is already configured. Turn it on first. Without a model
  (`ROUTER_NOT_SET`), that opens **Configuration** and asks for one. The
  switch stays on but routing waits for a model ([contract](../../docs/model-routing-contract.md) § 3).
  Below it, **Auto-approve**
  (`setModelRoutingAutoApprove`, server setting
  `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE`, default off; shows the saved value
  even when disabled and applies only while Model Routing is effectively on): on, a run at its usage limit switches to the
  router's proposal by itself, and a peer's router decides a delegated start at
  once; off, the person confirms on the failed turn's card or the delegation
  card. Same-node delegated starts do not wait for confirmation. Application
  chats always require a person to switch. **Router time limit (minutes)**
  sets a limit of 1–30 minutes (default 10) for new requests only
  (`setModelRoutingTimeLimit`). While off, the saved limit remains visible but
  disabled. A delegation may have less time if its tool
  call expires sooner. The status strip identifies a remote node and calls
  out a live problem first (missing runtime, signed out, unavailable or blocked
  model). If active, the router can instead show its most recent relevant
  request failure, with **See** to inspect that request. **Talk to the
  router** (`openModelRouterAgent`) opens the router's run in the chat.
  A [runtime choice](../../autobyteus-server-ts/docs/modules/agent_tools.md#choosing-the-launch-of-a-delegated-run)
  in `delegate_task` bypasses the router for that entire launch, even when only
  one member was named. It adds no router request and does not change the switch.
- **Tabs** (`?tab=`): **Configuration** (`setup`), **Decisions** (`decisions`),
  and **Runtimes** (`runtimes`, the "Agent runtimes now" section).
- **Configuration** (autobyteus-313): the router's launch configuration with the
  app's launch controls, the same as on New chat and in run Settings:
  `ChatModelMenu` (runtimes grouped with model counts, search, "<model>
  <runtime>" labels), `ChatThinkingControl` and one `ChatModelOptionControl` per
  other model setting (e.g. Codex Fast mode). `modelRouterLaunchControls.ts`
  adapts the status's `routerLaunch` to them: a model choice saves runtime, model
  and the model's settings made explicit (`explicitChatModelConfig`, as
  `chatDraftStore.setModel`); a thinking or option change saves the launch with
  the new settings. Each change is one `setModelRouterLaunch(runtimeKind,
  llmModelIdentifier, llmConfig)`; a refused one shows the server's message and
  keeps the saved launch. The controls are inert and dimmed while Model Routing
  is switched off or a save runs. While off (`OFF`), a hint points to the
  switch and the saved model stays visible. Saving a different launch stops
  the old process and switches the same router run in place. Further edits
  before Talk or a new request change the pending selection on that run.
- **Names** (autobyteus-313): the page names runtimes and models as the rest of
  the app does (`modelRoutingNames.ts`): a runtime by its one name
  (`agentRuntimeName`, "Claude Agent SDK"; `GLOSSARY.md`, Agent Runtimes), a model
  with its runtime as the model menu does (the catalog's model label and the
  runtime's name, "claude-sonnet-5-5 Claude Agent SDK"), on Configuration,
  Decisions, Runtimes and the problem line. Labels load with each runtime's catalog; until then a model reads as its
  ID. On Runtimes, a model the catalog does not have keeps the report's name.
- **Decisions** (`modelRoutingRequests`) shows finished requests handled
  on this node over the last 90 days, newest first. Filter by kind (delegation
  or usage limit) and outcome (answered, failed or cancelled). The server
  filters before paging, 12 rows per page with an opaque cursor. One request
  can contain choices for several agents. Expand it to see the choices,
  settings and reasons or the problem. Earlier entries remain visible with
  routing off. A proposal is not evidence that the person used it. This
  replaces the old per-copy list and the Overview statistics.

The **Runtimes** tab ("Agent runtimes now") shows what the node can run now: the same answer
the opt-in agent tool
`list_available_agent_runtimes` gives, read through the GraphQL query
`availableAgentRuntimes` (one JSON value, rendered as the tool returns it).

- **When it reads.** When the section opens, on **Check again**, and when
  another node is bound to the window. It never polls: each read starts short
  runtime processes on the node (0 tokens). The header shows the node and the
  time of the last check.
- **Rows.** One row per available runtime (installed and not known to be
  signed out): its limits (name, % left with a bar, reset time in local time),
  the runtime's `limitsNote`, and its models (collapsed list; a blocked model
  shows "Blocked until <time> (<limit or reason>)"). "Sign-in could not be
  checked", "Limits not reported", "Limits unknown: <reason>" and "Models
  unknown: <reason>" show the server's states. AutoByteus has one sub-row per
  provider with a key, and per local model server (Ollama, LM Studio) that
  answers with models now: balance, the reason it cannot run, and its models
  ("Models unknown: <reason>" for a custom endpoint that cannot be read now).
  No plan, tier or credit details.
- **States.** Loading, a failed first read (Check again retries), a failed
  later read (the last answer stays, with a note), and an empty node.
- Views: `components/settings/model-routing/` (`ModelRoutingManager`,
  `ModelRoutingStatusStrip`, `ModelRoutingSetup`,
  `ModelRoutingDecisions`, `ModelRoutingRequestRow`, `modelRoutingPresentation.ts`,
  `modelRouterLaunchControls.ts`, `modelRoutingNames.ts`,
  `AgentRuntimesNowSection`, `AvailableAgentRuntimeRow`, `AvailableModelList`,
  `availableAgentRuntimesPresentation.ts`). GraphQL:
  `graphql/queries/modelRoutingQueries.ts`, `graphql/mutations/modelRoutingMutations.ts`;
  types `types/modelRouting.ts`. Copy:
  `localization/messages/{en,zh-CN}/modelRoutingSettings.ts`.
- Tests: `components/settings/model-routing/__tests__/llm-providers/ModelRoutingManager.spec.ts`
  (the page), `AgentRuntimesNowSection.spec.ts`;
  `tests/e2e/llm-providers/model-routing-settings-probe.mjs`
  (`pnpm test:e2e:model-routing-settings`, after a server build) drives the
  section in a real browser against two real nodes on fresh data roots, with
  scripted runtime CLIs and provider endpoints answered inside each node
  (`tests/e2e/fixtures/model-routing-provider-usage.mjs`).

Server side: [Agent Runtimes](../../autobyteus-server-ts/docs/modules/agent_runtimes.md#available-agent-runtimes).

## Settings: No Applications Section

Settings has no **Applications** section since autobyteus-774: installing, updating and removing a node's
applications is on the Applications page, and `/settings?section=applications` (or the old `application-packages`)
opens Settings' first section. See [Applications](./applications.md#the-applications-page-autobyteus-774).

## Settings: Agent Packages And Private GitHub Repositories

The import box takes a local package path or a GitHub repository URL. Under it,
`components/github/GitHubConnectionLine.vue` (with `stores/githubConnectionStore.ts`
and `graphql/githubConnection.ts`) shows this node's **GitHub connection**, the
one token the GitHub integration also uses: *GitHub · not connected — needed
only for private repositories.* with **Connect GitHub**, or *GitHub · connected
as @login* with **Replace token** and **Disconnect** and what the token is used
for. Connect opens a password field with the guidance for a fine-grained token
(only the repositories needed; Contents: Read-only) and a link to GitHub's token
page; the server checks the token with GitHub before saving it, and coded
refusals (`TOKEN_REQUIRED`, `TOKEN_REJECTED`, `TOKEN_CHECK_FAILED`,
`VAULT_UNAVAILABLE`) have their own texts. The token is sent once and never shown. After connecting, the user presses **Import Package** again. A
private repository's failed check shows the server's text as the row's status
(for example "GitHub rejected this node's GitHub token … Reconnect GitHub on this
node."), with the connection line in the same box to reconnect. See
[Agent Packages](../../autobyteus-server-ts/docs/modules/agent_packages.md#private-github-repositories).

## Settings: Agent Packages Auto-Refresh

`components/settings/AgentPackagesManager.vue` shows each package row's
auto-refresh state from `AgentPackage.autoRefresh`:

| State | Label | Meaning and user action |
| --- | --- | --- |
| `WATCHING` | Auto-refreshing | Edits to agent, team and org definition files in the folder appear without Reload |
| `FOLDER_MISSING` | Folder not found | The folder was moved or deleted. Its definitions stay usable on their last loaded version (cards show "Package folder unavailable"), and auto-refresh resumes when the folder is back |
| `UNAVAILABLE` | Not auto-refreshing — *reason* | Watching failed, for example because the `agents`, `agent-teams` or `agent-orgs` folder is unreadable or a system watch limit was reached. The reason is shown inline and as the tooltip. Use the row's **Reload** after edits |

No label is shown when the server reports no state (`autoRefresh: null`).
GitHub-managed rows are watched too; they change only through **Update**, and
the folder swap during Update is re-armed automatically. `agentPackagesStore`
reloads its rows when the server announces the `agent_packages` list on
`/ws/agent-package-definitions`, so a state change appears without reopening Settings.
Skills inside a package are not watched; skill edits are read by new runs
directly. See [Agent Packages](../../autobyteus-server-ts/docs/modules/agent_packages.md)
and the [agent package definitions](../../autobyteus-server-ts/docs/modules/agent_package_definitions.md).

The data flow follows a top-down approach:

1.  **Orchestration Layer (Stores)**: Manages lifecycle, user input, and WebSocket streaming connections.
2.  **Service Layer (Event Routing)**: Dispatches incoming structured WebSocket events to specific handlers.
3.  **Segment Processing (Handlers)**: Updates the reactive `AgentContext` and sidecar stores based on event payloads.

```mermaid
graph TD
    User-->|Input| Store[Pinia Store Layer]
    Store-->|Mutation| Backend[Backend API]
    Backend-->|WebSocket Event| Store
    Store-->|Event Data| Service[Service Layer]

    Service-->|Dispatch| Handler{Event Handlers}

    Handler-->|Segment Created/Updated| Context[Agent Context State]
    Handler-->|File changes / outputs| RunFileChangeStore[Run File Change Store]
    Handler-->|Team communication messages| ParticipantMessages[Collaboration Participant Messages]
    Handler-->|Activity Log| ActivityStore[Activity Store]
    Handler-->|Background task snapshot| BackgroundTaskStore[Background Task Store]
    Handler-->|Token usage| UsageMeterStore[Token Usage Meter Store]

    Context-->|Reactivity| UI[Vue Component UI]
    RunFileChangeStore-->|Reactivity| UI
    ParticipantMessages-->|Reactivity| UI
    ActivityStore-->|Reactivity| UI
    UsageMeterStore-->|Reactivity| UI
```

---

## Existing Run Configuration

`components/workspace/config/RunConfigPanel.vue` is the panel chrome for a
selected saved run; it has no launch branch (new runs start in New chat or on
the Org launch page). Existing Agent, Team and Org runs mount
`ExistingRunConfigEditor.vue` (container), which requests a fresh canonical
resume configuration whenever Settings is entered and renders
`components/run-settings/ExistingRunSettings.vue` (view). For a standalone agent
run, Settings is the ⚙ on the Chat run view (`/chat?id=<runId>`); a `temp-*`
context (a New chat whose first send failed) has no saved settings and hides ⚙.
A cached history response may relock an in-flight view when activity appears,
but it cannot unlock a run or replace the Settings-owned network read.

**When the model switches during a run.** On desktop and phone, open Settings
follows the current launch without a reload. `useFollowRunLaunchChanges` watches
the held run's tree revision and rereads the saved configuration. Delegated
agents and Team copies follow the new rows when their tree publishes them.
Each agent's runtime, model and settings are compared with its original values.
Unedited rows follow the switch immediately, even while another row has edits.

If a switch changes a row you are editing, your draft stays visible. A note
shows the new model and runtime, naming the member where applicable. Save waits
until the conflict is resolved. **Refresh** replaces the affected drafts with
the current values and keeps unrelated edits. A live Team copy
locks its Team choice, not its stopped members.

The saved-run view uses the start surfaces' visual language:

- **Header:** the name and badge identify the subject of Stop. For a Team,
  **This agent** stops only that member (`stopTeamRunMember`); **Team settings**
  stops the whole Team. Both actions say "Stop <name>", show "Stopping…" while
  pending and report the node's reason on failure. Idle is live: even with all
  members stopped, a live Team has its own stop. Settings never stops a run
  automatically. Agent and Org stops keep their workspace actions.
- **Settings card:** fixed values carry a lock icon. Model, thinking and other
  model settings (such as Codex Fast mode) are editable only when stopped.
  When the runtime is editable, choosing one in the model menu shows its models
  in place, with a back button to return to the runtime list. When the runtime
  is fixed, the menu shows a search box, a locked runtime label ("The runtime
  is fixed for this run") and only that runtime's models.
  - For an AutoByteus run, every offered model is listed (autobyteus-53). A model
    with a smaller or unknown context window than the one the run last ran on is
    marked by the help text ("A model with a smaller or unknown context window starts
    a fresh session that continues from the work journal."); Save then says "Model
    saved. Your next message starts a fresh session…" and the next message shows
    "Model changed from … to …" in the chat.
- **One agent at a time (autobyteus-366).** Settings show the agent focused in the
  left tree, resolved by `utils/runSettings/settingsSubject.ts`
  (`resolveSettingsSubject`), and stay open while the focus moves within the run.
  - A standalone run: its own card. With open copies, one line says "Select a copy
    on the left to change its settings."
  - A delegated copy: its own card, with its Delegated copy badge, its source and
    notes. For an explicit launch choice, “Chosen by” names the delegating agent.
    Its header's stop icon stops that copy. A copy another node runs is
    read-only, with that node's chip.
  - A member of a Team copy: its own card, a line naming its Team, and a **Team
    settings** switch: the copy's Team card, then its Members.
  - A Team member (the coordinator too) or an Org member (a placed team's too): its
    own card, a line naming its group, and a **Team settings** / **Organization
    settings** switch: the run's card and Members, as below. The header's stop icon
    follows the selected Team scope, or stops the Org. The switch returns to the agent when the focus moves.
  - No row for the focused agent (nothing selected, or not loaded yet): the run's
    card and Members.
- **Save bar.** Edits stay pending across focus changes. The bar names every agent
  with unsaved edits ("Unsaved changes: code reviewer, writer"), since they may be
  off screen; a Team- or Org-wide edit is named by its group, not its followers.
  Save and Cancel act on all of them.
- **Members**. A stopped member can change runtime, model and options on its
  card or in the Team view while other members work. Team-wide changes require
  the Team stopped. If a changed subject starts again, its draft stays visible
  but Save waits for another stop. The phone uses the same switch and rules,
  with a bottom sheet for confirmation. There a tap on a member opens its
  runtime, model and model settings under its row (autobyteus-896).
  Org changes still follow non-customized members, including placed teams.
- **Delegated copies**, for Agent, Team and Org runs that have any: reached by
  focusing one in the left tree, never as a list on the run.
  - **Rows.** The nodes are the run's tree rows (`useDelegatedRunRows`, the tree held
    while Settings show it), built by `treeDelegatedLaunchNodes` in
    `utils/runSettings/delegatedLaunchRows.ts` as `RunMemberNode`s with
    `runMemberTree.memberNode`; a copy started while Settings are open appears as the
    tree's next change. A focused copy is drawn with
    `RunSubjectCard`; a Team copy's Members with the same `RunMemberRow` as the
    run's own Members.
  - **Card content.** The Delegated copy badge and its source label. A copy whose
    model the user chose (its own choice, or its Team's for a member that follows
    the Team) shows its model like any edited member, with no source label.
  - **A Team copy's group view** shows its settings card, then its Members:
    - the copy's coordinator carries the Coordinator chip;
    - a team-level fallback note is shown once, on the Team;
    - each member shows only its own notes;
    - each member opens to its settings card.
  - These cards follow their subject's own stop and edit rules
    (see Editing below). After a Save the card shows what was saved: the saved
    launch reaches the tree as its next change, also when the delegator is stopped
    (CR-461-111).
  - **Keys and names.** Rows are keyed by the tree row's `key` (`run-member-<key>`),
    because one address can hold several copies. A copy is named as its tree row
    names it, its slot from the server (`name`, SR-091); a Team copy's members by
    their addresses.
  - **Source labels:** A delegated Team member's editable Settings card
    shows its model without the source label or Model Router reason. The
    conversation notice still shows the router's reason. Where present,
    source labels mean:
    - Agent default;
    - Team default;
    - Inherited from the run;
    - As configured in this run: a copy of a configured placement. It shows the
      launch it recorded when it started (origin `configured`), not the placement's
      current launch;
    - Source not recorded: a record from before sources were recorded;
    - Model Router: the node's router chose it. The row shows the reason
      without a task-kind label or a decision link. A manual switch records
      `settings` and shows neither the previous source nor a new source line.
  - **Copies another node runs** (the tree's `peer_agent` / `peer_team` rows):
    read-only rows with that node's chip, built from the row's `launch`, the node's
    answer (runtime, model, source and the router's reason). A copy
    without launches (started before nodes reported them) has no row.
    Only the node that handled a router request lists it in Decisions.
  - **Fallback line.** A skipped default shows "{layer} {model} was not used:
    {detail}".
  - **Effective values.** Each row shows what its own run has: its launch and
    origin as the server's tree row carries them (autobyteus-461 SR-084), with this
    edit's unsaved choices applied by the draft rule (`draftLaunch` in
    `utils/runSettings/delegatedLaunchRows.ts`): the row's own choice, else the
    launch its run has. Team copies compare members with their Team's draft.
  - **Stop.** The header stops the subject on screen: a single agent copy,
    a Team member, or the whole Team copy. The copy stays restorable; the runs
    it delegated are separate. The whole-copy
    action is on the copy's sidebar row (`DelegatedStopButton`), whose enabled
    icon is red at rest, darker red on pale red when hovered, and red again on
    leave, like all sidebar root Stops. Disabled/pending sidebar icons are muted
    gray without the enabled-hover accent. Settings stop styling is unchanged.
  - **Editing.** A Team copy follows the same scope, preview, reset and
    confirmation rules as a Team opened directly. A single agent copy needs to
    be stopped. Approval and workspace stay locked. Model menus list the copy's own options, read by its
    own run (`AgentRunModelOptions` / `TeamRunModelOptions`; they replaced
    `delegatedLaunchModelOptions`).
  - **Save.** The changes join the run's Save bar (`delegatedLaunchDraftStore`).
    The run's own settings are saved first, then each changed copy by its own
    save, in row order (`updateStoppedAgentRunSelection`, or for a Team
    copy `updateTeamRunSelections` with a `CONFIGURED_TEAM` patch at `/` or a
    `CONFIGURED_AGENT` patch at a member's address). A live target refuses the
    write, but a stopped member does not require the whole Team to stop.
    Confirmations appear one at a time just before each Team's write,
    numbered when more than one is needed. Cancel or refusal keeps this and all
    later edits; earlier writes stand. A failure names
    the copies saved and the one not saved; nothing is rolled back. Right after Save
    each saved row shows its run's answer, and the saved launch reaches every tree
    that holds the row as the tree's next change, so Member conversations then show
    the model the copy runs on. The current editor and expanded rows stay mounted
    while the accepted values are read back, and Save remains pending until then.
    (No separate save event is published; it replaced
    `DELEGATED_LAUNCH_SELECTIONS_CHANGED` / `delegated_launch_selections_changed`.)
  - **Save recovery.** A rejected or failed write retains the edits for correction
    or retry. If the write succeeds but canonical readback fails, Settings says
    "Settings were saved, but could not be refreshed. Refresh before making more
    changes." It locks editing and offers **Refresh** rather than showing stale
    "Saved" or treating committed changes as unsaved. Refresh rereads the same
    canonical snapshot without another Save or starting/resuming the run. A
    running Org's view reloading during the readback does not fail it: the Org
    reads its settings again, up to three times (`agentOrgContextsStore.readRunConfig`);
    only a closed Org, a switched node or a pending Org operation fails the readback.
    Cancel before Save writes nothing; repeated edits start from the accepted values.
  - **Closed copies.** Copies whose Task is DONE or CANCELLED, and everything
    under them, are left out.
- **Save bar** names changed members or the Team and explains that a saved
  choice applies from the next message. Cancel discards the edits. After
  Save, the bar reports success, or the view shows why it could not save.
- **Other states**: read-only "This run's settings can't be
  changed."; refresh-required "Saved settings need a refresh before you can
  change them. Refresh"; model-unavailable "No longer offered by {runtime}.
  Choose another model before this run resumes." There are no banners or
  standing explanatory lines.

The existing-run surface keeps automatic-tool policy, definition
identity, provider binding, concrete run IDs, Team topology, and addresses
fixed. Standalone Agent and Team workspaces remain fixed. For an eligible
stopped AgentOrg only, the Org root, direct Org Agents, and individual Team
Agents remain workspace-locked while each mounted Team's row exposes the
Workspace control. A Team workspace change applies to that Team
default and all its configured children. The Members list remains readable while
locked. A saved Team member can reset an override to the Team's current choice,
not to the definition. This is a draft change until saved.

For a saved standalone Team, the canonical root and member
`workspace_root_path` values are presented directly as fixed, locked workspace
values; a missing member path remains a neutral empty value. This display does
not consult the current workspace inventory or infer path availability from a
missing workspace ID. It does not change saved paths or the model-only Save
payload. The stopped AgentOrg placed-Team workspace control is a separate flow.

Replacement choices come from server-owned options for the saved run/scope.
For Claude Agent SDK, Codex App Server, Antigravity CLI, Grok Build and DeepSeek Harness, every **distinct
model offered by the backend selection catalog** is eligible without a platform
context-capacity gate, including smaller or unknown-capacity models. The Claude
backend omits `default` from new offers only when it proves another listed ID
resolves to the same concrete model; other distinct SDK IDs remain offered.
AutoByteus still requires
verified positive capacities for the saved and target models, with the target
at least as large. Same-model settings remain available when normal
catalog/schema and editability checks pass, without a replacement-capacity
check. Save rechecks fresh offered membership for changed IDs and exact raw
availability for an unchanged saved ID, plus the relevant schema. The stopped
picker consumes self-contained backend current/replacement descriptors instead
of intersecting them with a separately loaded display/schema catalog. A run
already saved as exact Claude `default` keeps that ID and its current-only
display/config schema when the SDK still reports it; it is not a new offered
choice, nor is it silently converted to the listed sibling. Unavailable
catalog/current detail shows truthful retry or unavailable feedback rather
than inventing a choice or schema. Provider-native continuation may still
reject a smaller-window history; the failure remains visible and saved history
is not reset.

Selecting a different model changes one draft pair, clears the former model's
explicit settings using the existing picker convention, and displays the
target schema/default controls for review before explicit Save. Merely showing
a default does not persist it. A model-only change is dirty; settings edits keep
the selected model. Keyboard selection and existing feedback remain available.

General Process activity and Application ownership are both locks. A normal
Application binding in `ATTACHED`, `TERMINATING`, or `FAILED` state remains live
ownership even if its worker is temporarily absent; `TERMINATED` and `ORPHANED`
release that lease. Users must stop/terminalize the current owner, wait for the
operation to finish, and reopen Settings before editing. Ownership recovery or
inconsistent evidence fails closed rather than showing a false editable state.

`existingRunConfigStore` owns one local draft. Leaving the selection or
Settings discards unsaved values. For a Team,
`existingTeamModelConfigDraft.ts` starts from the exact V2 execution tree: a
Team-wide change previews the new choice on every member except those edited
directly in the same draft. Before replacing saved differences, a confirmation
lists the members losing their choices and their old settings. Its lead names
the new choice and any members keeping their own. Cancel or Escape keeps the edit.
A member-only save never needs that confirmation. The mutation sends
exact configured-Team/configured-Agent scope pairs; task nodes and fixed
identity are never patch targets. Every intended scope must pass its own saved
baseline and target-schema validation; invalid descendants block Save rather
than disappearing from the patch set. Historical Team
snapshots do not retain override provenance, so stopped-run editing deliberately
has no Reset-to-definition behavior.

For an AgentOrg, `existingAgentOrgWorkspaceDraft.ts` owns mounted-Team workspace
selections independently from model inheritance. A draft is dirty only when its
resolved canonical root differs from the saved Team default. Save plans one
workspace patch per changed mounted Team; server canonicalization then applies
that path to the Team and every configured child. Model-option loading and final
validation use the effective draft workspace so availability is not evaluated
against the old root. Changing workspace never clears model/settings edits, and
changing a model never discards the workspace draft.

Current schemas control safe editing. Exactly representable persisted values use
the normal controls. Unsupported, stale, or otherwise unrepresentable explicit
values remain visible as historical residuals instead of being normalized,
duplicated, or silently written back. Missing catalog/schema state keeps Save
locked. These residual rules describe the unchanged saved model, not transfer
of old settings into a replacement. The server revalidates every Agent/Team
scope against its requested runtime and model, returning field-addressed
validation errors when applicable. A setting the current schema no longer
declares cannot be edited and is left out by the server when the run's settings
are saved (it is not an error); read-only and historical views still show it as
a residual until then.

A stopped Agent run's root card also lets the user choose another **agent runtime** (and a model of it): saving
keeps the same run and chat and records a pending agent runtime switch; the new agent runtime takes over with the next
message (a hint says so while another one is chosen, and the chat shows a marker "Agent runtime changed from … to …").
The same holds for a stopped Team, a stopped member, an eligible member of
a stopped Org, and a stopped delegated copy. Model and runtime are chosen together.
The Org root's runtime stays fixed. A switch for a run that cannot
switch is refused by the server with a message.

Save requires a changed, schema-ready draft with every edited subject stopped and editable. The
revision-free mutations are `updateStoppedAgentRunSelection`,
`updateTeamRunSelections`, and `updateStoppedAgentOrgRunConfig`. The
AgentOrg command carries independent `selectionPatches` and mounted-Team workspace patch
lists so one validated tree write publishes their aggregate result. Each model
command/patch requires `runtimeKind`, `llmModelIdentifier` and explicitly present nullable
`llmConfig`; a whole-pair no-op produces no write. Agent results return
`canonicalSelection`; Team results retain `canonicalExecutionTree`; AgentOrg
results return the canonical execution tree. Determinate responses replace the
cached canonical state. If another supported workflow
restores the run first, the response relocks as `RUN_ACTIVE`. A physically
uncertain result triggers canonical verification and blocks another Save until
refresh/Retry resolves it. A failed verification retains the lock and offers
Retry; successful verification installs the canonical pair/tree and clears stale
feedback. Verification retries the read, not the write or a rollback. There is
no optimistic configuration revision,
retained-draft rebase, or multi-client merge policy.

A successful Save changes only the requested persisted model/settings pairs and,
for an AgentOrg, requested mounted-Team workspace values. It does not start or
hot-mutate a backend, create a conversation, compact history, move project
files, rewrite historical task snapshots, or reset provider/compaction state.
The next normal message or eligible restore of the same Agent/Team/provider
identity consumes the saved configuration; runtime adapters apply their
supported fields and workspace at bootstrap/session construction. Ordinary
later compaction uses the existing algorithm, without promising identical
timing across models.
Status, error,
validation, success, saving, verification, and retry messages use the existing
accessible announcement and focus boundaries.

The model-config surface is schema-driven, not thinking-only. It renders
explicit `llmConfig` values first and valid schema defaults second; showing a
default does not write that value into the launch buffer. The top-level
**Thinking** state is computed from provider schema keys such as
`reasoning_effort`, `thinking_enabled`, `thinking_type`, `thinking_level`, and
`include_thoughts`, not from model/display names. If a schema-backed model has
reasoning enabled by default but no supported off value, the UI can show
**Thinking** on in a non-disable-capable state instead of emitting an unsupported
off payload.

Runtime-scoped model catalog rows can also carry an optional plain-text
description independently from their display name and executable identifier.
Every LLM model picker (run config, team member override, existing-run
Settings, application launch profile) builds its options
through the single `buildModelSelectionGroups` owner in
`utils/modelSelectionOptions.ts` and renders them with the shared
`SearchableGroupedSelect`: the open option list renders a wrapping secondary
line and search matches the identifier, display/selected labels, description,
and the Recommended badge text case-insensitively. The closed control remains
compact, and selection still emits only the model identifier. Null, empty, or
whitespace-only descriptions fall back to the existing name-only row without a
placeholder. Claude Agent SDK descriptions come from its live runtime catalog
and must not be hard-coded in the frontend.

For the Claude Agent SDK runtime, offered options are labeled by the
server-provided canonical model ID (`canonicalName`, e.g.
`claude-opus-5-5[1m]`, falling back to the SDK value), the secondary line is
`<Claude display name> · <description>`, and the selected field reads
`Anthropic / <canonical ID>`. Offered rows are ordered recommended-first from
the backend's `selectionPresentation.recommended` hint. The frontend neither
folds aliases nor removes backend-offered rows. `SearchableGroupedSelect` can
render a separate selected-value display for an exact server-origin saved or
seeded ID missing from offered options: a saved `default` shows its canonical
label and schema without becoming a clickable new `default` choice or matching
the sibling by alias. Reopening or re-clicking that current display preserves
the exact stored ID; choosing the offered sibling is an explicit change. The
batched `runtimeCurrentModelDescriptors` query supplies exact-current detail
for Agent/Team definition, Run, mobile setup and Application Setup seeds;
stopped Settings obtains it in the run-options response. Other runtimes keep
their existing labels and receive `selectionPresentation: null`.

Where `ModelConfigSection` is still used (mobile run setup, definition launch
preferences), editable agent and team launch config initializes **Advanced**
from effective **Thinking** state. Effective **Thinking** ON opens **Advanced**
by default so users can see defaults such as Codex `reasoning_effort: "medium"`
or DeepSeek `reasoning_effort: "high"`. Effective **Thinking** OFF or
unavailable leaves **Advanced** collapsed initially, but still openable.
Toggling a supported **Thinking** control ON opens **Advanced** automatically;
toggling OFF after inspection does not force-collapse the section.
When the schema has a thinking on/off switch, a user edit to a setting that only
applies while thinking is on (for example `reasoning_effort`) made under
**Advanced** while **Thinking** is OFF also turns **Thinking** ON and keeps the
edited value.
`ModelConfigSection` routes these edits through `applyThinkingDependentEdit`
(`utils/llmThinkingConfigAdapter.ts`), the same owner the Chat thinking menu uses.
Automatic default and sanitize writes do not go through it and never turn
thinking on.

Start surfaces and launch config intentionally do not expose a skill-access dropdown.
Standalone runs inherit the selected agent definition's configured skills, and
team runs apply each leaf member's configured skills. Launch, edit and restore
payloads carry no skill field.

Desktop start surfaces (New chat, the Org launch page) and saved-run settings
use the chat-composer controls. Team and Org member customization lives in the
Member settings drawer: model + runtime, thinking, other model settings and tool
approval per member, plus workspace for an Org's placed team. Only fields that
differ are stored; per-field Reset, row reset and **Reset all** restore
inheritance. See [Agent Orgs](./agent_orgs.md#member-settings).

Non-thinking runtime/model parameters are offered as **other model settings**:
for Codex, a fast-capable model exposes `service_tier` as **Fast mode** (a
"⚡ Fast" chip in the message box, a "Fast mode" row on labelled surfaces). See
[Agent Execution Architecture](./agent_execution_architecture.md#existing-run-model-configuration).
