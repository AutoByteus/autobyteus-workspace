# Implementation Handoff — autobyteus-770 T-1 (macOS, Apple silicon)

All paths are relative to the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-computers-without-docker` unless they are absolute. `S/` means `autobyteus-server-ts/`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High → independent architecture review. ARCH-REV-002 **Pass** (SR-006, 10/10, no open findings). The architecture reviewer sent "Please implement T-1". Under the founder's rule, that Pass counts as design approval. Round 3: ARCH-REV-003 **Pass** for SR-007 (`ctx.shortDir`, from my Design Impact on CRR-001 F-1), 10/10, "go ahead with SR-007 and IR-002's code review round". Round 5: ARCH-REV-005 **Pass** for SR-008 and SR-009 (the provider's stop order, from code review CRR-003 FO-1/FO-2), "The design is approved for implementation", with implementation notes 6–10.
- Requirements doc: `tickets/in-progress/autobyteus-770-computers-without-docker/requirements-doc.md`
- Investigation notes: `tickets/in-progress/autobyteus-770-computers-without-docker/investigation-notes.md`
- Solution revision record: `tickets/in-progress/autobyteus-770-computers-without-docker/solution-revision-record.md` (SR-009)
- Design spec: `tickets/in-progress/autobyteus-770-computers-without-docker/design-spec.md`
- Supplemental task artifacts: `probes/` (P-1, P-1b, P-3), `evidence/` (the designer's probe evidence), `follow-ups.md`
- Design review report: `tickets/in-progress/autobyteus-770-computers-without-docker/design-review-report.md`
- Architecture review revision record: `tickets/in-progress/autobyteus-770-computers-without-docker/architecture-review-revision-record.md` (ARCH-REV-005)
- Triggering report: code review CRR-003 (failure-origin review after API/E2E round 1: FO-1, FO-2), `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-api-e2e/tickets/in-progress/autobyteus-770-computers-without-docker/code-review-report.md` (branch `codex/autobyteus-770-api-e2e` @ a28a44cfe5; not on this branch). Earlier: `code-review-report.md` here (CRR-001 Fail, CRR-002 Pass with F-4).

## Current Implementation Summary

T-1 is built in three repositories. All commits are local; nothing is pushed, released, signed or published.

| Repository | Worktree | Branch | Commits |
| --- | --- | --- | --- |
| this superrepo | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-computers-without-docker` | `codex/autobyteus-770-computers-without-docker` | a43d212707 core, 9b5fe9dfb2 migration, 9000867e74 web, 464c44e0d7 docs, 9f646363f6 registry-tail tests, 8ac3b063f8 and ceed7e2364 size splits; IR-002: c8481d8492 `ctx.shortDir` (SR-007), a1a4c76355 documents; IR-003: 5c8e5f0a48 the stop order (SR-008, SR-009); the documents and evidence follow in the next commit, named in the handoff message |
| `AutoByteus/autobyteus-extensions` | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-extensions` | `codex/autobyteus-770-computer-engine` (from origin/main 627cf13) | b6a52ca the Computer Engine extension 1.0.0; 3c198f0 README release order; 2950057 CRR-001: the card's disk figure, too-long paths refused before download; c41988b SR-007: the machine in `ctx.shortDir`; ac4ed3d SR-008/SR-009: a stop cancels a start, the part's stop waits behind no action |
| `AutoByteus/autobyteus-skills` | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-skills` | `codex/autobyteus-770-computer-engine` (from origin/main a3599a3) | 6145f6a `autobyteus-computers/SKILL.md` refusal table and removal sentence |

**Base:** the branch is based on `origin/personal` @ 526161cb80. `origin/personal` has since moved to 1177e7fe60. It is **not merged** in this round.

What was built, in the design's change order (design-spec "Change sequence", T-1 steps 1–12):

1. `S/src/extensions/domain/extension-availability.ts` (new): the one availability rule (contract version, container, platform). `ExtensionManager.itemOf`, `verifiedEntry` and `updateOf` (AR-004) use it. Behaviour is unchanged except one `updateOf` answer, noted under Legacy / Compatibility. `extension-availability.test.ts` covers the rule.
2. Contract version 3 and role `computer-engine` (`extension-description.ts`):
   - `ExtensionManager` gains `onStopping` listeners (SR-008, IR-003; `services/extension-stopping-listeners.ts`): told on Off, Update, Remove and Install again (not by `stopAll`), after the extension is marked busy or off and before its part's stop, each awaited at most 5 s. Plus `roleUnavailableHere`.
   - `unload` reports whether the part's stop finished within its 5 s; the part stays loaded when it did not. Remove then deletes nothing and refuses `EXTENSION_STOP_FAILED`; Update keeps the installed version and does not start it again (DS-004 step 5).
   - `installingParts` holds staged parts, and `stopAll` stops them too.
   - The start sweep `sweepUnfinishedInstalls` (`services/extension-install-sweep.ts`, called first by `startEnabled`) runs each extension under its `busy` reservation and skips a busy one. It only looks at folders whose name passes `isExtensionId`, and does nothing when `state.json` is unreadable.
   - The Install/Update refusal texts are `notAvailableText` in `extension-availability.ts`.
   - SR-007 (IR-002): `ExtensionStateStore.shortDir(id)` = `<app data>/vm/<first 6 hex of SHA-256(id)>`; `ServerPartHost.load(…, shortDir)` gives it as `ctx.shortDir` only when the part provides `computer-engine`. The manager passes it to every load, keeps it on Update, and deletes it before `<id>/` on Remove and in the sweep of an unfinished Install. The sweep now loads a staged part with its own description, so a `computer-engine` part's stop reaches its machine.
3. `computer-folders.ts` has the shared-folder roots `/Users`, `/Volumes` and `/private`, the computers folder's real path, and `engineHostFolders`. `computer-inputs.ts` refuses a shared folder outside the roots.
4. New classes:
   - `ComputerEngineRole` (`computer-engine-role.ts`) reads the provider strictly. `unavailable()` holds the C-3 refusal rule.
   - `ComputerEngine` (`computer-engine.ts`) owns the engine's queue, with `availability`, `ensureRunning`, `whenRunning` and `stop`, and `release()` (SR-008/SR-009, IR-003): at once, outside the queue, it disconnects, marks the engine not running and advances its epoch. A start captures its epoch and does not connect in a later one; `whenRunning` skips at once when no start of the current epoch is pending.
   - `ComputerDocker` gets `connect(endpoint)`/`disconnect()`. Every inherited `DOCKER_*` is removed and `DOCKER_HOST`/`DOCKER_CONFIG` are set only from the endpoint.
5. `ComputerManager`:
   - The refusal comes through `engine.availability`. `create` enqueues `ensureRunning` in the same step.
   - The step that removes the last record enqueues `engine.stop`.
   - `engineStopping` → `engine.release()` → every `starting | ready` record is removed with `computer_engine_stopped`, containers skipped, before the part stops. It logs and goes on; it never rejects.
   - `computer-platform.ts` is deleted, with the Docker Desktop gate it held.
6. `computer-composition.ts` builds `ComputerEngine` from the extension manager and subscribes `engineStopping` to `onStopping` (returning its promise, so the stop awaits it). `build-studio-server.ts` composes the extensions first.
7. The reason `computer_engine_stopped` is added in the SDK contract (`application-computers.ts`) and the relay.
8. The sealed migration `20261211_remove_docker_desktop_computers` (`S/src/app-data-migrations/migrations/remove-docker-desktop-computers/`) is registered last.
9. Web:
   - `ExtensionRole` gains `'computer-engine'`.
   - The container-reason text is generic, with `{{name}}`, in en and zh-CN.
   - `ExtensionCard.vue` passes the name.
10. In the extensions repo:
    - The `computer-engine/` package: `extension.json`, `server/index.mjs` and `ui/index.html` with the licence notices.
    - `scripts/lib/extension-package.mjs` accepts `provides: "computer-engine"` from contract 3.
    - `tests/computer-engine.test.mjs` (16 tests at IR-003).
    - IR-003: every program in its own process group; the `stop` action cancels a `start`; the lifecycle `stop(ctx)` cancels every action, joins and forces a `stop` action, and stops the machine by force.
    - README.
11. The skills repo: the refusal table in `autobyteus-computers/SKILL.md`.
12. Contract docs:
    - `S/docs/modules/computers.md` and `S/docs/modules/extensions.md`.
    - `GLOSSARY.md`.
    - `docs/custom-application-development.md` and `applications/computer-desk/README.md`.

- Implementation cycle: `Rework` (IR-003, the approved design revision SR-008/SR-009 after CRR-003)
- Implementation revision record: `tickets/in-progress/autobyteus-770-computers-without-docker/implementation-revision-record.md`
- Current implementation revision ID: `IR-003` (baseline IR-001; IR-002 CRR-001 fixes and SR-007)
- Related solution revision IDs: SR-006, SR-007, SR-008, SR-009
- Related architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003, ARCH-REV-004, ARCH-REV-005
- Related code-review revision IDs: CRR-001, CRR-002 (Pass; F-4 resolved here by rewriting the Known Risk it named), CRR-003
- Related API/E2E revision IDs: API-REV-001 (round 1: CEL-10, CEL-11)
- Related delivery revision IDs: N/A
- Triggering finding IDs: CRR-003 FO-1 (done), FO-2 (done, as SR-008 decided it); ARCH-REV-005 notes 6–10 (done); CRR-002 F-4 (done)

## Routing Classification (Mandatory)

- Task size: **Large**
- Architecture risk: **High**
- Design classification section / evidence reference: design-spec.md "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the scope is the designed one, in three repositories: 24 core source files changed, added or deleted (server and SDK contracts), a new extension package and a migration. The risks remain:
  - a new provider role in the frozen contract;
  - two queues;
  - the removal of the only engine path;
  - a migration acting on external state.
- Selected route: `Code Review` (IR-003: SR-008, SR-009)
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` open. The Design Impact raised in IR-002 (CRR-001 F-1) was resolved by SR-007 and is implemented; CRR-003's FO-1/FO-2 were resolved by SR-008/SR-009 and are implemented in IR-003. The deviations are listed under Legacy / Compatibility → Deviations. None changes which class owns what.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Install brings everything, with pins and offline provisioning | extensions repo `computer-engine/server/index.mjs` `install(ctx)`. Order: (1) clear an earlier unfinished install with no stamp; (2) download and SHA-256-check all four pinned files into `downloads/`, removing `.part` files on failure; (3) only when the stamp's pins differ: delete the VM, `limactl create` (vz), provision Docker offline from the files, stop, write `engine.json`; (4) delete downloads of other pins. Core: `ExtensionManager.install` (unchanged) and `installingParts`; the start sweep (DS-001, MP-1) | Unit: extensions `computer-engine.test.mjs` 12/12 with a scripted limactl and docker; core `extension-manager.test.ts` sweep cases. The real VM install was **not run** (it needs the founder's yes on his Mac). IMP-11: the pins match upstream checksums. IR-002: the card states the disk (F-2), and a `ctx.dir` whose socket paths pass macOS's limit is refused before any download (F-1, part; IMP-14). SR-007 (c8481d8492, c41988b): the machine is in core's `ctx.shortDir` (`<app data>/vm/<6 hex>`), so account names up to 34 characters work with the default data folder; longer ones are refused at Install, before any download (IMP-15, IMP-17) |
| UC-002 | Create starts the engine and uses only its endpoint | `ComputerManager.create` → `ComputerEngine.availability` → record write and `ensureRunning` in the same step → `ComputerEngineRole.start(engineHostFolders)` → provider `start` → `ComputerDocker.connect(endpoint)` → this node's old containers are removed → today's start. Files: `S/src/computers/computer-engine.ts`, `computer-engine-role.ts`, `computer-docker.ts`, `computer-manager.ts` | Unit: computer-engine, engine-role, docker-endpoint, manager "start and stop" describe. Live: not run (API/E2E) |
| UC-003 | No engine → `COMPUTER_ENGINE_UNAVAILABLE` | `ComputerEngineRole.unavailable()` (C-3: local container decision; one catalog fetch when there is no item; `verified` vs not) → `ComputerRefusal` | Unit: computer-engine-role.test.ts (the C-3 rows), manager refusal test |
| UC-004 / UC-005 | Docker Desktop present: never used | `ComputerDocker` runs only after `connect(endpoint)`. Every `DOCKER_*` is stripped from the inherited environment. `computer-platform.ts` (the Docker Desktop path) is deleted | Unit: computer-docker-endpoint.test.ts ("refuses every call until connected, and again after disconnect"; "runs the endpoint's client with its host and config, and no other DOCKER_* setting of this process") |
| UC-006 | Last computer removed → engine stop; node stop | `ComputerManager.removeClaimed` → the step that deletes the last record enqueues `engine.stop` (a failed stop is logged). Node stop is `ExtensionManager.stopAll` → the part's bounded `stop(ctx)`: with nothing in flight graceful 3 s, then forced 1.4 s; it waits behind no action (IR-003: it cancels a `start`, joins and forces a `stop` action, then stops by force within 4.4 s) | Unit: manager "start and stop" cases; extensions tests (bounded stop; the lifecycle stop during a start; joining a `stop` action). Live: not run |
| UC-007 | Off / Update / Remove removes the computers, before the VM goes (DS-004, SR-008) | `ExtensionManager` marks it busy or writes off (`callAction` refuses from here) → `onStopping` listeners, awaited, 5 s each (`extension-stopping-listeners.ts`) → `computer-composition.ts` → `ComputerManager.engineStopping` → `ComputerEngine.release()` at once (disconnect, not running, epoch + 1) → every `starting \| ready` record claimed and removed with `computer_engine_stopped`, `whenRunning` skipping its container at once → the listener returns → the part's `stop` (it cancels the engine's `start` if one runs: its `limactl` group killed, forced stop) → Update/Remove go on only when that stop finished; otherwise `EXTENSION_STOP_FAILED` / "Update to <v> failed: <name> could not be stopped", nothing deleted, the part loaded. A create in flight ends `COMPUTER_REMOVED_WHILE_STARTING`; its old-epoch `ensureRunning` never connects | Unit: extension-manager (listeners before the stop, awaited; Remove/Update on a failed stop); stopping-listeners (bounded 5 s, a failing one logged); computer-engine (release during a start, older-epoch items, released while host folders resolve, note 9's start in flight); computer-manager (FO-1: a `starting` record whose container start fails after the release; an endpoint that arrives after the release, and a create after it refused); package (a stop during a start cancels it, the wait for Docker ended, the lifecycle stop joins a `stop` action). Live: API/E2E reruns CEL-11 and makes CEL-10 durable |
| UC-008 | Not offered here → platform refusal; card shows it | `extension-availability.ts` → `notAvailableHere` → `roleUnavailableHere` → `COMPUTER_PLATFORM_NOT_SUPPORTED`. Web: a generic container text | Unit: extension-availability.test.ts; engine-role; web ExtensionCard.spec (Computer Engine case) |
| UC-009 | Applications' computers as today | No change on the path. The relay gains the new reason | Relay unit test |
| UC-010 | Folders: roots, real path | `computer-folders.ts` roots plus `engineHostFolders`. `computer-inputs.ts` refuses others with the exact message | Unit: manager `/usr` refusal; folders through the engine tests. R-F (`/Volumes` seen inside the VM) is left to API/E2E |
| UC-011 | Linux | T-2, not in this round | — |
| UC-012 | Upgrade removes the Docker Desktop containers once | sealed migration `20261211_remove_docker_desktop_computers`: one item, `containers`. It reads the frozen records file and node identity, lists by label (20 s), removes recorded ∪ labelled containers (60 s each), and calls Docker only when a record exists. Not installed → SUCCEEDED. Not answering, or an unreadable file → SUCCEEDED_WITH_WARNINGS naming the containers. It writes no app data | 8 fixture tests with a fake docker script (IMP-02, IMP-03). The records and peers are removed by the start sweep (unchanged) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Core, extensions:
  - `S/src/extensions/domain/extension-availability.ts` (new) and `extension-description.ts`
  - `S/src/extensions/services/extension-manager.ts`, `extension-install-sweep.ts` (new) and `extension-stopping-listeners.ts` (new, IR-003)
  - `S/src/extensions/domain/extension-error.ts` (`EXTENSION_STOP_FAILED`, IR-003) and `S/src/api/rest/extensions.ts` (its status)
  - `S/src/extensions/storage/extension-state-store.ts` (with `shortDir(id)`, SR-007) and `installed-extension.ts` (new)
  - `S/src/extensions/server-parts/server-part-host.ts` (`ctx.shortDir` by role, SR-007); `S/src/compositions/extensions-composition.ts`
- Core, computers:
  - `S/src/computers/computer-engine.ts` (new), `computer-engine-role.ts` (new), `computer-calls.ts` (new, the moved call types)
  - `computer-docker.ts`, `computer-manager.ts`
  - `computer-folders.ts`, `computer-inputs.ts`, `computer-lifecycle.ts`, `computer-refusal.ts`
  - `computer-platform.ts` (deleted)
- Wiring and contract: `S/src/compositions/computer-composition.ts`, `build-studio-server.ts`; `S/src/application-computers/.../application-computer-event-relay.ts`; `autobyteus-application-sdk-contracts/src/application-computers.ts`
- Migration: `S/src/app-data-migrations/migrations/remove-docker-desktop-computers/` (three files) and `app-data-migration-registry.ts`. `released-migration-order.json` is **not** edited, because releases write it.
- Web: `autobyteus-web/types/extensions.ts`, `components/settings/extensions/ExtensionCard.vue`, `localization/messages/{en,zh-CN}/extensions.ts`
- Extension package: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-extensions/computer-engine/{extension.json,server/index.mjs,ui/index.html}`, `scripts/lib/extension-package.mjs`, `tests/computer-engine.test.mjs`
- Skill: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-skills/autobyteus-computers/SKILL.md`

## Important Assumptions

- The provider's `start` answers within core's role timeout when warm. The P-1 probe measured 7.2 s cold and 0.02 s warm.
- Docker Desktop's CLI is on `PATH` as `docker` for the migration. When it is not there, the migration counts it as not installed: SUCCEEDED, nothing to remove.
- The macOS shared-folder roots `/Users`, `/Volumes` and `/private` cover the folders users share. Folders under `/opt` and `/usr` are refused with the exact message.

## Known Risks

- **Unix socket path length (CRR-001 F-1; fixed by SR-007, IR-002).** macOS limits a socket path to 104 bytes, counting its NUL. Lima 2.3.1 checks two paths against that limit, both measured after resolving symlinks:
  - `instance.Create` refuses an instance when `<instance dir>/ssh.sock.1234567890123456` reaches 104 bytes;
  - `limayaml` validation refuses a `hostSocket` that reaches 104 bytes.

  The instance check is the tighter one. With the default data folder, `ctx.dir` is `/Users/<name>/.autobyteus/server-data/extensions/computer-engine/data`, which is 63 + n bytes for an n-character short name. With the current layout (`vm/ce`), the instance check reaches 95 + n bytes, so Install fails for **n ≥ 9** (not 18, as CRR-001 and my IR-001 text said). Even the shortest layout inside `ctx.dir` (LIMA_HOME = `ctx.dir`, instance `c`) fails for n ≥ 13.

  SR-007 moved the machine out of `ctx.dir`. Core gives this role `ctx.shortDir` = `<app data>/vm/<first 6 hex of SHA-256(id)>`. The package keeps Lima's home there, with instance `c`, and everything else in `ctx.dir`. The longest socket is then 69 + n bytes, so account names up to **34** characters work with the default data folder; in general, the app data folder's real path may be at most 65 bytes.

  Install and start check the short folder's real path first. A path that is too long is refused before anything is downloaded or created, with `TEXT.pathTooLong`, naming the folder and the length. Remaining risk: an account name over 34 characters, or a custom app data folder longer than 65 bytes, gets that refusal instead of a working engine.
- **A stop during the engine's start (IR-003, SR-008/SR-009; replaces the IR-002 bullet that CRR-002 F-4 corrected).** No stop waits behind a `start` any more. The `stop` action and the part's `stop(ctx)` cancel it: the `limactl start` process group is killed with SIGKILL (every program now runs detached, as its own group), the wait for Docker ends at once, and the machine is stopped by force. The lifecycle `stop(ctx)` also joins a `stop` action in flight. Measured with the scripted `limactl` only (IMP-21: the scripted `sleep` is gone after the cancel). What stays open for a real VM:
  - Lima's host agent: if `limactl start` has already launched it in its own session, the group kill does not reach it; the forced stop (`limactl stop --force c`) does, through Lima's pid files. If the host agent is between launch and writing its pid file, a forced stop could miss it. API/E2E's durable CEL-10 case (Remove during the boot, then a process listing for `limactl`/hostagent) is the check.
  - After a cancel, the forced stop runs even when `limactl list` says Stopped (a killed start may have left the host agent). This relies on `limactl stop --force` succeeding on a stopped instance, as `deleteVm` and `clearUnfinished` already did; a failure there would be reported as "The virtual machine did not stop", and Remove/Update would then stop with `EXTENSION_STOP_FAILED`.
  - The bound: after a cancel, `limactl list` (at most 0.4 s) and the forced stop (at most 4.4 s) fit inside core's 5 s; with nothing in flight it stays 0.4 + 3 + 1.4 = 4.8 s.
- **A part's stop that fails or runs over 5 s (DS-004 step 5).** Remove refuses `EXTENSION_STOP_FAILED` and deletes nothing; Update keeps the installed version and does not start it again; in both, the part stays loaded and stays on as it was, so the next Remove, Update or Off stops it again. The computers were already removed before the stop. Off keeps today's rule: its stop has no bound (`setEnabled(false)` → `part.stop()`), a failure is logged, and the extension is off. Install again (`runInstall`, an extension whose files failed) ignores `unload`'s answer, as before: the design's step 5 names Remove and Update only.
- **The engine's own stop after a release.** `engineStopping`'s last removal enqueues `engine.stop()` as every last removal does. It waits in core's engine queue behind the old epoch's start, which the part's stop then cancels, and runs afterwards: its `role.stop()` finds the provider busy (Update, Remove) or off, which is logged (`EXTENSION_BUSY`) or a no-op. Harmless, and nothing awaits it.
- **Double stop at startup.** The start sweep's stop and the engine's stop can both run. Both are harmless (`limactl stop` on a stopped instance), and they are recorded in the manager test (`engineCalls` = `["stop","stop"]`).
- **R-F (U-5).** A shared folder on `/Volumes` is not yet shown visible inside the VM. Left to API/E2E.
- **Live tests gated on Docker Desktop need rework (API/E2E-owned):**
  - `computer-live`, `computer-desktop-live`, `application-computers-live`, `sandboxes-migration-live` still assume the host's Docker.
  - `plain-computer-live` now runs only with `COMPUTER_LIVE_E2E_DOCKER_HOST` (and optionally `COMPUTER_LIVE_E2E_DOCKER_COMMAND`) pointing at a test engine.
  - PLC-04 is rewritten: the leftover container is removed at the next create.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: feature on the computers subsystem, plus a new provider role, plus the removal of the Docker Desktop path.
- Reviewed root-cause classification: a missing owner for "is the engine running, and its address" → `ComputerEngine`. Duplicated availability rule → one domain function.
- Reviewed refactor decision: `Refactor Needed Now` (extension availability, done first as step 1, behaviour unchanged).
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `extension-availability.test.ts` and the unchanged `extension-manager.test.ts` cases pass (IMP-02, IMP-05).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. `COMPUTER_DOCKER_UNAVAILABLE` is replaced, not aliased. `computer-platform.ts` and its Docker Desktop gate are deleted.
- Legacy old-behavior retained in scope: `No`. Core never calls the host's Docker. The only Docker Desktop call left is the sealed migration, which the design requires.
- Dead code in the touched files and modules removed: `Yes`. The FU-752-03 note in computers.md was removed because the design resolves it.
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`. `ComputerEngineEndpoint` has three fields, all required.
- Canonical shared design guidance reapplied: `Yes`
- Deviations from the design decided during implementation:
  1. **`ComputerEngineEndpoint` is declared in `computer-docker.ts`.** The role imports it type-only. This adds an unplanned edge, `computer-engine-role → computer-docker (T)`. Why: Docker is the consumer that defines what it needs, and the design forbids `computer-docker → engine*`, so the type cannot live in the role. The edge is type-only and the forbidden direction is absent (IMP-12).
  2. **`extension-availability → extension-description` is a value import (`isSupportedContractVersion`), not T as planned.** Why: the rule needs the contract-version check, and `extension-description` owns it. Moving or duplicating it would split the version authority. Same direction as planned; no cycle.
  3. **The manager's `docker` Pick keeps `remove`.** The design said the manager's docker "loses remove". The manager calls it only inside `engine.whenRunning(...)`, so removal never runs without a running engine. Why: removal is the manager's lifecycle step, and an engine-side `remove` wrapper would only forward.
  4. **Four splits that the design's file mapping does not list**, made to keep two files within the 500-line guardrail (see the size bullet below). Each moves code to the owner it belongs to, with no re-export and no behaviour change:
     - the start sweep (new in this ticket) → `S/src/extensions/services/extension-install-sweep.ts`, called by `startEnabled` with the manager's reservation;
     - reading `package/extension.json` → `S/src/extensions/storage/installed-extension.ts`;
     - the Install/Update refusal text → `notAvailableText` in `extension-availability.ts`, beside the rule whose reasons it words;
     - the tools' call shapes (`ComputerCaller`, `CreateComputerInput`, `CreatedComputer`, `ComputerCommandResult`, `RunComputer`, `CollaboratorAddress`) → `S/src/computers/computer-calls.ts`. Only the manager and its unit test import them.

     New edges: manager → sweep (V), manager → installed-extension (V); sweep → description, error, server-part-host (V) and log, state-store (T); installed-extension → description, error (V); computer-manager → computer-calls (T); computer-calls → computer-inputs (T). None is forbidden, and none closes a cycle (IMP-12).
  5. **IR-003: the `onStopping` listeners live in `S/src/extensions/services/extension-stopping-listeners.ts` (new, 33 lines)**, which the file mapping does not list: `extension-manager.ts` had 495 lines, and the bounded, awaited listener loop would have taken it over 500. The manager holds one instance and words the stopping extension. New edges: manager → stopping-listeners (V); stopping-listeners → description (T), error (V). The listener bound is its own constant, `STOPPING_LISTENER_TIMEOUT_MS` = 5 000, not the part-stop constant: the same 5 s, a different wait.
  6. **IR-003: `computer-engine → computer-refusal` is now a value import** (planned T): the engine itself rejects an older epoch's start with `ComputerRefusal("COMPUTER_ENGINE_UNAVAILABLE", …)`, the refusal DS-004 step 3 names. Same direction, same module folder; no cycle (IMP-22).
  7. **IR-003: two details the design does not fix.** `EXTENSION_STOP_FAILED` answers HTTP 500 on the REST route (`STATUS_OF`; like `ACTION_FAILED`, the node failed to do it). The Update text on the card is "Update to <v> failed: <name> could not be stopped"; the design quotes "…; the installed version stays." as well, which the existing Update failure path writes only to the extension's log ("update to <v> failed: …; the installed version stays"), as for every other Update failure.
- Not a deviation, but observable: **`updateOf` now uses the one availability rule**, as AR-004 designed (`unavailableReason`). Its order puts `newerAutoByteus` before `container` and `platform`, so an update with both a newer contract and no build for this platform now answers `needsNewerAutoByteus` where it used to answer `none` (base l.348-351). Likewise, on a node in a container, an update of an extension that needs the host network or the computer itself now answers `none`; the base offered `available`. The item and the update answer now agree.
- Changed source files within the size guardrails: `Yes`. IMP-13 counts every non-blank line, comments included, because that is the strictest reading of "effective non-empty lines":
  - `extension-manager.ts`: base 471, briefly 541 in this change, 495 at IR-002, now 497 (IR-003, with deviation 5).
  - `computer-manager.ts`: base 499, briefly 521, now 494.
  - the package's `computer-engine/server/index.mjs`: 491 (IR-003; comments counted).

  Both were brought back under 500 with the splits in deviation 4. Every other changed source file is far below 500. The changed-line deltas are all under 220; the largest is `extension-manager.ts`.
- Notes: none.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` for `computers.json` and peers. For the external Docker Desktop containers, the sealed migration C-4 (writes no app data).
- Design-spec decision reference: design-spec.md "Persisted Data / State Transition Decision".
- Implementation follows the approved decision without an unapproved migration or a version-specific runtime fallback: `Yes`. Old-shape knowledge (records file, node identity file, labels, container name, `cmp_` id shape) is frozen in `frozen/released-computer-data.ts`. The migration imports `app-data-migrations/frozen/released-node-identity-file.ts`, as the review allowed. No current service reads an old shape.
- Migration implementation and focused checks: 8 cases with a fake `docker` script in `S/tests/app-data-migrations/remove-docker-desktop-computers/remove-docker-desktop-computers-migration.test.ts`:
  - registered last, after its prerequisite; startup only; holds nothing back;
  - no computers file, or none listed → SUCCEEDED, Docker never called;
  - a plain and a node-kind record → their containers and one labelled with this node are removed, with no app data written;
  - Docker not installed → SUCCEEDED;
  - Docker not answering or refusing → SUCCEEDED_WITH_WARNINGS naming the containers, never retried;
  - a removal that does not answer → names the containers not yet removed;
  - an unreadable file → warning, Docker never called, the file left as it is;
  - no readable node identity → the recorded containers only, no listing.

  The six registry-tail tests in other migration folders now expect the new last entry (IMP-03).
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- macOS 26 (Darwin 25.5.0) arm64, Node v22.23.1, pnpm workspace install. The install leaves untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/`; they are not committed.
- The founder's VM was using about 500% CPU during the runs, and the load average was 13–17. Runs were one at a time. IR-003: the load average was 40–120 (the founder's VM, Docker Desktop's window, Spotlight's `mds_stores` and `fseventsd`); no other test run was active, and the runs were one at a time.
- madge is not installed, and installing tools needs the founder's yes. The import-edge check (IMP-12) is a regex over `import`/`export … from` lines, marking type-only imports. Code review plans to run madge.
- TESTING.md discrepancy: none found.

## Checks Run

Evidence folder: `tickets/in-progress/autobyteus-770-computers-without-docker/evidence/implementation/`. Every text file starts with its command, commit, environment and date. Environment for all rows: macOS 26 (Darwin 25.5.0) arm64, Node v22.23.1. HEAD of the code is 5c8e5f0a48 (extensions ac4ed3d).

IR-002 reran only what its changes reach, as the team's reusing-test-results rule allows:
- SR-007 changed the extension store, the server-part host, the manager, the sweep and the composition. IMP-15 covers them (typecheck, plus the unit tests of extensions, private network, extension routes, computers and architecture), and IMP-16 reruns the whole integration suite.
- The package changes are covered by IMP-14 and IMP-17.
- IMP-02 (unit suite), IMP-03 and IMP-06…IMP-09 exercise code that IR-002 did not change, so they stand.

IR-003 (SR-008/SR-009) reran what its changes reach:
- core: the extension manager and its new listeners file, the extension error codes and REST status, the computer engine and manager, the computers composition. IMP-18 typechecks everything; IMP-19 runs the unit tests of extensions, private network, extension routes, computers, application computers and architecture, plus the run-binding integration file whose fake engine changed; IMP-20 reruns the whole integration suite, since every server is built through the changed composition.
- the package: IMP-21. Import edges and sizes: IMP-22, IMP-23.
- Unchanged and standing: IMP-03 and IMP-06…IMP-11 (migration, web, contract dist, pins). IMP-02's other unit files do not reach the changed code (the manager, engine and extension manager are reached only through the folders IMP-19 runs). The web is unchanged (`EXTENSION_STOP_FAILED` reaches it as a GraphQL error with its message, which `extensionsStore` shows as a toast, as for every lifecycle code).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | ceed7e2364 | as above | all server source and tests | all | Pass | `IMP-01-server-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)` |
| IMP-02 | `pnpm test:unit` in `autobyteus-server-ts` (tests/unit, app-data-migrations, architecture, agent-work-journal) | 464c44e0d7 | as above | whole server unit layer | UC-001…UC-010, UC-012 | Pass, except six registry-tail tests that pin the registry's last entries: fixed in 9f646363f6 and rerun in IMP-03. Code changed after this run: the two size splits, rerun in IMP-05 | `IMP-02-server-unit-suite.log`, `IMP-02-server-unit-suite-excerpt.txt` | `Tests  6 failed \| 10299 passed \| 9 skipped (10314)`; the excerpt lists the six |
| IMP-03 | vitest on the six registry-tail folders plus `remove-docker-desktop-computers` and `sandboxes-to-computers` | 9f646363f6 | as above | migration registry and the new migration | UC-012, AC-011 (fixture) | Pass | `IMP-03-migration-tests.log` | `Tests  87 passed (87)` |
| IMP-04 | `pnpm -C autobyteus-server-ts test:integration:prepare` (at 9f646363f6; builds the watcher, SDKs, devkit, Brief Studio), then `pnpm test:integration` | 8ac3b063f8 | as above | whole server integration layer (ComputerManager and composeComputers gained required inputs; TESTING.md) | UC-002, UC-006, UC-009 | Pass. Valid for ceed7e2364 too: that commit only moves types, which compile away | `IMP-04-integration-prepare.log`, `IMP-04-server-integration-suite.log` | `Test Files  101 passed \| 21 skipped (122)`; `Tests  596 passed \| 72 skipped (668)` |
| IMP-05 | vitest on tests/unit/extensions, unit/computers, unit/application-computers, unit/agent-tools/computers, tests/architecture and the run-binding integration file; then the three other unit files that reach the extension manager (private-network resolver, node-info, extensions routes) | ceed7e2364 | as above | the code the size splits moved: sweep, installed reader, refusal text, call types | UC-001, UC-002, UC-003, UC-007, UC-008, UC-010 | Pass | `IMP-05-split-rerun.log`, `IMP-05-split-rerun-reach.log` | `Tests  248 passed (248)`; `Tests  19 passed (19)` |
| IMP-06 | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` in `autobyteus-web` | 9000867e74 (web unchanged since) | as above | web types and texts | UC-008 | Pass | `IMP-06-web-guards.log` | `[audit:localization-literals] Passed with zero unresolved findings.` |
| IMP-07 | `pnpm -C autobyteus-web typecheck` | 9000867e74 (web unchanged since) | as above | the web app | UC-008 | Pass | `IMP-07-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-08 | `NUXT_TEST=true pnpm exec vitest run components/settings/extensions components/settings/__tests__/ExtensionsManager.spec.ts --maxWorkers=2` in `autobyteus-web` | 9000867e74 (web unchanged since) | as above | ExtensionCard and the extensions page | UC-008, AC-008 | Pass | `IMP-08-web-extension-specs.log` | `Tests  22 passed (22)` |
| IMP-09 | `pnpm check:contract-dist` | 464c44e0d7 | as above | tracked contract dist | — | Pass | `IMP-09-contract-dist.log` | `PASS: the tracked dist/ of 3 contract packages matches their source.` |
| IMP-10 | `npm test` in the extensions worktree | autobyteus-extensions 3c198f0 (code b6a52ca) | as above | the Computer Engine package (scripted limactl and docker), the package validator, every other extension's tests | UC-001, UC-002, UC-006, UC-007 (AC-009's licence notices are in `ui/index.html` but no test checks them) | Pass | `IMP-10-extensions-npm-test.log` | `# tests 49`, `# pass 49`, `# fail 0` |
| IMP-11 | the four pinned SHA-256 values against upstream (Lima and Ubuntu SHA256SUMS; Docker static archives hashed while streamed, nothing saved) | autobyteus-extensions b6a52ca | as above | `PINS` in `computer-engine/server/index.mjs` | REQ-004 | Pass | `IMP-11-pins-upstream.txt` | `All four equal PINS.lima/image/engine/cli.sha256.`, with the four upstream lines above it |
| IMP-12 | regex import graph at HEAD and at base: edges of changed files, the design's forbidden edges, new cycles | c8481d8492 | as above | all of `S/src` | Dependency Rules | Pass | `IMP-12-import-edges.txt` | `Forbidden edges … 0 found`; `… 0 at HEAD, 0 new against base` |
| IMP-13 | non-blank line count of each changed source file at base and HEAD, with `git diff --numstat` | c8481d8492 (extensions c41988b) | as above | changed source files | size guardrail | Pass | `IMP-13-file-sizes.txt` | `largest: 495 (limit 500) -> PASS` |
| IMP-14 | `npm test` in the extensions worktree (IR-002) | autobyteus-extensions 2950057 | as above | the package with the disk text, the socket-path check (Install and start, real path, symlink), every other extension | UC-001, REQ-001, REQ-004, AC-001 | Pass | `IMP-14-extensions-npm-test-r2.log` | `# tests 50`, `# pass 50`, `# fail 0`; the new test is "a folder whose socket paths pass macOS's limit: Install refused before any download, start refused too (CRR-001 F-1)" |
| IMP-15 | `pnpm -C autobyteus-server-ts typecheck`; vitest on tests/unit/extensions, unit/private-network, unit/api/rest/extensions-routes, unit/computers, unit/application-computers, tests/architecture | c8481d8492 | as above | SR-007: store `shortDir`, host by role, manager Remove/Update, sweep, composition | UC-001, UC-007, REQ-001, REQ-004, REQ-008 | Pass | `IMP-15-server-typecheck-r2.log`, `IMP-15-server-unit-reach.log` | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)`; `Tests  296 passed (296)`; new tests "autobyteus-770 SR-007: ctx.shortDir only for the computer-engine role…", "…shortDir is <app data>/vm/<first 6 hex…", "…a computer-engine part gets its short folder; Update keeps it; Remove deletes it…", "…an unfinished computer-engine install: its staged part stops with its short folder, then both folders go" |
| IMP-16 | `pnpm test:integration` in `autobyteus-server-ts`; then the one INCONCLUSIVE file alone | c8481d8492 | as above (load spiked to 80 from macOS's mediaanalysisd during the run) | whole server integration layer (every server is built through the changed `composeExtensions`) | — | Pass. The full run had one failure, the file watcher test, which labels itself `INCONCLUSIVE: the watcher saw no change; a fresh fs.watch stream did. Under load the OS can drop one stream's events (FU-500-06)`. That file passes alone, 14/14 | `IMP-16-server-integration-suite-r2.log`, `IMP-16-watcher-rerun.log` | `Tests  1 failed \| 595 passed \| 72 skipped (668)` with the INCONCLUSIVE line; then `Tests  14 passed (14)` |
| IMP-17 | `npm test` in the extensions worktree (SR-007) | autobyteus-extensions c41988b | as above | the package with the machine in `ctx.shortDir`; a long `ctx.dir` installs; the 103/104-byte boundary; a symlink; no `ctx.shortDir` | UC-001, UC-002, REQ-001, REQ-004 | Pass | `IMP-17-extensions-npm-test-r3.log` | `# tests 52`, `# pass 52`, `# fail 0` |
| IMP-18 | `pnpm -C autobyteus-server-ts typecheck` (IR-003) | 5c8e5f0a48 | as above | all server source and tests | all | Pass | `IMP-18-server-typecheck-r3.log` | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)` |
| IMP-19 | vitest on tests/unit/extensions, unit/private-network, unit/api/rest/extensions-routes, unit/computers, unit/application-computers, tests/architecture and the run-binding integration file | 5c8e5f0a48 | as above (load about 40–80: the founder's VM, Spotlight) | `onStopping`, `unload`'s answer, Remove/Update on a failed stop, `release` and epochs, `engineStopping` | UC-006, UC-007, DS-004, AC-007 | Pass | `IMP-19-server-unit-reach-r3.log` | `Tests  311 passed (311)`; new tests "autobyteus-770 DS-004: tells its stopping listeners before the part stops…", "…DS-004 step 5: a part that does not stop…", "release acts at once during a start…", "queued items of an older epoch…", "FO-1: stopping while a computer's container starts…", "stopping during the engine's start: the listener does not wait for it…", "each listener is bounded at 5 s…" |
| IMP-20 | `pnpm test:integration` in `autobyteus-server-ts` (IMP-04's prepared artifacts reused: no package it builds changed) | 5c8e5f0a48 | as above | whole server integration layer (the changed computers composition) | — | Pass (load 40–60 at the start) | `IMP-20-server-integration-suite-r3.log` | `Test Files  101 passed \| 21 skipped (122)`; `Tests  596 passed \| 72 skipped (668)` |
| IMP-21 | `npm test` in the extensions worktree (IR-003) | autobyteus-extensions ac4ed3d | as above | the package's cancelling stops, the process groups, the lifecycle stop joining a `stop` action | UC-006, UC-007, C-2 | Pass | `IMP-21-extensions-npm-test-r4.log` | `# tests 56`, `# pass 56`, `# fail 0`; tests 10–15 ("a stop during a start cancels it…", "…ends the wait at once", "the lifecycle stop during a start cancels it within the bound…", "the lifecycle stop joins a stop action…", "…otherwise run in call order…", "the node stop is bounded…") |
| IMP-22 | regex import graph at HEAD and at base (IR-003) | 5c8e5f0a48 | as above | all of `S/src` | Dependency Rules | Pass | `IMP-22-import-edges-r3.txt` | `Forbidden edges … 0 found`; `… 0 at HEAD, 0 new against base` |
| IMP-23 | non-blank line counts of changed source files (IR-003) | 5c8e5f0a48 (extensions ac4ed3d) | as above | changed source files | size guardrail | Pass | `IMP-23-file-sizes-r3.txt` | `largest: 497 (limit 500) -> PASS` |

- Base merged this round: `No`. `origin/personal` (1177e7fe60 at IR-002) is not merged.
- Not run, and why:
  - every live test (Docker Desktop-gated suites, `plain-computer-live`): API/E2E, needs a test engine;
  - the real Computer Engine install, start and stop on a Mac, and the SR-008 cases on a real VM (CEL-10, CEL-11): API/E2E's, under the founder's DEC-012 approval of the full real-VM test run; one heavy run at a time on this Mac;
  - R-F `/Volumes`: API/E2E;
  - the web full suite: only the extension specs changed;
  - madge: not installed.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: Settings → Extensions card. The only visible change is the "not available here" reason text for a node in a container: a generic sentence with the extension's name. A new role value adds no UI.
- Approved references: C-1 / REQ-009 / AC-008.
- Existing design system, shared components and adjacent surfaces reviewed: `ExtensionCard.vue` and its spec; Your VPN's text, which now uses the same sentence.
- Surface used: the rendered component spec (`ExtensionCard.spec.ts`, mounted through @vue/test-utils), with the en text for Your VPN and the Computer Engine.
- States inspected: not-available-here, container reason, for both extensions.
- Issues found and corrected: the first version used `{name}`; the web i18n needs `{{name}}`. Fixed.
- Remaining limitation: not rendered in the live app. That would need a node running in a container, and the text change is a single sentence.

## Downstream Coverage Hints / Suggested Scenarios

- With a test engine, run the 739 live suites (P-1b showed 19/19 on Lima) against the real package. Install from a locally built package, not the catalog.
- AC-005: with Docker Desktop running and the Computer Engine Off, `create_computer` → `COMPUTER_ENGINE_UNAVAILABLE`, and no container appears in Docker Desktop.
- AC-007: Off, Update and Remove with a live computer.
- AC-004: last computer removed, and node stop. Check with a process listing for `limactl`/`vz`.
- AC-011 on a test-owned Docker only: a released `computers.json` with a plain and a node-kind record, labelled containers.
- Interrupted Install: quit during the download, during VM create, during provisioning. Then start again: the sweep leaves nothing.
- R-F: a shared folder on `/Volumes`.
- **Test nodes' app data folder (ARCH-REV-003 note 5):** its real path must be at most 65 bytes, or the Computer Engine refuses Install. The macOS `TMPDIR` (`/private/var/folders/…/T/`, about 49 bytes) leaves about 16; P-1b used `/private/tmp/ab770t`.
- SR-007: after Remove, both `<app data>/extensions/computer-engine/` and `<app data>/vm/<6 hex>/` are gone; an interrupted Install leaves neither after the next start; Update keeps the machine.
- SR-008/SR-009 (IR-003): rerun CEL-11 (Off while a computer's container starts: no record left `removing`, `COMPUTER_REMOVED_WHILE_STARTING`, the limit counts nothing). Make the CEL-10 probe durable: Remove while the engine's VM boots answers within about 5 s, then no `limactl` or host agent process is left and both folders are gone. Also Update during the boot (the new version installs; the next create starts it), and Remove or Update right after the last computer went (the lifecycle stop joins the `stop` action: no spurious `EXTENSION_STOP_FAILED`).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. All of the live behaviour (AC-001…AC-007, AC-009, AC-011 with test data, R-F) and the rework of the Docker Desktop-gated live suites belong to API/E2E. Nothing here is API/E2E sign-off.
