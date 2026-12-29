# Computers

A **computer** is a Linux desktop that a node runs for an agent (autobyteus-739, which renamed and extended
autobyteus-581's sandbox nodes): one container with a real Chromium on a virtual screen, a workspace folder on this
computer, the shared folders it was given, and nothing else of the user's. A **temporary** computer is an agent's: it
creates it and it is removed when unused or closed. A **kept** computer is the user's, made in Settings (autobyteus-808) or
by an agent under a name (autobyteus-910): it keeps its files across stops and starts, and only the user deletes it. Computers get the user's folders only through
the **Shared folders list** ([Shared folders](#shared-folders)). Computers run in the **Computer Engine**
(autobyteus-770): the extension `computer-engine`, a small Linux virtual machine on this computer with Docker inside.
No Docker Desktop is used; see [The Computer Engine](#the-computer-engine). The agent runs commands in it, drives its
browser, and lets the user see or take over its screen in Studio (to log in, for example). There are two kinds:

- **plain**: the pinned desktop base image (`autobyteus/chrome-vnc`), no AutoByteus, no pairing, no provider access;
- **with AutoByteus**: the node's own release image, paired with this node as a normal peer, relayed through this
  node (the host keeps its provider keys), with a run-memory folder on this computer and the requested agent packages
  imported. An agent delegates to it (`delegate_task` with `node` = the computer's ID).

## TS Source

- `src/computers/`
  - `computer-manager.ts`: `ComputerManager`, the one owner of a computer's lifecycle and the only reader and writer
    of its records, through one serialized queue: the tools' calls (create, run a command, stop, destroy, the agent's
    list), the commands running in each computer now (in memory, for an agent's stop), the owner routes' calls, idle stops and removals, use recording, the desktop target, the start sweep, the removal by
    another owner (`remove(id, reason)`), the engine's stops, and the lifecycle announcements (`onLifecycle`: `ready`,
    `removed` with its reason);
  - `computer-temporary.ts`: `TemporaryComputers`, an agent's computer: creation (start, for the node kind pairing and
    package import, readiness);
  - `computer-kept.ts`: `KeptComputers`, the user's computers: New (from Settings or an agent's named creation), Start
    (with its start generation), Stop, Restart, Edit, Delete, the access code, the forgetting when the engine is removed;
  - `computer-record-steps.ts`: the queue's steps over the records (a step's writes, its answer, what follows them);
  - `computer-container-spec.ts`: what a container is made with (image, folders, environment, a kept computer's named
    volumes) and whether a kept computer's container still matches it;
  - `computer-image-pulls.ts`: image pulls with their progress, over the engine's Docker socket;
  - `computer-views.ts`: the owner routes' list (`ComputersView`), the agent's list, the summary;
  - `computer-calls.ts`: the tools' and routes' input and result shapes;
  - `computer-lifecycle.ts`: the computer summary, the removal and stop reasons and the lifecycle events;
  - `computer-inputs.ts`: the agent packages a computer with AutoByteus imports;
  - `shared-folders.ts`: `SharedFolders`, the Shared folders list's one owner: the app's view, add, access, remove,
    the folders a computer gets (`resolveForComputer`, `listNamesFor`, `resolveKept`) and the folders the engine's machine shares
    (`hostFolders`); `shared-folders-store.ts` stores it;
  - `computer-folder-refusals.ts`: where a folder may not be shared from, and where it may be "Read, write";
  - `computer-engine.ts`: `ComputerEngine`, core's view of the engine: whether it runs, the folders its machine got
    (`applied`), one queue for its start, its stop and removals that wait for a start in flight, and `release()`, at
    once, when its provider is about to stop; an engine start removes the containers and labelled volumes this node left
    in it, except the kept computers';
  - `computer-engine-role.ts`: `ComputerEngineRole`, the `computer-engine` role through the Extension Manager: the
    refusal rule, and the provider's `start` and `stop`;
  - `computer-docker.ts`: the only owner of Docker calls (`docker run`, `exec`, `cp`, `rm -f -v`, `ps` by label), each
    an argument list, to the engine's endpoint while connected (its `docker`, `DOCKER_HOST` and `DOCKER_CONFIG`, no
    other `DOCKER_*` setting of this process); container environment values go by name, never in a command line;
  - `computer-readiness.ts`: waits until Chromium's debugging port answers inside the container
    (`curl 127.0.0.1:9222/json/version` over `docker exec`, every 500 ms, 60 s deadline);
  - `computer-browser-close.ts`: closes a kept computer's browser over DevTools before its stop, so that a fresh
    login is written to disk ([Kept computers](#kept-computers));
  - `computer-pairing.ts`: the node kind's setup code over `docker exec`, its owner credential (memory only), the
    pairing under node keys (a grant made on the computer's node, then `PeerPairing.pair`, saved marked `computer`),
    and the package import;
  - `computer-images.ts`: which image each kind uses;
  - `computer-records-store.ts`: `<app-data-dir>/computer-lists/computers.json`;
  - `computer-folders.ts`: the folder layout inside a computer and in the engine's machine (`vmPathOf`), and folder
    names;
  - `computer-settings.ts`: the node image setting, the release setting and the limits;
  - `computer-refusal.ts`: the `COMPUTER_*` refusals.
- `src/desktop-streams/`: the desktop stream shared with the node desktop ([node_desktop.md](./node_desktop.md)):
  one viewer's WebSocket bridged to an RFB server through the View/Control input filter, and one viewer count for
  every desktop stream on the node.
- `src/api/rest/computers.ts` (`/rest/computers`, `/rest/computer-engine/restart`), `src/api/rest/shared-folders.ts`
  (`/rest/shared-folders`) and `src/api/websocket/computer-desktop.ts` (`/ws/computer-desktop`); see
  [The app's routes](#the-apps-routes).
- `src/compositions/computer-composition.ts`: composed after remote collaboration. The studio composition starts the
  sweeps (`manager.start()`: the start sweep, then the idle sweep) once the application side listens to the
  announcements (autobyteus-752). It also makes `ctx.computers` of the Computer Engine's server part
  (`computersContextOf`), what the agents' tools ask ([Tools](#tools)).
- `src/application-computers/`: an application's computers (autobyteus-752), see
  [Computers for applications](#computers-for-applications).

## Tools

The five tools (`create_computer`, `list_computers`, `run_in_computer`, `stop_computer`, `destroy_computer`) and the
skill `autobyteus-computers` come with the Computer Engine extension (autobyteus-961), not with AutoByteus. An agent
gets them when its definition has the extension ticked (`extensionIds: ["computer-engine"]`; under Extensions in the
app), on every runtime; an application's agent too ([Computers for applications](#computers-for-applications)). With
the extension not installed or off, an agent has no computer tool. The tools' handlers are the extension's: they ask
the node through [`ctx.computers`](./extensions.md#ctxcomputers-version-10), and the node decides everything about
computers. How a ticked extension's tools and skills reach agents is in
[extensions.md](./extensions.md#tools-and-skills-for-agents).

Only the creating run may use or remove a temporary computer. Any run may use and stop the user's kept computers,
whoever created them, except an application's run (`COMPUTER_NOT_YOURS`); no agent deletes one.

```jsonc
create_computer {
  "sharedFolders": [{ "name": "tax-2025" }, { "path": "/Users/u/AutoByteus-Shared/Invoices", "name": "invoices" }], // optional
  "autobyteus":    { "agentPackages": ["/abs/path/package"] }, // optional: a computer with AutoByteus
  "name":          "Marketing computer"                        // optional: a computer that stays; not with autobyteus
}
→ { "computerId", "name": string | null, "workspaceFolder", "sharedFolders": [{ "name", "pathInComputer", "access": "read" | "read, write" }],
    "node": null | { "peerName", "runMemoryFolder", "agents": [{ "name", "address" }], "teams": [{ "name", "address" }] } }
list_computers {}
→ { "computers": [{ "computerId", "name": string | null, "kind", "state": "starting" | "running" | "stopped", "temporary", "folders" }] }
run_in_computer { "computerId" | "computerName", "argv": ["…"], "timeoutSeconds": 60 }
→ { "exitCode", "timedOut", "stdout", "stderr", "truncated" }
stop_computer { "computerId" | "computerName" } → the computer as list_computers shows it
destroy_computer { "computerId" } → { "removed": true, "foldersKept": true }
```

A shared folder is asked for by its name in the Shared folders list (`{ name }`, compared as computers name it:
lower case, spaces as `-`): an added folder, `autobyteus-shared`, or a folder directly inside AutoByteus-Shared, in that
order; two matches refuse `COMPUTER_SHARED_FOLDER_AMBIGUOUS`, asking for `{ path, name }`. `{ path, name }` takes a
folder inside a listed one. Each appears at `/home/autobyteus/shared/<name>` with the access of the list entry it is
in. A folder that is not in the list refuses `COMPUTER_SHARED_FOLDER_NOT_LISTED`; one added or changed while the
engine runs refuses `COMPUTER_SHARED_FOLDER_PENDING` until the engine restarts. `list_computers` gives the caller's
temporary computers and the user's kept ones (not to an application's run). `run_in_computer` takes exactly one of
`computerId` and `computerName`; a stopped kept computer is started first. `destroy_computer` refuses a kept computer
(`COMPUTER_NOT_YOURS`: only the user deletes it). What a `name` changes and how `stop_computer` works are in
[Kept computers](#kept-computers).

`create_computer` returns only once the computer is ready: Chromium answers inside it, and for the node kind the
node is paired and the packages imported. A command runs in `/home/autobyteus/workspace` (the `workspaceFolder` on
this computer) as `timeout --signal=TERM --kill-after=5 <N> <argv…>`, so the computer itself stops it; the Docker
client keeps a backstop of N + 15 s. `timedOut` is true when the limit stopped it (exit 124 or 137 after N seconds,
or the backstop fired), and then `exitCode` is `null`. Each output is capped at 64 KiB (`truncated`).

A list or object argument (`sharedFolders`, `autobyteus`, `argv`) written as JSON text is accepted as the list or
object it spells, as for every extension's tool; other text is refused
([Tool Arguments Written As JSON Text](agent_tools.md#tool-arguments-written-as-json-text)). A missing or wrong-typed
argument is refused by AutoByteus before the extension is asked (`Invalid arguments for tool '<name>': …`).

A refusal is the tool's error `{ "error": { "code", "message" } }`: `COMPUTER_ENGINE_UNAVAILABLE`,
`COMPUTER_PLATFORM_NOT_SUPPORTED` (both from the Computer Engine's refusal rule, below), `COMPUTER_LIMIT_REACHED`, `COMPUTER_IMAGE_UNKNOWN`, `COMPUTER_PACKAGE_INVALID`,
`COMPUTER_SHARED_FOLDER_INVALID`, `COMPUTER_SHARED_FOLDER_NOT_LISTED`, `COMPUTER_SHARED_FOLDER_PENDING`,
`COMPUTER_SHARED_FOLDER_AMBIGUOUS`, `COMPUTER_START_FAILED`, `COMPUTER_START_INTERRUPTED` (a kept computer's start
ended by a stop), `COMPUTER_NOT_FOUND`, `COMPUTER_NOT_YOURS`,
`COMPUTER_NOT_READY`, `COMPUTER_ARGUMENT_INVALID` (what a tool's declaration cannot say, such as an unknown argument
or both of `computerId` and `computerName`, or a stop of a temporary computer), `COMPUTER_IN_USE` (`stop_computer` only: the computer starts, or a command runs in it),
`COMPUTER_NAME_INVALID`, `COMPUTER_NAME_TAKEN` and `COMPUTER_KEPT_LIMIT_REACHED` (a named creation),
`COMPUTER_REMOVED_WHILE_STARTING` (`create_computer` only: the computer was removed while it started because its
application was stopped or removed it, autobyteus-752), `COMPUTER_RUN_ENDED` (`create_computer` only: the run that asked
for the computer ended before its record was written, autobyteus-752). Any other error of a
`ctx.computers` call is reported as `COMPUTER_TOOL_FAILED` with its message. A refused or failed creation
leaves nothing behind (a named one whose start a Stop or the engine ended stays, see
[Kept computers](#kept-computers)). A tool result leaves out empty fields.

## Shared folders

The **Shared folders list** (autobyteus-808) is the one place computers get the user's folders from. It is
**AutoByteus-Shared** (`~/AutoByteus-Shared`, made when missing; see below for the Windows app's node) and up to 10 folders the user added
in Settings → Extensions → Computer Engine. `SharedFolders` owns it; it is stored in
`<app-data-dir>/computer-lists/shared-folders.json`:

```json
{ "sharedRoot": { "writable": false },
  "added": [{ "name": "Tax 2025", "path": "/Users/u/Documents/Tax 2025", "writable": false }] }
```

- **Access**: each entry is "Read" (`writable: false`, the default) or "Read, write". "Read, write" is possible only for a
  folder in the home folder or on another disk (`/Volumes/*`; on Linux `/media/*`, `/mnt/*`), never in a hidden folder
  or `~/Applications` (`canBeWritable`). A missing or unreadable file is the default list; an unreadable one is kept
  and not rewritten until the user changes the list.
- **Adding** checks the folder (absolute, an existing directory, links resolved) and refuses, with its reason: the home
  folder or a folder containing it (`home`, `containsHome`), `~/.ssh`, `~/.claude`, `~/.codex`, `~/.grok`, `~/.config`,
  `~/.aws`, `~/.gnupg`, `~/.docker`, `~/.kube`, `~/.netrc` and what is in or around them (`credentials`), `~/Library`
  (`library`), `~/.autobyteus*`, the node's data folder or the test vault (`appData`), a system folder (`system`), a
  folder inside AutoByteus-Shared or an added folder, or containing an added folder (`insideShared`, `insideAdded`,
  `containsAdded`: a folder has one access), not a folder (`notAFolder`), already listed (`listed`). Folders are
  compared by their device and inode, so a path under `/System/Volumes/Data` is the same folder as its usual one. The
  entry's name is the folder's own unless given: 1–40 characters, letters of any language, digits, spaces and `-`,
  unique by its name in a computer (a taken or invalid name refuses with a suggestion).
- **In the engine's machine** a folder is at `vmPathOf(path, writable)`: `/host/w<path>` or `/host/r<path>`.
  AutoByteus-Shared and the node's computers folder are always shared writable with the machine; "Read" inside
  AutoByteus-Shared is enforced by the container's read-only bind. A computer gets only the shares requested
  for that computer, not every folder in the machine. Changing an added folder's access changes its mount point
  at the next engine start. On Linux the engine uses 9p with `cache: mmap` on each mount so changes on the host
  become visible without restarting the computer. QEMU enforces the read-only flag for added Read folders on
  the host, even for root in the virtual machine. Docker binds from the VM paths, not the original host paths.
- **Waiting**: the engine's machine gets the list's folders at its start (`hostFolders`); an added folder that the
  running machine does not have (`waiting: "add"`) or has with the other access (`"access"`) is usable after the
  engine restarts (Restart now, or when the running computers have stopped). Agents get
  `COMPUTER_SHARED_FOLDER_PENDING` for it meanwhile.
- **Missing**: every use checks the folder again at the same real path; a folder that is gone or now refused is shown
  missing and left out (the engine's start skips it, a kept computer starts without it and says so).
- **Removing** an added folder keeps its files. Kept computers forget it in the manager's next step
  (`SharedFolders.onRemoved` → `ComputerManager.forgetFolder`); running computers keep it until their next start.
- **The Windows app's node** (autobyteus-792) runs in a WSL Linux that sees only what the app mounts into it.
  `AUTOBYTEUS_SHARED_ROOT_FROM_HOST=1` tells core not to make AutoByteus-Shared: it is there only when
  `/proc/self/mountinfo` shows the app's mount at that path, and is otherwise reported `missing` (shown "not shared
  right now"), left out, and refused by name or path. A Windows folder is first mounted by the app
  (`/mnt/<drive>/…`, or `/home/vncuser/AutoByteus-Shared/…`) and then added to this list: core's list decides what a
  computer may get, the app's record what the Linux can see ([Electron Packaging](../../../autobyteus-web/docs/electron_packaging.md#windows-autobyteus-in-its-own-linux)).

## Creation

This is a temporary computer's creation (`create_computer`); a kept one's is in [Kept computers](#kept-computers).

1. Checks: the Computer Engine's refusal rule (below), the image known, and each given folder resolved through the
   Shared folders list and checked again now ([Shared folders](#shared-folders)).
2. At most 4 computers running per node, both kinds and kept ones together (checked and recorded `starting` in one
   step). The same step enqueues the engine's start (not awaited in it); the creation waits for it next. An engine that
   does not start refuses as the role does and the record is removed (`start_failed`).
3. Folders `<app-data-dir>/computers/<computerId>/workspace` (and `…/run-memory` for the node kind), under the computers
   folder's real path.
4. One container (`autobyteus-<computerId>`), labelled `autobyteus.computer=<computerId>` and
   `autobyteus.computer.host=<this node's ID>`, on Docker's default network, 6 GiB and 4 CPUs, with the folders
   mounted (each shared folder from its place in the engine's machine, read-only unless its entry is "Read, write").
   Both kinds publish the screen (`127.0.0.1:<free port>` → 5900, this
   computer's loopback only) and set `CHROMIUM_NO_SANDBOX=1`, the base image's switch that starts Chromium without
   its own process sandbox (a container without `SYS_ADMIN` cannot give it one; the container is the boundary). The
   node kind also publishes its server (`127.0.0.1:<free port>` → 8000), binds the run-memory folder at
   `/home/autobyteus/data/memory`, and gets the relay settings (`AUTOBYTEUS_PROVIDER_RELAY_PEER` = this node, and
   the relays and login-token runtimes this node offers now); never a key, token or credential. It also gets
   `AUTOBYTEUS_TEMPORARY_COMPUTER=1` (autobyteus-344): its node runs the image's agent runtimes as they are and never
   checks, installs or updates them (a kept computer's node does, as every node of the image; see
   [Agent Runtimes](agent_runtimes.md#node-installs)). A kept computer's node keeps its runtimes in its data volume,
   about 2 GB for the five and up to about 4 GB before old folders are removed.
5. For the node kind: its setup code over `docker exec`; once its published port answers `GET /rest/health`, the
   code is exchanged once for an owner credential kept in memory for the creation only. Pairing under node keys,
   this node driving both sides (a grant made on the computer's node for this node, then `POST /rest/remote/pair`);
   the computer's node stores this node (`own`, named `host`), this node stores it (`own`, named the `computerId`,
   `computer: true`). A new computer's node can miss this node once: when it reaches none of this node's addresses
   (`PAIR_ADDRESS_UNREACHABLE`) it has not used the grant, so this node asks again with the same grant, up to 3
   attempts 2 s apart (autobyteus-27). Any other refusal fails at once; each refused attempt is logged with its number. Each package folder is copied in (`docker cp`) and imported; the result lists the agents and
   teams the imports added, as this node addresses them over the peer channel.
6. Readiness: Chromium's debugging port answers inside.

The plain image is `autobyteus/chrome-vnc@<baseImages.default>` from the shipped `docker/system-level.json` (the
server package ships it). The node image is `AUTOBYTEUS_COMPUTER_NODE_IMAGE` when set, else
`autobyteus/autobyteus-server:<release>` from `AUTOBYTEUS_RELEASE_VERSION`, which the desktop app gives its embedded
server (DESIGN rule 9); a development build without either refuses `COMPUTER_IMAGE_UNKNOWN` for the node kind.

## Use and idle removal

A temporary computer is removed, and a kept one stopped, 30 minutes after its last use. Use is a `run_in_computer` command (recorded before and after
it), key or pointer input on its screen in Control mode, or, for a computer with AutoByteus, any signed request its
node makes to this node's `/rest/remote/*` routes (a model call through the relay, a delegated run's message, result
or state notice): a hook on those routes tells the manager, so a delegated run that is working keeps its computer.
Watching in View only does not count. `lastUsedAt` is written at most once a minute per computer. One unref'd timer
checks once a minute. An agent that comes back later gets `COMPUTER_NOT_FOUND` and creates a new one; the tool
description says so. A delegated run silent for 30 minutes (one tool step that long, for example) counts as idle.

## Removal

Destroy, idle removal, this node's start, the Computer Engine stopping, and an application's removal or its deletion of
a run (autobyteus-752): `removing` → `docker rm -f -v` (container and its anonymous volumes; only while the engine runs,
after any start in flight: a container in a stopped engine stopped with it) → for the node kind its peer removed (by node
ID, or the `computer`-marked peer named `computerId` while the node ID is not known yet) → the record deleted; the step
that leaves no computer running enqueues the engine's stop. The folders stay for their results; only a failed start's new,
empty folders are deleted (`start_failed`). The start sweep stops the engine first (a crash may have left it running),
then removes every listed computer (also one an earlier process left `removing`) and every peer marked `computer`; the
containers this node left in the engine are removed at its next start, before any new computer starts.

### The lifecycle rule (autobyteus-752)

Every state change happens in the manager's one serialized queue, as a compare-and-set on the stored record:

- **The record write**: in the same step that checks the limit and writes the `starting` record, `create_computer`
  asks whether its calling run is still active (`isRunActive`, injected by `computer-composition.ts`:
  `AgentRunManager.hasActiveRun`, which also covers a team member's run, since its team's end terminates each member).
  A run that ended is refused with `COMPUTER_RUN_ENDED` and nothing is written. Stop, run deletion and package removal
  end the runs first and list the computers afterwards, so a `create` still preparing then leaves nothing behind.
- **Listing** (`listComputers`) reads in the same queue, so it sees every record write queued before it.

- **Ready** only from `starting`; the record is written and `ready` is announced in the same step. When the record is
  no longer `starting` (another owner claimed its removal) or is gone, nothing is written or announced and
  `create_computer` ends with `COMPUTER_REMOVED_WHILE_STARTING`; every other write of a start is checked the same way.
- **The removal claim**: `starting | ready → removing`, returning the record as it was. The one caller that wins the
  claim removes the container, the peer and the record; a caller that finds the record `removing` or gone does
  nothing. So two removals (an idle removal and a destroy, a Stop and an agent's destroy) remove once and announce once.
- **Removed** is announced after the record is deleted, with its reason, **only when the claimed state was `ready`**:
  the stored `ready` is the one record that `ready` was announced. A computer removed while it starts gives no event;
  its start ends with `COMPUTER_REMOVED_WHILE_STARTING` and cleans nothing up (the claimer did). A start that fails by
  itself claims its own removal (`start_failed`, never announced); when that claim finds the record already claimed,
  the start ends with `COMPUTER_REMOVED_WHILE_STARTING`.
- **A failed removal of a ready computer** (the container or the peer could not be removed) puts the record back to
  `ready` and throws, so a later destroy, idle removal or Stop's **Try again** removes it and `removed` is announced
  once. A failed removal of a starting computer leaves it `removing` for the next start sweep.
- Reasons: `destroyed_by_agent`, `closed_by_user` (Close in Settings, autobyteus-808), `idle`, `removed_by_application`, `application_stopped`, `node_restarted`,
  `computer_engine_stopped` (the Computer Engine was turned off, updated or removed; autobyteus-770) (reported to the
  application), `application_removed`, `run_deleted` (the application deleted the run that created it) and
  `start_failed` (never reported).

Accepted limits: a crash after the `ready` write and before the application's journal append gives the application a
`removed` (`node_restarted`) at the next start for a computer it never saw ready (chosen over the opposite, a `ready`
with no `removed`). A node that stops while it removes a ready computer sends no `removed` for it: the record stays
`removing`, and the start sweep announces only records still `ready`. The application reconciles with `list()`. A
computer with AutoByteus removed while it pairs can leave a `computer`-marked peer whose container is gone until the
next start sweep, as before.

## Kept computers

A kept computer (autobyteus-808) is the user's: made in Settings → Extensions → Computer Engine (`POST
/rest/computers`), or by an agent with `create_computer { name }` (autobyteus-910). It has a name (1–40 characters,
letters of any language, digits, spaces, `'` and `-`, unique among kept computers), a kind, and the Shared folders
entries it gets (`owner: { kind: "user", name, folders }`). At most 8 kept computers; at most 4 computers run at once,
kept and temporary together. `KeptComputers` does the work inside the manager's queue.

**An agent's named creation.** The same record as Settings makes, for a plain computer. `sharedFolders` are whole list
entries by `{ name }` (`SharedFolders.listNamesFor`): a `path`, or a folder inside AutoByteus-Shared, refuses
`COMPUTER_SHARED_FOLDER_INVALID`, and a waiting or missing one refuses as for a temporary computer. The step that
writes the record also refuses an ended run (`COMPUTER_RUN_ENDED`) and a fifth running computer
(`COMPUTER_LIMIT_REACHED`: an agent needs a ready one, so none is made stopped for it). The folders are made after
that step, and the tool returns once the computer is ready. A creation that is refused or fails leaves nothing: the
record, the new folder, and the container and volumes (with the engine stopped, at its next start). A start that the
user's Stop or the engine's stop ends leaves the computer, stopped, and `COMPUTER_START_INTERRUPTED` says so; one the
user's Delete ends says it no longer exists. An application's agents cannot use `name` (`COMPUTER_NOT_YOURS`).

**An agent's stop.** `stop_computer` stops a computer that stays as the user's Stop does; a stopped one succeeds, and a
temporary one refuses `COMPUTER_ARGUMENT_INVALID`. It refuses `COMPUTER_IN_USE` while the computer starts or a
`run_in_computer` command runs or waits in it. The manager counts each command from before its record step until its
last write, and the stop asks inside its own step, so an agent's stop never ends a command. The user's Stop, idle
stops and the engine's stops are never refused. A person on its screen, or a delegated run inside one with AutoByteus,
does not block the stop; the tool's description asks the agent to look out for both.

- **States**: `stopped → starting → ready → stopping → stopped`; Delete from any of them goes through `removing`. A
  start that fails goes back to `stopped` with its reason shown (`note: startFailed`); the record stays. A new computer
  is created `stopped` and started, unless 4 computers run (`note: createdStopped`).
- **Kept across stops**: its home folder (and for a computer with AutoByteus its data, `/root` and its server
  packages) is in named volumes `autobyteus-<computerId>-<part>`, labelled like its container, and the container is
  kept stopped. Stop, idleness, the engine's stops (Off, Update, Remove, Restart now) and this node's start stop it;
  none removes it.
  A Stop of a running one (an agent's, the user's, the idle stop, Restart) first closes its browser over DevTools
  (`computer-browser-close.ts`): Chromium writes a login to disk only every half minute or so, and a container's stop
  ends it before that. When the browser does not answer within 10 s, the computer stops all the same. The engine's own
  stops do not close it, so a login made just before one can be lost (FU-910-11). A login a site keeps only for the
  browser's session ends with any stop.
- **Start**: the container is started as it is when it still matches what the computer should have now: the current
  image of its kind, its listed folders as they resolve now, its environment (`applied` in the record). Otherwise it is
  rebuilt with the same volumes: a new node release, a folder change, a changed relay offer, or a port another program
  took (new loopback ports; its peer follows the new address). An image download shows its progress in the list. A
  listed folder that is missing or waiting is left out (`note: foldersLeftOut`).
- **The start generation**: each start has a number in memory. Stop, Restart now, the engine stopping, the start sweep
  and Delete end it in the step that changes the record; the start sequence checks it around every Docker call,
  stops what it started, writes nothing and ends `COMPUTER_START_INTERRUPTED`. A new start or a Delete waits for the
  previous sequence.
- **Edit**: the name at once (a computer with AutoByteus renames its peer); the folders at its next start (`folders`
  differs from `appliedFolders` until then; Restart applies them now).
- **Delete**: the container, its volumes, its peer and the record; the workspace folder stays. With the engine off the
  record and peer go at once and the container and volumes at the engine's next start. In the app, a deleted computer
  With AutoByteus also leaves the desktop's nodes (its entry and this app's credential, DS-011).
- **With AutoByteus**: its node is paired as for a temporary computer and named the kept name. While it runs, the app
  asks for an access code (`POST /rest/computers/:id/access-code`, the node at `127.0.0.1:<port>`, one use) to add it
  to the desktop app's nodes and open its own window.
- **The engine removed**: after a Remove succeeded (`ExtensionManager.onRemoved`), the kept records and their peers are
  forgotten; the volumes went with the engine's machine. The app removes their nodes from the desktop's nodes once the
  Remove succeeded (DS-016b).

## The Computer Engine

Computers run in the extension that provides the role `computer-engine` (contract version 4). The
[`computer-engine` package](./extensions.md#computer-engine-computer-engine) runs Docker Engine as root inside a
Lima virtual machine: vz on Apple silicon Macs, QEMU with KVM on Linux x86_64. Core never imports the package:
`ComputerEngineRole` reaches it through `ExtensionManager.enabledProvider` and `callAction`.

On Linux, loss of access to `/dev/kvm` leaves a running machine with unchanged shares alone. A start that needs
to boot the machine, including to apply different shares, checks access again. If access is missing, the start
fails with instructions for restoring it; the engine does not use software emulation or return an endpoint
with stale shares.

- **Start** with the first computer: `start { hostFolders }`, each `{ path, writable, mountPoint }`
  (`SharedFolders.hostFolders`: AutoByteus-Shared and the computers folder writable, the added folders that pass their
  check now with their access; `mountPoint` is `vmPathOf`), answered with `{ dockerCommand, dockerHost, dockerConfig }`,
  read strictly (absolute paths, a `unix://` socket). The engine remembers the folders it gave (`applied`).
  `ComputerDocker` connects to it; then the containers and labelled volumes this node left in the engine are removed,
  except the kept computers' (logged and skipped when that fails). A start that fails stops the provider (`stop {}`, a
  failure logged): a machine that booted before Docker answered does not stay running while core counts the engine
  stopped (CRR-003 CR-6); a start released meanwhile leaves that to the provider's own stop.
- **Stop** when no computer runs any more (the last temporary one removed, the last kept one stopped), and at this
  node's start: `stop {}`; a stop that fails (the provider busy, or its action failed) is logged.
- **Restart now** (`POST /rest/computer-engine/restart`): the engine stops as below (temporary computers removed, kept
  ones stopped), so waiting folders apply at its next start.
- **The provider is about to stop** (turned off, updated or removed: `ExtensionManager.onStopping`, awaited before its
  server part stops; not the node's stop): `ComputerManager.engineStopping()` releases the engine at once, outside its
  queue (Docker disconnected, not running, a new epoch: a start in flight never connects, and rejects with
  `COMPUTER_ENGINE_UNAVAILABLE`), then stops every running kept computer and removes every `starting` and `ready`
  temporary computer with `computer_engine_stopped`. Their
  containers are skipped (they go with the virtual machine), so no removal waits for the engine's queue or calls Docker
  on a socket that is going away; a create in flight ends `COMPUTER_REMOVED_WHILE_STARTING`. `whenRunning` skips at
  once when the engine is not running and no start of the current epoch is pending, and a queued item of an older
  epoch is skipped (a removal) or rejected (a start). Then the part stops, cancelling the engine's start if one runs.
- **The refusal rule** (`ComputerEngineRole.unavailable`), the first that applies: a node in a container →
  `COMPUTER_PLATFORM_NOT_SUPPORTED` (decided locally); a provider that is on → none; else the provider's extension item
  from the list in memory, else from one catalog fetch: not installed, off, installing or failed →
  `COMPUTER_ENGINE_UNAVAILABLE` with what to do in Settings → Extensions; not available here (no build for this
  platform, or it needs a newer AutoByteus) → `COMPUTER_PLATFORM_NOT_SUPPORTED`; no item with the list verified →
  `COMPUTER_PLATFORM_NOT_SUPPORTED` (not offered); not verified → `COMPUTER_ENGINE_UNAVAILABLE` (the list cannot be
  read now). `start` refused with `EXTENSION_BUSY` (an Update or Remove running), `EXTENSION_OFF` or
  `EXTENSION_NOT_INSTALLED` → `COMPUTER_ENGINE_UNAVAILABLE`; any other failure or an answer this node does not read →
  `COMPUTER_START_FAILED` "The Computer Engine could not start: <reason>".
- **Upgrade cleanup**: the app-data migration `20261211_remove_docker_desktop_computers` removes, once, the containers
  the released app left in Docker Desktop (only when `computers.json` lists a computer; Docker not answering → its
  warning names the containers to remove by hand); nothing calls Docker Desktop afterwards.

## The screen in Studio

`/ws/computer-desktop?computerId=<id>&mode=view|control[&access_token=]` streams a `ready` computer's
screen through the same input filter and stream bridge as the node desktop. Closes: 4400
`COMPUTER_DESKTOP_INVALID_REQUEST` / `COMPUTER_DESKTOP_VIEWER_PROTOCOL`, 4404 `COMPUTER_DESKTOP_UNAVAILABLE` (no such
computer, not ready, or removed), 4429 `COMPUTER_DESKTOP_TOO_MANY_VIEWERS` (one count with the node desktop: 4 on
the node, 2 per phone), 4502 `COMPUTER_DESKTOP_DISCONNECTED` (the computer went away while viewed). The stream is the
owner's and a paired phone's (autobyteus-996); removing the phone or turning Phone Access off closes its open screens.
Studio's Computers tab shows the viewed run's computers and, in the desktop app, the kept computers (a stopped one as a
tile with Start) above the node desktop tile. A phone's Computers (the run's ⋮ menu) lists the open run's computers, the
kept ones and the node desktop, and shows one in full. On both, a `create_computer` card's **Open** button (named Open
computer) opens that computer (`autobyteus-web/docs/terminal.md`, `autobyteus-web/docs/remote_access.md`).

## The app's routes

Owner actions, except `GET /rest/computers` and `POST /rest/computers/:id/start`, which a paired phone may use too
(autobyteus-996); it is refused `NODE_ROUTE_NOT_PERMITTED` on every other, and a peer on all of them. A refusal answers
`{ code, message, … }`: 404 for `COMPUTER_NOT_FOUND` and `SHARED_FOLDER_NOT_FOUND`, 400 for what was asked
(`COMPUTER_NAME_INVALID`, `COMPUTER_SHARED_FOLDER_NOT_LISTED`, `COMPUTER_ARGUMENT_INVALID`, `SHARED_FOLDER_REFUSED` with
its `reason` and `entry`, `SHARED_FOLDER_NAME_INVALID`, `SHARED_FOLDER_NOT_WRITABLE_HERE`), 409 for the rest
(`SHARED_FOLDER_NAME_TAKEN` and `SHARED_FOLDER_NAME_INVALID` carry a `suggestedName`).

- `GET /rest/computers` → `{ computers, limits: { running, kept }, firstDownload: { plain, autobyteus } }`: every
  computer not `removing`, each `{ computerId, kind, state, owner, folders, appliedFolders, nodeId, nodeAddress,
  newRelease, progress, note }`. `owner` is `{ kind: "user", name }` or `{ kind: "run", runId, agentName, conversation,
  application }`; `progress` is `{ what: "desktop" | "autobyteus" | "release", version, doneBytes, totalBytes }` while
  its image downloads; `note` is `createdStopped`, `foldersLeftOut` (with `names`) or `startFailed` (with `message`).
- `POST /rest/computers` `{ name, kind, folders }` → 201 and the computer; `POST /rest/computers/:id/start`, `/stop`,
  `/restart`; `PATCH /rest/computers/:id` `{ name?, folders? }`; `DELETE /rest/computers/:id` → 204;
  `POST /rest/computers/:id/access-code` → `{ accessCode }` (kept computers).
- `POST /rest/computers/:id/close` → 204: a temporary computer of a user's run (`closed_by_user`); an application's
  computer refuses `COMPUTER_NOT_YOURS`.
- `POST /rest/computer-engine/restart` → 204 once the engine stopped.
- `GET /rest/shared-folders` → `{ sharedRoot: { path, writable, canBeWritable }, added: [{ name, path, writable,
  canBeWritable, missing, waiting }], maxAdded }`; `POST /rest/shared-folders/added` `{ path, name? }` → 201 and the
  entry; `PATCH /rest/shared-folders/added/:name` `{ writable }`; `DELETE /rest/shared-folders/added/:name` → 204;
  `PUT /rest/shared-folders/autobyteus-shared` `{ writable }`.

## Computers for applications

Since autobyteus-752 an application uses the computers its agents create (developer docs:
[custom-application-development.md](../../../docs/custom-application-development.md#computers)). An application's agent
gets the computer tools by ticking the Computer Engine in its `agent-config.json` (`"extensionIds":
["computer-engine"]`), the one extension whose tools and skill an application's run gets (autobyteus-961). In
`src/application-computers/`:

- `application-computer-service.ts`: the interface (`list`, `desktopOf`, `remove`) that the page routes and the backend
  capability use; none of them reads the manager or the run lookup. It extends `ApplicationComputerRemoval`
  (`removeAll`, `removeBindingComputers`), the port that run control, the package catalog and run deletion ask through.
  The port is declared by those askers in `src/application-orchestration/domain/application-computer-removal.ts`, so
  `application-orchestration` never imports this folder (SR-006; guarded by
  `tests/architecture/others/application-computers-dependency-rules.test.ts`).
- `studio-application-computer-service.ts`: **which application owns a computer** is derived only in `ownerOf`, never
  stored: the computer's `owner.runId` → the application run lookup → `{ applicationId, bindingId }` (a binding's
  run or a team member's run); a user's own run and a kept computer have none. `list` gives the application's computers (not `removing`,
  oldest first) as `{ computerId, state, kind, agentRunId, bindingId }`; `desktopOf` and `remove` answer unknown and
  another's alike (`COMPUTER_NOT_FOUND`; the stream closes 4404).
- `standalone-application-computer-service.ts`: a standalone host has no computers: `COMPUTERS_NEED_STUDIO`.
- `application-computer-event-relay.ts`: turns the manager's announcements, in order, into the application's
  `COMPUTER_READY` and `COMPUTER_REMOVED` execution events (journaled once the application platform is ready; a
  computer no application owns, or the reasons `application_removed`, `run_deleted` and `start_failed`, give none). `producer` is
  the creating run with the team member's name.

Routes (behind the page token; the owner's and, through the phone page pass in the page path, a paired phone's,
autobyteus-986): `GET /rest/application-pages/:applicationId/:pageToken/computers` and
`/ws/application-pages/:applicationId/:pageToken/computers/:computerId/desktop?mode=view|control` (the same desktop
stream, input filter, viewer count and closes as `/ws/computer-desktop`; the closes live in
`src/api/websocket/computer-desktop-closes.ts`; Control input counts as use). A phone gets exactly the computers of the
page's application, never another of the node's; removing the phone or turning Phone Access off closes its open screens
(node access model NAS-71, NA-11). Standalone: `GET /_autobyteus/computers`
→ `409 COMPUTERS_NEED_STUDIO`. The backend's `context.computers.list()` and `.remove(computerId)` go through the
engine's `computers` capability. Stopping an application removes its computers (`application_stopped`), after its
bindings; Stop reports a computer that could not be removed, and **Try again** removes it. Removing a package removes
its computers (`application_removed`, no event). The backend's `agentExecution.delete(bindingId)` removes the computers
that binding's runs created (`removeBindingComputers`, `run_deleted`, no event) after the runs and **before** the
binding's lookup rows, because a computer's application is derived from them; a computer that cannot be removed rejects
the delete with the rows and binding kept, and a repeated delete finishes (autobyteus-752 SR-004).

## Reading results

Files a computer wrote are owned by the user on this computer. A computer can plant a symbolic link in a mapped
folder that points to a host file, so an agent opens only regular files whose resolved path stays inside the
computer's folders; the skill `autobyteus-computers`, which comes with the Computer Engine, says so.

## A computer with AutoByteus is a normal peer

This node treats it as any paired peer: an agent under evaluation can start or message agents on this node through
the normal collaboration tools. The `computer` mark only labels it on the Nodes page and lets this node remove it.

## Upgrade from sandboxes

The sealed app-data migration `20261207_sandboxes_to_computers` (`src/app-data-migrations/migrations/sandboxes-to-computers/`)
runs once at the first start after the upgrade: it removes the containers of 581's sandboxes, drops their records and
`sandbox`-marked peers, moves their result folders under `computers/`, and renames the `.env` key
`AUTOBYTEUS_SANDBOX_IMAGE` to `AUTOBYTEUS_COMPUTER_NODE_IMAGE`.
