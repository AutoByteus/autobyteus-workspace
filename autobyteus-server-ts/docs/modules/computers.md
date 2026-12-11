# Computers

A **computer** is a disposable Linux desktop that a node creates for an agent (autobyteus-739, which renamed and
extended autobyteus-581's sandbox nodes): one container with a real Chromium on a virtual screen, a workspace folder
on this computer, read-only shared folders, and nothing else of the user's. Computers run in the **Computer Engine**
(autobyteus-770): the extension `computer-engine`, a small Linux virtual machine on this computer with Docker inside.
No Docker Desktop is used; see [The Computer Engine](#the-computer-engine). The agent runs commands in it, drives its
browser, and lets the user see or take over its screen in Studio (to log in, for example). There are two kinds:

- **plain**: the pinned desktop base image (`autobyteus/chrome-vnc`), no AutoByteus, no pairing, no provider access;
- **with AutoByteus**: the node's own release image, paired with this node as a normal peer, relayed through this
  node (no credential is ever inside it), with a run-memory folder on this computer and the requested agent packages
  imported. An agent delegates to it (`delegate_task` with `node` = the computer's ID).

## TS Source

- `src/computers/`
  - `computer-manager.ts`: `ComputerManager`, the one owner of a computer's lifecycle and the only reader and writer
    of its records: create (checks, the serialized limit check and `starting` write, start, for the node kind pairing
    and package import, readiness, `ready`), run a command, destroy, idle removal, use recording, the run's list,
    the desktop target, the start sweep, the removal by another owner (`remove(id, reason)`), the list of every
    computer and the lifecycle announcements (`onLifecycle`: `ready`, `removed` with its reason);
  - `computer-lifecycle.ts`: the computer summary, the removal reasons and the lifecycle events;
  - `computer-inputs.ts`: resolving the agent packages and shared folders a creation is given;
  - `computer-engine.ts`: `ComputerEngine`, core's view of the engine: whether it runs, one queue for its start, its
    stop and removals that wait for a start in flight, and `release()`, at once, when its provider is about to stop; an
    engine start removes the containers this node left in it;
  - `computer-engine-role.ts`: `ComputerEngineRole`, the `computer-engine` role through the Extension Manager: the
    refusal rule, and the provider's `start` and `stop`;
  - `computer-docker.ts`: the only owner of Docker calls (`docker run`, `exec`, `cp`, `rm -f -v`, `ps` by label), each
    an argument list, to the engine's endpoint while connected (its `docker`, `DOCKER_HOST` and `DOCKER_CONFIG`, no
    other `DOCKER_*` setting of this process); container environment values go by name, never in a command line;
  - `computer-readiness.ts`: waits until Chromium's debugging port answers inside the container
    (`curl 127.0.0.1:9222/json/version` over `docker exec`, every 500 ms, 60 s deadline);
  - `computer-pairing.ts`: the node kind's setup code over `docker exec`, its owner credential (memory only), the
    pairing under node keys (a grant made on the computer's node, then `PeerPairing.pair`, saved marked `computer`),
    and the package import;
  - `computer-images.ts`: which image each kind uses;
  - `computer-records-store.ts`: `<app-data-dir>/computers/computers.json`;
  - `computer-folders.ts`: the folder layout inside a computer, the rule for folders an agent gives it, the folders
    computers can share (`/Users`, `/Volumes`, `/private` on macOS) and the folders the engine's machine shares;
  - `computer-settings.ts`: the node image setting, the release setting and the limits;
  - `computer-refusal.ts`: the `COMPUTER_*` refusals;
  - `computer-process-binding.ts`: the studio's manager for the tools.
- `src/agent-tools/computers/`: the three tools' contract, manifest and native tools; the Agent Tools MCP adapter is
  `src/agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts`.
- `src/desktop-streams/`: the desktop stream shared with the node desktop ([node_desktop.md](./node_desktop.md)):
  one viewer's WebSocket bridged to an RFB server through the View/Control input filter, and one viewer count for
  every desktop stream on the node.
- `src/api/rest/computers.ts` (`GET /rest/computers?runId=`) and `src/api/websocket/computer-desktop.ts`
  (`/ws/computer-desktop`).
- `src/compositions/computer-composition.ts`: composed after remote collaboration. The studio composition starts the
  sweeps (`manager.start()`: the start sweep, then the idle sweep) once the application side listens to the
  announcements (autobyteus-752).
- `src/application-computers/`: an application's computers (autobyteus-752), see
  [Computers for applications](#computers-for-applications).

## Tools

Opt-in per agent through its definition's tool list (`create_computer`, `run_in_computer`, `destroy_computer`), on
every runtime (native tools, Agent Tools MCP for the others). Only the creating run may use or remove a computer.

```jsonc
create_computer {
  "sharedFolders": [{ "path": "/abs/path/data", "name": "articles" }], // optional: read-only at /home/autobyteus/shared/<name>
  "autobyteus":    { "agentPackages": ["/abs/path/package"] }          // optional: a computer with AutoByteus
}
→ { "computerId", "workspaceFolder", "sharedFolders": [{ "name", "pathInComputer" }],
    "node": null | { "peerName", "runMemoryFolder", "agents": [{ "name", "address" }], "teams": [{ "name", "address" }] } }
run_in_computer { "computerId", "argv": ["…"], "timeoutSeconds": 60 }
→ { "exitCode", "timedOut", "stdout", "stderr", "truncated" }
destroy_computer { "computerId" } → { "removed": true, "foldersKept": true }
```

`create_computer` returns only once the computer is ready: Chromium answers inside it, and for the node kind the
node is paired and the packages imported. A command runs in `/home/autobyteus/workspace` (the `workspaceFolder` on
this computer) as `timeout --signal=TERM --kill-after=5 <N> <argv…>`, so the computer itself stops it; the Docker
client keeps a backstop of N + 15 s. `timedOut` is true when the limit stopped it (exit 124 or 137 after N seconds,
or the backstop fired), and then `exitCode` is `null`. Each output is capped at 64 KiB (`truncated`).

A list or object argument (`sharedFolders`, `autobyteus`, `argv`) written as JSON text is accepted as the list or
object it spells, natively and over Agent Tools MCP; other text is refused as before
([Tool Arguments Written As JSON Text](agent_tools.md#tool-arguments-written-as-json-text)).

A refusal is the tool's error `{ "error": { "code", "message" } }`: `COMPUTER_ENGINE_UNAVAILABLE`,
`COMPUTER_PLATFORM_NOT_SUPPORTED` (both from the Computer Engine's refusal rule, below), `COMPUTER_LIMIT_REACHED`, `COMPUTER_IMAGE_UNKNOWN`, `COMPUTER_PACKAGE_INVALID`,
`COMPUTER_SHARED_FOLDER_INVALID`, `COMPUTER_START_FAILED`, `COMPUTER_NOT_FOUND`, `COMPUTER_NOT_YOURS`,
`COMPUTER_NOT_READY`, `COMPUTER_ARGUMENT_INVALID` (a missing, wrong-typed or unknown argument),
`COMPUTER_REMOVED_WHILE_STARTING` (`create_computer` only: the computer was removed while it started because its
application was stopped or removed it, autobyteus-752), `COMPUTER_RUN_ENDED` (`create_computer` only: the run that asked
for the computer ended before its record was written, autobyteus-752). Any other error a
tool raises is reported as `COMPUTER_TOOL_FAILED` with its message (`computerToolError`). A refused or failed creation
leaves nothing behind. A tool result leaves out empty fields.

## Creation

1. Checks: the Computer Engine's refusal rule (below), the image known, and each given folder: absolute, an existing
   directory, links resolved, inside `/Users`, `/Volumes` or `/private` (the folders the engine's machine sees), and
   neither the user's home folder (or a parent of it) nor in or around `~/.ssh`, `~/.claude`, `~/.codex`, `~/.grok`,
   `~/.config`, `~/.aws`, `~/.gnupg`, `~/.docker`, `~/.kube`, `~/.netrc`, `~/Library`, `~/.autobyteus*`, the node's
   data folder or the test vault.
2. At most 4 computers per node, both kinds together (checked and recorded `starting` in one step). The same step
   enqueues the engine's start (not awaited in it); the creation waits for it next. An engine that does not start
   refuses as the role does and the record is removed (`start_failed`).
3. Folders `<app-data-dir>/computers/<computerId>/workspace` (and `…/run-memory` for the node kind), under the computers
   folder's real path.
4. One container (`autobyteus-<computerId>`), labelled `autobyteus.computer=<computerId>` and
   `autobyteus.computer.host=<this node's ID>`, on Docker's default network, 6 GiB and 4 CPUs, with the folders
   mounted (shared folders read-only). Both kinds publish the screen (`127.0.0.1:<free port>` → 5900, this
   computer's loopback only) and set `CHROMIUM_NO_SANDBOX=1`, the base image's switch that starts Chromium without
   its own process sandbox (a container without `SYS_ADMIN` cannot give it one; the container is the boundary). The
   node kind also publishes its server (`127.0.0.1:<free port>` → 8000), binds the run-memory folder at
   `/home/autobyteus/data/memory`, and gets the relay settings (`AUTOBYTEUS_PROVIDER_RELAY_PEER` = this node, and
   the relays and login-token runtimes this node offers now); never a key, token or credential.
5. For the node kind: its setup code over `docker exec`; once its published port answers `GET /rest/health`, the
   code is exchanged once for an owner credential kept in memory for the creation only. Pairing under node keys,
   this node driving both sides (a grant made on the computer's node for this node, then `POST /rest/remote/pair`);
   the computer's node stores this node (`own`, named `host`), this node stores it (`own`, named the `computerId`,
   `computer: true`). Each package folder is copied in (`docker cp`) and imported; the result lists the agents and
   teams the imports added, as this node addresses them over the peer channel.
6. Readiness: Chromium's debugging port answers inside.

The plain image is `autobyteus/chrome-vnc@<baseImages.default>` from the shipped `docker/system-level.json` (the
server package ships it). The node image is `AUTOBYTEUS_COMPUTER_NODE_IMAGE` when set, else
`autobyteus/autobyteus-server:<release>` from `AUTOBYTEUS_RELEASE_VERSION`, which the desktop app gives its embedded
server (DESIGN rule 9); a development build without either refuses `COMPUTER_IMAGE_UNKNOWN` for the node kind.

## Use and idle removal

A computer is removed 30 minutes after its last use. Use is a `run_in_computer` command (recorded before and after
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
that deletes the last record enqueues the engine's stop. The folders stay for their results; only a failed start's new,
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
- Reasons: `destroyed_by_agent`, `idle`, `removed_by_application`, `application_stopped`, `node_restarted`,
  `computer_engine_stopped` (the Computer Engine was turned off, updated or removed; autobyteus-770) (reported to the
  application), `application_removed`, `run_deleted` (the application deleted the run that created it) and
  `start_failed` (never reported).

Accepted limits: a crash after the `ready` write and before the application's journal append gives the application a
`removed` (`node_restarted`) at the next start for a computer it never saw ready (chosen over the opposite, a `ready`
with no `removed`). A node that stops while it removes a ready computer sends no `removed` for it: the record stays
`removing`, and the start sweep announces only records still `ready`. The application reconciles with `list()`. A
computer with AutoByteus removed while it pairs can leave a `computer`-marked peer whose container is gone until the
next start sweep, as before.

## The Computer Engine

Computers run in the extension that provides the role `computer-engine` (contract version 3, [extensions.md](./extensions.md);
the package `computer-engine` in `AutoByteus/autobyteus-extensions`: Lima vz with rootful Docker Engine inside, Apple
silicon Macs). Core never imports it: `ComputerEngineRole` reaches it through `ExtensionManager.enabledProvider` and
`callAction`.

- **Start** with the first computer: `start { hostFolders }`, the shared-folder roots read-only and the node's computers
  folder writable (`engineHostFolders`), answered with `{ dockerCommand, dockerHost, dockerConfig }`, read strictly
  (absolute paths, a `unix://` socket). `ComputerDocker` connects to it; then the containers labelled with this node
  that are left in the engine are removed (logged and skipped when that fails).
- **Stop** after the last computer is removed, and at this node's start: `stop {}`; a stop that fails (the provider
  busy, or its action failed) is logged.
- **The provider is about to stop** (turned off, updated or removed: `ExtensionManager.onStopping`, awaited before its
  server part stops; not the node's stop): `ComputerManager.engineStopping()` releases the engine at once, outside its
  queue (Docker disconnected, not running, a new epoch: a start in flight never connects, and rejects with
  `COMPUTER_ENGINE_UNAVAILABLE`), then removes every `starting` and `ready` computer with `computer_engine_stopped`. Their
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

`GET /rest/computers?runId=<runId>` → `{ computers: [{ computerId, state }] }`: the computers that run created on
this node (not `removing`), oldest first; `400 COMPUTERS_INVALID_REQUEST` unless there is exactly one non-empty
`runId`. `/ws/computer-desktop?computerId=<id>&mode=view|control[&access_token=]` streams a `ready` computer's
screen through the same input filter and stream bridge as the node desktop. Closes: 4400
`COMPUTER_DESKTOP_INVALID_REQUEST` / `COMPUTER_DESKTOP_VIEWER_PROTOCOL`, 4404 `COMPUTER_DESKTOP_UNAVAILABLE` (no such
computer, not ready, or removed), 4429 `COMPUTER_DESKTOP_TOO_MANY_VIEWERS` (one count with the node desktop: 4 on
the node, 2 per phone), 4502 `COMPUTER_DESKTOP_DISCONNECTED` (the computer went away while viewed). Both routes are
the owner's: a paired phone is refused (`NODE_ROUTE_NOT_PERMITTED`); phones come later (FU-739-05). Studio's
Computers tab shows a tile per computer of the viewed run above the node desktop tile, and the `create_computer` card
offers **Open computer** (`autobyteus-web/docs/terminal.md`).

## Computers for applications

Since autobyteus-752 an application uses the computers its agents create (developer docs:
[custom-application-development.md](../../../docs/custom-application-development.md#computers)). In
`src/application-computers/`:

- `application-computer-service.ts`: the interface (`list`, `desktopOf`, `remove`) that the page routes and the backend
  capability use; none of them reads the manager or the run lookup. It extends `ApplicationComputerRemoval`
  (`removeAll`, `removeBindingComputers`), the port that run control, the package catalog and run deletion ask through.
  The port is declared by those askers in `src/application-orchestration/domain/application-computer-removal.ts`, so
  `application-orchestration` never imports this folder (SR-006; guarded by
  `tests/architecture/application-computers-dependency-rules.test.ts`).
- `studio-application-computer-service.ts`: **which application owns a computer** is derived only in `ownerOf`, never
  stored: the computer's `createdByRunId` → the application run lookup → `{ applicationId, bindingId }` (a binding's
  run or a team member's run); a user's own run has none. `list` gives the application's computers (not `removing`,
  oldest first) as `{ computerId, state, kind, agentRunId, bindingId }`; `desktopOf` and `remove` answer unknown and
  another's alike (`COMPUTER_NOT_FOUND`; the stream closes 4404).
- `standalone-application-computer-service.ts`: a standalone host has no computers: `COMPUTERS_NEED_STUDIO`.
- `application-computer-event-relay.ts`: turns the manager's announcements, in order, into the application's
  `COMPUTER_READY` and `COMPUTER_REMOVED` execution events (journaled once the application platform is ready; a
  computer no application owns, or the reasons `application_removed`, `run_deleted` and `start_failed`, give none). `producer` is
  the creating run with the team member's name.

Routes (owner-only, behind the page token): `GET /rest/application-pages/:applicationId/:pageToken/computers` and
`/ws/application-pages/:applicationId/:pageToken/computers/:computerId/desktop?mode=view|control` (the same desktop
stream, input filter, viewer count and closes as `/ws/computer-desktop`; the closes live in
`src/api/websocket/computer-desktop-closes.ts`; Control input counts as use). Standalone: `GET /_autobyteus/computers`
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
computer's folders; the public skill `autobyteus-computers` says so.

## A computer with AutoByteus is a normal peer

This node treats it as any paired peer: an agent under evaluation can start or message agents on this node through
the normal collaboration tools. The `computer` mark only labels it on the Nodes page and lets this node remove it.

## Upgrade from sandboxes

The sealed app-data migration `20261207_sandboxes_to_computers` (`src/app-data-migrations/migrations/sandboxes-to-computers/`)
runs once at the first start after the upgrade: it removes the containers of 581's sandboxes, drops their records and
`sandbox`-marked peers, moves their result folders under `computers/`, and renames the `.env` key
`AUTOBYTEUS_SANDBOX_IMAGE` to `AUTOBYTEUS_COMPUTER_NODE_IMAGE`.
