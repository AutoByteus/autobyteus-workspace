# Extensions

An **extension** is an optional capability of a node, packaged and signed by AutoByteus: its description, a server
part the node runs, its own page, and the programs it downloads. Every node (the desktop's own node, a Docker node, a
Linux server) has one **Extension Manager**; the desktop shows and operates the extensions of each window's node. A
node works fully with no extension installed. The first extension is Voice Input (autobyteus-516).

Extension or integration? An **integration** lets agents use an outside service: it is imported content (a skill plus
authentication, never app code) from any repository, and its token stays in the vault. An **extension** adds a
capability to the node itself, runs code on it, and comes only from AutoByteus's signed catalog. Both can give agents
something: an extension brings [tools and skills](#tools-and-skills-for-agents) to the agents that have it ticked.
They share words (installed, on/off, status), not machinery.

## The extension contract (versions 1 to 10)

Parts 1–5 are what extensions build on. They are **frozen across versions** (DESIGN.md rule 9, second exception):
they grow only by optional fields, and `contractVersion` changes only for a change an older AutoByteus cannot handle.
Part 6 and the stored state are AutoByteus-internal and change with the app.

**Version 2** (autobyteus-736) is version 1 plus a **routed network provider**: `networkKind` and `needsHostNetwork` in
`extension.json`, and `ctx.hostNetwork` for its server part. A routed provider cannot work on an older AutoByteus (its
core cannot admit, discover or address over the computer's VPN), so it needs the new version; an older AutoByteus shows
"Needs a newer AutoByteus".

**Version 3** (autobyteus-770) introduced the [`computer-engine` role](#the-role-computer-engine).
AutoByteus v1.5.16-beta.6 through beta.9 understand that role but send broad root folders to `start`
without specifying where to mount them. No version-3 Computer Engine package was published.

**Version 4** (autobyteus-808) changes the role's `start` input. Each entry in `hostFolders` must include its
`mountPoint`. The node sends AutoByteus-Shared, the folders the user added and the node's computers folder.
Older apps show "Needs a newer AutoByteus" before Install rather than sending an incompatible request.

**Version 5** (autobyteus-834) adds the [`shared-file-system` role](#the-role-shared-file-system): calls between the
owner's own nodes, `ctx.sharesChanged`, `ctx.shortDir` for this role, the server part's `fromOwnNode`, the status fields
`messageTranslations` and `turnOffWarning`, and the page bridge's `ownComputer`, `nodeName`, `pickFolder`,
`statusChanged` and failure `code`. All additions are optional fields. An older AutoByteus shows "Needs a newer
AutoByteus".

**Version 6** (autobyteus-945) adds a [network the owner makes](#a-network-the-owner-makes-ownerrun) (`ownerRun`),
where one of his computers is the server and the others join it: the status fields `needsSetup` and `removeWarning`,
`ctx.privateNetwork.host` and `deviceRemoved`, the role's phone actions, and the page bridge's `openPage` and
`saveFile`. All additions are optional fields. An older AutoByteus shows "Needs a newer AutoByteus".

**Version 7** (autobyteus-60) added the role `desktop-control`, for which AutoByteus itself held six desktop tools.
Two optional additions came with it and stay: `stop` receives `{ removing }`, and a package may hold program files in
`server/` beside `index.mjs`.

**Version 8** lets an extension [bring tools and skills to agents](#tools-and-skills-for-agents): `agentTools` in
`extension.json` with a handler for each in the server part, `skills/` in the package, and `needsThisComputer`. An
older AutoByteus would show such an extension as on while no agent had anything of it, so it shows "Needs a newer
AutoByteus". The role `desktop-control` is gone with it: its one extension, Desktop Control, declares its own tools
from 2.0.0. An installed 1.0.0 stays on and gives agents nothing until it is updated.

**Version 9** (autobyteus-951) lets the page of a [network the owner makes](#a-network-the-owner-makes-ownerrun) add
its phones itself: `ctx.privateNetwork.phoneAdded` and `connectedPhones`, each phone's `state` in the role action
`phones`, and `open` in the page's first message. An older AutoByteus has none of these, so it shows "Needs a newer
AutoByteus" and keeps the version it has.

**Version 10** (autobyteus-961) adds, for the role `computer-engine`, [`ctx.computers`](#ctxcomputers-version-10): the
extension declares the computer tools itself and answers them through the node's computers, and its package holds the
skill for them. AutoByteus holds no computer tool any more, so an agent has them by having the extension ticked, an
application's agent too. An AutoByteus at 9 would show such an engine as on while each of its tools failed, so it shows
"Needs a newer AutoByteus" and keeps the version it has. A Computer Engine of contract 4 keeps working on a newer
AutoByteus, as the role still starts at version 4; it gives agents no tools.

The current app supports extension contracts 1 to 10, but recognizes `provides: "computer-engine"` only from
version 4, `provides: "shared-file-system"` only from version 5, `ownerRun` only from version 6, and `agentTools`,
`skills/` and `needsThisComputer` only from version 8. Below that version it reads them as absent.

### 1. `extension.json` (package root)

```json
{
  "id": "voice-input",
  "name": "Voice Input",
  "description": "Dictate instead of typing, with built-in transcription (up to 1.8 GB, downloaded once) or another server.",
  "version": "2.0.0",
  "contractVersion": 1,
  "offeredOn": "every-node",
  "platforms": [
    "darwin-arm64",
    "darwin-x64",
    "linux-x64",
    "linux-arm64",
    "win32-x64"
  ],
  "translations": {
    "zh-CN": {
      "name": "语音输入",
      "description": "用说话代替打字。可使用内置转写（需一次性下载，最多约 1.8 GB）或其他服务器。"
    }
  }
}
```

| Field | Meaning |
| --- | --- |
| `id` | lowercase letters and digits with dashes; folder name, state key, route segment |
| `name`, `description` | the card's title and text; the description says what it needs (microphone, download size, administrator approval) |
| `version` | `x.y.z`; Update is offered when the catalog's version is higher |
| `contractVersion` | the contract version it needs; another one shows "Needs a newer AutoByteus" |
| `offeredOn` | `desktop-node` (only the desktop app's own node, used by every window) or `every-node` |
| `platforms` | `<os>-<cpu>` values it supports (`process.platform`-`process.arch`); elsewhere "Not available on this computer" |
| `translations` | optional; the card's name and description per app language |
| `provides` | optional (added for autobyteus-661): a role the node itself uses: `"private-network"` (filled by a network provider, e.g. the Tailscale extension; the desktop's Extensions page groups the providers under "Network providers"), or, from version 4, `"computer-engine"` (the engine computers run in), or, from version 5, `"shared-file-system"` (one computer's folder used at the same path on the others; `darwin-arm64`, `darwin-x64`, `linux-x64`, `linux-arm64`). A node in a container lists an extension of either of the last two roles `notAvailableHere` with the reason `container`: it cannot run a virtual machine and nothing can be mounted there. At most one extension that is on provides a role on a node. An unknown value reads as no role |
| `networkKind` | version 2, only with `provides: "private-network"`: `"routed"`, a provider that uses the computer's own VPN (Your VPN). Absent: the **overlay** kind (Tailscale), whose program joins a network of its own. Any other value reads as absent |
| `needsHostNetwork` | version 2, optional: `true` when the extension needs the computer's own network interfaces; a node in a container lists it `notAvailableHere` with the reason `container` ("This node runs in Docker; <name> works for AutoByteus running directly on a computer.") |
| `ownerRun` | version 6, optional, only with `provides: "private-network"`: `true` for a [network the owner makes](#a-network-the-owner-makes-ownerrun) (AutoByteus VPN). Any other value reads as absent |
| `needsThisComputer` | version 8, optional: `true` when the extension works on the computer itself (Desktop Control works on the desktop of the user signed in on it); a node in a container lists it `notAvailableHere` with the reason `container` |
| `agentTools` | version 8, optional: the [tools it gives agents](#tools-and-skills-for-agents), each `{ name, description, inputSchema }` |
| `requires` | optional (added for autobyteus-94), read at every `contractVersion`: [what the computer must have](#what-the-computer-must-have-requires) beyond `platforms` |

**The form of a tool.** It is the extension contract's own; applications declare theirs in the same form today. A
description that breaks a rule below is invalid as a whole, and a new type or keyword is a new contract version: a node
that ignored a limit would let through calls the extension thinks are refused.

- `name`: a letter, then letters, digits, `_`, `.` or `-`, at most 128 characters; no two tools of one extension share
  a name. `description`: not empty.
- `inputSchema`: the outermost one holds only `type` (`"object"`), `properties` and `required`; it takes **no
  `description`**, which the tool's own `description` is for.
- A property has a `type` and may have a `description`, and by type: `object` `properties` and `required`; `array`
  `items` (required); `string` `enum` (different strings) or `pattern`, not both; `integer` and `number` `minimum` and
  `maximum`; `boolean` nothing more. Nothing else is read: no `default`, no `additionalProperties`.
- Fields of a tool beside these three are left for later versions and ignored.

The fixed example and the refused forms are in `tests/fixtures/extensions/contract-8/`.

#### What the computer must have (`requires`)

```json
"requires": { "desktop": [ { "name": "GNOME", "session": "wayland", "minVersion": "48" } ] }
```

The node checks it before Install, from the catalog entry. `requires` is an object with one key today:

- `desktop`: the desktops the extension works on, at least one; one that fits is enough. Each is
  `{ name, session?, minVersion? }`: `name` as it stands in `XDG_CURRENT_DESKTOP` (`GNOME`, `KDE`); `session` `wayland`
  or `x11`, left out for any; `minVersion` numbers with dots, compared number by number (`48` is met by 48.0 and 50.1),
  left out for any. The node reads only GNOME's version, so another desktop with a `minVersion` never fits. It holds on
  Linux only: on macOS it says nothing, and the Windows app's node is a Linux node.

A node whose user's desktop fits none lists the extension `notAvailableHere` with the reason `desktop`, refuses Install
and Update with a message that says what it works on and what the computer runs, and offers no Update of an installed
one. A key, a value or a form the node does not know means it cannot tell, so it asks for a newer AutoByteus
(`newerAutoByteus`); a desktop in an unknown form is passed over when a known one beside it fits.

Declare only what the user cannot fix with an instruction: which desktop it needs, not a missing system package or a
setting, which the extension's own check names with the way to fix it. It needs no new contract version: an AutoByteus
without the field ignores it and behaves as before. The part's own check stays, because it asks the very session it is
about to use.

### 2. The package

One `.tar.gz` with a fixed layout: `extension.json`, `server/index.mjs` (one ES module that imports only Node's
built-ins), `ui/index.html`. From version 7 `server/` may hold more program files, which `index.mjs` starts. From
version 8 `skills/<name>/` holds a skill the extension gives agents: a `SKILL.md` and its files. The folder's name is
the skill's name, the same as in its `SKILL.md`, so that a skill keeps its path over an update; a folder that breaks
this or has no `SKILL.md` is left out and logged.
The page may use inline scripts and styles, and load classic scripts (`<script src>`), stylesheets and images from
`ui/`; fonts only as `data:` URLs. Not module scripts or font files loaded from files: from a sandboxed page these are
CORS loads with `Origin: null`, which the node refuses.

### 3. The catalog

`https://github.com/AutoByteus/autobyteus-extensions/releases/download/catalog/extensions-catalog.json` and the same
URL with `.sig` (base64 Ed25519 over the exact bytes; the public key is built into AutoByteus,
`src/extensions/catalog/extension-catalog-source.ts`: the repository's `catalog-public-key.pem`, fingerprint
`SHA256:75d4d2f80ed35374e7956d736aed66111e3eac76b911eb2367428a27dc64ad4c`, created on the founder's Mac on 2026-11-26 by
his approved setup script; the private half is only the repository's secret `EXTENSIONS_CATALOG_SIGNING_KEY` and his
backup, and the two change only together). `{ "extensions": [ … ] }`: each entry is the extension's
`extension.json` plus `packageUrl` and `sha256`. On install the package must match `sha256` and its `extension.json`
must equal the entry without those two fields.

### 4. The server part: `server/index.mjs`

```ts
export default {
  install(ctx: InstallContext): Promise<void>,   // Install and Update: fetch and prepare its programs inside ctx.dir
  start?(ctx: Context): Promise<void>,           // optional: at node start and when turned on (Install ends On)
  status(ctx: Context): Promise<{ ready: boolean; message: string;
    messageTranslations?: { [locale: string]: string };                               // version 5: the card's line
    turnOffWarning?: { text: string; translations?: { [locale: string]: string } };    // version 5: asked before Off
    needsSetup?: boolean;                                                             // version 6: network providers
    removeWarning?: { text: string; translations?: { [locale: string]: string } } }>,  // version 6: added to Remove
  stop(ctx: Context, options: { removing: boolean }): Promise<void>,  // turned off, updated, removed (`removing`, from
                                                 // version 7), or the node stops
  actions: { [name: string]: (ctx: Context, input: { json: unknown; bytes: Uint8Array | null }) => Promise<unknown> },
  agentTools?: { [name: string]: (ctx: Context,                                        // version 8: one for each tool
    input: { run: { id: string; agentName: string | null }; arguments: object }) => Promise<ToolResult> },  // declared
  fromOwnNode?: { ask(...), open(...) },   // version 5, the shared-file-system role: below
}
type Context = { dir: string; platform: string; log(line: string): void; privateNetwork?: PrivateNetworkContext; hostNetwork?: HostNetworkContext;
  shortDir?: string; ownNodes?: OwnNodesContext; sharesChanged?(): Promise<void>;
  computers?: ComputersContext };                                                   // version 10, the computer-engine role
type InstallContext = Context & { progress(p: { message: string; percent: number | null }): void };
type PrivateNetworkContext = { callerSocketPath: string | null; nodePort: number | null;
  host(): Promise<{ name: string; runsInContainer: boolean; inWindowsApp: boolean;   // version 6
    localNetwork: { id: string; address: string } | null }>;
  deviceRemoved(id: string): Promise<void>;                                         // version 6
  phoneAdded(id: string): Promise<void>;                                            // version 9
  connectedPhones(): Promise<string[]> };                                           // version 9
type HostNetworkContext = { vpns(): Promise<HostVpn[]>; changed(): void };   // version 2, a routed provider only
type HostVpn = { interface: string; address: string; range: string | null; acceptedRanges: string[] };
```

`ctx.privateNetwork` (optional, autobyteus-661) is given only to the extension with `provides: "private-network"`:
where its program hands each private-network connection to the node (a Unix socket, on Windows a named pipe new at
every start) and the node's port; `null` until the node listens. The provider's actions are its role: `status`,
`machines`, `relay` (and `signIn`, `useAuthKey`, `leave` for its page); the node reads their answers strictly (module
doc `private_network.md`).

`ctx.hostNetwork` (version 2, autobyteus-736) is given only to the provider with `networkKind: "routed"`. `vpns()` is
core's reading of the VPNs this computer is connected to (`src/remote-access/services/vpn-facts.ts`, the one owner of
those facts; the extension never reads interfaces itself): the interface, this computer's address on it, the `range`
shown to the owner (the interface's prefix when wider than /32, else the single private route through it, else `null`)
and the `acceptedRanges` admission may accept (private ranges only, never a LAN subnet routed elsewhere, a public range
or `0.0.0.0/0`). `changed()` tells core to read the admission facts again now. A routed provider's actions are `status`,
`useNetwork {address}` and `stopUsing` (`private_network.md`).

`ctx.dir` is the extension's own folder (kept on update, deleted on remove); it deletes downloaded archives after
unpacking. `stop`'s second argument (autobyteus-60) is `removing: true` only at Remove, so an extension can withdraw
what it has outside its folder; Remove loads the server part of an extension that is off and stops it too, and still
removes one whose part cannot be loaded. Only the module's own `actions` keys can be called. It registers no routes and opens no ports. It runs inside
the node's process: a server part that blocks the event loop blocks the node, so long work goes to the programs it
starts. Everything it throws is contained to its own card.

`turnOffWarning.text` may name the node as `{node}`; the desktop asks with it before turning the extension off.
`removeWarning.text` is shown in the Remove dialog the same way. `status` is asked while the extension is off too, when
none of its programs runs.

`needsSetup` says the owner has not set the network up yet (no server started, none joined). While it is `true` the
desktop shows the card as "Not set up", opens its page after Install, and switches to it without waiting for it.

#### A network the owner makes (`ownerRun`)

Version 6 (autobyteus-945). The provider's program joins a network of its own, like any overlay provider, but the owner
makes that network himself: one computer is its **server**, the others join it, and phones connect to it with the
WireGuard app. Its `status` adds, for this kind:

- `range`: the network's addresses (CIDR), so that the app knows which addresses lie on it;
- `server`: `{ name, here, port, devices }` of the network's server, or `null`; `here` is true on the server, and only
  there does `devices` hold the names of the devices that have connected;
- `problem`: `"portInUse"`, `"noAnswer"` or `null`: why it is not on.

Its role actions, beside `status`, `machines` and `relay`:

- `phones` → `[{ device, name, state }]`, the server's phones that have connected at least once. `state` is `old`
  while the phone has not used its latest code or carries an old address or port, else `connected` or `away`. It is
  required from version 9; versions 6 to 8 answer `onNetwork` instead, which the node accepts only to find a pairing
  phone's device;
- `namePhone {device, name}`.

The node asks for no code: the page's own action makes a phone's WireGuard code, and the server part then calls
`phoneAdded(device)`. For 30 minutes, unless that phone's AutoByteus is connected already, the node counts it as just
added ([private_network.md](./private_network.md#a-network-the-owner-makes)). `connectedPhones()` answers the device
ids of the phones whose AutoByteus is connected to this node, so that the page can say which step comes next. Both
must not call an extension action: the server part waits for them inside its own.

`ctx.privateNetwork.host()` is what the node knows about the computer: its name, whether the node runs in a container,
whether it runs in the Windows app (in WSL, in either network mode), and the local network it is on (`id`, empty when
it cannot be told, and this computer's `address` there; `null` in a container or without one). `deviceRemoved(id)` tells the node that the owner removed the device `id` from the network:
a phone paired over it loses its access. All of `ctx.privateNetwork` is for the extension's own network only.

A visible owner-run network is one only the owner's devices are on, so "Visible on my private network" has its own
stored value for it, on by default ([private_network.md](./private_network.md#a-network-the-owner-makes)).

#### The role `computer-engine`

The provider's actions, which core calls through `callAction(id, action, { json, bytes: null })`, answered in call
order, except that a stop never waits behind a `start`: a `stop` (the action, or the part's `stop(ctx)`) cancels a
`start` in flight, which then throws, and stops the machine by force, within core's 5 s bound even while the machine
boots. The part's `stop(ctx)` waits behind no action at all: it also joins a `stop` action in flight and forces it, and
that action then answers with it (autobyteus-770 SR-008, SR-009):

- **`start`** `{ "hostFolders": [{ "path", "writable", "mountPoint" }] }` → `{ "dockerCommand", "dockerHost",
  "dockerConfig" }`. The engine runs with the requested folders when it answers.
  `hostFolders` are absolute folders of this computer its machine sees, nothing else: AutoByteus-Shared and the node's
  computers folder writable, and the folders the user added to the Shared folders list with their access
  (autobyteus-808). Each is at its `mountPoint` in the machine: `/host/w<path>` when writable, `/host/r<path>` when not
  (an absolute, normalized path under `/host/r/` or `/host/w/` without `..`; anything else refuses the start). The
  engine reuses a running machine only when the sources, access and mount points in `lima.yaml` match. Otherwise
  it stops the machine before applying the new list and starting again. In either case it waits for Docker to
  answer. `dockerCommand` is the Docker CLI it brought, `dockerHost` its
  Docker socket (`unix://…`), `dockerConfig` a CLI config folder of its own (the user's `~/.docker` never applies). A
  start that cannot start the engine throws with the reason.
- **`stop`** `{}` → `{}`: stops the machine; every container in it stops with it. A stopped engine answers at once.
- **`status`** (part 4): ready when installed and able to start; "Stopped: starts when a computer starts" or "Running".

`ctx.shortDir` (introduced in version 3, SR-007) gives this provider a second extension folder with a
short path, `<data dir>/vm/<first 6 hex digits of SHA-256 of its id>`, for files whose full path has a length limit (a
virtual machine's Unix socket path must be shorter than 104 bytes on macOS or 108 bytes on Linux, after resolving
symbolic links; `ctx.dir` is too long for it). Core neither creates nor fills it; it is kept on update and deleted
on remove (before `<id>/`) and by the start sweep of an unfinished install. If even this folder is too long, the
provider refuses Install before downloading any engine files. The resolved data directory can take at most
65 bytes on macOS (34 characters for an ASCII account name with the default path) or 69 bytes on Linux.

What the role guarantees: containers reach this computer's loopback as `host.docker.internal`; a port a container
publishes on `127.0.0.1` is reachable on this computer's `127.0.0.1`; files a container writes into a writable host
folder belong to this computer's user; `--memory` and `--cpus` are enforced; nothing of the machine runs while it is
stopped. Core's side: [computers.md](./computers.md#the-computer-engine).

##### `ctx.computers` (version 10)

The provider gives agents [tools](#tools-and-skills-for-agents) for computers. Their names belong to the role, since
AutoByteus shows calls of them specially (a `create_computer` card offers **Open**, which opens that computer, the Computers tab reads
again, the work journal writes a line): `create_computer`, `run_in_computer`, `stop_computer`, `destroy_computer` and
`list_computers`. The handlers answer them through `ctx.computers`, given to this role only. Every call is for the run
that called the tool (`run.id`):

```ts
type ComputersContext = {
  create(runId: string, input: {
    name: string | null;                                  // null: temporary. A name: it stays, and autobyteus is null
    sharedFolders: { name: string; path?: string }[];
    autobyteus: { agentPackages: string[] } | null;
  }): Promise<CreatedComputer>;
  runIn(runId: string, computer: { computerId: string } | { computerName: string },
    argv: string[], timeoutSeconds: number | null): Promise<ComputerCommandResult>;   // null: 60 seconds
  stop(runId: string, computer: { computerId: string } | { computerName: string }): Promise<UsableComputer>;
  destroy(runId: string, computerId: string): Promise<{ removed: true; foldersKept: true }>;
  list(runId: string): Promise<{ computers: UsableComputer[] }>;
};
type CreatedComputer = {
  computerId: string;
  name: string | null;                                    // null: temporary
  workspaceFolder: string;                                // the path on the user's computer
  sharedFolders: { name: string; pathInComputer: string; access: "read" | "read, write" }[];
  node: {                                                 // null: a plain computer
    peerName: string; runMemoryFolder: string;
    agents: { name: string; address: string }[]; teams: { name: string; address: string }[];
  } | null;
};
type UsableComputer = {
  computerId: string;
  name: string | null;                                    // null: temporary
  kind: "plain" | "autobyteus";
  state: "starting" | "running" | "stopped";
  temporary: boolean;
  folders: string[];                                      // names on the Shared folders list
};
type ComputerCommandResult = {
  exitCode: number | null;                                // null: stopped at its time limit
  timedOut: boolean; stdout: string; stderr: string; truncated: boolean;
};
```

- **Errors.** Every error of a call has a `code` and a `message` for the agent. A refusal has its own code
  ([computers.md](./computers.md#tools)); any other error has the code `COMPUTER_TOOL_FAILED` and its own
  message.
- **Answers.** A handler answers its result as `structuredContent` and as the same JSON text, and a refusal as
  `{ "error": { "code", "message" } }` with `isError: true`. The JSON is in the text too because the AutoByteus runtime
  hands on only the text of a refusal.
- **Who decides what.** The extension checks what a tool's declaration cannot say (unknown arguments, exactly one of
  `computerId` and `computerName`, no empty text, no `name` together with `autobyteus`). AutoByteus decides everything
  about computers, the rules for [an application's agents](./computers.md#computers-for-applications) included.
- **Limits.** The tool texts quote these, so a change of one is a change of this contract: at most 4 computers running;
  at most 8 that stay; after 30 minutes without use a temporary computer is removed and a kept one stopped;
  `timeoutSeconds` 1 to 600, 60 when null; `stdout` and `stderr` 64 KiB each.

The answers and `ctx.computers` grow by optional fields only.

#### The role `shared-file-system`

One computer's chosen folder used by the owner's other nodes at the same path, `/Volumes/autobyteus-files/<name>`
(autobyteus-834). What the node does with its shares is in [file_shares.md](./file_shares.md).

`ctx` additions, this role only:

| Field | Meaning |
| --- | --- |
| `ownNodes.list()` → `[{ nodeId, name }]` | The owner's paired nodes, without agents' computers |
| `ownNodes.ask(nodeId, input)` → `{ ok: true, output }` or `{ ok: false, reason }` | One question to this extension there; at most 5 s and 64 KB each way |
| `ownNodes.open(nodeId, input, to)` → `{ ok: true, output, connection }` or `{ ok: false, reason, output? }` | An encrypted two-way stream to this extension there, joined to a local socket. `to` = `{ socketPath, firstLine? }`: a Unix socket the part's own program listens on, and a line written to it first. Answered within 15 s |
| `sharesChanged()` → `Promise<void>` | A share was added or removed, own or connected; also called once in every `start(ctx)`, before the own share takes connections. Core asks the part's `shares` action itself (also during an Update), keeps names and paths, and moves the skill links of running agents. It never rejects |
| `shortDir` | As for `computer-engine`: a folder with a short path, for the program's sockets |

The part's export `fromOwnNode`:

- `ask(ctx, from, input)` → output answers such a question; `from` is `{ nodeId, name }`.
- `open(ctx, from, input)` → `{ output, to, joined?(connection) }` accepts a stream and names the socket it joins, or
  `{ refused: output }`; `joined` is called when the bytes flow.

`connection` is `{ ended: Promise<string>, end() }`, the same on both sides. The part never sees the bytes. Either side's
program closing its socket, `end()`, Off, Unpair and the node's end each end the stream on both computers; there is no
half-closed stream. `ended` resolves once, with a word for the log, and never rejects.

`reason`: `notOwnNode` (not paired, or not own), `unreachable`, `notInstalled`, `off`, `refused` (the other part said no;
its answer is `output`), `failed` (anything else; the log has the detail). A part being updated answers as
`unreachable`, and so does a node that does not take this node's signature just now (401: the clocks are out of step, or
it could not read its peers), so the caller tries again. `notOwnNode` comes from this node's own list, which an unpair
empties on both nodes, or from the other node's own refusal; a node that was unpaired while it was off therefore reads
`unreachable` until the owner disconnects. A part can be called before its `start(ctx)` is done (the node listens first): every call may be the
first one, so the part reads its records at the first use, whichever call that is, and only then answers.

The role action core calls: **`shares`** `{}` → `{ skillLinksDir, shares: [{ from: { nodeId, name } or null, name, path,
folder or null, state }] }`. `from: null` is this computer's own share; `folder` is its real folder (`null` for a
connected one). `state` of a connected share: `connecting`, `connected`, `unreachable`, `off`, `diskAway`,
`notAllowedThere`, `notAllowedHere`, `ended`; of the own share: `starting`, `ok`, `diskAway`, `notAllowed`,
`folderGone`. `ok` and `connected` mean the path can be opened now. `skillLinksDir` is always there. Answered from memory
after the records are read.

Between the nodes (own nodes only, never an agents' computer; both sides check):

| Route | Request | Answer |
| --- | --- | --- |
| `POST /rest/remote/extension-messages` | `{ fromNodeId, toNodeId, extensionId, input }` | `{ accepted: true, nodeId, output }` or `{ accepted: false, nodeId, code, message }` |
| `GET /rest/remote/extension-streams` (WebSocket upgrade), query `fromNodeId, toNodeId, extensionId, certificate` | `certificate`: the SHA-256 of the opener's certificate, inside the signed path | first text frame `{ accepted: true, nodeId, certificate, signature }`; a refusal is an ordinary HTTP answer (403), before any upgrade |

After `accepted`, binary frames carry TLS 1.3 with both certificates checked against the two fingerprints. A carrier
process of each node (`remote-collaboration/channel/carrier-process/`, started by `channel/stream-carrier/`) does the
upgrade, the TLS and the piping, so the bytes never pass through either node's main thread.

#### Tools and skills for agents

From version 8. An agent gets an extension's tools and skills when its definition names the extension in
`extensionIds` (the user ticks it on the agent, under Extensions; for a package or built-in agent the tick is a
[personal setting](./personal_settings.md); an application's agent names it in its `agent-config.json`) and the
extension is installed and on. Nothing else gives them: not the agent's tool names, and no skill scope.

**Which runs.** A run a person started gets them from every ticked extension. A run an application started (and the
members of its teams) gets them from one: the Computer Engine, the extension that provides `computer-engine`. Every
other extension gives an application's run no tool and no skill. The run decides this, not the agent's definition: an
application that runs one of the user's agents gets the same.

**Tools.** `agentTools.<name>(ctx, { run, arguments })` answers one call. The node has checked the arguments against
the declaration (types, required fields, choices, ranges); what the declaration cannot say, such as an unknown
argument or a text's length, the handler checks. A list or object the declaration asks for at the top level that a
model wrote as JSON text is read as that list or object first, and handed to the handler so. `run.agentName` is `null` only when the agent's definition cannot be
read. The answer is `{ content, structuredContent?, isError? }`, with `content` a list of `text`, `image`, `audio`,
`resource` or `resource_link` parts, and at most 1 MB together; a refusal is such an answer with `isError: true` and a
message the agent can act on. A thrown error reaches the agent as its message. Each runtime reaches the tools as it
reaches its other tools: natively, or over [Agent Tools MCP](./agent_tools.md). One difference on the native runtime,
so that a model does not read an answer twice: a successful answer whose `content` is one text block that holds the
same value as its `structuredContent` (compared as values, not as strings) is handed on as that text alone. Every other
answer goes on whole.

- The node refuses the call itself, without asking the extension, when the extension is not installed, is off or is
  being changed (the message tells the agent to ask the user), and for an application's run when the extension is not
  the Computer Engine.
- An agent's own tool keeps its name. Between two ticked extensions the one ticked earlier keeps it. The other tool is
  left out and logged.

**Skills.** Each `skills/<name>/` of a ticked extension is added to the agent's skills, read-only, whatever its skill
scope; a skill of the agent's own with that name wins. They are not installed skills: the Skills page does not list
them, and no other agent can pick them.

**Changes reach running agents without a restart.** Ticking, unticking, Install, On, Off, Update and Remove change
what the next call and the next turn see, and the run is told in its [tool list](./tool_list_updates.md) and skill
update notices. The tick stays when the extension is off or removed, and the tools come back with it.

The node keeps what installed, on and readable extensions give in memory (`src/extensions/agent-kits/`); a call goes
through one gateway (`extension-tool-gateway.ts`), which both tool routes use.

### 5. The page bridge

The page is shown in its card in a frame with `sandbox="allow-scripts"` and `connect-src 'none'`: it cannot reach the
network (the desktop adds the owner credential to every request to a node) or the AutoByteus page. It talks only by
`postMessage` to its parent, and AutoByteus accepts messages only from that frame (`event.source`):

```text
page → AutoByteus   { "id": "7", "call": "setLanguage", "input": { "language": "en" } }
AutoByteus → page   { "id": "7", "ok": true, "output": { … } }   or   { "id": "7", "ok": false, "error": "…" }
page → AutoByteus   { "resize": { "height": 320 } }               (no reply; clamped to 48–2000 px)
AutoByteus → page   { "locale": "zh-CN", "ownComputer": true, "nodeName": "Office Mac", "open": null }   (once, when the page loads)
page → AutoByteus   { "openUrl": "https://…" }                     (no reply; autobyteus-661)
page → AutoByteus   { "id": "8", "pickFolder": true }              (autobyteus-834)
AutoByteus → page   { "id": "8", "ok": true, "output": { "path": "/Users/me/projects" } }   (path null when closed)
page → AutoByteus   { "statusChanged": true }                      (no reply; autobyteus-834: the card reads the list now)
page → AutoByteus   { "openPage": "phoneSetup" }                   (no reply; version 6, autobyteus-945)
page → AutoByteus   { "saveFile": { "fileName": "tablet.conf", "content": "…" } }   (no reply; version 6)
```

A failed answer also carries `code`, as the node gave it (`EXTENSION_OFF`; `ACTION_FAILED` when none).
`ownComputer` is true in the computer's own desktop window; `nodeName` is the name of the window's node. `pickFolder`
opens the system's folder window and is refused (`NOT_OWN_COMPUTER`) unless `ownComputer`.

`open` (version 9) is what another page of AutoByteus asked this page to open: `{ "panel": "addPhone" }`,
`{ "panel": "newCode", "device": "…" }`, or `null`. It comes from a link to the extension's settings
(`/settings?section=extensions&extension=<id>&add=phone` or `&renew=<device>`), which the frame of the named extension
reads once and takes out of the address, so that reloading or going back asks for nothing again. The page opens it only
where its own button would.

`openPage` (version 6) goes to a page of AutoByteus: `phoneSetup` or `manageNodes`. From version 9 a `device` beside it
is ignored: a phone's new code is made on the extension's page. `saveFile` (version 6) saves a text file the owner asked for: a `.conf`
name and at most 64 KB; anything else is ignored. The content is a secret and is never logged.

`openUrl` (optional, contract version unchanged) opens a link in the owner's system browser: the desktop app through
its main process (`shell.openExternal`, IPC `extension-page:open-url`), a browser window with
`window.open(url, '_blank', 'noopener')`. Only `https:` links, at most one per extension every 3 seconds, only from the
extension's own frame; the link is never logged (only "opened a link for <extension>", or why one was ignored). A page
that needs a sign-in in the owner's browser (the Tailscale extension's Sign in with Tailscale) uses it.

## On the node (AutoByteus-internal)

Code: `src/extensions/` (`domain/`, `catalog/`, `packages/`, `server-parts/`, `storage/`, `services/extension-manager.ts`),
composed in `src/compositions/extensions-composition.ts`. The signed-list reader (fetch, signature check, last verified
copy), the checked download, the safe unpack and the release-version comparison are shared with the application listing
and live in `src/distribution/` (autobyteus-46); `src/extensions/catalog/` keeps the catalog's address and key. See [`application_listing.md`](./application_listing.md).

| Endpoint (owner credential only) | Does |
| --- | --- |
| GraphQL `extensions(refreshCatalog)` | the list: `catalog` (`verified` · `unverified` · `unreachable`), the node's `platform`, and one item per extension offered here plus every installed one, with its state (`notAvailableHere` · `notInstalled` · `installing` · `updating` · `installed` · `failed`; `notAvailableReason` `platform` · `newerAutoByteus` · `container` · `desktop`), its `requiredDesktops` (`{ name, session, minVersion }`, autobyteus-94), the role it `provides` (from its installed package, else its catalog entry; `null` for none; autobyteus-737) and its `networkKind` (`routed` or `null`, autobyteus-736), its `messageTranslations` and `turnOffWarning` (autobyteus-834), and its `ownerRun`, `needsSetup` and `removeWarning` (autobyteus-945); beside them `userDesktop` (`{ name, version, session }`, the user's desktop the node sees, or `null`; autobyteus-94) |
| GraphQL `extensionLog(id)` | the last 200 lines of its log |
| GraphQL `installExtension`, `updateExtension`, `removeExtension`, `setExtensionEnabled` | lifecycle; Install and Update return at once and the page polls the list |
| `POST /rest/extensions/:id/actions/:action` | one action: `application/json` → `input.json`, `audio/wav` (≤ 100 MB) → `input.bytes`; `200 { output }` or `{ code, message }` with `EXTENSION_NOT_INSTALLED`, `EXTENSION_OFF`, `EXTENSION_BUSY`, `UNKNOWN_ACTION`, `RECORDING_TOO_LONG`, `ACTION_FAILED` |
| `setExtensionEnabled(id, true)` for a second provider of a role | `EXTENSION_ROLE_TAKEN` (409 on REST): "<id> already provides this on this node: turn it off first" |
| `GET /rest/extensions/:id/ui/*` | its page files from `package/ui/`, with the sandbox CSP |

The dictation routes (autobyteus-848) are not extension routes: they serve owners **and phones** (Node Access Model
NAS-79 to NAS-82), and the extension routes above stay owner only.

| Endpoint (owner or phone credential) | Does |
| --- | --- |
| `GET /rest/voice-input` (N-1) | `{ available }`: true when this node's Voice Input is installed, on and ready (`isVoiceInputAvailable`, `src/extensions/domain/voice-input-availability.ts`); false on a node without it |
| `POST /rest/voice-input/transcribe` (N-2) | one `audio/wav` recording (mono PCM16, any rate, ≤ 100 MB) through Voice Input's `transcribe`: `200 { output: { text, noSpeech, detectedLanguage } }` or the action route's `{ code, message }`. Neither the audio nor the text is logged |

- **Catalog fetches** (each bounded at 10 s, shared while one runs): once after the node listens, when the Extensions
  page opens, and at the start of Install and Update, which refuse unless it verifies. Every other read uses the copy in
  memory. Installed extensions are listed whatever the catalog's state.
- **The user's desktop** (`services/user-desktop.ts`, autobyteus-94): what `XDG_CURRENT_DESKTOP` and
  `XDG_SESSION_TYPE` of the node's process say, and for GNOME the version `gnome-shell --version` answers (at most 5 s;
  once read it is kept for the life of the process, a read that is running is shared, and a failed one is tried again at
  the next request). A node sees none on macOS or without `XDG_CURRENT_DESKTOP`: on a server, started over SSH, in the
  Windows app.
- **Stored state** (`<data dir>/extensions`): `state.json` `{ "<id>": { "enabled": true } }` (the only fact AutoByteus
  keeps; an installed extension without an entry is Off; an unreadable file reads as everything Off and is not
  rewritten until a change), and per extension `<id>/package/` (installed ⇔ a valid `package/extension.json`),
  `<id>/data/` (`ctx.dir`) and `<id>/extension.log` (1 MB, the older half dropped); for the `computer-engine` role,
  `<data dir>/vm/<6 hex>/` (`ctx.shortDir`).
- **Install:** download and check into `<id>/package.new/`, run `install(ctx)` from there with progress, rename to
  `package/`, write `enabled: true`, then `start`. An install cut short leaves no `package/`; at the node's next start,
  before the extensions that are on start, a folder with no `state.json` entry and no `package/` is deleted, and a
  `package.new/` beside an installed `package/` too, each after its staged server part's `stop(ctx)` (autobyteus-770;
  nothing when `state.json` cannot be read; each under the extension's own lifecycle lock, so a running Install is
  never touched). **Update:** the same, with
  the old package kept until the swap; a failed update keeps the old package ("Update to x failed: …"), and the
  item carries it as `updateFailure: { version, message }` (the version tried, the error's text) until an Update or an
  Install starts, or a Remove (autobyteus-808 C-J, SR-025). The swap (`swapIn`): a refused publish renames
  `package.old` back and fails the Update (an error naming both when that fails too: no `package/` then, so the item
  offers Install); a `package.old` that cannot be deleted after the publish is only noted in the log line
  ("…installed; the earlier package's folder could not be deleted: …"), and the next swap deletes it first. **Remove:**
  stop with `removing: true` (first loading the server part of an extension that is off), delete the `ctx.shortDir` of a
  `computer-engine` provider, then `<id>/`, then its entry. Update and Remove go on
  only when the server part's `stop(ctx)` finished within its 5 s: otherwise Remove deletes nothing and refuses with
  `EXTENSION_STOP_FAILED` ("<name> could not be stopped, so nothing was removed: try again."), Update keeps the installed
  version ("Update to x failed: <name> could not be stopped") and does not start it again, and the part stays loaded, so
  the next attempt stops it again (autobyteus-770 DS-004). Off logs a failed stop and is off. One lifecycle operation per
  extension at a time.
- **Roles** (`provides`, autobyteus-661): `manager.enabledProvider(role)` names the extension that is on and provides it
  (the node resolves its private network through it at every call, never by importing the extension). The app finds the
  network extension by this role too, never by its id, and labels the network with that extension's own name (autobyteus-737). Installing a
  second provider of a role that another extension provides leaves it Off.
- **Start and stop:** the extensions that are on start in the background after the node listens; turning one on starts
  it, off stops it (a late `start` result after Off is ignored); all stop with the node (5 s each), and so does a part
  that is installing (autobyteus-770). The node answers before it gets to them, so until it has tried, an extension
  that is on is listed as `starting`: the `vpn` command waits for that instead of asking a part that was never started
  (`services/extension-starts.ts`, autobyteus-945).
- **Containment:** an unreadable package, a server part that cannot be loaded, or a `status()` that throws or takes more
  than 5 s shows that extension Failed with the reason, logs a warning naming it, and deletes nothing; the node and
  the other extensions keep working.

## Developing an extension

Extensions live in `AutoByteus/autobyteus-extensions` (one folder per extension; its README describes packing and
releasing). To try a package before it is released, point a node at your own signed catalog with
`AUTOBYTEUS_EXTENSIONS_CATALOG_URL` (the catalog JSON; the signature is the same URL with `.sig`) and
`AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY` (a PEM), read once at startup. Whoever sets the node's environment already
controls that computer, so this is no way around "only AutoByteus-signed extensions".

An extension that downloads a program may take the same kind of developer override, read from the node's environment:
`AUTOBYTEUS_VOICE_INPUT_MANIFEST_URL` (Voice Input's runtime manifest) and `AUTOBYTEUS_TAILSCALE_PROGRAM_URL`
(the Tailscale extension: a folder, `http(s)` or a local path, with the AutoByteus Tailscale program's archives and their `SHA256SUMS`). Each
download is still checked against its SHA-256.

To add an extension: write its folder to the contract above, release its package, add its entry to the catalog and
release the catalog. AutoByteus needs no change unless the extension needs something the contract does not have; that
is a contract change (an optional field, or a new `contractVersion`).

An application can name extensions it needs (`requiredExtensions`, autobyteus-72). The routes that tell it and its
screens what the node has of them are application routes, open to phones, and give only the id, the name and one state:
see [applications.md, Required Extensions](./applications.md#required-extensions). "Ready" is `isExtensionReady`
(`src/extensions/domain/extension-item.ts`): installed, turned on and reported ready, the same rule Voice Input's
dictation uses.

## Voice Input

Voice Input 2.0 is offered on every node, including Linux ARM64. Installing it downloads no model.
A desktop window records with this computer's microphone and sends the WAV to its own embedded node's
dictation route (N-2), even in another node's window. Only the embedded node's card shows the microphone
choice and Test. A phone app records and sends the WAV to its connected node. Both use N-1 for availability.
The node's routes and permissions are unchanged: only the owner can manage the extension or reveal a key.

The owner chooses one transcription provider per node. Built-in on macOS, Linux x64 and Windows x64
prepares the pinned runtime and model. The server listens on loopback; sharing opens a network port
and requires a key on every request. It releases the model after 30 minutes idle, keeping the listener.
Other server sends recordings to the configured endpoint instead. Plain HTTP is only for loopback or
private networks. Use HTTPS or an encrypted network to protect the key and recording in transit.

Both use multipart POST to `/v1/audio/transcriptions` with 16 kHz mono PCM16 WAV. Voice Input checks
Other server via `GET /v1/models` (3 s limit, refreshed on demand after 30 s). The provider never changes
automatically. Its settings page uses `getSettings`, `setLanguage`, `setProvider`, `setSharing`, `newApiKey`
and `revealApiKey`; only the last returns a key. The Extensions page follows status every four seconds
(one while busy). On Update, Voice Input 2.0.2
refreshes an older installed runtime to 0.4.1 and prepares dependencies before activation, keeping the
speech model. An update from 2.0.x retains the provider and sharing configuration; an upgrade from 1.0.0
keeps the language and enabled state and selects Built-in with sharing off. Remove deletes provider settings
and downloaded files but not the desktop microphone choice.

The desktop deletes the old desktop-only install (`<base data folder>/extensions`) once, in the background, at its first
start after the update; Voice Input is then installed again from its card.

- **Stopping listeners** (autobyteus-770 SR-008): `manager.onStopping(listener)` tells a listener each extension whose
  server part is about to be stopped by Off, Update, Remove or Install again (not the node's stop), with the role it
  provides, once the extension is marked busy or off (no new action reaches it) and before its `stop(ctx)`. Each listener
  is awaited, at most 5 s; one that fails or runs over is logged and the stop goes on
  (`extension-stopping-listeners.ts`). When the Computer Engine stops, the node releases the engine, marks
  active kept computers as stopped and removes temporary computers. An Update preserves kept computers.
- **Removed listeners** (autobyteus-736): `manager.onRemoved(listener)` tells a listener each extension removed, with its
  description and whether it was on; the private network uses it to turn "Visible on my private network" off when the
  routed provider that was on is removed (REQ-008). Only after a successful Computer Engine Remove does the node
  forget the kept computers and their peers. Removing the engine deletes its virtual machine and volumes, not
  the workspaces or shared files on the host.

## Tailscale (`private-network-tailscale`)

Offered on every node, `provides: "private-network"` (autobyteus-661): the network provider named Tailscale. Each
provider of the private network is its own extension with the id `private-network-<provider>` (autobyteus-737
DEC-737-09); the app finds a provider by its role, never by its id. Released up to package 1.0.0 with the id
`private-network`; the app-data migration `20261206_extension_private_network_tailscale_id` moves an installed one to
`private-network-tailscale` at startup (its folder with `data/` and the membership, its package id and its `state.json`
entry; both ids installed: both left, with a warning). Its server part installs the
AutoByteus Tailscale program (`AutoByteus/autobyteus-tailscale`, formerly `autobyteus-network`; pinned by each archive's
SHA-256) into `ctx.dir` and runs
it from `start` with `ctx.privateNetwork` (the node's caller socket): the node joins the owner's tailnet as a machine of
its own, and the program hands each private-network connection to the node with the caller it proved
(`src/private-network/`). Its actions are the role's (`status`, `machines`, `relay`) and its page's (`signIn`,
`useAuthKey`, `leave`). The page opens Tailscale's sign-in link with the contract's `openUrl`. Sign-in links and auth
keys travel only between the page and the program; neither is logged.

## Your VPN (`private-network-own-vpn`)

Offered on every node not in a container, contract version 2, `provides: "private-network"`, `networkKind: "routed"`,
`needsHostNetwork: true` (autobyteus-736): the network provider that uses the VPN this computer is already on
(WireGuard, OpenVPN, …). The owner's VPN app keeps the connection; nothing is downloaded or run. Its server part keeps
the owner's choice in `ctx.dir/choice.json` (by the VPN's `range`, or by its `address` when the range is not known,
with the facts of the VPN last used, for its page) and answers `status`, `useNetwork` and `stopUsing` from
`ctx.hostNetwork`. Core does admission, discovery, pairing and the access code's address itself
([private_network.md](./private_network.md#routed-providers-your-vpn)). Its page shows this computer's address, network
and interface on the VPN, the other connected VPNs, and Stop using.

## AutoByteus VPN (`private-network-autobyteus`)

Offered on every node, contract version 9, `provides: "private-network"`, `ownerRun: true` (autobyteus-945): a private
network the owner runs on his own computer, with no account and no service of anyone else. Its server part installs the
program `autobyteus-vpn` (`AutoByteus/autobyteus-tailscale`, `cmd/autobyteus-vpn`: WireGuard in userspace; pinned by
each archive's SHA-256) and runs it from `start` with `ctx.privateNetwork`. The program keeps the network's keys in
`ctx.dir/state`; the server part never reads them. It tells the program this computer's facts (`host()`) at start,
every 60 s and before the owner starts the VPN or changes its address, and calls `deviceRemoved` when a device is
removed. It keeps `ctx.dir/last-known.json` so that the card and the warnings can name the server and its devices while
the extension is off. Its page starts the VPN or joins one with a code, adds computers and phones, makes a WireGuard
file for another device, removes devices and changes the server's address. It shows a phone's WireGuard code (the
program draws it, so the key leaves the program only as a picture) and calls `phoneAdded`; Phone Setup shows
AutoByteus's own code.

## Shared File System (`shared-file-system`)

The `shared-file-system` package in `AutoByteus/autobyteus-extensions` provides this role under contract version 5 on
macOS and Linux outside containers. It installs the AutoByteus file server (`AutoByteus/autobyteus-file-server`, pinned
by SHA-256) into `ctx.dir`. Its page shares one chosen folder and connects other nodes' shares; the folder appears at
`/Volumes/autobyteus-files/<name>` on every node that uses it. The one-time step that lets the computer mount there
needs an administrator once (macOS asks in its own window; on Linux the page shows the command). What it keeps in `ctx.dir`: `share.json` (the own share) and
`connections.json`. Nothing is mounted by AutoByteus itself; the node's side is [file_shares.md](./file_shares.md).

An **Update** shows no warning: a run that was working on a connected computer while the extension there was turned off,
updated or disconnected keeps the old, dead folder. Stop that run and write to it again.

## Computer Engine (`computer-engine`)

The `computer-engine` package in `AutoByteus/autobyteus-extensions` provides this role under contract version 10
on nodes outside containers. It runs both temporary and kept computers in a Lima virtual machine with Docker Engine
inside, without Docker Desktop. The machine lives in `ctx.shortDir`, the other engine files in `ctx.dir`. To the agents
that have it ticked it gives the five computer tools ([`ctx.computers`](#ctxcomputers-version-10)) and the skill
`autobyteus-computers`. Its packages up to 1.0.0 are contract 4: they run computers and give agents nothing.

- **Apple silicon Mac (`darwin-arm64`):** vz and virtiofs. No administrator password is needed.
- **Linux x86_64 (`linux-x64`):** QEMU with KVM, SeaBIOS and 9p. The node user needs read/write access to
  `/dev/kvm` and the distribution's `qemu-system-x86_64` (6.2 or newer), `qemu-img` and OpenSSH client (`ssh`).
  The extension checks before downloading engine files, before each required boot (including Update) and when
  reporting the status of a stopped machine. It names missing prerequisites, with package instructions for
  Debian/Ubuntu, Fedora or Arch, tool names for other distributions, and firmware guidance if KVM is absent.
  It shows at most one administrator command line (including KVM group access if needed), never runs `sudo`
  and tells the user which action to retry. Remove leaves system packages alone.

**Install** downloads about 1 GB (about 0.90 GiB on Linux) and checks each file against its SHA-256 pin.
On Linux one Docker archive supplies both the CLI on the host and Docker Engine in the machine; only the CLI
is unpacked on the host. The extension provisions the machine offline and writes `engine.json` last:
`{ pins: { lima, cli, engine }, image: { file, sha256 } }`. The image is the Ubuntu cloud image used to create
this machine. A newer base image applies only to new machines. A fresh setup cut short before the stamp is written
is cleared on the next Install. Only the exact unreleased 770 record is also disposable: its sole field is
`pins`, with exactly four lowercase SHA-256 hashes (`lima`, `image`, `engine`, `cli`). A missing top-level
`image` alone does not establish that format. Unknown or unreadable records block setup without deletion.

**Update** keeps the machine, disk and kept computers' volumes. It downloads only changed programs. Before
replacing any of them, it marks all changing pins `"replacing"` in the stamp. It stages Lima and the CLI beside
the installed copies and renames them into place. For a changed Docker Engine it boots the same machine without
shared folders, stops Docker, replaces its binaries, starts Docker, waits for it to answer and stops the machine.
Only then does it commit the new hashes. Each stamp write renames a temporary file over the stamp. An interruption
during replacement leaves the marker, so neither version can start the machine until a retry completes the update
("Not set up: update it again in Settings → Extensions."). A failed download leaves the prior stamp intact.
An unreadable stamp is not permission to discard the machine.

Core starts the engine with the first computer and stops it after the last
([computers.md](./computers.md#the-computer-engine)).
