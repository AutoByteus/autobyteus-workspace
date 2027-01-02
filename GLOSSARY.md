# Glossary

The project's domain words (design principle 15). Each word has one meaning,
used the same way in code, stored data, the wire, GraphQL, tools, the UI and
the docs. A design that introduces a word, or gives a word a new meaning, adds
it here in the same change. Collaboration words (Run, Unit, Team, Org, Task,
delegated run, …) are defined in the
[Collaboration Model § 1](autobyteus-server-ts/docs/design/collaboration_model.md#1-vocabulary).

## Code Names

- **Root** (in code names: `StandaloneAgentRunRoot`, `RootTeamRun`, `rootRunId`, …): a run at the top of its own
  membership tree: an Agent run, a Team run above its sub-teams, or an Org run. Every delegated run is a root of its
  own (CM-7). A root never holds another run (autobyteus-500).
- **A run's agent** (`StandaloneRunAgent`): the one agent of a standalone Agent run. Code no longer calls it the run's
  "host"; nothing is hosted.
- **Delegated run** (code and UI rows): never a "copy" or a "transient execution" (autobyteus-500).

### Known leftovers

Stored names that still differ from the code's words. Each is kept this round by the user's decision, because renaming
a stored name needs a data migration (DESIGN rule 10), and each is a follow-up:

- The Task record: stored `agentRunResources` / `agentRun` (file `agent_run_resources.json`), named
  `executionResources` / `execution` / `TaskExecution…` in code behind one mapping; it also holds team runs under
  `agentRun` (FU-500-01).
- Token usage records' `root_team_run_id` for a team member (FU-500-05).

One visible text also still differs, kept because the run-settings UI/UX spec makes it normative: the Settings copy
"Delegated copy", "Stop this copy …", "Select a copy …" and "Host run" (FU-500-07).

## Nodes

- **Node:** one AutoByteus server: the desktop's embedded server, a server on
  another machine, or a Docker server. It is identified by its **node ID**
  (`srv_…`, `nodeId`), created once and kept for the life of its data
  directory. In code, `nodeId` always means this ID and nothing else.
- **This node / remote node:** a point of view. Every node other than this one
  is a remote node, even a Docker node on the same machine. *Remote* names a
  location (remote runs, remote access, the remote chip, `nodeType: 'remote'`).
- **Peer:** a node paired with this node: each holds the other's public
  **node key** (`PeerNode`, `peers.json`, "pair", `list_peer_nodes`). *Peer*
  names a relationship; a remote node that isn't paired is not a peer, and
  being on the same network grants nothing. A peer record says `own` (your node:
  paired by the app that controls both, or a node your app controls, see
  *Controlled node*) or `teammate` (peer only; the pair alone does not say whose
  node it is). Only `own` admits extensions and shared files between the two
  nodes, and a computer with AutoByteus is never admitted.
- **Controlled node:** a node this AutoByteus app lists: added with its access
  code or by address (it then still needs a code), or a computer made here. The
  app can open, change, update and remove it. Control and pairing are separate
  (a node can be either or both), and pairing never gives control. A paired node
  the app does not control is under **Paired nodes**; that does not make it
  someone else's.
- **Node key:** each node's own Ed25519 key pair
  (`<data>/remote-collaboration/node-key.pem`, mode 0600, `NodeKey`). Its
  private half never leaves the node and signs every request to a peer; a peer
  keeps its public half (autobyteus-661).
- **Pairing grant:** a one-time grant (10 minutes, in memory) a node's owner
  makes for one pair from a node the same AutoByteus app controls: the one-click
  pair of your own nodes (`createPairingGrant`). Any other pair waits for the
  other owner's **Accept**.
- **Pair again:** the state of a pair this node holds no node key for (made
  before node keys, `paired: false`, or a peer whose machine changed): its
  requests are refused until the two nodes pair again.
- **Private network:** the node's network slot (the extension role
  `private-network`) and the Nodes card that shows it. A network provider
  fills it; at most one is on per node. Being on it, or in its machine list,
  grants nothing: nodes on it still pair.
- **Network provider:** an extension that provides the private network
  (`provides: "private-network"`), with the id `private-network-<provider>`.
  The app finds it by its role, never by its id. A peer paired over the private
  network keeps its provider with its machine (`peers.json` `provider`): a
  machine ID names a machine only on its own provider's network.
- **Tailscale extension:** the network provider with id
  `private-network-tailscale` (released up to 1.0.0 as `private-network`; a
  startup migration moves it). It runs the **AutoByteus Tailscale program**
  (Tailscale's `tsnet`, repository `AutoByteus/autobyteus-tailscale`, formerly
  `autobyteus-network`) so the node joins the owner's tailnet as a machine of
  its own. Not the computer's own Tailscale app.
- **AutoByteus VPN:** the network provider with id
  `private-network-autobyteus` (autobyteus-945): the owner's own VPN, run by
  AutoByteus with WireGuard inside the program `autobyteus-vpn` on the node. Its
  **server** is the node the owner started it on, reached from outside at a
  public address and UDP port; a **joined computer** is a node that joined it
  with a join code; its **devices** are what the server lists: joined
  computers, phones, and computers that use a WireGuard file. The VPN's network
  is `10.94.0.0/24`, the server `10.94.0.1`, and a node is reached there on port
  8000.
- **Owner-run network** (`ownerRun`, extension contract version 6): a network
  the owner makes, so only devices he added are on it. It can be installed and
  on and still need setting up (`needsSetup`: not started or joined yet).
- **Join code:** the one-time code (30 minutes) that adds a computer to an
  AutoByteus VPN. It is not an **access code**: it gives no control of a node.
- **Added phone:** a phone for which the VPN's page made a WireGuard code
  (**Add a phone**, or a phone's **New code**). Once, within 30 minutes of the
  code and while Phone Access is on, the node recognises it by its VPN key and
  lets it pair without a second scan.
- **Overlay provider / routed provider:** the two kinds of network provider
  (`networkKind`, extension contract version 2). An **overlay** provider
  (Tailscale, AutoByteus VPN) joins a network of its own for the node through its
  program. A **routed** provider uses the VPN this computer is already on: core admits,
  discovers and addresses over it from its own VPN facts, and peers are reached
  by their plain address; the extension only keeps the owner's choice.
- **Your VPN:** the routed network provider with id `private-network-own-vpn`
  (autobyteus-736). It uses the VPN this computer is connected to (WireGuard,
  OpenVPN, …); the owner's VPN app keeps the connection and nothing is
  downloaded. **Use this network** chooses a connected VPN (kept by its network,
  so it is used again when the VPN reconnects; a different VPN is offered, never
  used silently); **Stop using** forgets it. Not available on a node in a
  container.
- **Provider switch:** turning one network provider off and another on as one
  step on the node (`ProviderSwitch`): the old network stays reachable until the
  new provider is ready, for at most 60 s; otherwise the old provider is turned
  on again. A network its owner still has to set up is not waited for.
- **Visible on my private network / Visible on my local network:** a node's two
  owner switches, off by default (`PRIVATE_NETWORK_VISIBLE`,
  `LOCAL_NETWORK_VISIBLE`). For an owner-run network the private one is a
  setting of its own, on by default (`OWNER_RUN_NETWORK_VISIBLE`; the app calls
  it **Visible on my VPN**). While one is on, other nodes on that network find
  this node under **Found on your private network / local network**; the local
  one announces the node by DNS-SD (`_autobyteus._tcp`).
- **Network relay:** the network program's local HTTP CONNECT relay
  (127.0.0.1, a credential new at every start; for the Tailscale extension the
  AutoByteus Tailscale program's), through which a node reaches the
  private addresses of its network (`PeerConnector`, the desktop's proxy). Not a
  **provider relay**.
- **Delegation state** (of a remote run): open while an open Task entry on the
  delegating node names the run, closed otherwise. Only the delegating node
  decides it; it sends it to the run's node (`POST
  /rest/remote/delegated-run-states`, `PeerRunStateNotices`), which stops a
  closed run and leaves it out of its run list (autobyteus-591).
- **Closed delegation:** a peer-started run whose delegating node closed every
  Task naming it, as the run's node records it (`ClosedDelegations`,
  `closed-delegations.json`). It is not deleted; a new Task for it opens it again.
- **Owed notice:** a delegation state the delegating node sent, or must send,
  that the run's node has not confirmed yet (`peerNoticeOwed` on the Task
  entry). It is sent again every 30 s while its node has owed notices.
- **Embedded local:** how the desktop starts its own server
  (`nodeType: 'embedded'`, `isDesktopEmbeddedNode`). It is not a kind of node.
- **Entry:** a client's own record of a node it can open: the desktop's node
  list (`NodeEntry`), the phone's paired session, the phone apps' saved
  entries (`SavedNodeEntry`). An entry has its own `id`; anything that refers
  to an entry calls it the **entry ID** (`entryId`). An entry is not the node,
  and its entry ID is not the node's ID; an entry learns the node's ID
  (`NodeEntry.nodeId`) when it reaches the node.
- **Client address:** the network address a request came from
  (`normalizeClientAddress`, `isLoopbackClientAddress`). It is not a peer.
- **Credential:** the secret a client presents to a node on every request
  (node access model, `autobyteus-server-ts/docs/design/node_access_model.md`);
  the node keeps only its hash. Kinds: **owner credential** (`own_…`, a
  desktop's, one per desktop per node, full authority), **phone credential**
  (`mra_…`) and **memory sync source credential** (`mhub_…`). A peer presents
  no credential: it signs each request with its node key. The MCP
  gateway token is the tool endpoint's own token, not a credential kind.
- **Launch credential:** the owner credential the desktop app creates each time
  it starts its own node and hands it privately
  (`AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL`, taken out of the node's environment
  at once); never stored. A node also makes one for each evaluation instance it
  starts; that one also lies in one owner-only file, for the calling agent's
  script, and goes with the instance.
- **Setup code:** a one-time code (30 minutes) that a desktop exchanges for an
  owner credential; created on the node's own computer (inside an access code)
  or by an owner desktop. It is never written to a file or a log.
- **Access code:** `abps_…`, a setup code together with the node it is for
  (its node ID) and where another computer reaches it (a default address, and
  the node's accepted local-network addresses), so one paste adds and connects
  a node. Printed on the node's own computer (`access-code`
  of `autobyteus-docker` or `dist/node-access-cli.js`) or by Create access code
  on an owner desktop. Valid once, for 30 minutes, like the setup code inside.
- **Network admission:** whether a node accepts a connection by where it
  arrived: this computer, its Tailscale address, an allowed local network, or
  a network listed in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`. Refused with
  `NODE_NETWORK_REFUSED` before any credential is read.
- **Client identity:** what the node access gate established for a request
  (`ClientIdentity`): an owner (`credentialId`), a phone (`deviceId`), a peer
  (`nodeId`) or a memory sync source (`credentialId`).
- **Allowed host:** a name a node accepts as a request's `Host` (port not
  compared): an IP address; `localhost` and `*.localhost`; dotless names and
  names ending `.local`, `.lan`, `.home.arpa` or `.internal`; names ending
  `.ts.net`; the hosts of `AUTOBYTEUS_SERVER_HOST` and of
  `AUTOBYTEUS_ALLOWED_ORIGINS` entries; names in `AUTOBYTEUS_ALLOWED_HOSTS`
  (a `.x` entry covers `x` and every name under it); the hosts of the node's
  open pairing sessions and active paired phones (`RequestHostPolicy`,
  `remote-access-request-host.ts`). Others are refused with
  `REMOTE_ACCESS_HOST_REFUSED`, before any other rule. `X-Forwarded-Host` is
  not read for it.
- **Allowed origin:** a browser `Origin` a node accepts on HTTP requests and
  WebSocket upgrades: none, the node's own origin (`Host` or
  `X-Forwarded-Host`), `file://` (the packaged desktop app), or one listed in
  `AUTOBYTEUS_ALLOWED_ORIGINS` (`RequestOriginPolicy`,
  `remote-access-request-origin.ts`). A localhost page is no exception: its
  origin is allowed only when listed. Others are refused with
  `REMOTE_ACCESS_ORIGIN_REFUSED`.
- **Tool endpoint:** a node endpoint whose clients are programs:
  `/mcp/gateway` and the agent-tools and credential-proxy listeners. It
  accepts no `Origin` or one listed in `AUTOBYTEUS_ALLOWED_ORIGINS`
  (`createToolEndpointOriginPolicy`).
- **User file reply:** a node route's answer with a user file's content
  (`sendUserFile`, `user-file-reply.ts`): the file's type,
  `Content-Security-Policy: sandbox allow-scripts` (it runs in an opaque
  origin, never the node's), `X-Content-Type-Options: nosniff` and, where the
  route knows it, the file's `Content-Length`.
- **Phone list:** everything a paired phone's credential may use: named REST
  routes, WebSocket routes and GraphQL queries and mutations
  (`phone-permissions.ts`). Anything not on it is the owner's, what is added
  later included. A WebSocket route outside it is refused with
  `PHONE_ACCESS_ROUTE_REFUSED`.
- **Content folder:** a folder inside a node's data folder that holds the
  owner's content (the default workspace, memory, media, projects, skills,
  agent definitions and the like, and each application's `workspace/` and
  `memory/`) and stays readable on a phone. Every other
  file of the data folder is closed to phones
  (`NODE_FILE_CLOSED_TO_PHONE`). Outside the data folder, the system's process
  information and a Docker or WSL node's server packages are closed too.
- **Way to connect:** how a phone reaches a node (`connectionWay`):
  `company_address` (an address set up for the node), `tailscale`, `vpn` (the
  user's own VPN, whether an app he already has or AutoByteus VPN) or
  `local_network` (the same Wi-Fi or LAN). The desktop's
  Phone Setup tabs, the pairing session and the paired phone's record use it.
  It replaces "address candidate" in Phone Access; Memory Sync and Remote
  Collaboration keep their own address candidates.
- **Node network:** one node's report of the network of the computer it runs
  on (`NodeNetwork`, `GET /rest/remote-access/network`): the computer's name,
  whether the node runs in a container, its configured address, its Tailscale
  address and name, its VPN addresses and its local network. It holds no port
  and no URL: the desktop builds addresses from it with the node's port.
  Tailscale Serve's own status (`GET /rest/remote-access/network/tailscale-serve`)
  is read separately, on demand, and is not part of this report.
- **Local network / network ID:** the Wi-Fi or LAN this computer is on,
  recognised by its **network ID** (`networkId`): `gw_<hash>` of the router's
  hardware address, or `this-computer` when it cannot be recognised.
- **Allowed local network:** a local network the owner allowed phones on
  ("Allow and show QR code"), kept by the node whose computer it is in
  `remote-access/allowed-local-networks.json`.
- **Shell bridge:** the Android app's `AutoByteusShell` object in its WebView,
  given only to the main frame of the open node's origin: the page tells the
  app it paired, or asks it to show its node list or its scanner, or to save a
  PDF or image to the phone's Downloads (`saveFile`). It carries no credential.
- **Download mirror:** our server's copy of the release files of the newest three
  stable releases, at `https://www.niuzhirui.tech/`, for people in mainland
  China. Our website says who may use it
  ([RELEASE.md](RELEASE.md#download-mirror)). It is not called a CDN, OSS or China
  server.
- **Server package:** one release's server for one architecture: a
  self-contained folder with `server-package.json`, `package.json`, `dist/`,
  `prisma/`, `node_modules/` and `mobile-web/`. A release publishes it as
  `autobyteus-server-<version>-linux-<arch>.tar.gz` with its **package
  description** (`.json`: `server-package.json` plus the archive's name,
  SHA-256 and sizes) and the description's **signature** (`.json.sig`,
  Ed25519). It is not called a build or a bundle.
- **Built-in server package:** the server package inside a Docker image, at
  `/opt/autobyteus/server-package`. For a default-variant image it is the same
  folder that image's release publishes; a `zh` image builds its own and
  publishes none.
- **Starter:** the program in a Docker image that runs the node's server
  package and replaces it on request. It is not the launcher: the launcher is
  the host command `autobyteus-docker`.
- **In-place update:** replacing a Docker node's server package inside its
  running container. Moving a node to a new image stays an *upgrade*
  (`autobyteus-docker upgrade`).
- **System level:** a whole number naming what a Docker image provides beyond
  Node and the architecture: its base image, system tools and agent CLIs
  (`system-level.json`). Raise the provided `level` (now 4) when the image's
  system part changes. Raise `serverPackage.needsLevel` (now 3, published
  as `systemLevel`) only when the server cannot run on the previous level.
  The oldest Windows installations provide 3 and cannot replace their Linux yet.
- **Node file:** a file on the node's computer (a Docker node: inside its
  container) addressed by its absolute path, not through a workspace: the phone
  and the desktop window open one read-only when a conversation names a path
  outside the run's folder (`GET /rest/node-files/content?path=`,
  `NodeFileReader`, `nodeFile`, autobyteus-436, autobyteus-471). A path of a run
  on another node opens nothing and says which node it is on. It is not a media
  file (`/rest/files/`).
- **Node desktop:** the virtual graphical desktop inside a Docker node (Xvnc
  display `:99`, RFB on `127.0.0.1:5900` inside the node) that its agents use,
  shown in the Computers tab through the node's own server
  (`/rest/node-desktop`, `/ws/node-desktop`, `src/node-desktop/`, the shared
  **desktop stream** in `src/desktop-streams/`). It is not
  the desktop app and not the user's own screen. A **viewer** is one client
  connection showing it; its **mode** is `view` ("View only") or `control`
  ("Control"), fixed per stream. The phone's **desktop viewer**
  (`MobileDesktopViewer`) shows the node desktop or one computer: from the
  phone's **Computers** view (autobyteus-996), from a `create_computer` card, or
  of an open application. **Desktop full screen** is its full screen
  (route `full=1`); in the Android app it also means landscape and hidden
  system bars (shell-bridge message `desktopFullScreen`).
- **Sibling:** a run shown at the same level as another run in the run tree
  (for example two runs one run delegated to). It is not a peer.

## Run Section

- **Run section:** the left panel's area under the page list that shows your
  runs. Its header's "View" menu chooses the view.
- **View** (of the run section, `RunSectionMode`): **Runs** (every top-level
  run, newest first by last activity), **Workspaces** (by folder) or **Projects**
  (by Project). A view only shows; it holds no add or remove action.
- **Listed run:** a run a view shows: a non-archived Agent, Team or Org run of
  any status, a prepared or just-started run included; not an unsent New chat
  draft, nor an internal agent's run. The Workspaces and Projects views list a
  folder or Project only while it has a listed run. A **conversation of the Agent
  Builder** is shown below its menu item and by the Projects view, not by Runs or
  Workspaces.
- **Last activity** (`lastActivityAt`): when a run was last active, its
  delegated work included: the newest memory file of the run's own agents and
  of every run delegated from it; its creation time before any.
- **Remove** (a folder): unregister it in the chat's folder chooser; it leaves
  every chooser and every view. Files, memories and run history stay.

## Memory

- **Memory** (of a run): what a run keeps in its own folder: raw traces,
  snapshots, pinned media, file changes, context files and its Work Journal
  ([Collaboration Model § 3](autobyteus-server-ts/docs/design/collaboration_model.md)).
  It is not a global knowledge base.
- **Memory home** (autobyteus-978): a folder that holds memory in one
  structure: the run folders by family (`agents/`, `agent_teams/`,
  `agent_orgs/`), `semantic/`, `semantic-global/` and `episodic/`. The node's
  (the platform's) is `<data>/memory/`; each application has its own,
  `<data>/applications/<folder>/memory/`. A new run is placed in one home for
  life: that of the application that started it, else of the application its
  definition belongs to, else the node's. What a run is told, what
  `search_memory` searches for it and which catalog lists it follow from its
  home; the Memory page shows every home together. It is not a run's own folder,
  and not Memory Sync's imports.
- **Pinned media** (autobyteus-102): a copy of a local image, audio or video file
  a native run's history refers to, taken when the message entered the history and
  kept in the run's own folder (`working_context_media/<sha256><extension>`) while
  the history refers to it. It keeps what the model saw from changing when the
  agent overwrites the original file
  ([Agent Memory Design § 6](autobyteus-ts/docs/agent_memory_design.md)).
- **Failed turn** (autobyteus-83): a turn that ended with an error and without
  an answer. It is one failure (the runtime's message, whether it is a usage
  limit, the runtime and model it ran on), kept as a `turn_failure` record in the
  run's own raw traces, shown as one card at the turn, live and after a reload.
  The run's **Error** status shows for it while the failure is open, also on a
  stopped run (`last_turn_failed` beside `status`; `status: offline` still means
  not live), and the tool `get_agent_status` gives its message as `reason`
  (autobyteus-998). **Continue** on the card posts the notice "Continue the task where
  it was left off." (shown as "Continued after an error") and starts a new turn;
  "Switch model" switches the run's model first. One failure has one continue.
- **Shown preface** (autobyteus-83): the runtime hand-over text an agent read in
  front of an input, kept on that input's row (`preface`, live, stored and
  replayed) when the hand-over has no row of its own. The row shows only what was
  typed (or the notice sentence); "Show the full message" opens the preface, a
  blank line, then the row's text. Rows that can carry it: the continue row after
  a switch, Model Routing's continue row, the account change and runtime change notices, the person's
  message after a Settings switch, and an agent's message.
- **Semantic memory** (of an agent): an agent's own folder of documents with
  the reusable knowledge it learns, `semantic/<definition folder name>/` in a
  memory home (the URI-encoded agent definition ID, or, for an ID too long for
  one file name, a shortened `<prefix>#<hash>`). Every run of that agent
  definition in that home (standalone, team member, delegated run, in any
  Project) is told its path and shares it;
  the agent and its skills write and organize it, and the system never deletes
  it. Every agent has one (autobyteus-554; there is no switch). It is not the
  memory of a run, and not the retired `semantic.jsonl` rows of old run folders
  (unread, kept on disk)
  ([agent_memory.md](autobyteus-server-ts/docs/modules/agent_memory.md)).
- **Global semantic memory** (of a memory home): the home's one folder of facts
  that are true for every agent of the home, `semantic-global/` (what the
  product is, the words it uses, the user's standing rules). The node's is shared
  by every agent on the node in every Project and team; an application's by
  every agent of that application. Every run is told the path of its home's
  right after its own semantic memory, and may read and write it; the system
  creates it when missing at a run's start and never writes into it otherwise.
  The node's is shown read only in Memory → Browse → Global. Team- or org-level
  shared memory is not part of it
  ([agent_memory.md](autobyteus-server-ts/docs/modules/agent_memory.md)).
- **Episodes** (of an agent): its runs from every place it works (standalone,
  delegated, as a team or org member), newest first: the Episodic memory of its
  Memory page, from its episodic catalogs on this node, those of every memory
  home.
- **Owner** (on the Memory page): what a Browse card stands for: Global, an
  agent, a team or an org. A shared agent has one memory and opens the same page
  wherever it appears; membership is not ownership.
- **Work Journal:** a run's readable Markdown record, rendered from its raw
  traces by the journal service; one file per raw-trace segment
  (`work_journal/`).
- **Work entry** (of a Work Journal file): an entry that is not a notice: a
  request, a reply, an action or a note (`workEntryCount` in code). A file that
  a runtime switch left with only its hand-over notice has none.
- **Work packet:** a delegation's Task text delivered as the delegated run's
  first input (and as a follow-up Task's input), recorded as
  `system_task_notification` with `sender_id: "system.task_delegation"`
  (`TASK_DELEGATION_NOTICE_SENDER_ID`). Shown in the chat as the "New task"
  notice.
- **Episodic catalog** (of an agent): the system-maintained list of an agent
  definition's runs in one memory home, oldest first, pointing to their Work
  Journals: `episodic/<definition folder name>/catalog.md` in the home, the
  sibling of the agent's semantic folder with the same name, plus the home's
  overview `episodic/index.md`. Each entry (a **catalog entry**) gives
  the run's start and last activity, run ID, its Project Task's title, its
  workspace and its journal files; never a quote of a conversation. It is not a
  copy of the journals, and not the retired `episodic.jsonl` rows of old run
  folders ([agent_episodic_catalog.md](autobyteus-server-ts/docs/modules/agent_episodic_catalog.md)).
- **Discovered run:** one run folder as run-folder discovery attributes it from
  its records: names, workspace, runtime, recorded start, root and its
  attribution (`DiscoveredRun`): attributed to an agent definition, unattributed
  (no record names one), or unreadable (the record that would name it cannot be
  read). Memory search keeps a memory run of it.
- **Memory search:** searching memory with the tool `search_memory`, which
  answers in two groups: semantic (the documents of every agent's semantic
  memory and of the global one, each result naming its owner) and episodic
  (episodic memory: past work of its runs, today through their Work Journals).
  A run searches its own memory home: an application's agent finds its
  application's, every other agent the node's without the applications'. The
  Memory page's Search searches past work only, of every home. It points to
  where to read; it does not answer from memory, and it does not search other
  nodes.
- **Memory index:** the derived index memory search reads: the text index and
  the meaning index, built by the indexing pipeline from Work Journals
  (`memory-search/`). It is not a copy of the journals.
- **Indexing pipeline:** the ordered steps that build and update the memory
  index: Find runs, Journals, Text index, Meaning index. It is not a general
  workflow engine.
- **Journal chunk:** a part of one journal file: whole entries of at most
  2,000 characters (a longer entry split by lines), with its file, line range
  and day. The text index holds chunks.
- **Journal card:** the short text that represents one journal file in the
  meaning index (agent, first requests, first reply openings, distinct
  actions), with the line ranges of its parts. It is not a summary written by a
  model.
- **Words / Meaning:** how a match was found: by the text index (words), when
  it names its matched words (`matchedWords`, "Words: …" on the Memory page),
  or by the meaning index (meaning), when it names none. The tool and the API
  call them `text` and `meaning` (`matchedBy`). Neither is a grade.
- **Memory run:** one run folder known to the memory index, with its recorded
  names and runtime (`MemoryRun`). It is not a live run.

## Memory Sync

- **Memory Sync source ID:** a Memory Sync source's own import identity
  (`memorySyncSourceId`), set by the user, for example `docker-node-1`. The hub
  keeps a source's imported memory under
  `memory/imports/<Memory Sync source ID>/`. It is not a node ID, and it is not
  the `sourceId` of a skill source, an update notification or a package source.

## Configured MCP Tools

- **Configured MCP tool:** a tool registered from a server configured in
  Settings → MCP (`ToolOrigin.MCP`, metadata `mcp_server_id`), as in
  `ConfiguredMcpAgentToolSource`. It is not an Agent Tools tool (the platform's
  own tools on the Agent Tools MCP Server).
- **Settled (configured MCP tools):** the configured MCP tools in the tool
  registry are settled when no declared startup load is still pending and no
  operation that replaces a server's tools is in progress
  (`ConfiguredMcpToolChangeSignal.isSettled`, autobyteus-741). Running agents
  hear that a configured MCP tool is no longer available only when the tools
  are settled and the run was re-resolved after their last change.

## MCP Secrets

- **Vault secret ID:** the stable name of one vault entry (`SecretId`), for
  example `provider.openai.api-key`, an MCP secret's `mcp.<uuid>`, or the
  test-only IDs `test.github.token` and `test.tavily.api-key` (source alias
  `AUTOBYTEUS_TEST_TAVILY_API_KEY` for Lead Radar's `vault-stub` and `real`
  checks). It is not a server ID or a field.
- **Secret reference:** what an owner stores in place of a secret value, its
  `vaultSecretId`: `{ "vaultSecretId": "mcp.<uuid>" }` in `mcps.json`, or
  `app-config.<uuid>` in the `vault_secret_id` column of an application's
  configuration row. It is not the value; the consumer resolves it when it
  uses it (an MCP server when it connects, an application backend when it
  calls `resolveSecret`), and never earlier.
- **MCP secret:** an MCP server value (env value, header value or token)
  stored as a vault entry. Provider keys are not MCP secrets.
- **Secret field (`field`)** (MCP): which value of an MCP server is meant:
  `env:<NAME>`, `header:<Name>` or `token`; names keep their case. Every
  interface about one value of a server uses it (resolver context, errors,
  states, move candidates and selection, `storedSecrets`). It is not the env or
  header `name` alone.
- **Always-secret field:** the HTTP `token` and an `Authorization` header (name
  in any case). It is always locked, and its value is never returned, even
  while it is still stored as plain text.
- **Locked (UI):** a form row whose value is, or will be, an MCP secret.
- **Secret state (`McpSecretState`):** `PLAIN` (stored as plain text),
  `CONFIGURED` (a reference whose vault entry is present), `MISSING` (a
  reference with no entry), `VAULT_UNAVAILABLE` (a reference while the vault is
  not READY). It is not the vault's health.
- **Server draft (`McpServerDraft`):** an MCP server's settings as the user
  sent them; each value is `plain`, `newSecret`, `keep`, or (from import only)
  `missingSecret`, a secret this node does not hold. It is not a core config:
  only `McpServerSecretFields` turns a draft into one.
- **Keep marker (JSON tab):** `{"stored": "vault"}` or `{"stored": "plain"}`:
  "keep what is stored for this field". It is not a secret reference.
- **Secret suggestion rule:** the name keywords and value prefixes that
  pre-lock form rows and select move candidates (`McpSecretSuggestionRule`;
  the web reads it, never defines it). It is not secret scanning.
- **Reviewed (move candidate):** a candidate the user decided about (unticked
  in the review dialog, "Keep as they are", or unlocked after the rule
  pre-locked it). The move banner leaves it out; the per-row hint still offers
  the move. Kept per device and node (`mcpSecretReviewState`).

## Applications

- **Application template:** a complete TypeScript project copied by `autobyteus-app create`.
  The React and Vue templates show the same small Brief Studio, including its agent and backend.

- **Application page:** an application's UI as the node serves it to a host (Studio's iframe). It runs in an opaque
  origin: Studio sandboxes the iframe and the node sends a `sandbox` Content-Security-Policy with it. It is not the
  application's backend and not the Applications page of Studio.
- **Application page path:** `/application-pages/<applicationId>/<pageToken>`, under `/rest` for the page's files and
  backend routes and under `/ws` for its WebSockets. The page's only node endpoints live there; Studio gets it from
  `GET /rest/applications/:applicationId/page`.
- **Application page token:** the unguessable path segment of an application page path,
  `base64url(HMAC-SHA256(processSecret, applicationId))`, new at each node start. It tells the application's own page from
  other `Origin: null` content. It is not a credential: the owner credential is still required.
- **Phone page pass** (autobyteus-781): the page path segment a paired phone's application page uses in the token's place,
  `pp.<deviceId>.<mac>`, new at each node start. Unlike the page token it is a credential form: it identifies that phone
  on that one application's page routes, because the page's iframe cannot send the phone's credential header. Revoking
  the phone or turning Phone Access off ends it at once.
- **Entered application** (autobyteus-732): an application whose page this window shows, or keeps alive while the user
  is elsewhere in Studio. Per window: entering opens the app beside the navigation; leaving keeps it entered; only Stop
  ends it. In code: a kept page of `applicationHostStore` (`launches`, `keptApplicationIds`).
- **Full screen** (of an entered application, autobyteus-749): the screen's own full screen of AutoByteus's page, showing
  only the app, for one visit; Esc (or leaving) ends it. Chosen from the app's controls menu. In code
  `applicationHostStore.enterFullScreen()` and `HostShellPresentation 'application_full_screen'`. The old word
  "immersive" is gone.
- **Controls menu** (autobyteus-749): the ⋯ menu of the shown application's navigation row, or of its strip tile: Full
  screen, Agent activity, Settings, Reload page, Stop application, as its state allows. There is no AutoByteus bar above
  an application.
- **App chat dictation** (autobyteus-39): dictating a message in an application's agent chat. The page asks AutoByteus,
  which records and transcribes with Voice Input and returns only the state and the words, into that conversation's box;
  nothing is sent by dictation. In code `useApplicationDictation` and the voice source `application-chat`.
- **Microphone notice** (autobyteus-39): AutoByteus's own "Microphone on for <app>" with Cancel, outside the application's
  page, while that app's dictation has the microphone.
- **Outside link** (autobyteus-749): an `http`/`https` address not under the application page's own path. The page asks
  AutoByteus to open it (`autobyteus.application.ui.open-link`); AutoByteus opens it in the user's browser after its
  checks and, unless the user trusts the app, its "Open link?" box. **Link trust:** the user's "Don't ask again" for one
  application, kept on the node (`__autobyteus_application_link_trust`); "Ask before opening" in the app's Links section
  is its opposite.
- **Running application:** an application whose backend is starting, ready or stopping on the node; node-wide, the same
  for every window. The node's running list (`/ws/applications/running`, `RunningApplicationsFeed`) is the only source:
  the web never infers "running" from its own pages.
- **Node instance ID** (autobyteus-781): a random ID the node makes when it starts and states in each running list
  (`nodeInstanceId`); a different value than the last one means the node restarted. The phone closes a kept application
  page on it. Not the node ID, which never changes.
- **Stopped by the user:** an application the user stopped (Stop); until Open nothing starts it, and its events wait.
  Stored as a stop mark (`__autobyteus_user_stopped_applications`). Not the same as a stopped or failed backend.
- **Working:** a run an application started that is doing work now; a team is working when any of its members is. The
  count of an app's working runs is its `workingAgentCount`.
- **Agent activity:** the runs an application started, newest first, each with its agent or team, what it was asked,
  its status (`WORKING`, `DONE`, `STOPPED`, `FAILED`) and when it was last active. These runs are not in the user's run
  list unless Settings → "Show application runs" is on (`AUTOBYTEUS_SHOW_APPLICATION_RUNS`). A run the application
  deleted leaves it; the node tells every window through the running list's **Agent activity revision**
  (`agentActivityRevision`), which changes when the list loses a row other than by a working change (autobyteus-80).
- **Deleting an application's run** (autobyteus-80): only the application that started a run deletes it, through the
  SDK's `agentExecution.delete(bindingId)` (**Delete a binding**): its binding with its runs, their history, folders and
  memory, and the computers its runs created. The user's Delete in the run list refuses an installed application's run and says to delete it in that
  application (or to remove the application). The user sees an application's runs live in the studio, read-only.
- **Conversation** (autobyteus-789): one application binding with its run and stored history, seen as a chat; for a team
  binding, one member's. `agentCommunication.readConversation` returns `ApplicationAgentConversationPage` or
  `ApplicationAgentConversationPageV2`. On the latter, the SDK's `agent-chat` can change this conversation's model
  for its next input or continue its latest failed turn once, without resending the question (autobyteus-844). A model
  picked there is saved in the application's Settings for that agent or team member, and its other conversations
  follow (autobyteus-98).
- **Reopen** (autobyteus-789): bring an ended (TERMINATED) binding back to ATTACHED: its run is restored with its memory
  and observed again (`agentExecution.reopen`, the page's `agentCommunication.reopen`). A restore that fails is refused
  `RUN_NOT_RESTORED` with the node's reason; an ORPHANED binding (its run is gone) cannot be reopened. Not the node's
  recovery of bindings at start (`resumeBindings`).
- **Idle shutdown:** end a run only when it is quiet, as the run itself decides (no input waiting or being dispatched,
  no turn, no pending command or interrupt, no running background task); the next message restores it with its
  conversation. A delegated run or Team does it by a timer; an application does it for its binding when it asks
  (`agentExecution.shutDownIfIdle`, autobyteus-789): the binding ends TERMINATED with reason `idle_shutdown` and can be
  reopened.
- **Application folder:** `applications/<folder name>/` in the node's data, one per installed application (the app's own
  ID, `-2`, `-3` on a clash). It holds the app's databases, logs, `runtime/` and `workspace/`.
- **Application workspace folder:** the `workspace/` subfolder of an application folder, the default folder of the runs
  the application starts ("Default folder" on its page).
- **Runtime folder** (of an application): `runtime/`, the engine's files and the app backend's own files (SDK
  `storage.runtimePath`). Not where its agents work.
- **Application catalog:** the installed applications a node discovered from its package roots (what the Applications
  page shows). Not the application listing.
- **Manifest name** (of an application, autobyteus-1001): `name` in its `application.json`, the default for every
  language without its own text. Records that name an application keep it, and the application's page gets it when it
  starts, whatever AutoByteus's language is.
- **Shown name** (of an application, autobyteus-1001): the name AutoByteus's screens use: `translations.<language>.name`
  of its `application.json` for AutoByteus's language, else the manifest name. The web computes it; nothing stores it.
- **Language** (of an application's page, autobyteus-1003): the language tag AutoByteus shows in this window
  (`en` or `zh-CN` today), or the browser's tag at startup when the page receives no language from AutoByteus.
  The page reads it through the frontend SDK's `language.current()` and listens for switches with `language.onChange`.
- **Shown language** (of a ready-made application SDK part, autobyteus-1029): the language it shows for the
  page's tag or the application's override: English (`en`) or Simplified Chinese (`zh-CN`).
- **Required extension** (of an application, autobyteus-72): an extension id in `requiredExtensions` of
  `application.json`. It only informs: the application's screens and page say when it is not ready, and no entry,
  launch or update depends on it. Its states on a node: `ready`, `notInstalled`, `off`, `notReady`,
  `needsNewerAutoByteus`, `notAvailable`.
- **Application listing:** the list of applications AutoByteus offers for installation, `applications-listing.json`,
  signed with AutoByteus's applications listing key and published on the release `listing` of
  `AutoByteus/autobyteus-applications`; shown on the Applications page as the applications available to install.
- **Listing entry:** one application in the application listing and its one released application package file.
- **Listing ID:** a listing entry's identity, `<publisher id>/<application id>` (for example `autobyteus/lead-radar`).
- **Application package file:** a released `.tar.gz` holding one `applications/<id>/` folder (and, at its root, plain
  files such as a README): what a listing entry points at and what a file install is made from. The devkit's `release`
  command writes it (`dist/<id>-<version>.tar.gz`) and prints its listing entry; it publishes nothing.
- **Application declarations** (application devkit, autobyteus-810): the generated file
  `.autobyteus/types/application-declarations.d.ts` in an application project. It copies `application.json`'s
  `agentTools` and `configurationFields` as a TypeScript type into the backend SDK's `ApplicationDeclarations`, so tool
  inputs and settings values are typed. Derived data the devkit rewrites; never edited by hand.
- **Install kinds** (of an application package): from the listing (`LISTING`), from a file (`FILE`), from a folder
  (`LOCAL_PATH`, linked in place, for developers). The UI does not say "package".
- **AutoByteus installation** (application devkit): a place on the developer's machine that carries a built AutoByteus
  server the devkit can run: a desktop install (macOS `.app`, an extracted Linux AppImage; the Windows app has none) or
  a built server folder (a repository checkout's `autobyteus-server-ts`). A *Managed Linux desktop installation* (below)
  is one kind of the first. The devkit finds it from `--autobyteus`, `AUTOBYTEUS_INSTALLATION`, then the standard desktop
  location. It is not an application's installation into AutoByteus (an imported package).
- **Engine** (application devkit): the AutoByteus server code of an installation as the devkit runs it, in a separate
  process, through the engine entry. It is not the "workflow engine" of other sections.
- **Engine entry:** the server's `validateStandaloneApplicationPackage` and `startStandaloneApplicationHost` (its
  `dist/index.js` exports), with their inputs and results, plus the installation's place for the server
  (`resources/server`), starting its executable in Node mode and the version in `resources/app.asar/package.json`.
  It is the one part of the devkit ↔ AutoByteus boundary that stays stable across versions (DESIGN.md rule 9,
  third exception).
- **Engine process:** the child OS process the devkit starts in an installation to run the engine. One per operation;
  it never outlives its devkit command.
- **Engine controller:** the devkit owner that starts, talks to and stops engine processes
  (`autobyteus-engine-controller.ts`). **Runner:** the devkit script that runs inside the engine process.
- **Minimum AutoByteus version:** per devkit version, the earliest AutoByteus release whose engine understands the
  packages that devkit writes. The devkit refuses an older installation.

## Application Configuration

- **Configuration field:** one declared setting of an application
  (`configurationFields[]` in `application.json`), identified by its `key`. Its
  kind is `text`, `number`, `boolean`, `choice`, `multiChoice` or `secret`. It
  is not a launch setup slot (`executionResourceSlots`, "launch configuration"):
  say "application configuration" or "configuration field" for this feature.
- **Secret field** (application configuration): a configuration field of kind
  `secret`. Its value lives only in the vault, as an `app-config.<uuid>`
  entry; the setup page shows it only as set or not set. It is not the MCP
  section's **Secret field (`field`)**, which names which value of an MCP
  server is meant.
- **Configuration value:** the saved value of a non-secret field, or its
  declared default when none is saved. Defaults are never stored.
- **Secret state** (application configuration): `SET`, `NOT_SET` or
  `UNAVAILABLE` (the vault cannot answer). It is not `McpSecretState` and not
  the vault's health.
- **Redaction marker:** `<redacted-secret>`, what replaces a resolved secret
  in everything an application's worker writes (frames, console, log files).
- **`ApplicationSecret`:** what `context.configuration.resolveSecret(key)`
  returns inside the worker: it renders as the redaction marker when
  stringified, serialized or inspected; only `reveal()` gives the value.
- **Gone application:** an application that a committed catalog transition left
  out of its package entirely: neither a valid application nor an invalid one
  (a catalog diagnostic) in the new catalog, for example its own folder deleted
  or its `application.json` missing, in a package folder that can be read, or its
  package removed. Its configuration secrets are removed; its
  values stay. An **invalid application** (manifest present but invalid) is
  not gone and keeps its secrets.
- **Standalone data dir:** the folder a standalone application host keeps its
  mutable state in: `.env`, database and vault, logs and application data
  (`.autobyteus/standalone-data` for `autobyteus-app start`,
  `.autobyteus/dev/data` for `dev`). `autobyteus-app config` writes an
  application's configuration there; it is not the node's own data dir.

## Extensions

- **Extension:** an optional capability of a node, packaged and signed by AutoByteus: its description
  (`extension.json`), its server part, its page, and the programs it downloads (Voice Input: the runtime
  and speech model for Built-in). Every node has one Extension Manager; a node works fully with none installed. Not an
  **integration**: an integration lets agents use an outside service and is imported content (a skill plus
  authentication, never app code, from any repository); an extension adds a capability to the node itself, runs
  code on it, and comes only from AutoByteus's signed catalog. See
  `autobyteus-server-ts/docs/modules/extensions.md`.
- **Extension catalog:** the signed list of extensions AutoByteus offers
  (`extensions-catalog.json` and its `.sig`, the fixed release `catalog` of `AutoByteus/autobyteus-extensions`).
  Each entry is an `extension.json` plus `packageUrl` and `sha256`. A node installs only what this list holds.
- **Offered on:** where an extension is listed: `desktop-node` (only the desktop app's own node, used by every
  window) or `every-node` (Voice Input 2.0).
- **Server part:** an extension's `server/index.mjs`, which the node loads and calls (install, start, status,
  stop, actions, and the handlers of its tools). It opens no port; the node routes every call.
- **Action:** one named operation of a server part, called by AutoByteus (Voice Input's `transcribe`) or by the
  extension's page (`setLanguage`).
- **Extension page:** an extension's `ui/index.html`, shown in its card in a sandboxed frame; it reaches only its
  own extension's actions, through the page bridge.
- **Agent kit:** what one extension that is installed and on gives agents: the tools its description declares and the
  folders of the skills its package holds (contract version 8). An agent gets the kits of the extensions its definition
  names in `extensionIds`, which the user **ticks** on the agent. An extension's skill is not an installed skill, and
  its tool is not a configured MCP tool. See `autobyteus-server-ts/docs/modules/extensions.md`.
- **Desktop Control:** the extension that lets agents see and operate the desktop of the user signed in on a node's
  computer, the screen the user looks at. It brings six desktop tools and a skill to the agents that have it ticked.
  Not the **node desktop** (a Docker node's own virtual desktop) and not a computer's screen. See the README of
  `AutoByteus/autobyteus-extensions`.
- **User's desktop:** the desktop of the user signed in on the node's computer, in which the node was started: its name,
  version and session type (`UserDesktop`). A node on a server, started over SSH or in the Windows app has none. Not the
  **node desktop**, not a **desktop session**.
- **Desktop session:** one open session with the desktop's portal. The desktop shows its indicator while it is open; it
  ends on the user's stop, a screen lock or 2 minutes without use.
- **Desktop permission:** what the user granted in the desktop's own window. The desktop remembers it; the extension
  keeps only the token that names it, until Forget permission or Remove.

## File shares

The Shared File System extension (autobyteus-834,
`autobyteus-server-ts/docs/modules/file_shares.md`).

- **File share:** one folder a node offers to the owner's other nodes (`FileShare`; a share's identity is the storage
  computer's node ID and its name). The UI says "shared folder". Not the **Shared folders list** of computers
  (`computers/computer-folders.ts`: the folders the user gave agents' computers).
- **Storage computer:** the computer a file share's files are on.
- **Shared location:** `/Volumes/autobyteus-files`, where every node that uses a share has it, at
  `<shared location>/<name>`.
- **Carrier:** the node's child process that moves the bytes of extension streams
  (`remote-collaboration/channel/carrier-process/`).
- **Door:** the private local port through which the operating system reaches a connected file share.
- **Extension channel:** how an extension reaches itself on another of the owner's nodes (`ctx.ownNodes`: list, ask,
  open a stream).

## Integrations

- **Integration:** a connection to an outside service (GitHub first) that agents
  use from their shell through the credential proxy, with the user's token kept in
  the node's vault. It is a skill plus authentication: one top-level folder of an
  imported skill source (its folder name is its ID). Not the server folder
  `src/integrations/github/`, which is the GitHub client for package and skill
  sources (it uses this node's GitHub connection only for a private repository).
- **GitHub connection:** this node's GitHub token in its vault
  (`integration.github.token`) and the login it belongs to. One per node, shared
  by the GitHub integration (agents, through the credential proxy) and by imports
  and updates of private repositories (server-side requests). Connected from the
  GitHub integration's card or from the **GitHub connection line** in the import
  areas of Agent Packages and Skill sources.
- **Private repository:** GitHub's term for a repository GitHub does not show
  without credentials. Always written with "repository"; not an agent-private
  skill.
- **Access rule (GitHub client):** every GitHub request goes without a token
  first; only when GitHub answers "not visible" (401 or 404) is it sent again
  with this node's GitHub token. Public repositories never use the token.
- **Integration manifest:** an integration folder's `integration.json` (`name`,
  `description`, optional `token.help`, optional `prerequisites`). Presentation
  only: it never says where a token may go.
- **Integration source:** an imported skill source (a local folder or a GitHub
  repository) that holds at least one integration folder. It is a skill source;
  "integration source" names only this role.
- **Integration skill:** the skill in an integration's folder (its `SKILL.md`
  `name`, for GitHub `github-integration`). An agent may use the integration when
  its effective skills hold this copy.
- **Delivery definition:** the app-owned part of an integration
  (`DeliveryDefinition`): its routes, upstream origins, auth formats, shell
  variables and token check. An imported repository can't add or change one; an
  integration without one shows **Needs a newer AutoByteus**.
- **Integration state:** a card's state: `NEEDS_TOKEN` (shown "Installed, needs a
  token"), `CONNECTED` (shown "Connected as @login") or `NEEDS_NEWER_APP`.
- **Credential proxy:** the server's loopback listener that forwards an allowed
  run's calls to an integration, adding the token, or a runtime's calls to its
  model provider through a provider relay, adding the key. Not the General MCP
  Gateway or the Agent Tools MCP Server.
- **Run pass:** the unguessable value in a run's proxy address for integrations
  (`/r/<pass>/…`) and in the runtime's own credential header for a provider relay
  (`x-api-key`, `Authorization: Bearer` or `x-goog-api-key`). One per run, live
  while the run is active, revoked when the run is released or its activation
  fails (`RunPassRevocation`). It carries the run's integration grants and its
  provider relay grants, each with its relay credential kind. It is not the token
  or key, and not a session.
- **Node pass:** on a relayed node, the one pass its shared processes use (Codex
  app-servers, model discovery and status reads): it holds provider relay grants
  only, never an integration, and lives while the node runs.
- **Provider relay:** the credential proxy's app-owned forwarding of one
  provider's model calls (`/relay/<relayId>/…`), one relay per provider:
  `anthropic`, `openai`, `xai`, `deepseek`, `gemini`, `kimi`, `glm`, `qwen`,
  `mistral`, `minimax`. On an unrelayed node DeepSeek Harness and runtimes
  set to API key use the local proxy; on a relayed node
  every supported runtime's calls go through one to the relay node. Not Model
  Routing or the Model Router, and not an integration.
- **Relayed node:** a node with `AUTOBYTEUS_PROVIDER_RELAY_PEER` set (a computer's
  node, or a node its owner set up): it holds no provider credential and sends every
  supported runtime's model calls through its relay node. Antigravity uses the Gemini
  API-key route there.
- **Relay node:** the paired peer a relayed node's calls go to; it attaches its
  own credential and keeps the provider relay activity log.
- **Relay credential kind:** `apiKey` or `loginToken`: what the relay node
  attaches to a relayed call, declared by the relayed node per runtime at its
  start. Always written with "relay"; not the credential of node access.
- **Login token:** a subscription credential from a provider's own sign-in: a
  Claude `setup-token` token in the relay node's vault
  (`provider.anthropic.login-token`), or the relay node's own Codex (ChatGPT) or
  Grok login, read and never renewed by AutoByteus. Used for relayed calls only when the relay
  node's `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS` is `true`.
- **Provider relay activity:** one line of
  `<app-data-dir>/provider-relays/activity.jsonl` on a relay node per relayed
  call or refusal: time, peer node ID, relay, relay credential kind, method, path,
  status or refusal code, duration (no header value, body, key, token or pass).
- **Provider call observation:** what a provider relay reports about one
  forwarded call to the run's session: started, stream activity, finished with
  the provider's usage. The session turns them into usage, compaction and
  liveness.
- **Grant (integration):** what a run's preparation found: the integration, its
  skill and the source it came from, checked again on every call. Not a stored
  permission: access follows the agent's skills.
- **Connected (integration):** the node holds a token the service accepted
  (`connected` with the token's `login`). Not access: which agents may use it
  follows their skills.
- **Activity record:** one line of `<app-data-dir>/integrations/activity.jsonl`
  per proxied call or refusal (no token, pass, query, headers or bodies).

## Computers

- **Computer** (autobyteus-739): a Linux desktop with Chromium that a node runs
  for agents, in one Docker container in the Computer Engine. A **temporary
  computer** (`owner.kind: "run"`) is an agent's (`create_computer`), removed
  after 30 minutes without use, by `destroy_computer` or by the user's Close; the
  UI tags it "Temporary". A **kept computer** (`owner.kind: "user"`,
  autobyteus-808) is the user's, made in Settings or by an agent with
  `create_computer { name }` (autobyteus-910): named, kept with its files across
  stops and starts, stopped (never removed) when unused or by an agent's
  `stop_computer`, deleted only by the user; agents use it by name
  (`list_computers`, `run_in_computer { computerName }`). Texts for people and
  agents say such a computer "stays"; "keep" is not a verb in the product.
  Its **kind**: **Plain** (`plain`, the desktop base image only) or **With AutoByteus** (`autobyteus`, the node's
  release image, paired as a peer marked `computer`, relayed through the node).
  Its screen shows in Studio's **Computers** tab (formerly "VNC Viewer"), one
  tile per computer of the viewed run, and in the desktop app the kept computers, above the node desktop tile
  (`/rest/computers`, `/ws/computer-desktop`, `src/computers/`), and an
  application's computer also in that application's page (autobyteus-752), on a
  paired phone too (autobyteus-986). A paired phone's **Computers** view (a run's
  ⋮ menu, autobyteus-996) lists the open run's computers, the kept ones and the
  node desktop, and starts a stopped kept computer. Not the user's
  own machine, which this glossary and the docs also call "this computer"; it
  replaced autobyteus-581's "sandbox" (a word kept only for Chromium's,
  Electron's, the runtimes' and the iframes' sandboxes).
- **Computer Engine** (autobyteus-770, 808): the extension (`computer-engine`, the role of the same name, contract
  version 4) that computers run in: a small Linux virtual machine on this computer with Docker inside, started with the
  first computer and stopped after the last. It replaced Docker Desktop for computers. From Computer Engine 2.0.0
  (contract version 10, autobyteus-961) it also brings agents the five computer tools and the skill
  `autobyteus-computers`: an agent gets them when the engine is ticked for it, an application's agent too. A refusal for
  it is `COMPUTER_ENGINE_UNAVAILABLE`.
- **Host node** (of a computer): the node whose computer manager created it; for a computer with AutoByteus, also
  its relay node.
- **Computer peer:** a peer whose record on the host says `computer: true`: a normal paired peer (a computer with
  AutoByteus), marked only so the host can label and clean it up.
- **AutoByteus-Shared** (autobyteus-808): the folder `~/AutoByteus-Shared`, made when missing (code `sharedRoot`).
  It is always mounted in the engine's virtual machine. A computer gets it as `autobyteus-shared` only when
  requested. Never "master folder" or "input folder".
- **Shared folders list** (UI "Shared folders", autobyteus-808): AutoByteus-Shared plus up to 10 folders the user
  added (an **added folder**, `AddedFolder`); the only folders computers get (`SharedFolders`,
  `computer-lists/shared-folders.json`). A folder inside AutoByteus-Shared or an added folder is never an entry.
- **Access** (of a Shared folders entry): "Read" or "Read, write" in the UI; `writable` in code and stored data (the
  computer may write). The virtual machine always mounts AutoByteus-Shared writable, even for "Read".
- **Applied / waiting** (folders, autobyteus-808): *applied* is what the engine's running machine or a computer's
  current container was made with; an added folder is *waiting* (`"add"` or `"access"`) while it differs from what
  the running machine applied, and is usable after the engine restarts.
- **Controlled** (a kept computer With AutoByteus, autobyteus-808): this desktop app holds its owner credential, from
  an access code, and opens its own window; *paired* is the node-to-node trust.
- **Idle removal:** a temporary computer is removed, and a kept one stopped, 30 minutes after its last use: a `run_in_computer` command, key or pointer
  input on its screen in Control, or a request its node makes to the host. Watching does not count.
- **An application's computers** (autobyteus-752): the computers created by the runs an application owns (its
  bindings' runs and every team member's run), as long as they exist. Derived, never stored: the computer's creating
  run → the application run lookup (`StudioApplicationComputerService.ownerOf`). Listed to the page and the backend as
  `ApplicationComputer` (`{ computerId, state, kind, agentRunId, bindingId }`); a user's own run's computers belong to
  no application.
- **Screen / desktop stream:** two aspects of one thing. *Screen* is what a person sees and operates of a computer
  (UI, SDK `showComputerScreen`, docs); *desktop stream* is its RFB-over-WebSocket transport (routes ending
  `…/desktop`, `COMPUTER_DESKTOP_*` closes, `DesktopStream`).
- **Computer viewer:** the application SDK's ready-made part for an application's page: one computer's screen with its
  controls, the state, Take over / Give back and Maximize (`mountComputerViewer`, entry `computer-viewer`). On a phone it
  opens AutoByteus's own viewer of the computer (the desktop viewer, `MobileDesktopViewer`), which the SDK's code calls
  the host's viewer.
- **Removal reason:** why a temporary computer was removed: `destroyed_by_agent`, `closed_by_user`, `idle`, `removed_by_application`,
  `application_stopped`, `node_restarted`, `computer_engine_stopped` (the Computer Engine was turned off, updated or
  removed) (reported to the application in `COMPUTER_REMOVED` when the computer was ready), `application_removed`, `run_deleted` and `start_failed` (never reported).

## Evaluation instances

- **Evaluation instance** (autobyteus-927): a second, temporary process of this
  node's server, with its own empty data folder in the computer's temporary
  folder, that an agent starts to test agents (`start_evaluation_instance`) and
  removes (`stop_evaluation_instance`). It loads the given agent packages and
  gets this node's keys and runtime accounts in use. It runs in a light sandbox
  of the system (autobyteus-1050): its agents see only the instance's own
  programs and can't reach other instances, the user's projects or AutoByteus
  data; the project to work on is put into its **work folder**. Everything in it
  goes with it. It is no node of the user's: no other node finds it. Not a **computer**
  (a container with its own desktop) and not the **isolated app** (the software
  tests' own app). Module: `autobyteus-server-ts/docs/modules/evaluation_instances.md`.

## App Builder

- **App Builder:** the desktop page `/app-builder` and the builder of category `app-builder`
  the user asks to build or change an app. Runs started here carry `builderPage: APP_BUILDER`.
- **Built app:** an installed application whose project folder is a workspace of a Project
  on this node. A refused version remains in the list. See `autobyteus-web/docs/agent_builder.md`.

## Agent Builder

- **Agent Builder** (autobyteus-927): the page (`/agent-builder`) and its menu
  item, where the user creates an agent or team, or has one evaluated and
  improved, by talking to a builder. The name is the same in every language.
  Module docs: `autobyteus-web/docs/agent_builder.md`,
  `autobyteus-server-ts/docs/modules/agent_builder.md`.
- **Builder:** an agent or team of the node's top level with the category
  `agent-builder`: whom the user talks to on that page. Not a definition's
  authoring form.
- **Conversation of the Agent Builder:** a top-level Agent or Team run started on
  the page, as the node records it (`builderPage: AGENT_BUILDER`,
  `agent-builder/agent_builder_runs.json`). A normal chat with a builder is not
  one. Not an application's **Conversation**.
- **Subject:** the agent or team the user put into the page's field, to have it
  evaluated or improved.
- **Ordinary runs:** every other top-level run.

## Context Files

- **Context file:** a file attached to a message or to a Project Task so an
  agent can read it from disk. An uploaded one is a *draft* until the message
  is sent (deleted after 24 hours when never sent), then *final* in the run's
  `context_files`. The agent gets its absolute path under `Reference files:`.
- **Context-file size:** a context file has no size limit (autobyteus-673): the
  node's free disk is the bound. A full disk refuses the file
  (`507 CONTEXT_FILE_DISK_FULL`) and leaves nothing.

## Received Files

- **Reference file:** a file an agent attaches to `send_message_to` or `delegate_task` (`reference_files`), by its
  absolute path on the sender's node. On one node the recipient reads that path; to another node it is copied.
- **Received file:** a reference file another node sent to an agent (autobyteus-587): it lives in that agent's own
  folder under `received_files/<sender's run ID>/<file name>`, read-only, and goes when the run's history is deleted.
- **The node's received files:** `<data>/received_files/` on the receiving node: the bytes of every received file, once
  per content (named by its SHA-256), linked into every agent folder that received it. Not run memory, never a run.
- **Transfer:** moving one file into the receiving node's received files, in signed pieces, before the message or
  work packet that names it is delivered.
- **Received file limit:** the largest file a node accepts from another node (node setting
  `AUTOBYTEUS_RECEIVED_FILE_MAX_MB`, default 2048 MiB); one message or delegation carries at most 4 GiB of files.

## Project Tasks

- **Title:** a Project Task's one-line name, given by its writer (an agent's
  `create_task` / `update_task`, or the app's Title field) and stored with the
  Task (`title`). It is shown wherever a Task is listed: board cards, rows,
  pickers, the Workspaces tree, `list_project_tasks` and
  `search_project_tasks`. A Task with no Project (a Temp task) has no title;
  its one-line text is its description's first line, which is not called
  title or summary.
- **Summary:** a reduced view of something, for example
  `listProjectSummaries` (a Project without its Tasks) or
  `TaskWorkerTaskSummary` (a Task worker's Task under its name). A summary is
  never a Task's one-line name: that is its title.

## Key Vault

- **Key Vault**: Settings on the selected node for managing keys, other secrets and sharing. Each node keeps its own encrypted vault.
- **Provider organization**: the owner's account at one provider, which pays for calls. For providers without organizations it names the account there. This is neither an Agent Org nor an agent runtime sign-in.
- **Label**: the name the owner gives a provider organization, unique within its keyring.
- **Key**: the secret AutoByteus uses to call a provider for one organization, together with the settings that belong to that secret. An organization can have one key or none.
- **Keyring**: the provider organizations for one purpose, such as the Anthropic API. The **organization in use** is the selection for new runs. Removing only its key leaves it in use.
- **Sharing node**: a node whose owner has enabled read access to all its keyrings. A **connected node** uses those keyrings instead of its own. It can follow the sharing node’s selection or choose for itself. Its other secrets stay local.
- **Vault access key**: a revocable grant for reading those keyrings. Unlike a node access code, it neither pairs devices nor gives owner access. Unlike a provider relay, sharing lets a trusted node receive key values.

## Agent Runtimes

- **Account (agent runtime):** one vendor sign-in on one node. The user's
  own sign-in comes first; added accounts use separate folders. One is in
  use per runtime. Switching it stops that runtime's agents and continues
  those that were working or had stopped at the usage limit; it does not
  switch the model or the runtime. The account in use changes only on the
  user's word, by his own action or by an agent he asked; an asking agent on
  that runtime is stopped last, after its turn.
- **Account change notice:** the message by which the platform continues a
  run after the account of its runtime changed, whether by a switch or by a
  new sign-in (sender `system.account_change`, shown as "Account change").
  It goes to a run that was working (in a turn, or with a background task
  of its own running) or had stopped at the usage limit, and to an agent
  that asked for the switch when its turn then failed for any reason;
  never to an application's run.
- **Runtime change notice** (autobyteus-98): the message by which the platform
  tells an agent to go on after it stopped the agent at its work for another
  runtime, model or model settings that the person saved for it (sender
  `system.runtime_change`, shown as "Agent runtime or model changed"). An agent
  that was at rest gets none.
- **Identity (agent runtime):** the email and any distinguishing fields
  reported by the vendor. A different identity on the same line gets a
  new opaque identity id. It is not a credential.
- **Process account:** the account, sign-in revision and, if known,
  identity id a live vendor program started with. A run whose process
  account is not the present sign-in of the account in use is **outdated**:
  it is stopped, and goes on with the account in use.
- **Conversation account:** the account a run's vendor conversation was
  begun on, kept in the run's folder. The conversation is reopened only
  there; on another account the run continues in a new one, from its
  work journal.

- **Agent runtime:** what runs an agent (`RuntimeKind`; Settings → Agent
  Runtimes, `list_available_agent_runtimes`). It is not the LLM runtime
  (`LLMRuntime`, `ModelInfo.runtime`: how AutoByteus calls a model, e.g. API or
  Ollama); always say "agent runtime" for the first.
- **Agent runtime names:** each agent runtime has one name, used in every view
  and in every text to agents; there are no short forms. The names come from
  one list, `agentRuntimeName` in `@autobyteus/agent-presentation-contracts`:

  | Kind | Name |
  | --- | --- |
  | `autobyteus` | AutoByteus |
  | `codex_app_server` | Codex App Server |
  | `claude_agent_sdk` | Claude Agent SDK |
  | `antigravity_cli` | Antigravity CLI |
  | `grok_build` | Grok Build |
  | `deepseek_harness` | DeepSeek Harness |
- **DeepSeek Harness (dsh):** DeepSeek's own agent program, run over ACP. Its
  **dsh home** is the AutoByteus-owned `DSH_HOME` under the server's app data;
  the user's `~/.dsh` is never used. Its **dsh provider route** is dsh's own name
  for its route to DeepSeek's API (`deepseek-official`), held only as
  `DSH_PROVIDER_ROUTE`.
- **Update channel (agent runtime):** the vendor's release line an installed
  agent runtime follows (Grok Build: `stable`, `alpha`, `unified`, …).
  "Up to date" is always about this channel. A **newer channel** is another
  channel on which the vendor has a newer version. AutoByteus shows it and
  offers **Switch to &lt;version&gt;** for both user and node installs of Grok.
  **Update** stays on the installed channel. A node can also change channels when
  it starts from a newer image. An agent runtime's
  channel is not AutoByteus's own beta channel (Settings → Updates).
- **Node installs** (autobyteus-344): a node that runs the AutoByteus server
  image installs and updates its own agent runtimes (`agentRuntimeInstallMode`
  `NODE`); elsewhere the user installs them (**user installs**, `USER`). Say
  "agent runtime", not "harness", for what is installed.
- **Agent runtime store:** the node installs' folder `<data>/agent-runtimes/`:
  the shims, the store copies, the private Node and `state.json`.
- **Shim:** the small script `bin/<command>` in the store that runs the copy in
  use, with the vendor's self-update switched off. The server and login shells
  run agent runtimes only through it.
- **Image copy / store copy:** an agent runtime the image carries, or one the
  node installed into its store (`<command>/<version>/`). At startup the node
  uses the store copy unless it is missing or the image copy is newer.
- **Skipped version:** a version the node skips on Update because it did
  not start. An explicit **Switch** can still retry it.
- **Private Node:** the Node.js the node installs (pinned version and SHA-256)
  to run Codex and DeepSeek Harness from its store.
- **Temporary computer (node side):** the node of a computer started for a run,
  marked `AUTOBYTEUS_TEMPORARY_COMPUTER=1`: it uses the image's agent runtimes and
  never checks, installs or updates them.
- **Agent runtime switch:** replacing the agent runtime, model and model settings
  of a stopped Agent, keeping its run (same run ID, chat, history row, workspace).
  It applies to a standalone Agent run, a Team member, an Org member (a direct Agent
  or an Agent of a mounted Team) and a delegated run (a task Agent, or a member of a
  task Team, each switched as the run of its own it is); a Team's or an Org's own default launch is not switched. It is made real
  at the Agent's next input. What happens to an agent that works, and when the new runtime does not start, is the same
  everywhere ([the standard behavior](autobyteus-server-ts/docs/design/runtime_switch.md)). An application's live agent
  is switched without its binding ending, and starts at once (autobyteus-98). The agent runtime can stay the same (a **model hand-over**,
  autobyteus-53): choosing another AutoByteus model whose context window is smaller
  or unknown than the one the run last ran on switches the same way, because there
  is no saved context to resume into unchecked. Since autobyteus-646 a usage limit
  can also make the switch without the user (an **automatic runtime switch**), only
  while Model Routing is effectively on and **auto-approve** is on (autobyteus-771):
  when a run a root holds fails its turn because its runtime reached a usage limit,
  it continues on the **switch proposal** (the Model Router's, else the agent's
  history, else the node's most-used usable runtime); otherwise the proposal waits on
  the failed turn's card for the person (see
  [Run Events](autobyteus-server-ts/docs/modules/run_events.md) and the
  [Model Routing contract](docs/model-routing-contract.md#5-what-happens-with-a-proposal)).
- **Lost runtime session:** a run's saved external runtime session that its
  runtime itself reports as not existing when the run is restored (for example
  Claude Code's "No conversation found with session ID", Codex's "no rollout
  found for thread id", Antigravity's "conversation … not found"). Codex also treats
  the saved thread as unavailable when its provider cannot be used on the
  current route (see [Codex integration](autobyteus-server-ts/docs/modules/codex_integration.md#authentication-and-environment-boundary)).
  Authentication and network errors never trigger renewal.
- **Session renewal:** continuing a run whose runtime session was lost, in a
  fresh session of the same agent runtime and model, through the steps of an
  agent runtime switch (a run whose conversation was begun on another account
  of the runtime is renewed the same way): the earlier records are kept as a closed segment, the
  switch marker starts the new file and the hand-over notice goes with the input
  (`buildSessionRenewal` in code; a user's switch is `buildRuntimeSwitchBetween`).
  It happens at activation, for a standalone run, a Team or Org member and a
  delegated run alike, in the studio, in application-scope runs and on the
  standalone application host; the user sees the marker, not an error. A run
  nobody has spoken in is not renewed, and a switch pending for it is no
  hand-over: there is nothing to hand over, so it starts plainly on the runtime
  and model chosen last (autobyteus-98).
- **Continuation** (`continuation`): how a stopped record's save continues the
  run (autobyteus-53, REQ-003): `same_session` (the session the record last ran
  on goes on with the new model — an undo, a re-edit, or a plain model-only
  edit) or `hand_over` (a pending switch is made or kept; the next input makes
  it a model hand-over or an agent runtime switch). Decided once, by
  `RunModelSelectionService`, from the model the record's session last ran on
  (DEC-005) and whether the record can hand over at all.
- **Pending agent runtime switch:** the user's saved choice of another model or
  agent runtime, held in the Agent's record (`pendingRuntimeSwitch`: a standalone run's metadata,
  a member's node in the run's execution tree) until that input.
- **Hand-over notice:** the system notice the new agent receives with that input:
  where the Work Journals are and how they are laid out. It names the newest closed
  journal file with work entries, the previous agent's most recent work, and asks
  for a complete read of it before replying (autobyteus-583). It names no agent runtime.
- **Switch marker:** the notice record that starts the new raw-trace file; the chat
  and the Work Journal show it. After an agent runtime switch it reads "Agent
  runtime changed from … to …"; after a model hand-over (the agent runtime stays
  the same but the model differs), "Model changed from … to …."; after a session
  renewal, "The saved … session of this run was no longer available, so a new
  session continues from the work journal." All three are stored the same way (a
  `runtime_switch` segment, sender `system.runtime_handover`); only the key differs
  (`runtime_switch:<runId>:<switchId>` or `session_renewal:<runId>:<lost session ID>`).
- **Previous agent:** the agent that worked on the run on the earlier agent runtime
  (wording toward the agent; in code, the earlier raw-trace segment).
- **Offered models:** the models an agent runtime offers now, read from the
  runtime (`offeredModels` in code). The UI action "Refresh models" re-reads them.
  "Model list" names that read of a runtime's offered models, not a second thing:
  it appears in `model_list_unavailable` / `MODEL_LIST_UNAVAILABLE` (the read
  failed, so nothing is known about the model; `model_unavailable` means the read
  worked and the model is not in it), `ModelListUnavailableError`, and in UI texts
  and component names ("Refresh models", `ModelListRefreshControl`). An external
  agent runtime that answers with no models has failed to read its list. A saved
  run's options answer says so with `modelListReadable: false` (the options are
  then empty and not authoritative); readers decide only from that flag.
- **Declared settings:** the model settings keys a model's settings schema declares
  (`config_schema`; for an external agent runtime at run creation, the keys the
  runtime's backend reads). Only declared settings are stored in a new run and
  reach a provider.
- **Available agent runtime:** an agent runtime installed on the node and not
  known to be signed out; for AutoByteus, a provider with an API key, or a
  local provider (Ollama, LM Studio) that offers models.
- **Background task:** work a run started that continues beyond its tool call and
  is reported separately (`BACKGROUND_TASK_UPDATED`, the Background Tasks panel
  and the phone's Activity, notices; a viewer that opens the run later reads its
  current tasks from the run's background-task view, `AgentBackgroundTaskView`,
  autobyteus-473): a Claude `run_in_background` task, an Antigravity daemon step, or, on
  the AutoByteus runtime, a command started with `run_bash(run_in_background: true)`
  or an `&` job of a foreground `run_bash` call still running when the call's
  foreground part ended. A command moved to the background for an unread message is
  one too. Processes that detach themselves (`nohup`, `setsid`, `disown`) are not
  background tasks. Its id on AutoByteus is its pid.
- **Background process:** the AutoByteus terminal layer's word for the OS process
  group of a background task (`BackgroundProcessManager`); not used outside it.
- **Unread message:** a message handed to a running turn that its agent has not
  read yet. The runtimes that can move a command count three seconds from it
  (server docs, Agent Execution, "When A Busy Agent Reads A Message").
- **Move to the background:** the platform's hand-over of a running foreground
  shell command to a background task, so that the agent can read an unread
  message. The command is not stopped; the agent decides whether to keep it.
- **Background task notice:** the platform notice telling an AutoByteus run, in
  one batch, that background tasks it started have ended
  (`system.background_task_notifier`). Each end is reported once: in the agent's
  own `run_bash` result when it ended during that call, otherwise in a notice.
- **End reason:** why a background task ended, when its runtime says so
  (`endReason`, autobyteus-483): `time_limit` (the runtime's time limit stopped
  it; not a failure of the command), `low_memory` (the runtime stopped it because
  the computer was low on memory) or `run_ended` (the run or its runtime process
  ended). Shown with the task's exit code, when there is one, as one line in the
  Background Tasks panel and the phone's Activity; with neither, the runtime's
  summary is shown.
- **Provider-started turn:** a turn the agent runtime starts itself, without
  input from AutoByteus, for example after a background command ended (turn
  origin `provider`; Claude CLI and Grok Build). The run shows it like any turn,
  opened by a system notice of what woke the agent (Claude:
  `system.claude_background_task`; Grok: `system.grok_provider_turn`, Grok's own
  reminder text), and reads busy while it runs; a message sent meanwhile waits for
  its end, and Stop cancels it (autobyteus-517).
- **Restart reminder:** the platform notice a run receives after a restart
  (`system.restart_resume`) when it was mid-turn or had a running background
  task: the restart cause (an update, a restart or an unexpected stop), that its
  turn was interrupted when it was mid-turn, and what became of any background
  tasks it started (stopped by an update or a restart; possibly still running and
  no longer tracked after an unexpected stop). Woken with it after an update; otherwise it rides
  the run's next input. Delivered exactly once.
- **Busy run**: a live run that is initializing, running a turn, or has a running
  background task. The restart reminder records eligible placed collaboration runs.
- **Background task running** (status shown): what desktop and phone lists and
  headers show for an `idle` agent whose run has running background tasks ("N
  background tasks running" for several; zh-CN "后台任务运行中"), with the active,
  non-pulsing blue dot and no Stop button (autobyteus-448). It comes from the
  status's running background task count (`background_tasks_running`); a Team shows
  its agents' sum, ranked busy > background > error > idle > offline. A run in a turn
  shows "Running". Codex always counts 0 (its background-task view is a snapshot).
- **Usage limit:** a runtime's or provider's own limit on use (a 5-hour or
  weekly window, a billing period, a money balance), read from the runtime or
  provider. It is not the launch check of whether a runtime is usable.
- **Listed tool:** on the AutoByteus runtime, a tool whose full definition
  every request of a run carries: the native base tools (`run_bash`,
  `read_file`, `edit_file`, `write_file`; `AgentConfig.listedToolNames`) and the
  runtime's own `search_tools` and `call_tool`.
- **Searchable tool:** on the AutoByteus runtime, a tool an agent has whose
  definition its requests do not carry: every tool that is not listed. The agent
  finds it with `search_tools` (the result holds its full definition) and calls
  it with `call_tool`; from then on the call is that tool's (approval, events,
  the run's history), and only the conversation sent back to the model keeps
  the `call_tool` form (raw trace field `called_through`).
- **Tool search:** on the AutoByteus runtime, `search_tools` + `call_tool`
  (`AgentToolSearch`). The external runtimes' own searches keep their names:
  `ToolSearch` (Claude Agent SDK), `tool_search` (Codex), `search_tool` (Grok
  Build).

## Token Usage

- **Runtime model** (autobyteus-687): one agent runtime and one model that served
  model calls, with how they were paid and the provider organization that paid. The Token tab and
  Token Statistics show one row for each; a run's usage is the sum of its rows.
- **Billing** (autobyteus-687): how the calls of a runtime model were paid:
  `per_token` (each token costs money, with or without a key this node knows; on
  screen "API cost"), `subscription` (a sign-in such as Claude Max or ChatGPT
  Plus; its cost is the API-equivalent cost, not billed), `local` (a local model,
  no bill), `unknown` (the runtime cannot tell). Costs of different billing are
  never added to each other.
- **Earlier usage** (autobyteus-687): a run's usage from before it was recorded
  per runtime model. One row; it names a runtime and model only when the run used
  exactly one.

## Team Runs

- **Former member** (`formerMembers` in a Team run's tree): a member removed from its Team definition while the run
  existed. The run keeps it with its run ID and history (it stays in the run's history and run-tree rows), but it is not
  addressable: a message to it, by address or run ID, is refused. If the definition adds it again (same address, same
  agent), it comes back as the same member with its conversation. Code, stored field, docs and UI use this one word;
  agent-facing text says it "left the team" or "is no longer a member of your team". An application's binding lists its
  run's current members and, apart, those that left, with the address each had (`formerMembers`): their runs are still
  the application's (files and published artifacts), but the application cannot write to them.
- **Leaving** (a member's state, `leaving: true` on a former member in a Team run's tree and on its run-tree row): a
  former member removed while its execution was live, still finishing its turn. It can still send and its approvals and
  interrupt still work, but it receives nothing; it stops when it is quiet, then it is former. It is leaving only while
  its team run is live; a stopped run has no leaving members. Its run-tree row is tagged "Leaving".
- **Follows its definition** (a Team run): its members, coordinator and handoff rules change when its Team definition
  changes. A standalone Team run, a Team mounted in an Org (a Team run of its own since org-teams-follow-definition), a
  copy of a Team definition and an application's Team run (since autobyteus-87) do; a copy of a configured placement does
  not (`copiedFrom`,
  [agent_team_execution.md](autobyteus-server-ts/docs/modules/agent_team_execution.md#membership-follows-the-definition)).
  An Org follows its Org definition the same way (units join and leave; [agent_orgs.md](autobyteus-server-ts/docs/modules/agent_orgs.md)).

## Org Runs

- **Container** (an Org run since org-teams-follow-definition): the Org run that groups its units. It hosts no agent and
  has no message log; its file (`agent_orgs/<orgRunId>/agent_org_run_execution_tree.json`) keeps the Org's definition
  reference and launch, its units, its former units and the Org-level handoff rules.
- **Unit** (of an Org): a direct Org agent or a mounted Team; each is a run of its own (an agent run, a Team run) in the
  container. "Member" stays the word for a Team's agents.
- **`containedIn`** (`{ orgRunId, address }` on a unit's own run file): the unit's fixed back-link to its container, with
  its Org address; written once at creation (or by the conversion), never edited. A unit is not a delegated run (no
  `delegatedFrom`) and is not listed as a top-level run.
- **Former unit** (`formerUnits` in the container file): a unit removed by an Org definition change, kept with its run and
  history; its address is refused by name. A unit removed while running is **leaving** (`leaving: true`) until it
  finished and stopped. A unit the definition adds again (same address, kind and definition) comes back with its run.
- **Org rule**: a handoff rule of the Org definition that is not wholly inside one mounted Team (in Org addresses); the
  container keeps it, and a unit agent's rules are its own run's plus the Org rules from its Org address. A rule to a
  member that is not currently in its Team is left out until it returns.

## Agent Definitions

- **Internal agent:** an agent definition marked `"internal": true` in its
  `agent-config.json`: the system's own helper, such as the Model Router. While
  the server setting "Show internal agents" (`AUTOBYTEUS_SHOW_INTERNAL_AGENTS`)
  is off, it is left out wherever the user or an agent browses, picks or
  delegates; opened by ID it works. It is not the same as a **built-in agent**
  (shipped and synced by AutoByteus, e.g. the Daily Assistant), which may or may
  not be internal.
- **Base value:** the value of a setting in a definition's files: a package's
  files, or a built-in agent's template copied at every start. A personal
  setting sits on top of it.
- **Team tools:** the tools set on an agent Team's definition
  (`team-config.json` `toolNames`). Every member of the Team gets them on top of
  its own tools, wherever the Team runs; an agent that is not running as a
  member of the Team gets none of them. No agent definition changes. Skills and
  extensions can't be set on a Team, and an Org has no tools. Contract:
  [agent_team_definition.md](autobyteus-server-ts/docs/modules/agent_team_definition.md#team-tools).
- **Personal setting:** one of five settings (tools, skills, extensions, avatar, default
  runtime/model; a Team has only tools, avatar and default runtime/model, an Org only
  avatar and default runtime/model) of a definition from an
  agent package or of a built-in agent, kept on this node in
  `<app-data>/agent-packages/personal-settings.json` instead of in the
  definition's files, so package updates and restarts keep it. Tools, skills and extensions
  are kept as names added to and removed from the base value; avatar and
  runtime/model replace it. The **effective** value (the base value with the
  personal settings applied) is what every reader gets. "Reset to the package's
  setting" removes one. The user's own definitions in the app's storage have no
  personal settings: edits go into their files. Contract and rules:
  [personal_settings.md](autobyteus-server-ts/docs/modules/personal_settings.md).

## User action request

An agent can ask for answers, a review of links or files, or another action through `request_user_action`
only when its definition or Team lists the tool.
A raised hand marks where the agent waits. The answer is an ordinary message in that agent's chat.
Waiting for the user is independent of whether the agent is working, idle or stopped.

## Delegation launches

- **Delegation target:** the agent or team a delegation at an address starts: its in-run placement, else its catalog definition.
- **Runtime choice** (`RuntimeChoice`): what the delegating agent passes in `delegate_task`'s `runtime_model`.
  Its **whole choice** (`runtime`, `model`, optional `settings`) applies to the agent or to every team member
  without an individual **member choice** in `members`.
- **Member name:** a member's address relative to its team, e.g. `code_reviewer`. Unique in that team, unlike the definition name.
- **Chosen launch request** (`ChosenLaunchRequest`): one requested runtime, model and settings before checking.
  Not the Model Router's Router choice.
- **Chooser:** the delegating agent's name (the basename of its member address). The launch source
  **`delegator`** means the agent named by `chooser` chose those launch values.

## Native runtime model requests

- **Send limits** (`ImageSendLimits`): the maximum long edge in pixels and base64 payload in bytes
  for one image in a model request. Only models that declare these limits use image fitting.
- **Prepared image:** the outbound data URI of an image for a model with send limits.
  Its media type comes from the bytes, not the file name.
- **Reduced copy:** a prepared image re-encoded to fit the send limits. The run keeps the original.

## Model Routing

The behaviour is the [Model Routing contract](docs/model-routing-contract.md); these are its words.

- **Model Routing:** a node's one switch for automatic runtime choices (Settings → Model Routing,
  `AUTOBYTEUS_MODEL_ROUTING_ENABLED`). It defaults to off unless a router model is already configured.
  **Effectively on** only while the switch is on and the Model Router's runtime
  and model are set (`readModelRoutingMode`); then its Model Router proposes in two situations: a launch for the
  agents of a new delegated run that no usable default covers, and where a run continues when its runtime reached its
  usage limit. Effectively off, neither happens and nothing else chooses automatically: delegation and usage limits
  behave as before autobyteus-646 (a run at its limit stops at the failed turn's card).
- **Auto-approve:** Model Routing's second setting (off by default, `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE`). On, a run
  a root holds switches to the switch proposal by itself at a usage limit; off, the proposal waits on the failed
  turn's card. An application's run always waits for the person. On another node it decides whether that node's
  router may start a delegated agent there, or only propose (the delegation card).
- **Launch:** a runtime, a model and the model's settings (`llmConfig`; `{}` when it has none).
- **Model Router:** the built-in, internal agent definition `autobyteus-model-router` that makes those proposals.
  Never "router" alone in code.
- **Model Router agent:** the node's one long-lived run of the Model Router (an ordinary agent run, kept across
  restarts) in its own internal workspace. The user talks to it ("Talk to the router"); it is never a collaboration
  member. Never called a "conversation".
- **Internal workspace:** a workspace under `<appData>/internal-workspaces/`, where an internal agent the server runs
  works; listed only while internal agents are shown.
- **Runtime request:** one system notice (sender `system.model_router`, "Runtime request <id>") sent to the Model
  Router agent for one start or one usage limit (`RuntimeRequest`): the agents that need a launch, why and
  how much time remains. The router reads its own knowledge and discovers runtimes and settings with its tools.
  It answers with `propose_runtime_and_model`. Requests run one at a time. The configured limit (1–30 minutes,
  default 10) includes queue time; delegations must also fit the caller's tool deadline.
- **Router choice** (`RouterChoice`): the Model Router's checked answer for one agent: a launch and a
  one-sentence reason (`choiceReason` in a launch source, because `reason` already names a skipped layer's reason).
  Not the delegating agent's Runtime choice.
- **Switch proposal:** the launch a failed turn's card preselects at a usage limit, with who proposed it (`model_router`,
  `agent_history`, `node_fallback`), the reason and any router failure. The server keeps it in memory while the failure
  is open. The card starts with a history or node fallback and follows live updates. After a server restart it
  offers a fallback without asking the router again.
- **Delegation card:** the card in a delegating agent's conversation for a delegation to another node that cannot get
  a launch there (that node has no usable default and its router may not decide); its `delegate_task` answers
  `delegated: false` with a `pending_start_id` at once. The person chooses a launch per agent from that node's runtimes
  and starts it, or cancels; the delegating agent is told (sender `system.delegation`). Held as a **pending remote
  start** on the delegating node.
- **Router request record:** one entry in the handling node's **Decisions** list for a finished runtime request,
  including its choices or its failure or cancellation. Kept for 90 days. It does not say whether a proposal was
  accepted. The run's launch source and the conversation show what actually happened.

### Managed Linux desktop installation
A per-login-UID personal AppImage at a protected fixed path, with administrator-owned
support and an exact-path AppArmor permission. Distinct from a portable download;
normal execution is still the login user, not root.

### Desktop release record
Canonical Ed25519-signed metadata for the exact final personal AppImage bytes,
architecture, version and channel. The protected image and its record/signature
are stored on the same inode; updater feed hashes alone are not this authority.

### Managed update session
The Electron owner of verified managed staging, settings-generation cancellation
and quit/activation/relaunch sequencing. Automatic activation waits for an
independent ordinary quit and does not reopen the application.
