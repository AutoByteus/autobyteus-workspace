# Design Spec — autobyteus-770 Computers without Docker

## Solution And Approval Basis

- Current solution revision ID: SR-009 (narrow revision of SR-008, core lets go of the engine before its provider stops; requirements baseline SR-004 + DEC-011, DEC-012)
- Approved requirements baseline: `requirements-doc.md` at SR-004 — the founder approved SR-002 ("I trust your technical understanding and recommendation", 2026-12-11) and decided DEC-009 (computers only on the extension) and "work on this ticket, not just the extension" (2026-12-11); SR-004's consequences (UC-003, UC-012, REQ-006, REQ-007, REQ-012, DEC-010) approved by the Solution Designer within that direction and told to the founder the same day.
- Behavior-defining supplements: none.
- User approval of the design: not required by the Task; the founder's rule: an architecture review Pass is the design approval (global memory, 2026-12-08). The data contract is shown to him first (his contract-first rule, DESIGN.md rule 13).
- Design status: `Ready for architecture review` (round 5, SR-009: ARCH-REV-004's AR-009…AR-011 on SR-008; SR-008 is the provider's stop order, from code review CRR-003 FO-1 and FO-2 after API/E2E round 1; see "SR-008 changes" and "SR-009 changes" at the end). Rounds 2 and 3 passed SR-006 and SR-007 for T-1 (macOS). T-2 (Linux) waits for P-2. DEC-011: the install card belongs to the error-card ticket in the 8001 node.
- Canonical investigation notes: `investigation-notes.md` (same folder).
- Authorities read (2026-12-11): `references/design-principles.md` (in full), the worktree's `DESIGN.md` (in full), `references/design-examples.md` (Examples 3, 10–12, Common Bad-Practice Patterns, Case Studies), `references/ticket-scope.md`, `references/project-documents.md`, `references/handoff.md`, `references/finding-the-cause.md`, `templates/design-spec-template.md`, `autobyteus-server-ts/docs/design/data_migration_guideline.md` (in full), `docs/modules/extensions.md`, `docs/modules/computers.md`, `GLOSSARY.md` (computers, engine).
- Project design-principle conflicts: none.

## Current-State Read

- `ComputerManager` (`src/computers/computer-manager.ts`, 538 lines, 418 effective) owns a computer's lifecycle and is the only writer of `computers.json`; every state change is a compare-and-set in its one serialized tail (`serialized`, l.533). It calls Docker only through `ComputerDocker` (`computer-docker.ts`), which runs the `docker` CLI on the host's default Docker (`spawn(this.options.command ?? "docker", …, { env: { ...process.env, … } })`, l.120), so the user's `DOCKER_*` settings and `~/.docker` config apply.
- Gate: `checkComputerPlatform` (`computer-platform.ts:13-31`): not darwin → `COMPUTER_PLATFORM_NOT_SUPPORTED`; `docker info` fails → `COMPUTER_DOCKER_UNAVAILABLE`; OperatingSystem not `/docker desktop/i` → `COMPUTER_PLATFORM_NOT_SUPPORTED`.
- Node stop: `ComputerManager.close()` (l.357) only stops the idle sweep; computers keep running in Docker Desktop until the next start, whose sweep (`sweepAtStart`, l.335) removes every record (container through Docker, peer, record), every container labelled with this node, and every `computer` peer.
- Host reach: containers reach this node as `host.docker.internal` (`computer-pairing.ts:108-131`); screen and node ports are published on `127.0.0.1` (`computer-docker.ts:60-61`); folders are bind mounts of host paths (`computer-manager.ts:375-380`); agent packages are copied in with `docker cp` (no mount).
- Extensions: a role (`provides`) is resolved at every call through `ExtensionManager.enabledProvider(role)` and its actions are read strictly by a core role class (`src/private-network/private-network-role.ts`, the only role today). Off stops the server part (`extension-manager.ts:173-175`), Update and Remove unload it (`unload`, l.498), the node's stop stops each part bounded at 5 s (`stopAll`, l.266). Only `onRemoved` tells anyone (l.73).
- P-1 and P-1b (investigation notes) proved the product's Docker CLI calls, unchanged, against rootless Docker in a Lima vz VM: 19/19 of 739's live computer cases.

## Data Contract

Contract location: this section; on delivery the role's part goes to `autobyteus-server-ts/docs/modules/extensions.md` (contract part 4, a role section) and `computers.md`. Shown to the founder in the message that follows P-3.

The feature exchanges data across three boundaries and stores none of its own in core:

1. the **extension contract** (frozen across versions, DESIGN.md rule 9's second exception): the Computer Engine's `extension.json` and its **role actions** `start` and `stop`, which core calls;
2. the **agent tools' refusal** (`COMPUTER_ENGINE_UNAVAILABLE`) and the **application event** reason (`computer_engine_stopped`), which agents and applications read;
3. a one-time **upgrade cleanup** that reads the released `computers.json` and acts on Docker Desktop.

`computers.json` keeps its shape: one engine, so a record needs no engine field.

### C-1. The extension's description (`extension.json`, contract part 1)

| Field | Value | Meaning | Read by |
| --- | --- | --- | --- |
| `id` | `computer-engine` | folder, state key, route segment | Extension Manager (existing) |
| `name`, `description` | "Computer Engine"; "Runs agents' computers in a small Linux virtual machine on this computer, without Docker Desktop. Downloads about 1 GB when installed, then uses about 4 GB of disk; computers' images grow it, to 100 GB at most, and Remove frees it all. Each kind of computer downloads its image the first time (1.1 GB, or 2.2 GB with AutoByteus). No administrator password." (and its zh-CN translation; CRR-001 F-2) | the card | Extensions page (existing) |
| `version` | `1.0.0` | Update when the catalog's is higher | Extension Manager (existing) |
| `contractVersion` | `3` | new: version 3 = version 2 plus the role `computer-engine` (C-2). An older AutoByteus would install it and keep using Docker Desktop, so it must show "Needs a newer AutoByteus" | `isSupportedContractVersion` |
| `offeredOn` | `every-node` | the desktop's node and a Linux node not in a container | `isOfferedHere` (existing) |
| `platforms` | `["darwin-arm64"]` (T-1); T-2 adds `linux-x64`, `linux-arm64` after P-2 | where its engine builds exist; Intel Macs are not (DEC-008) | availability rule (existing) |
| `provides` | `computer-engine` | new role value: the engine computers run in | `enabledProvider("computer-engine")` (`ComputerEngineRole`, new); availability rule (a node in a container cannot run a VM: reason `container`, derived from the role, no new field) |

Removed from the first draft: a field `needsHost`. The container rule already exists for `needsHostNetwork`; for this role it follows from the role itself (a VM on this computer), so a second field would say one fact twice.

### C-2. The role `computer-engine` (contract part 4: the provider's actions)

Core calls these through `ExtensionManager.callAction(id, action, { json, bytes: null })` (existing route of a role). A `stop` (the action, or the part's lifecycle `stop(ctx)`) never waits behind a `start` in flight (SR-008, FO-2): it cancels it (the start's `limactl` process group is killed and the instance force-stopped), so the `start` rejects and the `stop` answers within the 5 s bound even during the VM's boot. The part's lifecycle `stop(ctx)` never waits behind **any** action in flight (AR-010): it cancels a `start` and joins a `stop` action in flight, turning it into a forced stop, so it finishes within the bound also right after the last computer went (the `stop` action's graceful stop may take longer). Otherwise calls are answered in call order.

**`start`** — the engine is running when it answers; it starts the VM if it is stopped (warm start, P-1: 8 s), and answers at once when it runs.

```json
// input
{ "hostFolders": [
    { "path": "/Users",   "writable": false },
    { "path": "/Volumes", "writable": false },
    { "path": "/private", "writable": false },
    { "path": "/Users/ann/.autobyteus/server-data/computers", "writable": true }
] }
// output
{ "dockerCommand": "/Users/ann/.autobyteus/server-data/extensions/computer-engine/data/bin/docker",
  "dockerHost":    "unix:///Users/ann/.autobyteus/server-data/extensions/computer-engine/data/lima/ce/sock/docker.sock",
  "dockerConfig":  "/Users/ann/.autobyteus/server-data/extensions/computer-engine/data/docker-config" }
```

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `hostFolders[].path` | an absolute folder of this computer that the VM sees at the same path; nothing else of this computer is visible in the VM | `ComputerEngine` (core, from `computer-folders.ts`: the shared-folder roots and the node's computers folder) | the provider (VM mounts) |
| `hostFolders[].writable` | `true` only for the node's computers folder (workspace and run-memory folders); the roots are read-only | `ComputerEngine` | the provider |
| `dockerCommand` | the Docker CLI the provider brought | the provider | `ComputerDocker` (spawn command) |
| `dockerHost` | the engine's Docker socket on this computer | the provider | `ComputerDocker` (`DOCKER_HOST`) |
| `dockerConfig` | a Docker CLI config folder of the provider's own, so the user's `~/.docker` (contexts, credential helpers such as Docker Desktop's) never applies | the provider | `ComputerDocker` (`DOCKER_CONFIG`) |

What the role guarantees (not fields; P-1, P-1b, P-3 prove them): containers reach this computer's loopback as `host.docker.internal`; a port a container publishes on `127.0.0.1` in the VM is reachable on this computer's `127.0.0.1`; files a container writes into a writable host folder belong to this computer's user; `--memory` and `--cpus` are enforced; nothing of the VM runs when it is stopped.

A `start` that cannot start the engine throws with the reason (core: `COMPUTER_START_FAILED`, "The Computer Engine could not start: <reason>").

**`stop`** — input `{}`, output `{}`: stops the VM; every container in it stops with it. A stopped engine answers at once.

**`ctx.shortDir`** (new context field, given only to a part whose `provides` is `computer-engine`, like `ctx.privateNetwork` is given only to the `private-network` role; SR-007) — a second folder of the extension with a short path, for files whose full path has a length limit: Lima's UNIX sockets must stay under 104 bytes on macOS (`UNIX_PATH_MAX`), measured after symbolic links are resolved, and `ctx.dir` (`<app data>/extensions/computer-engine/data`) leaves too little room (an account name of 9 characters already fails, CRR-001 F-1). Path: `<app data>/vm/<the first 6 hex digits of SHA-256 of the extension id>` (per extension, so Remove of one provider never deletes another's). Core neither creates nor fills it; the part creates it when needed. Kept on Update; deleted by core on Remove and by the start sweep of an unfinished Install, with `ctx.dir`. The Computer Engine keeps there Lima's home (`LIMA_HOME`) with its one instance `c` (its disk and sockets); everything else (downloads, Lima and the Docker CLI, `HOME` for `limactl`, the Docker config, the stamp) stays in `ctx.dir`.
- Budget with the default app data folder `/Users/<name>/.autobyteus/server-data` (31 + n bytes): the longest socket `<shortDir>/c/ssh.sock.<16 digits>` is 69 + n bytes, so account names up to **34** characters work; the Docker socket `<shortDir>/c/sock/docker.sock` is shorter. A longer name or a longer custom app data folder is refused at Install, before any download, with the folder and its length named (the package's check, IR-002), and `start` checks the same.
- Rejected: a folder in the user's home outside the app data (`~/.autobyteus/…`): it would put a test node's VM into the user's real AutoByteus folder (TESTING.md) and needs a second rule for custom data folders; shorter folders for every extension (option C): moves every installed extension's storage; a symbolic link: Lima resolves it.

**`status`** (existing contract part 4) — `{ ready, message }` for the card: ready when installed and able to start; message "Stopped: starts when an agent creates a computer" or "Running".

Rejected for the role: core asking the provider to run containers (a container API would freeze dozens of Docker options into the contract and move core's lifecycle rules into an extension); the provider choosing the folders itself (it does not know the node's data folder); an `env` map instead of the three Docker fields (loose: any key, two meanings per map).

### C-3. Agent-visible refusal and application event

| Item | Shape | Written by | Read by |
| --- | --- | --- | --- |
| Tool error `COMPUTER_ENGINE_UNAVAILABLE` (replaces `COMPUTER_DOCKER_UNAVAILABLE`, DEC-010) | `{ "error": { "code": "COMPUTER_ENGINE_UNAVAILABLE", "message": … } }` | `ComputerEngineRole` (the refusal rule below): item `notInstalled`: "Computers need the Computer Engine: install it in Settings → Extensions."; installed and off: "The Computer Engine is turned off: turn it on in Settings → Extensions."; item `installing` (no package yet): "The Computer Engine is being installed: try again when it is ready."; item `failed` (an Install that failed): "The Computer Engine failed: <failureMessage>. Install it again in Settings → Extensions."; no item and the list of extensions not `verified`: "Computers need the Computer Engine, and the list of extensions cannot be read now: try again when this computer is online."; `start` refused with `EXTENSION_BUSY` (an Update or Remove running; the provider is still on, so this is the only route for "updating", AR-006): "The Computer Engine is being updated or removed: try again when it is ready."; `start` refused with `EXTENSION_OFF` / `EXTENSION_NOT_INSTALLED` (turned off or removed after the check): the off / not-installed texts above | agents (skill `autobyteus-computers` refusal table), the error card of FU-770-04, tests |
| Tool error `COMPUTER_PLATFORM_NOT_SUPPORTED` (kept) | `container` (decided locally, no catalog needed): "Computers are not available on this node: it runs in Docker, where the Computer Engine cannot run a virtual machine." · item `notAvailableHere`, `platform`: "Computers are not available on this computer: the Computer Engine has no build for <platform>." · `newerAutoByteus`: "Computers need a newer AutoByteus: this Computer Engine needs it." · no item although the list of extensions is `verified`: "Computers are not available on this node: the list of extensions does not offer the Computer Engine." | `ComputerEngineRole` | agents, skill |
| `ComputerRemovalReason` and `ApplicationComputerRemovalReason` + `computer_engine_stopped` | `COMPUTER_REMOVED` `payload.reason` | `ComputerManager` (the provider was turned off, updated or removed while computers ran) | applications (`autobyteus-application-sdk-contracts/src/application-computers.ts`), `application-computer-event-relay.ts` `REPORTED_REASONS`, GLOSSARY, developer docs |

No core platform gate remains: where the engine is not offered, the extensions' availability rule says why (one owner of availability: `extension-availability.ts`, used by the Extension Manager).

**The refusal rule (`ComputerEngineRole.unavailable()`, AR-001).** In this order; the first that applies answers:

1. `extensions.roleUnavailableHere("computer-engine")` (new, from the availability rule's local part: the role needs this computer and the node runs in a container) → `COMPUTER_PLATFORM_NOT_SUPPORTED` `container`. No catalog needed: a Docker node is refused the same online and offline.
2. `enabledProvider("computer-engine")` names one → no refusal (`start` may still refuse, rows above).
3. The item providing `computer-engine` in `list({ refreshCatalog: false })` (an installed extension is found by its description, a catalog one by its entry); none → `list({ refreshCatalog: true })` once (the catalog's own 10 s bound; only on this path, so a node whose catalog is in memory never waits).
4. Item found → its state as in the table.
5. No item and the list's `catalog` is `verified` → `COMPUTER_PLATFORM_NOT_SUPPORTED` "does not offer". Not `verified` (before the first fetch finished and the fetch failed, unreachable, unverified) → `COMPUTER_ENGINE_UNAVAILABLE` "cannot be read now". Whether this computer has a build is then unknown; the platform list lives only in the signed catalog, so core does not guess it (no second platform list).

### C-4. The one-time cleanup at the update (REQ-012)

Sealed app-data migration `migrations/remove-docker-desktop-computers/` (ID `20261211_remove_docker_desktop_computers` in its class; `prerequisiteMigrationIds = ["20261207_sandboxes_to_computers"]`, the last released migration and the one that writes `computers/<id>/`; appended last in the registry). It reads the released `<app-data-dir>/computers/computers.json` (`{ "computers": [ { "computerId": "cmp_…", … } ] }`, 739/752 shape, frozen copy of the fields it reads: `computerId`) and the node identity (existing frozen reader). Only when the file lists at least one computer does it call Docker Desktop's `docker` (PATH): `ps -a --filter label=autobyteus.computer.host=<nodeId>` then `rm -f -v autobyteus-<id>` for each. It writes no app data: the records and `computer` peers go in the first start sweep, as at every start. Docker not installed → `SUCCEEDED` (no container can exist); not answering in 20 s → `SUCCEEDED_WITH_WARNINGS` naming the recorded containers (`autobyteus-cmp_…`) to remove in Docker Desktop; never retried (REQ-012).

### Contract review, field by field (L5)

- Every field has one writer and a named reader above; none is derivable from another: `dockerHost` and `dockerConfig` are separate folders of the provider; `dockerCommand` is a binary of the provider.
- No engine identity in `computers.json`: one engine, no reader.
- No `running` field in `start`'s answer: core knows it started the engine because it called `start` while its own state said stopped (`ComputerEngine`, one holder).
- No VM size in `start`: the provider sizes the VM from this computer (all CPUs, half its memory, as Docker Desktop's default); core's per-computer limits stay in `--memory`/`--cpus`.
- `hostFolders` is a list because the roots differ per OS (macOS `/Users`, `/Volumes`, `/private` = Docker Desktop's default file sharing; Linux in T-2) and the computers folder is one more entry.

### Data Contract Validation (P-3 plan, against the real dependencies)

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-001 | Install: Lima, the Ubuntu image, Docker's static engine and CLI, each checked against its pin; create the VM; provision Docker from those files with no internet in the VM; stop | catalog entry (C-1) | `ctx.dir` | Yes: 149 s without the download, `status` `{ ready: true, "Stopped: …" }` |
| UC-003 | no provider / off / not available here | extension item | — | Yes (C-3; unit tests in the build) |
| UC-002 | `start` from stopped with C-2's `hostFolders` (the writable computers folder nested inside read-only `/private`; `/Users`, `/Volumes` read-only) | C-2 input | VM mounts | Yes: 7.2 s; the VM's only shares are exactly the four folders, read-only except the computers folder; a second `start` answers in 0.02 s |
| UC-002 | core's Docker calls with only C-2's answer (every other `DOCKER_*` removed; a user `~/.docker/config.json` with `credsStore: desktop` and `currentContext` present): version, pull, run with both labels, `127.0.0.1` port, `--memory 6g --cpus 4`, bind mounts; exec; cp; ps by label | C-2 output | — | Yes: all pass; the pull ignores the user's config |
| UC-002, UC-010 | the role's guarantees: published port reached on the Mac's `127.0.0.1`; `host.docker.internal` reaches a server on the Mac's `127.0.0.1`; a file written by the container's root is owned by the Mac user (uid 501); the shared folder is read-only; cgroup `memory.max` 6442450944, `cpu.max` 400000 100000 | — | — | Yes |
| UC-006 | last computer removed → `stop`: VM and all its processes gone; next `start` (warm 7.2 s) → the container left in the stopped engine is listed `exited` and removed by label | C-2 | — | Yes |
| UC-006 | node stop: the server part's bounded stop | — | — | Yes: 4.05 s (graceful stop cut at 4 s, then forced) |
| UC-007 | Remove deletes `ctx.dir` (3.7 GiB after use): nothing in `~/.lima` or `~/Library/Caches/lima` (SR-007: and `ctx.shortDir`) | — | — | Yes |
| UC-012 | cleanup reads a released `computers.json` | C-4 | — | unit fixture (build) |

- Checks run: **P-3, 2026-12-11 11:02–11:06**, `probes/p3/engine-part.mjs` (a disposable draft of the server part) and `probes/p3/walk.mjs` (core's side), against Lima 2.3.1 vz, Ubuntu 26.04 cloud image release-20261129, Docker 29.10.2 static (all four files matched their upstream SHA-256), on the founder's Mac in scratch folders only (`/private/tmp/ab770p3`), Docker Desktop untouched; evidence `evidence/P-3/walk.json`, `evidence/P-3/walk.log`. 17 of 18 steps passed; the 18th ("a `start` that cannot start says why") did not fail as planned because Lima creates a missing host folder instead of refusing it (finding 2).
- Findings and the changes they caused (no field of C-1…C-4 changed):
  1. **Rootful Docker in the VM**, from Docker's static binaries. The pinned Ubuntu image has no `uidmap` (its manifest), so rootless Docker would need packages from the internet at install. Rootful Docker inside the VM is the boundary Docker Desktop has today (REQ-002: not weaker); P-3 shows ownership, limits, ports and host reach hold.
  2. **Lima creates a missing host folder.** Core passes only folders that exist: it creates the computers folder before `start`; the roots exist on macOS.
  3. **Real paths.** The VM sees `/private/var/…`, not `/var/…` (`/var` and `/tmp` are links on macOS), so core gives the computers folder and its bind mounts as real paths.
  4. **Stop time.** A graceful stop with a running container took 12 s (Docker waits 10 s for a container that ignores SIGTERM). The provider sets Docker's shutdown timeout to 1 s and bounds its stop (graceful, then forced); at runtime core calls `stop` only after the last container was removed.
  5. **Sizes:** download 1.0 GB (Lima 50 MiB, Ubuntu image 885 MiB, Docker engine 68 MiB, CLI 10 MiB); engine disk 3.7 GiB after install; computer images extra, as with Docker Desktop. The card's description says "about 1 GB" (C-1 updated).

## Persisted Data / State Transition Decision

- Stored subjects: `computers.json` (unchanged shape); `peers.json` `computer` rows (unchanged); the extension's `state.json` entry and `<data dir>/extensions/computer-engine/` (existing extension storage); containers in Docker Desktop (external state, not app data).
- Decision: `Not Affected` for `computers.json` and peers (current readers read them as today; the start sweep removes them at every start). The Docker Desktop containers left by the released app need one external action → the sealed migration C-4 (precedent `20261207_sandboxes_to_computers` item 1), which writes no app data.
- Migration checklist (guideline §2): need — only for the external containers; availability — gates nothing, `requiredOnStartup: true`, never blocks startup (bounded 20 s list, 60 s per removal); source — 739/752 `computers.json` shapes (only `computerId` read; an unreadable file → `SUCCEEDED_WITH_WARNINGS`, nothing removed); disposition — containers removed or named; commit/retry — none needed, Docker's own removal; current-only boundary — frozen copies of the label names, the container name rule and the records reader, own Docker caller in its folder; earlier migrations classified `none` (none writes `computers.json` or the computer labels; `20261207_sandboxes_to_computers` writes only `computers/<id>/` folders and removes sandbox labels); cost — one file read, Docker called only with records; evidence — fixture tests with a fake Docker command (not installed, not answering, labelled and unlabelled containers, a Docker node container untouched); reviewed by architecture and code review.

## Use Cases And Production Paths

| UC | Production path (owner chain) | Spine |
| --- | --- | --- |
| UC-001 Install | Extensions page → `ExtensionManager.install` (existing) → the Computer Engine package's `install(ctx)`: download and check the four pinned files, create the VM, put Docker in it offline, stop it | DS-001 |
| UC-002 create on the engine | `create_computer` tool → `ComputerManager.create` → `ComputerEngine.availability` (refusal) → record write, `ComputerEngine.ensureRunning` enqueued in the same step → `ComputerEngineRole.start(hostFolders)` → provider `start` → `ComputerDocker.connect(endpoint)` → old containers of this node removed → today's container start, pairing, readiness | DS-002 |
| UC-003 no engine | `ComputerManager.create` → `ComputerEngine.availability` → `ComputerEngineRole.unavailable()` reads the provider's item → `ComputerRefusal` | DS-002 (refusal branch) |
| UC-004/005 Docker Desktop present | same as UC-002/UC-003: core has no other Docker path (`ComputerDocker` never runs without an endpoint) | DS-002 |
| UC-006 last computer removed; node stop | any removal → `ComputerManager.removeClaimed` → container removed through the engine queue → record deleted; when no record is left, `ComputerEngine.stop` enqueued in the same step → provider `stop`. Node stop: `ExtensionManager.stopAll` (existing) → the part's `stop(ctx)` stops the VM | DS-003 |
| UC-007 Off / Update / Remove | `ExtensionManager` marks it busy/off → `onStopping` listeners, awaited (new) → `ComputerManager.engineStopping` → `ComputerEngine.release` (at once) → every record removed with `computer_engine_stopped` | DS-004 |
| UC-008 not offered | catalog entry → `extension-availability.ts` (new domain rule: platform, contract version, container) → item `notAvailableHere` → `ComputerEngineRole.unavailable()` → `COMPUTER_PLATFORM_NOT_SUPPORTED` | DS-002 (refusal branch) |
| UC-010 folders | `computer-folders.ts`: shared folder must be inside a shared-folder root; computers folder real path; `engineHostFolders` | DS-002 |
| UC-011 Linux | T-2: the same spines; the provider's Linux build; roots for Linux | all |
| UC-012 upgrade | app-data migration runner (existing) → sealed `20261211_remove_docker_desktop_computers` → Docker Desktop's `docker` (PATH) | DS-005 |

## Task Design Health

- Kind: feature on an existing subsystem (computers) plus a new provider role in an existing framework (extensions), plus one removal (the Docker Desktop gate and path).
- The existing design is sound: one lifecycle owner (`ComputerManager`), one Docker owner (`ComputerDocker`), one extension owner (`ExtensionManager`), roles read strictly by a core role class. The change fits these owners; what is missing is an owner for "is the engine running, and what is its address", which today is implicit in "the host's default Docker". The design adds it (`ComputerEngine`) instead of spreading engine state over `ComputerManager` and `ComputerDocker`.
- One duplication is touched and removed: the availability rule (contract version, container, platform) is written twice in `ExtensionManager` (`itemOf` l.315-317, `verifiedEntry` l.390-398); the new role adds a container condition, so the rule moves to one domain function first (refactor before the feature, rule 6 of the skill).

## Spines

**DS-001 Install and Update (existing spine, new package; two framework rules added, AR-002).** Extensions page → `ExtensionManager.install`/`update` → installer (stage, verify package SHA) → `part.install(ctx)` of the staged package → `package/` swapped in → On.
- **The node stops while a part installs (MP-1).** `stageAndPrepare` keeps the staged part it loaded in `installingParts` (new map, cleared in its `finally`); `stopAll` stops those parts too, each bounded at 5 s like the loaded ones. Generic: any extension whose `install` starts a process. The Computer Engine part's `stop(ctx)` stops (forced at the bound) whatever instance its Lima home holds.
- **An Install that never finished (MP-1, REQ-004).** `startEnabled` (after the node listens) first sweeps unfinished installs: a folder `<extensions>/<id>/` with no `state.json` entry and no `package/` (Install writes the entry only after the swap, `runInstall` l.414) → if `package.new/` loads, its `stop(ctx)` (5 s), then the folder and the extension's `shortDir` (SR-007) are deleted. A stale `package.new/` beside an installed `package/` (an Update cut by the node's stop) is deleted after its `stop(ctx)`. When `state.json` cannot be read, the sweep does nothing. So an Install stopped by quitting (stopped at once) or by a crash (stopped at the next start) leaves nothing.
- **The package's own order (MP-1, MP-2)**, in `install(ctx)`: (1) an earlier unfinished run of its own (no stamp `ctx.dir/engine.json`) is cleared: its instance force-stopped and deleted, partial files removed, downloads that match a pin kept; (2) every pin it needs is downloaded and checked into `ctx.dir/downloads/` before anything running is touched; (3) only when the stamp's pins differ from its own: the stamp is deleted, the old instance deleted, the new one created and provisioned offline and stopped, then the stamp `{ pins }` written; (4) downloads of other pins deleted. A network failure in an Update therefore fails in (2) with the old VM untouched.
- **A failed Update after (3) began (MP-2).** The kept old version finds no stamp of its pins: its `status` says `{ ready: false, message: "Not set up: update it again in Settings → Extensions." }` and its `start` throws the same text (core: `COMPUTER_START_FAILED` "The Computer Engine could not start: Not set up: …"). The card shows the existing "Update to <v> failed: …" and Update stays offered. Rare: (3) is local and offline (VM creation, P-3 149 s).

**DS-002 Create on the engine.**
1. `ComputerManager.create` → `this.deps.engine.availability()`: `null` or a `ComputerRefusal` (`COMPUTER_ENGINE_UNAVAILABLE` / `COMPUTER_PLATFORM_NOT_SUPPORTED`). Replaces `checkPlatform`.
2. Inputs resolved as today; shared folders also checked against the shared-folder roots (`COMPUTER_SHARED_FOLDER_INVALID`, "… it is outside the folders computers can share: /Users, /Volumes, /private").
3. Serialized step: run active, limit, record write (as today), then `const engineReady = this.deps.engine.ensureRunning()` enqueued in the same step (not awaited inside it; its failure is caught as a value).
4. Outside the step: `await engineReady` → failure → the existing failed-start cleanup (`start_failed`) and `COMPUTER_ENGINE_UNAVAILABLE` (provider turned off meanwhile) or `COMPUTER_START_FAILED` ("The Computer Engine could not start: <reason>").
5. `startComputer` as today: all Docker calls through the connected `ComputerDocker`.
- `ComputerEngine.ensureRunning()` (its queue): connected → done. Otherwise `role.start(await engineHostFolders(appDataDir))` → `docker.connect(endpoint)` → `docker.listHostComputers(hostNodeId)` → `docker.remove` each (containers left in a stopped engine: an engine start is the only moment no current record has a container yet, since every record's container is started after this step).

**DS-003 Remove and stop.**
1. `removeClaimed`: the container is removed through `engine.whenRunning(() => docker.remove(id))`: queued behind an engine start in flight; when the engine is not running, nothing to remove (a container in a stopped engine is gone with its VM and removed by label at the next engine start).
2. Peer removal as today.
3. Serialized step: record deleted, `removed` announced as today; if no record is left: `void this.deps.engine.stop()` enqueued in the same step.
- `ComputerEngine.stop()` (its queue): `docker.disconnect()`; `role.stop()` (no provider on → nothing to stop; failure logged, never thrown to the remover).
- Order: the manager enqueues `ensureRunning` and `stop` only inside its serialized steps, so the engine queue sees them in the order the records changed: a create after the last removal enqueues its start after that stop.

**DS-004 The provider stops while computers exist (SR-008: core lets go first, then the provider stops).**
1. `ExtensionManager`, in Off (`setEnabled(false)`), and in `unload` for Update, Remove and Install again: the extension is already marked (busy, or `enabled: false` written), so no new action reaches it (`callAction` → `EXTENSION_BUSY` / `EXTENSION_OFF`). Then, **before** its part's `stop`: `stoppingListeners` are called with `{ id, provides }` and awaited (new `onStopping`; each bounded at 5 s; a listener that fails or runs over is logged and the stop goes on). Not at `stopAll` (node stop: computers go at the next start, as today).
2. Composition: `extensions.onStopping(({ provides }) => provides === "computer-engine" ? computers.manager.engineStopping() : undefined)`.
3. `ComputerManager.engineStopping()` (never rejects; logs): `engine.release()` first, which takes effect **at once**, not in the engine queue: `ComputerDocker` disconnected, `running = false`, and the engine's epoch advanced. So from here on every removal skips its container: a `whenRunning` called while the engine is not running and no start of the current epoch is queued resolves at once, **without the engine queue** (AR-009); in particular every call after `release()` until the next `ensureRunning`. It does not wait behind the old epoch's `ensureRunning`, which ends only when the part's `stop` cancels it in step 4. Within the queue, an item enqueued in an older epoch than the current one is skipped (`whenRunning`) or rejected (`ensureRunning`). Rule the walk relies on: **nothing an `onStopping` listener awaits waits on the engine queue**: `release()` is synchronous, the manager's serialized steps only enqueue engine work and never await it, and the listener's removals call `whenRunning` after the release. So the part's `stop` follows the listener without the 5 s bound. For this rule, a start in flight counts as queued (ARCH-REV-005 note 9). An `ensureRunning` of the old epoch that gets its endpoint after the release does not connect: it rejects "The Computer Engine was turned off, updated or removed while it started." (`COMPUTER_ENGINE_UNAVAILABLE`). Then every `starting | ready` record is claimed and removed with `computer_engine_stopped` (container skipped; peer removed; record deleted; `removed` announced for `ready` ones). A create in flight finds its record claimed and ends `COMPUTER_REMOVED_WHILE_STARTING` (its own cleanup's claim returns `null`, existing rule), or, when its record step comes later, its `ensureRunning` is refused by the busy/off provider and its own cleanup removes the record with the container skipped. No removal calls Docker on a socket that is going away, so no `starting` record is left `removing` (FO-1).
4. Only then the part stops: the VM and every container in it go.
5. **Remove and Update need the part stopped (FO-2).** `unload` reports whether the part's `stop` finished within its bound. When it did not (it failed or ran over 5 s), Remove stops there: nothing is deleted, the part stays loaded (so a later attempt stops it again), and Remove fails with `EXTENSION_STOP_FAILED` "<name> could not be stopped, so nothing was removed: try again." Update likewise records "Update to <v> failed: <name> could not be stopped; the installed version stays." Off keeps today's rule (stop failure logged; the state is off). The computers were already removed in step 3 in every case. With the package's cancelling `stop` (C-2), a run over the bound is not expected; this rule keeps files from being deleted under a running VM if it happens. Remove deletes `shortDir` before `<id>/` (ARCH-REV-003 note).

**DS-005 Upgrade cleanup.** Migration runner → `20261211_remove_docker_desktop_computers/migration.ts` → frozen records reader → own Docker caller (PATH `docker`, `DOCKER_*` of the process as Docker Desktop's CLI would use) → `ps -a --filter label=autobyteus.computer.host=<nodeId> --format {{.Names}}` → `rm -f -v` each → result. Writes no app data.

**DS-006 Node start (start sweep, changed).** `ComputerManager.start` → `sweepAtStart`: `await engine.stop()` first (a VM left running by a crash of the previous process: the provider's `stop` answers at once when it is stopped) → every record claimed and removed (`node_restarted`; container skipped, engine stopped) → every `computer` peer removed. The labelled-container pass is removed here: it happens at the next engine start (DS-002).

## Ownership Map

| Owner | Owns | Does not own |
| --- | --- | --- |
| `ComputerManager` (changed) | records, lifecycle, when the engine must run (records exist) and must stop (none left), reasons | how the engine starts; the Docker address |
| `ComputerEngine` (new, `src/computers/computer-engine.ts`) | whether the engine is running for core, its one queue (start, stop, removals waiting on a start), `release()` at once with an epoch so a start in flight does not connect after it, connecting `ComputerDocker`, removing old containers at an engine start, the host folders it passes | records; which extension provides the role |
| `ComputerEngineRole` (new, `src/computers/computer-engine-role.ts`) | finding the provider (`enabledProvider("computer-engine")`), calling `start`/`stop`, reading `start`'s answer strictly (strings; `dockerCommand` absolute; `dockerHost` `unix://` + absolute), the refusal for no/unavailable provider from its extension item | engine state |
| `ComputerDocker` (changed) | every `docker` call; the endpoint (`connect`/`disconnect`); the environment (process env without any `DOCKER_*`, plus `DOCKER_HOST`, `DOCKER_CONFIG`); refusing a call while disconnected ("The Computer Engine is not running.") | when to connect |
| `computer-folders.ts` (changed) | shared-folder roots per OS, `withinSharedRoots`, the computers folder's real path, `engineHostFolders` | — |
| `ExtensionStateStore` (changed) | the extension folders' paths, now also `shortDir(id)` (`<app data>/vm/<6 hex>`) | creating it (the part does) |
| `ExtensionManager` (changed) | deleting `shortDir` on Remove and in the unfinished-install sweep (SR-007); telling listeners, and waiting for them (bounded), before a part stops (`onStopping`); Remove and Update go on only when the part's stop finished; stopping parts that are installing at the node's stop; sweeping unfinished installs at start; `roleUnavailableHere(role)`; the role value `computer-engine`, contract version 3 | what a role means |
| `extension-availability.ts` (new, `src/extensions/domain/`) | the one availability rule: `unavailableReason(entry, host)` → `newerAutoByteus` / `container` / `platform` / `null`, and its local part `roleUnavailableReason(role, host)` → `container` when the role needs this computer (`computer-engine`) and the node runs in a container; `container` for an entry = `needsHostNetwork` or its role's local part | — |
| The Computer Engine package (`autobyteus-extensions/computer-engine/`) | the pinned files, the VM, Docker in it, the stamp `engine.json`, clearing its own unfinished runs, `start`/`stop`/`status`, its own stop at node stop | computers |
| Migration `20261211_remove_docker_desktop_computers` | removing the released app's Docker Desktop computers once | anything after |

## Overlap Check

- Engine state lives only in `ComputerEngine` (`ComputerDocker` holds the endpoint it is given, never decides).
- Provider lookup lives only in `ComputerEngineRole`; the availability rule only in `extension-availability.ts`. Its three copies today all call it: `itemOf` (l.315-317: the reason as is), `verifiedEntry` (l.390-398: each reason → its `EXTENSION_NOT_AVAILABLE` text), `updateOf` (l.348-351: `newerAutoByteus` → `needsNewerAutoByteus`, `platform` or `container` → `none`; the newer-version comparison stays in `updateOf`, it is not availability) (AR-004). The role reads the item that rule produced, and `roleUnavailableHere` for the container case.
- Container removal by label: today in `sweepAtStart`; moves to `ComputerEngine.ensureRunning` (one place).
- The refusal codes: `computer-refusal.ts` stays the one list (code renamed).

## Dependency Rules

- `computers/**` may import `extensions/` types (the role class), never `application-*` nor `agent-execution/**` (`tests/architecture/application-computers-dependency-rules.test.ts`, unchanged).
- `extensions/**` never imports `computers/**`: the stop notice is a generic listener `{ id, provides }`; the composition connects them.
- The migration imports nothing current (frozen layer; `tests/architecture/app-data-migration-boundaries.test.ts`).
- Planned edges (AR-003; `→` = imports; T = type only, V = value):

| From | To | T/V | Spine step |
| --- | --- | --- | --- |
| `computers/computer-manager.ts` | `computers/computer-engine.ts` | T | DS-002 1, 3; DS-003 1, 3; DS-004 3; DS-006 |
| `computers/computer-engine.ts` | `computer-engine-role.ts` (T), `computer-docker.ts` (T), `computer-folders.ts` (T `HostFolder`), `computer-refusal.ts` (T) | T | DS-002 1, `ensureRunning`; DS-003 `stop` |
| `computers/computer-engine-role.ts` | `extensions/services/extension-manager.ts` (T: `Pick<…"enabledProvider"\|"callAction"\|"list"\|"roleUnavailableHere">`), `extensions/domain/extension-error.ts` (V: `instanceof ExtensionError`, its codes), `extensions/domain/extension-item.ts` (T), `extensions/domain/extension-description.ts` (T `ExtensionRole`), `computer-refusal.ts` (V), `computer-folders.ts` (T) | mixed | DS-002 1 (refusal), 3-4 (`start`); DS-003 `stop` |
| `compositions/computer-composition.ts` | `computer-engine.ts` (V), `computer-engine-role.ts` (V), `computer-folders.ts` (V `engineHostFolders`), `extensions/services/extension-manager.ts` (T) | mixed | composition; DS-004 2 |
| `compositions/build-studio-server.ts` | `computer-composition.ts`, `extensions-composition.ts` (existing edges; order changed) | V | composition |
| `extensions/services/extension-manager.ts` | `extensions/domain/extension-availability.ts` | V | DS-001; UC-008 |
| `extensions/domain/extension-availability.ts` | `extension-description.ts`, `extension-item.ts` | T | — |
| `app-data-migrations/migrations/remove-docker-desktop-computers/*` | the migration framework's types and its own files only | — | DS-005 |
| removed | `computer-manager.ts → computer-platform.ts`, `computer-composition.ts → computer-platform.ts` | — | — |

- Forbidden: `computer-manager.ts → computer-engine-role.ts` and `→ extensions/**` (the manager reaches the provider only through `ComputerEngine`); any `computers/** → extensions/**` other than `computer-engine-role.ts` (and the composition's type); `extensions/** → computers/**`; `computer-docker.ts → computer-engine*.ts` (Docker holds the endpoint it is given); the migration → `computers/**` or `extensions/**` (frozen layer). Code review checks the real graph against this table (madge on `src`).
- Composition order (`build-studio-server.ts`): `composeNodeExtensions` (l.338, synchronous, needs only the data dir) moves before `composeComputers` (l.273), which receives `extensions`; the `onStopping` subscription is made in `composeComputers` and released with it.

## Interfaces (new or changed)

```ts
// computer-engine-role.ts
export type ComputerEngineEndpoint = Readonly<{ dockerCommand: string; dockerHost: string; dockerConfig: string }>;
export class ComputerEngineRole {
  constructor(extensions: Pick<ExtensionManager, "enabledProvider" | "callAction" | "list" | "roleUnavailableHere">);
  unavailable(): Promise<ComputerRefusal | null>;            // the refusal rule (C-3); null when a provider is on
  start(hostFolders: readonly HostFolder[]): Promise<ComputerEngineEndpoint>; // ExtensionError OFF/NOT_INSTALLED/BUSY → COMPUTER_ENGINE_UNAVAILABLE; ACTION_FAILED or a bad answer → COMPUTER_START_FAILED
  stop(): Promise<void>;                                      // no provider → returns
}
// computer-engine.ts
export class ComputerEngine {
  constructor(deps: { role; docker: Pick<ComputerDocker, "connect" | "disconnect" | "listHostComputers" | "remove">; hostFolders: () => Promise<readonly HostFolder[]>; hostNodeId: () => Promise<string> });
  availability(): Promise<ComputerRefusal | null>;
  ensureRunning(): Promise<void>;
  whenRunning(operation: () => Promise<void>): Promise<void>; // at once (skipped) when not running and no start of this epoch is queued; queued otherwise; skipped at the head if the epoch changed
  stop(): Promise<void>;
  release(): void;                                          // at once: disconnect, not running, epoch advanced
}
// extension-manager.ts
onStopping(listener: (stopping: Readonly<{ id: string; provides: ExtensionRole | null }>) => Promise<void> | void): () => void; // awaited before the part stops, 5 s each
roleUnavailableHere(role: ExtensionRole): "container" | null; // the availability rule's local part
// extension-availability.ts
export const unavailableReason: (entry: ExtensionCatalogEntry, host: { platform: string; runsInContainer: boolean }) => "newerAutoByteus" | "container" | "platform" | null;
export const roleUnavailableReason: (role: ExtensionRole | null, host: { runsInContainer: boolean }) => "container" | null;
// computer-folders.ts
export type HostFolder = Readonly<{ path: string; writable: boolean }>;
export const SHARED_FOLDER_ROOTS: Readonly<Partial<Record<NodeJS.Platform, readonly string[]>>>; // darwin: /Users, /Volumes, /private; linux: T-2
export const computersFolder: (appDataDir: string) => Promise<string>; // created, real path
export const engineHostFolders: (appDataDir: string) => Promise<readonly HostFolder[]>;
```

`ComputerManager` deps: `checkPlatform` removed; `engine: Pick<ComputerEngine, "availability" | "ensureRunning" | "whenRunning" | "stop" | "release">` added; `docker` loses `remove` and `listHostComputers` (they go through the engine); new public `engineStopping(): Promise<void>` (never rejects). The workspace and run-memory folders are built from `computersFolder(appDataDir)` (real path, finding 3).

## File Mapping (T-1)

Effective lines = non-blank, non-comment (L12). Nothing near 500 after the change.

| File | Change | Effective now → after (est.) |
| --- | --- | --- |
| `src/computers/computer-engine.ts` | new | — → ~80 |
| `src/computers/computer-engine-role.ts` | new | — → ~90 |
| `src/computers/computer-manager.ts` | `checkPlatform` → `engine.availability`; `ensureRunning` in the record step; removal through `whenRunning`; `stop` when none left; `sweepAtStart`; `engineStopping`; computers folder real path | 418 → ~440 |
| `src/computers/computer-docker.ts` | endpoint, env, refuse while disconnected; `info()` removed | 114 → ~120 |
| `src/computers/computer-folders.ts` | roots, `withinSharedRoots`, `computersFolder`, `engineHostFolders` | 43 → ~70 |
| `src/computers/computer-inputs.ts` | shared folder inside a root | 32 → ~35 |
| `src/computers/computer-refusal.ts` | `COMPUTER_DOCKER_UNAVAILABLE` → `COMPUTER_ENGINE_UNAVAILABLE` | 12 → 12 |
| `src/computers/computer-lifecycle.ts` | reason `computer_engine_stopped` | 14 → 14 |
| `src/computers/computer-platform.ts` | **deleted** | 20 → 0 |
| `src/compositions/computer-composition.ts` | engine, role, `onStopping` subscription; no platform check | 47 → ~55 |
| `src/compositions/build-studio-server.ts` | `composeNodeExtensions` moved before `composeComputers`; `extensions` passed | 379 → ~380 |
| `src/extensions/storage/extension-state-store.ts` | `shortDir(id)`; constructed with the app data folder as well (SR-007) | +4 |
| `src/extensions/server-parts/server-part-host.ts` | `load(…, shortDir)`; `ctx.shortDir` for `provides === "computer-engine"` (SR-007) | +3 |
| `src/extensions/services/extension-manager.ts` | `onStopping`, awaited before the stop in `setEnabled(false)` and `unload`; `unload` reports whether the part stopped, Remove/Update stop there when it did not (`EXTENSION_STOP_FAILED`); `installingParts` stopped by `stopAll`; unfinished-install sweep in `startEnabled`; `roleUnavailableHere`; availability through the domain rule in `itemOf`, `verifiedEntry`, `updateOf` | 428 → ~455 |
| `src/extensions/domain/extension-availability.ts` | new: the one availability rule and its local part | — → ~25 |
| `src/extensions/domain/extension-description.ts` | versions `[1, 2, 3]`; role `computer-engine`; `provides: "computer-engine"` only with `contractVersion >= 3` | 86 → ~90 |
| `src/application-computers/application-computer-event-relay.ts` | `computer_engine_stopped` in `REPORTED_REASONS` | 48 → 48 |
| `autobyteus-application-sdk-contracts/src/application-computers.ts` | reason added to `ApplicationComputerRemovalReason` | +1 |
| `src/app-data-migrations/migrations/remove-docker-desktop-computers/` (`remove-docker-desktop-computers-migration.ts` with ID `20261211_remove_docker_desktop_computers` and prerequisite `20261207_sandboxes_to_computers`, frozen records reader, own Docker caller, predecessors classification) + registry entry appended last | new | — → ~110 |
| `autobyteus-web/types/extensions.ts` | role union adds `'computer-engine'` | +1 |
| `autobyteus-web/localization/messages/{en,zh-CN}/extensions.ts`, `ExtensionCard.vue` | `notAvailableContainer` generic: "This node runs in Docker; {{name}} works for AutoByteus running directly on a computer." | ±2 |
| Tests (server): `computer-manager.test.ts` (platform cases → engine cases; new: engine start once for two creates, stop after the last removal, create after last removal restarts, `engineStopping` with a `starting` record whose container start fails after the release (FO-1), a start in flight whose endpoint comes after the release, start sweep), new `computer-engine.test.ts`, `computer-engine-role.test.ts`, `extension-availability.test.ts`, `extension-manager` cases (`onStopping` called before the stop, awaited and bounded; Remove/Update stop on a failed stop and keep the part loaded; `stopAll` stops an installing part; the start sweep deletes an unfinished install's folder after its staged part's stop, keeps an installed one, does nothing when `state.json` is unreadable; `updateOf` through the rule), `extension-availability.test.ts` (incl. `roleUnavailableReason`), `computer-engine-role.test.ts` (each refusal row, catalog in memory / fetched / not verified), migration fixture tests; `run-binding-deletion-computers.integration.test.ts` (fake engine instead of the Docker Desktop check) | changed/new | — |
| Live tests (`plain-computer-live`, `computer-desktop-live`, `computer-live`, `application-computers-live`, `sandboxes-migration-live`): header text and setup — they install the Computer Engine package into the test node from a test-signed catalog (the existing extension test setup) instead of requiring Docker Desktop | changed | API/E2E owns |
| Docs: `docs/modules/computers.md` (l.33, 77, 89 and the engine section), `docs/modules/extensions.md` (contract v3, role `computer-engine` section with C-2), custom-application-development docs (new reason), `GLOSSARY.md` (Computer Engine; reason), `applications/computer-desk/README.md:18` | changed | Delivery syncs; the implementation writes the contract sections |
| `autobyteus-extensions` repo: `computer-engine/` (`extension.json` C-1, `server/index.mjs` from P-3's draft made production grade, licence notices), `scripts/lib/extension-package.mjs` (`provides: computer-engine` only with `contractVersion >= 3`), `tests/computer-engine.test.mjs` (scripted `limactl`/`docker`: install with a bad SHA leaves nothing; an install after an unfinished one clears it first; a download failure in an Update leaves the old VM and stamp; a failure after the old VM was deleted leaves `status` not ready "Not set up" and `start` throwing it; start/stop in call order; stop bounded; start that fails says why; update with changed pins recreates the VM, with the same pins keeps it), catalog entry (signed at release only) | new | second repository |
| `autobyteus-skills` repo: `autobyteus-computers/SKILL.md` refusal table: `COMPUTER_ENGINE_UNAVAILABLE` row, no Docker Desktop | changed | second repository (PR #15 precedent) |

The production package (beyond P-3's draft): Docker's shutdown timeout 1 s in the VM's `daemon.json` (finding 4); one queue for `start`/`stop`/lifecycle `stop` in call order; `stop(ctx)` graceful 3 s then forced, inside the 5 s bound; `install` checks every pin, leaves nothing on failure (VM deleted, partial files removed); an Update whose pins changed deletes the VM and recreates it (images re-pulled at the next computer); `status` from `limactl list --json`; developer setting `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS` (a folder of already verified files, for tests) read only from the server part's environment and still SHA-checked.

## Removal / Decommission Plan

| Removed | Replaced by | Callers updated |
| --- | --- | --- |
| `computer-platform.ts` (`checkComputerPlatform`, `ComputerPlatformCheck`) | `ComputerEngine.availability` | `computer-manager.ts`, `computer-composition.ts`, unit test l.70, 172-174 |
| `ComputerDocker.info()` | — (only `computer-platform.ts` used it) | — |
| `COMPUTER_DOCKER_UNAVAILABLE` | `COMPUTER_ENGINE_UNAVAILABLE` (DEC-010) | refusal list, skill table, docs, tests |
| Host default Docker (`docker` on PATH with the user's `DOCKER_*`) | the engine's endpoint only | `ComputerDocker` |
| Labelled-container pass in `sweepAtStart` | `ComputerEngine.ensureRunning` | unit test l.409-416 |
| Duplicate availability checks in `ExtensionManager` | `extension-availability.ts` | `itemOf`, `verifiedEntry` |

No compatibility path: Docker Desktop is never used for computers again (DEC-009); the only Docker Desktop call left is the sealed migration, once.

## Backward-Compatibility Log

- Released records and peers: removed at the first start, as at every start (no shape change).
- Released Docker Desktop containers: migration C-4.
- Agents: the code rename is a breaking text for agents; the skill is updated in the same release (DEC-010). Applications: a new reason value; the SDK union `ApplicationComputerRemovalReason` (`application-computers.ts:21-26`) widens. The only shipped reader, `applications/computer-desk`, keeps the reason as a string and shows it (`src/backend/index.ts:50`, `src/frontend/app.ts:145`), so it needs no change; the developer docs say the list may grow.
- Older AutoByteus with the new catalog: `contractVersion: 3` → "Needs a newer AutoByteus" (existing rule). Release order (founder's word): app first or together; the catalog entry may be published before, since old apps show it as not available.

## Change Sequence

- **T-1 (macOS)**, in order: (1) `extension-availability.ts` refactor with its tests, behavior unchanged; (2) contract v3 and the role value, `onStopping`; (3) `computer-folders.ts` roots and real path; (4) `ComputerEngineRole`, `ComputerEngine`, `ComputerDocker` endpoint; (5) `ComputerManager` changes, removal of the platform gate; (6) composition move and subscription; (7) reason in SDK and relay; (8) migration; (9) web text; (10) the extension package in `autobyteus-extensions` with its tests; (11) skill PR; (12) contract docs.
- **T-2 (Linux)** after P-2 on the machine the PM arranges: Linux roots in `SHARED_FOLDER_ROOTS`; the package's Linux builds (QEMU bundled or required, `/dev/kvm` check named on the card), `platforms` widened. A narrow design revision before it.

## Risks

- R-A: Lima's behavior on a crash of the node process (VM still running): DS-006 stops it at the next start; the provider's `stop` handles a stale instance (unit test with scripted `limactl`; P-3 showed `stop --force`).
- R-B: First computer after install: image pull inside the VM (1.1/2.2 GB) within today's create timeout? Same as Docker Desktop's first pull; API/E2E measures; no change planned.
- R-C: Disk: the VM disk grows to 100 GiB at most (sparse); "Remove" frees it. Shown in the card text.
- R-D: Machine load in tests: one VM at a time; the live suites run serially (TESTING.md machine-load rule).
- R-E: The 8001 node's error-card ticket may want different data; DEC-011 keeps the code as the only key, so a later change is theirs.
- R-F (U-5): a shared folder on an external drive under `/Volumes` (another file system) is not yet shown visible in the VM. API/E2E shares one such folder once; if it is not visible, the design comes back (the root check would admit a folder the computer cannot see).
- Implementation notes from ARCH-REV-004 (6–8): (6) `ensureRunning` captures the engine epoch when it is enqueued and checks it before `role.start` (released while queued → rejects without calling the provider) and after (→ does not connect); (7) C-2's cancel covers the `limactl` process group, the wait for Docker in the VM and the forced stop; (8) after a failed stop the part stays loaded, and an Update that stopped there does not start it again.
- Implementation notes from ARCH-REV-001: `engineStopping` is awaited by the listener call (bounded there); it logs and never rejects (like `sweepAtStart`); `ensureRunning`'s leftover-container pass catches and logs (a failed listing does not fail the create); an engine `stop` that fails (`EXTENSION_BUSY`, `ACTION_FAILED`) is logged and leaves the VM to the next stop or the part's lifecycle stop.

## Design Walk (L11: every state of a new caller)

| Situation | What happens |
| --- | --- |
| Two creates at once, engine stopped | both records written in order; the first enqueues `ensureRunning` (starts), the second's `ensureRunning` finds it connected; one VM start |
| Create while the last computer is being removed | removal's step enqueues `stop`; the create's later step enqueues `ensureRunning`: stop, then start (8 s); correct, rare |
| Removal of a `starting` record while its engine start is in flight (idle can't; application removal can) | `whenRunning` waits only for the engine start; the container is created later by `startComputer`, outside both queues, so a `docker rm` that ran first can leave that container (the 752 race, unchanged, AR-005). The start ends `COMPUTER_REMOVED_WHILE_STARTING` (existing). The leftover goes when the engine stops (no record left) or at the next engine start's label pass |
| Engine start fails | `start_failed` cleanup: container skipped, record deleted, no record left → `stop` (stops a half-started VM) |
| Provider turned Off during the engine's `start` (VM booting) | `enabled: false` written → `onStopping` → `engineStopping`: `release()` (epoch n → n+1); the `starting` record claimed; its `removeClaimed` → `whenRunning` resolves at once (not running, the queued start is epoch n) → peer, record deleted, `computer_engine_stopped` → the listener returns at once (no 5 s wait) → the part's `stop` cancels the boot (C-2) → the `start` action rejects → the epoch-n `ensureRunning` rejects → its create's cleanup claim returns `null` → `COMPUTER_REMOVED_WHILE_STARTING`. Another create whose record step comes after: its `ensureRunning` (epoch n+1) is refused (`EXTENSION_OFF`), its cleanup's `whenRunning` resolves at once → record removed, `COMPUTER_ENGINE_UNAVAILABLE` |
| Provider turned Off while a computer's container starts (FO-1, CEL-11) | `onStopping` → `release()` at once → the `starting` record is claimed by `engineStopping` and removed (container skipped) → the part stops, the VM goes → the computer's `docker run` or a later step fails → its cleanup's claim returns `null` → `COMPUTER_REMOVED_WHILE_STARTING`; no record left `removing`; the limit counts nothing |
| Remove during the engine's VM boot (FO-2, CEL-10) | busy → `onStopping` → `release()`, computers removed with `whenRunning` at once (as the row above), the listener returns at once → the part's `stop` cancels the boot within 5 s (C-2) → `shortDir`, then `<id>/`, then the `state.json` entry deleted; no `limactl` or hostagent left |
| Remove or Update clicked while a `stop` action runs (the last computer just went, idle or destroy) (AR-010) | busy → `onStopping` (no records) → the lifecycle `stop` joins the action's stop and forces it → finishes within 5 s → Remove/Update go on; no spurious `EXTENSION_STOP_FAILED` |
| Remove whose part's stop runs over 5 s anyway | `EXTENSION_STOP_FAILED`, nothing deleted, the part stays loaded; the extension stays installed and off/on as it was; a later Remove tries again |
| Provider Update with computers running | busy → `onStopping` → computers removed → `unload` stops the VM → the new version's `install` runs; next create starts it again |
| Remove with computers | as Update, then `ctx.dir` and `ctx.shortDir` deleted |
| Account name of 35+ characters, or a long custom app data folder | Install refused before any download: "The Computer Engine cannot be installed in <folder>: its path is <n> bytes, and macOS allows sockets of 103 at most." (the package's check); `start` the same |
| Two installed `computer-engine` providers (one off), the off one removed | each has its own `shortDir` (hash of its id): the other's VM is untouched |
| Off with no computers | `engineStopping` finds no records; `release()` disconnects; nothing announced |
| Node stop with computers | `stopAll` stops the VM (no `onStopping`); records stay; next start: DS-006 removes them `node_restarted` |
| Node crash with VM running | next start: `engine.stop()` stops it; records removed |
| Two engine providers | `EXTENSION_ROLE_TAKEN` (existing one-per-role rule) |
| User's own Docker env (`DOCKER_HOST`, contexts) | removed from `ComputerDocker`'s env; `DOCKER_CONFIG` the provider's (P-3) |
| Shared folder outside the roots (`/opt/x`) | `COMPUTER_SHARED_FOLDER_INVALID` naming the roots |
| Mac (Apple silicon), not installed, catalog in memory | rule 3 finds the `notInstalled` item → `COMPUTER_ENGINE_UNAVAILABLE` "install it" |
| Mac, not installed, offline since start | rule 3: no item → fetch (≤ 10 s) fails → rule 5 → `COMPUTER_ENGINE_UNAVAILABLE` "cannot be read now" |
| Docker node, online or offline | rule 1 → `COMPUTER_PLATFORM_NOT_SUPPORTED` `container`, no catalog read |
| Linux, Windows or an Intel Mac in T-1, online | rule 3: catalog item `notAvailableHere` `platform` → `COMPUTER_PLATFORM_NOT_SUPPORTED` naming the platform |
| Linux, Windows or an Intel Mac, offline | rule 5 → `COMPUTER_ENGINE_UNAVAILABLE` "cannot be read now" (no platform guess; FU-770-04's card offers nothing without an item) |
| Quit during Install (VM running for provisioning) | `stopAll` stops the installing part → its `stop(ctx)` stops the VM; next start: the sweep deletes the folder (no entry, no `package/`) |
| Crash during Install | next start: the sweep loads `package.new/`, its `stop(ctx)` stops the left VM, folder deleted |
| Update fails while downloading | step (2): old VM and stamp untouched; card "Update to <v> failed"; computers work on the old version |
| Update fails after the old VM was deleted | old version: `status` not ready "Not set up: update it again"; `create_computer` → `COMPUTER_START_FAILED` with that text; Update again repairs |
| Quit during an Update's install | `stopAll` stops the installing (new) part; next start: stale `package.new/` stopped and deleted; old version as the row above if its VM was deleted, else unchanged |
| `computers.json` with records, Docker Desktop off at upgrade | migration `SUCCEEDED_WITH_WARNINGS` naming containers; the start sweep removes records and peers |

## Change Scope

- In: the files above (T-1); the two second repositories (`AutoByteus/autobyteus-extensions`, `AutoByteus/autobyteus-skills`), each with its own branch and PR at delivery.
- Project rule files not changed: `DESIGN.md`, `TESTING.md`, `RELEASE.md` (L7). TESTING.md's computers rule (l.493-501) names Docker Desktop: the wording that describes the setup is API/E2E's to propose; it changes only with the founder's yes. A design case, if any, goes to `docs/design-cases.md`.
- Not in: the install card (DEC-011, FU-770-04), the loopback limit (FU-770-01), Windows, paired-node computers.
- No release, no catalog signing, no image or npm publication without the founder's word.

## Task Size And Architectural Risk

- Size: **Large** (two repositories plus the skill; ~20 files in core; a new extension package; a migration).
- Architectural risk: **High** (new provider role in a frozen contract; lifecycle ordering between two queues; removal of the only existing engine path; a data migration acting on external state).
- Route: independent architecture review.

## SR-006 changes (ARCH-REV-001)

| Finding | Change |
| --- | --- |
| AR-001 | C-3: the refusal rule (local container decision; one catalog fetch when no item; `verified` vs not); five walk rows |
| AR-002 | DS-001: `installingParts` stopped by `stopAll`; the start sweep of unfinished installs; the package's install order and stamp; the old version's "Not set up" after a failed Update; five walk rows; tests |
| AR-003 | Dependency Rules: planned edges table with T/V and spine steps; forbidden edges |
| AR-004 | `updateOf` routed through `extension-availability.ts` (Overlap Check, file mapping) |
| AR-005 | walk row corrected (the 752 race, unchanged) |
| AR-006 | C-3: "updating" comes only from `start`'s `EXTENSION_BUSY`; its text named |
| AR-007 | migration folder `remove-docker-desktop-computers/`, ID in the class, prerequisite `20261207_sandboxes_to_computers` |
| AR-008 | investigation notes and requirements: rootful Docker in the VM |
| Residual U-5 | R-F, for API/E2E |

## SR-007 changes (implementation Design Impact, CRR-001 F-1)

| Item | Change |
| --- | --- |
| Lima's 104-byte socket limit inside `ctx.dir` | `ctx.shortDir` for the `computer-engine` role: `<app data>/vm/<6 hex of SHA-256(id)>`; Lima's home there, instance `c`; deleted on Remove and by the unfinished-install sweep; kept on Update. Account names up to 34 characters with the default data folder; longer ones refused at Install, named |
| Owners | `ExtensionStateStore.shortDir(id)`; `ServerPartHost` gives it by role; `ExtensionManager` deletes it |
| Contract docs | `docs/modules/extensions.md`: the role section names `ctx.shortDir` (contract version 3, not yet released, so the field is part of v3) |
| C-1 | the card's disk text (CRR-001 F-2) |
| No data migration | the folder is new; contract version 3 is unreleased |

## SR-008 changes (code review CRR-003 FO-1, FO-2, after API/E2E round 1)

| Item | Change |
| --- | --- |
| Root | core treated the provider's stop as done when it stopped waiting, and acted on Docker and the folders while the part's own start still ran |
| FO-1 (Design Impact) | the stop notice comes **before** the part stops (`onStopping`, awaited, 5 s each) instead of after (`onStopped`); `ComputerEngine.release()` at once (disconnect, not running, epoch) replaces the queued `forget()`; `engineStopping` claims and removes every record before the VM goes, so no removal calls Docker on a dead socket and no `starting` record stays `removing` |
| FO-2 (Unclear → decided) | Off, Update and Remove during an agent's computer start, and during the VM's boot, are supported (AC-007; the user can click them at any time). The package's `stop` cancels a start in flight instead of waiting behind it. Remove and Update go on only when the part's stop finished; otherwise `EXTENSION_STOP_FAILED` and nothing deleted or replaced |
| Tests | CEL-11 rerun; the CEL-10 probe becomes a durable case (API/E2E); unit cases in `computer-manager.test.ts`, `computer-engine.test.ts`, `extension-manager` (listener before stop, awaited and bounded; Remove/Update stop there on a stop failure), the package's tests (stop during start cancels it within the bound) |
| No requirement changed | AC-007's "Remove leaves no extension file" and the Off/Update/Remove rows now hold during a start |

## SR-009 changes (ARCH-REV-004)

| Finding | Change |
| --- | --- |
| AR-009 | `whenRunning` resolves at once, outside the engine queue, when the engine is not running and no start of the current epoch is queued (every call after `release()`); queued items of an older epoch are skipped or rejected. The rule "nothing an `onStopping` listener awaits waits on the engine queue" is stated in DS-004 step 3; the two rows re-walked |
| AR-010 | C-2: the lifecycle `stop(ctx)` never waits behind any action: it cancels a `start` and joins and forces a `stop` action; walk row added |
| AR-011 | Interfaces: `engineStopping(): Promise<void>`; Tests row: `onStopping` cases |
| Notes 6–8 | carried into the implementation notes (Risks) |
