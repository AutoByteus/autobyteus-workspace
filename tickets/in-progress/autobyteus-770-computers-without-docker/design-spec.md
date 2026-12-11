# Design Spec — autobyteus-770 Computers without Docker

## Solution And Approval Basis

- Current solution revision ID: SR-005 (design; requirements baseline SR-004)
- Approved requirements baseline: `requirements-doc.md` at SR-004 — the founder approved SR-002 ("I trust your technical understanding and recommendation", 2026-12-11) and decided DEC-009 (computers only on the extension) and "work on this ticket, not just the extension" (2026-12-11); SR-004's consequences (UC-003, UC-012, REQ-006, REQ-007, REQ-012, DEC-010) approved by the Solution Designer within that direction and told to the founder the same day.
- Behavior-defining supplements: none.
- User approval of the design: not required by the Task; the founder's rule: an architecture review Pass is the design approval (global memory, 2026-12-08). The data contract is shown to him first (his contract-first rule, DESIGN.md rule 13).
- Design status: `Draft` — the data contract is written; its prototype P-3 runs next; the layers above follow it.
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
| `name`, `description` | "Computer Engine"; "Runs agents' computers in a small Linux virtual machine on this computer, without Docker Desktop. Downloads about 1 GB when installed; each kind of computer downloads its image the first time (1.1 GB, or 2.2 GB with AutoByteus). No administrator password." | the card | Extensions page (existing) |
| `version` | `1.0.0` | Update when the catalog's is higher | Extension Manager (existing) |
| `contractVersion` | `3` | new: version 3 = version 2 plus the role `computer-engine` (C-2). An older AutoByteus would install it and keep using Docker Desktop, so it must show "Needs a newer AutoByteus" | `isSupportedContractVersion` |
| `offeredOn` | `every-node` | the desktop's node and a Linux node not in a container | `isOfferedHere` (existing) |
| `platforms` | `["darwin-arm64"]` (T-1); T-2 adds `linux-x64`, `linux-arm64` after P-2 | where its engine builds exist; Intel Macs are not (DEC-008) | availability rule (existing) |
| `provides` | `computer-engine` | new role value: the engine computers run in | `enabledProvider("computer-engine")` (`ComputerEngineRole`, new); availability rule (a node in a container cannot run a VM: reason `container`, derived from the role, no new field) |

Removed from the first draft: a field `needsHost`. The container rule already exists for `needsHostNetwork`; for this role it follows from the role itself (a VM on this computer), so a second field would say one fact twice.

### C-2. The role `computer-engine` (contract part 4: the provider's actions)

Core calls these through `ExtensionManager.callAction(id, action, { json, bytes: null })` (existing route of a role). The provider answers in call order: a `stop` during a `start` stops what that `start` started.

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

**`status`** (existing contract part 4) — `{ ready, message }` for the card: ready when installed and able to start; message "Stopped: starts when an agent creates a computer" or "Running".

Rejected for the role: core asking the provider to run containers (a container API would freeze dozens of Docker options into the contract and move core's lifecycle rules into an extension); the provider choosing the folders itself (it does not know the node's data folder); an `env` map instead of the three Docker fields (loose: any key, two meanings per map).

### C-3. Agent-visible refusal and application event

| Item | Shape | Written by | Read by |
| --- | --- | --- | --- |
| Tool error `COMPUTER_ENGINE_UNAVAILABLE` (replaces `COMPUTER_DOCKER_UNAVAILABLE`, DEC-010) | `{ "error": { "code": "COMPUTER_ENGINE_UNAVAILABLE", "message": … } }` | `ComputerEngineRole` from the provider's extension item: not installed / no item: "Computers need the Computer Engine: install it in Settings → Extensions."; off: "The Computer Engine is turned off: turn it on in Settings → Extensions."; installing or updating: "…try again when it is ready."; failed: "The Computer Engine failed: <reason>." | agents (skill `autobyteus-computers` refusal table), tests |
| Tool error `COMPUTER_PLATFORM_NOT_SUPPORTED` (kept) | message from the item's `notAvailableReason`: `platform` "Computers are not available on this computer: the Computer Engine has no build for <platform>." · `container` "…this node runs in Docker." · `newerAutoByteus` "…the Computer Engine needs a newer AutoByteus." | `ComputerEngineRole` | agents, skill |
| `ComputerRemovalReason` and `ApplicationComputerRemovalReason` + `computer_engine_stopped` | `COMPUTER_REMOVED` `payload.reason` | `ComputerManager` (the provider was turned off, updated or removed while computers ran) | applications (`autobyteus-application-sdk-contracts/src/application-computers.ts`), `application-computer-event-relay.ts` `REPORTED_REASONS`, GLOSSARY, developer docs |

No core platform gate remains: where the engine is not offered, the extension item says why (one owner of availability: the Extension Manager).

### C-4. The one-time cleanup at the update (REQ-012)

Sealed app-data migration `20261211_remove_docker_desktop_computers`. It reads the released `<app-data-dir>/computers/computers.json` (`{ "computers": [ { "computerId": "cmp_…", … } ] }`, 739/752 shape, frozen copy of the fields it reads: `computerId`) and the node identity (existing frozen reader). Only when the file lists at least one computer does it call Docker Desktop's `docker` (PATH): `ps -a --filter label=autobyteus.computer.host=<nodeId>` then `rm -f -v autobyteus-<id>` for each. It writes no app data: the records and `computer` peers go in the first start sweep, as at every start. Docker not installed → `SUCCEEDED` (no container can exist); not answering in 20 s → `SUCCEEDED_WITH_WARNINGS` naming the recorded containers (`autobyteus-cmp_…`) to remove in Docker Desktop; never retried (REQ-012).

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
| UC-007 | Remove deletes `ctx.dir` (3.7 GiB after use): nothing in `~/.lima` or `~/Library/Caches/lima` | — | — | Yes |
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
