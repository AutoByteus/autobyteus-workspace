# API/E2E Coverage Investigation — autobyteus-770 T-1 (macOS, Apple silicon)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

Paths are relative to the validation clone `/private/tmp/ab770w` unless they are absolute. Round 1: a `git clone --no-local` of the ticket worktree at `59ea856b4c` (code `c8481d8492`), extensions at `c41988b`. Round 2: the API/E2E branch `codex/autobyteus-770-api-e2e` with the ticket branch merged at `188e13049a` (code `5c8e5f0a48`), extensions at `ac4ed3d`. `S/` = `autobyteus-server-ts/`; `EXT/` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-api-e2e-extensions`; `SK/` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-api-e2e-skills` (clone at `6145f6a`).

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-004 basis + DEC-011)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-009)
- Design Spec (required on every route): `design-spec.md` (SR-009)
- Supplemental Task Artifacts: `probes/` (P-1, P-1b, P-3), `evidence/P-1`, `evidence/P-1b`, `evidence/P-3`, `follow-ups.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-005 Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-003)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-004 Pass; FO-1, FO-2, F-4 resolved; C-15 held for API/E2E)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002` (round 2; round 1 = `API-REV-001`, Fail)
- Current Investigation Round: 2
- Trigger: `/code_reviewer` CRR-004 Pass, 2026-12-11 (round 3 source review of IR-003: SR-008/009 answering CRR-003 FO-1/FO-2)
- Prior Investigation Reviewed: round 1 of this file
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

- Computers run only in the **Computer Engine**: an extension (id `computer-engine`, contract version 3, `provides: "computer-engine"`, `platforms: ["darwin-arm64"]`) that brings Lima 2.3.1 (vz), the pinned Ubuntu 26.04 image and Docker 29.10.2 static files. Each file is SHA-256 pinned. Docker is installed in the VM offline, rootful, and the VM is stopped at the end of Install (C-1, DS-001).
- Core never calls Docker Desktop or the host's default Docker for computers (REQ-006, DEC-009). `ComputerDocker` runs only after `connect(endpoint)`, with every inherited `DOCKER_*` removed and `DOCKER_HOST`/`DOCKER_CONFIG` taken from the role's `start` answer (C-2).
- The engine starts at the first `create_computer` (`ComputerEngine.ensureRunning`, with the host folders `/Users`, `/Volumes`, `/private` read-only and `<app data>/computers` writable). It stops when the last computer is removed and at node stop (REQ-005, DS-003, DS-006).
- Refusals (C-3):
  - No engine available: `COMPUTER_ENGINE_UNAVAILABLE`, with the texts for not installed, off, installing, failed, cannot read the list, and busy.
  - Not offered here: `COMPUTER_PLATFORM_NOT_SUPPORTED`, for a container, a platform without a build, a newer contract, or not offered.
- Off/Update/Remove stop the server part. **SR-008 (round 2):** before the part's stop, `onStopping` listeners are awaited (5 s each) → `ComputerManager.engineStopping`: `ComputerEngine.release()` at once (disconnect, not running, epoch advanced), then every `starting | ready` record removed with `computer_engine_stopped`, container skipped, so no Docker call on a dying socket; a create in flight ends `COMPUTER_REMOVED_WHILE_STARTING` (DS-004 steps 1-3). The package's `stop` action and lifecycle `stop(ctx)` cancel a start (process group killed, Docker wait ended, VM stopped by force, also when listed stopped). Remove/Update go on only after a finished stop, else `EXTENSION_STOP_FAILED` and nothing deleted (DS-004 step 5).
- Remove also deletes `ctx.dir` and `ctx.shortDir` (`<app data>/vm/<6 hex>`, which holds Lima's home and instance `c`; SR-007).
- An unfinished Install is swept at the next start (MP-1).
- One-time sealed migration `20261211_remove_docker_desktop_computers` (C-4, REQ-012). It removes the released app's Docker Desktop computer containers once, calling PATH `docker` only when records exist. It names the containers when Docker does not answer. Records and peers go in the start sweep.
- Test nodes need an app data folder whose real path is at most 65 bytes (ARCH-REV-003 note 5).
- **F-4 (Low):** resolved in round 2 by SR-008/009 (a stop cancels the start).
- **C-4 → FO-2 → C-15:** Off/Update/Remove during a computer start and during the VM's boot are supported (SR-008). C-15 (CRR-004, held for API/E2E): Lima's host agent runs in its own session, so only the forced `limactl stop --force c` (through `c/ha.pid`) ends it; a host agent between launch and its pid file could be missed; `stop --force` on a stopped instance must succeed. Only a real VM shows it.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001, UC-002, UC-003, UC-004 (Removed), UC-005 (Removed), UC-006, UC-007, UC-008, UC-009 (Passing through), UC-010, UC-012. UC-011 (Linux) is T-2 and is not in this round.
- Real-use scenarios added from the implementation:
  - **UC-001: the user quits the app during Install, while the VM is being created or provisioned.** The node stops (`stopAll` stops the installing part). At the next start the sweep deletes `<app data>/extensions/computer-engine` and `<app data>/vm/<hex>` (DS-001 MP-1; handoff hint).
  - **UC-001: the app crashes during Install.** The process is killed; at the next start the sweep loads `package.new/`, stops its VM, and deletes both folders (DS-001 MP-1).
  - **UC-002, AC-005:** the user's shell carries Docker settings meant for Docker Desktop (`DOCKER_HOST`, `DOCKER_CONTEXT`, `~/.docker/config.json` with `credsStore: desktop` and `currentContext`). Computers still run on the engine and never reach a host `docker` (C-2 "User's own Docker env" walk row).
  - **UC-006: a create after the last removal.** It restarts the stopped engine, and the containers left in the stopped engine are removed at its start (DS-002 `removeLeftovers`).
  - **UC-007, F-4: Update while the engine starts.** Round 2: CEL-13 (Update while the VM boots for an agent's create).
  - **UC-007 (round 2, handoff hints): Remove while the VM boots** (CEL-10, durable), **Update right after the last computer went** (CEL-12: the lifecycle stop joins the package's `stop` action), **Off while a computer's image downloads** (CEL-11 rerun).
- Scenarios that fit no listed use case: None.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): running the browser directly on the host; native Linux containers; Podman as a second engine; Linux on the host's own Docker; Windows hosts. Apple `container` and paired-node computers (FU-739-02) are Unclear or scope-excluded and not tested.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 Install | New | REQ-001, REQ-004, AC-001; C-1; DS-001; SR-007 | Real package installed into a built node from a test-signed catalog: card text, progress, On/Ready, folders, no files outside app data; interrupted Install (quit, crash) swept; desktop card journey in an isolated packaged instance |
| UC-002 create on the engine | New | REQ-002, REQ-003, AC-002, AC-003; C-2; DS-002 | Real VM: both kinds ready, mounts in VM and container, screen port, commands, folders, ownership; 739/752 live suites on the engine |
| UC-003 no engine | Changed | REQ-007, AC-006; C-3 | Live refusals on a built node (not installed, off, list unreachable, not offered, platform, newer contract); unit rows reused; skill diff |
| UC-004 / UC-005 Docker Desktop | Removed | REQ-006, AC-005; DEC-009 | A recording PATH `docker` shim and Docker settings in the node's environment: no host `docker` call in any case; computers only on the engine; the old Docker Desktop gate gone (`computer-platform.ts` deleted, its tests rewritten) |
| UC-006 lifecycle | Changed | REQ-005, AC-004, QR-004; DS-003, DS-006 | Process listing: VM stops after the last removal and at node stop; leftover containers removed at the next engine start; node restart sweep |
| UC-007 Off / Update / Remove | New | REQ-008, AC-007; DS-004; F-4; C-4 | Each with a live computer on the real package: computer removed, VM stopped, Remove leaves no extension file (`extensions/computer-engine`, `vm/<hex>`); C-4 observed once |
| UC-008 not offered | New | REQ-009, AC-008 | Reused units and the web spec; live platform and newer-contract refusals through a catalog entry |
| UC-009 applications' computers | Passing through | REQ-003 | `application-computers-live` on the engine (unchanged assertions; new reason `computer_engine_stopped` in the relay unit test, reused) |
| UC-010 folders, pairing, relay | Changed (engine) | REQ-002, REQ-003, AC-002, R-F | `computer-live` on the engine (pairing, relay, delegation, import); R-F: a folder on a test-mounted `/Volumes` disk image shared into a computer |
| UC-012 upgrade cleanup | New | REQ-012, AC-011; C-4 (design) | Reused fixture tests (IMP-03); live: built node with released-shape records and labelled containers in a test-owned Docker (the engine's own), a Docker node and an unlabelled container left untouched, second start does nothing, Docker not answering |
| Extension framework (contract v3, `onStopped`, `installingParts`, sweep, `shortDir`, availability rule) | Changed | DS-001, SR-007, AR-004 | Reused units (IMP-15); live through UC-001/UC-007; `updateOf`'s changed answer covered by the reused unit tests |
| Web card text (container reason) | Changed | AC-008 | Reused spec (IMP-08); web typecheck rerun (server source changed since IMP-07) |
| SDK contract union | Changed | C-3 | Contracts package test; `check:contract-dist` reused (IMP-09); fresh-start build |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | engine queue, refusal rule, manager lifecycle, extension availability | unit suites (IMP-02/05/15) with fakes | real provider timing, real Docker endpoint | gated live suites on a real VM |
| API / transport / contract | Yes | role actions `start`/`stop` across the extension boundary; tool error code; event reason; SDK union | units; contract dist | the real package's answers read strictly by core | built node + real package |
| Frontend component / state | Yes (text only) | `notAvailableContainer` text with `{{name}}` | IMP-08 spec | none material | none beyond spec |
| Browser integration / user journey | Yes | Settings → Extensions card for the new extension (text, Install progress, On/Ready, Remove) | none (spec only mounts the card) | card with the real catalog entry and a real Install | isolated packaged desktop instance |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | same as browser journey | — | — | isolated instance |
| Desktop shell / Electron-specific integration | No (no Electron source changed); packaging is a build input via the contracts package | — | — | release build from a fresh clone | Fresh-start build |
| Process / lifecycle | Yes | VM process start/stop, node stop budget, unfinished-install sweep | units with scripted `limactl` | real `limactl`/vz processes, real timing | process listings on the real VM |
| Persisted-data transition | Yes | sealed migration acting on external Docker containers | 8 fixture tests with a fake `docker` (IMP-03) | real Docker CLI output, labels, `rm -f -v` | built node with a test-owned real Docker |
| Worker / queue / distributed coordination | Yes | two queues (engine, package) | units | real ordering under real start latency | live Off/Update/Remove with a live computer |
| External integration | Yes | Lima, Docker in VM, Docker Hub pulls inside the VM | P-1/P-1b/P-3 (prototype) | the shipped package | real VM |

## Project Execution Discovery

- Assigned task worktree / workspace:
  - Validation clone `/private/tmp/ab770w`, branch `codex/autobyteus-770-api-e2e` at `59ea856b4c`. It is at a short path because built test nodes' data roots must sit inside `S/tests/.tmp` (`assertSafeRuntimeRoot`) and stay at most 65 bytes (note 5): `/private/tmp/ab770w/autobyteus-server-ts/tests/.tmp/<x>` is 47 + n bytes.
  - Extensions clone `EXT/` at `c41988b`; skills clone `SK/` at `6145f6a`.
  - The ticket worktree is the implementation's; I do not run or edit there.
- Project type and runtime stack: pnpm monorepo. The Node 22 server (`autobyteus-server-ts`, Fastify + GraphQL + WebSocket, built `dist/app.js`), the Nuxt/Electron desktop (`autobyteus-web`), and the extensions repository (Node ESM server parts, `npm test`).
- Project testing guideline path(s): `TESTING.md` (root) only; there are no closer `TESTING*.md` files.
- Conflicting, missing, or unclear project instructions:
  - TESTING.md § Environments "Computers" (l.493-501) still describes creating computers with Docker (a host `docker ps -a --filter label=autobyteus.computer` check) and an image built for "the host". Under DEC-009 computers run only in the Computer Engine.
  - The design (Change Scope) gives the wording proposal to API/E2E; it changes only with the founder's yes, so it goes to the report's "Lessons for the project documents" and not into TESTING.md (PM rule 2026-12-01).
  - Standing order (Solution Designer, autobyteus-623, 2026-12-02): no Docker command against the real daemon. This round runs no command against Docker Desktop. Every Docker call goes to the Computer Engine's own Docker in a test-owned VM, through its own CLI with an explicit `DOCKER_HOST`/`DOCKER_CONFIG`.
- Changed build-input paths: `autobyteus-application-sdk-contracts/src/application-computers.ts` matches `autobyteus-*-contracts/**` and `autobyteus-application-*/**`. So **AE-11**, the fresh-start build, is required (desktop job and the SDK workflow's `verify` job steps). No `package.json`, lockfile, tsconfig, workflow or `scripts/**` change.
- Required environment variables or secrets available:
  - The test vault for the live 739 suites (`AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`). I check its status with the built CLI, never `pnpm test-vault status` while a dist is in use.
  - The founder's yes for the real VM: **DEC-012** (option A, requirements-doc Decisions, commit 63692cbca9), received 2026-12-11 18:21: test-owned built nodes under `env -i`, the real package from a test-signed catalog, the pinned files from `/private/tmp/ab770p3/downloads` (left in place) through `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS`, images pulled inside the VM, one VM at a time; no fresh upstream download and no Docker Desktop listing (the recording PATH `docker` is AC-005's proof); at the end Remove through the product and check no `~/.lima`, `~/Library/Caches/lima`, `limactl` or VM process is left.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | global testing strategy | rerun by impact; whole suites once per ticket (server source → `pnpm test:e2e` under `env -i` is API/E2E's; web source → `test:nuxt`); both typechecks; fresh-start build on build inputs; machine load (one heavy run, `uptime` first, `--maxWorkers=2`); `env -i` for every server-starting run; Docker server nodes and the launcher never touched; migrations on synthesized data with `faithful-upgrade-ledger.ts` |
| `AGENTS.md` (root) | repository rules | test vault only through `AUTOBYTEUS_TEST_VAULT` |
| `S/tests/e2e/applications/helpers/listing-harness.ts` | signed list harness | `Publisher` (loopback HTTPS, test key, `NODE_EXTRA_CA_CERTS`), `Studio.start` with `AUTOBYTEUS_EXTENSIONS_CATALOG_URL`/`_PUBLIC_KEY` |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` | built test node | `startBuiltTestServer({ runtimeRoot, environment, testVaultSetting })`; runtime root must be inside `S/tests/.tmp` |
| `S/tests/fixtures/extension-packages.ts` | extension test packages | `buildTestPackage({ description, serverSource })` |
| `S/tests/e2e/computers/*.e2e.test.ts`, `S/tests/e2e/applications/application-computers-live.e2e.test.ts` | 739/752 live suites | gate `RUN_COMPUTER_LIVE_E2E=1`, scripted AGY (`CALL_TOOL:`), images, evidence dirs |
| `EXT/README.md`, `EXT/computer-engine/server/index.mjs` | the package | `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS` (folder of pinned files, still SHA-checked); VM sized to all CPUs, half the RAM; `LIMA_HOME` in `ctx.shortDir` |
| `docs/isolated-app-instances.md` | isolated desktop instance | `pnpm --silent isolated-app start --from-worktree --data-root /private/tmp/<short>` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server | `/private/tmp/ab770w` | `pnpm -C autobyteus-server-ts build` (and `test:integration:prepare` before `pnpm test:e2e`) | one build at a time | `dist/app.js` present | — |
| Test-signed catalog | in the suite | `Publisher` with the packed Computer Engine (`EXT/computer-engine`, packed by the test) | loopback HTTPS | list `verified` | `publisher.stop()` |
| Computer Engine VM (from the real package) | test node data root under `S/tests/.tmp` | Install through the node | 10 CPUs / 32 GiB VM; `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=/private/tmp/ab770p3/downloads` | item `installed`, `ready` | Remove through the node; leftovers by exact instance path |
| Shared test engine for the 739/752 suites | `/private/tmp/ab770e` | `S/tests/e2e/computers/helpers/test-engine-host.mjs` (durable; loads the real package's server part in plain Node: `install`, then `actions.start` with `/Users`, `/Volumes`, `/private` read-only and `S/tests/.tmp`, `/private/tmp/ab770t` writable) | one VM; images pulled inside | it prints the three `COMPUTER_LIVE_E2E_DOCKER_*` settings | SIGTERM (its part's stop), then the folder deleted by exact name |
| Images in the engine | — | the pinned `autobyteus/chrome-vnc@sha256:665ba198…` (pulled by the first computer); `autobyteus/autobyteus-server:1.5.16-beta.3` (the release this branch is on) with its server, `autobyteus-ts` and `@autobyteus/application-sdk-contracts` `dist` folders removed and replaced by this worktree's (`docker create` → `rm -rf` → `docker cp` → `docker commit`), as `ab770/autobyteus-server:t1`; package.json, lockfile and prisma unchanged since beta.3 (`evidence/api-e2e/node-image.txt`) | Docker Hub, inside the VM | `docker image inspect` | gone with the VM |
| Isolated packaged instance | fresh-start clone | `isolated-app start --from-worktree --data-root /private/tmp/ab770i` | one instance | window ready | `isolated-app stop <id>` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Catalog signing key | generated per suite (ed25519) | test-only | in memory |
| Node owner credential | `startBuiltTestServer` launch credential | never printed | with the node |
| Released `computers.json`, `peers.json` `computer` row, node identity | synthesized from the released shapes (739/752 records; frozen reader `frozen/released-computer-data.ts`) | test-owned data root | `removeOwnedTestRuntime` |
| Labelled containers for AC-011 | the engine's own Docker (test-owned), `busybox`/`sleep` images | never Docker Desktop | removed by exact name |
| `/Volumes` folder for R-F | `hdiutil create` + `hdiutil attach` of a test disk image (user-level, no admin) | test-owned volume | `hdiutil detach`; image deleted |
| Test vault | `~/.autobyteus-test/vault` (read-only) | value-free evidence | — |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected` for `computers.json` and peers (the start sweep removes them, as at every start). For the external Docker Desktop containers there is a sealed migration (C-4) that writes no app data.
- Design-spec and implementation-handoff references: design-spec "Persisted Data / State Transition Decision", C-4, DS-005; handoff "Persisted Data Transition Check".
- Representative existing-data setup and required behaviour:
  - Setup: a released-shape `computers.json` with one plain and one node-kind record, a `computer` peer and a normal peer, result folders, and a faithful ledger of the release.
  - Required: the recorded and labelled containers are removed; a Docker-node-labelled container and an unlabelled container are untouched; records and the computer peer are gone; folders are kept; the ledger shows the migration SUCCEEDED.
  - A second start calls no Docker.
  - With Docker not answering: SUCCEEDED_WITH_WARNINGS naming the containers, and records and peers still removed.
- Evidence planned: AE-04 (reused fixture tests) and RDC-01…RDC-03 (live, built node, real Docker CLI against the engine's Docker through a PATH shim).
- Migration-specific completion/recovery scenarios: never retried (ledger), covered by RDC-02's second start.
- Upstream ambiguity: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `S/tests/unit/computers/*` (manager, engine, engine-role, docker-endpoint) | engine queue, refusal rule, lifecycle with fakes | UC-002…UC-007, C-3 | Still Valid | IMP-15 | Reused (AE-01) |
| `S/tests/unit/extensions/*` | availability rule, `onStopped`, sweep, `shortDir` | DS-001, SR-007, AR-004 | Still Valid | IMP-15 | Reused (AE-01) |
| `S/tests/app-data-migrations/remove-docker-desktop-computers/*` + registry-tail tests | migration on fixtures | AC-011 | Still Valid | IMP-03 | Reused (AE-04) |
| `S/tests/integration/application-computers/run-binding-deletion-computers.integration.test.ts` | binding deletion removes computers (fake engine) | UC-009 | Still Valid | IMP-16 | Reused (AE-02) |
| `S/tests/e2e/computers/plain-computer-live.e2e.test.ts` (implementation updated) | plain computers end to end; in-process engine stand-in answering an endpoint | AC-002, AC-004, UC-006 | Still Valid (setup already on an engine endpoint) | handoff | Run on the engine (PLC-01…04) |
| `S/tests/e2e/computers/computer-live.e2e.test.ts` | computers with AutoByteus on a built node through host `docker` | UC-010, REQ-003 | Needs Update | it creates through a node with no `computer-engine` provider: every create is now refused; its own checks call host `docker` | give its node a `computer-engine` provider answering the test engine's endpoint (installed through a test-signed catalog); its Docker checks through the engine's CLI; header |
| `S/tests/e2e/computers/computer-desktop-live.e2e.test.ts` | screen and lifetime, in-process server | AC-002 screen, AC-004 idle, limits | Needs Update | same; in-process composition | `vi.mock` the role with a stand-in answering the test engine's endpoint (as `plain-computer-live` does); Docker checks through the engine's CLI; header |
| `S/tests/e2e/applications/application-computers-live.e2e.test.ts` | applications' computers on a built node | UC-009 | Needs Update | as computer-live | as computer-live |
| `S/tests/e2e/computers/sandboxes-migration-live.e2e.test.ts` | 581→739 upgrade removes a sandbox container through PATH `docker` | 739 AC-010 (released migration) | Needs Update | its container is created on, and its node's migration calls, the host's Docker Desktop | the container on the test engine's Docker; the node's PATH `docker` a shim to that engine; header |
| `S/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` | install/update/remove through a signed catalog | DS-001 | Still Valid | runs in AE-10 | — |
| `S/tests/e2e/agent-tools-mcp-json-text-lists.e2e.test.ts` (one line changed) | tool list texts | — | Still Valid | runs in AE-10 | — |
| `autobyteus-web/components/settings/extensions/__tests__/ExtensionCard.spec.ts` | card texts incl. container reason | AC-008 | Still Valid | IMP-08 | Reused (AE-05) |
| `EXT/tests/computer-engine.test.mjs` | package with scripted `limactl`/`docker` | UC-001, UC-007 | Still Valid | IMP-17 | Reused (AE-03) |
| `S/src/computers/computer-platform.ts` tests (unit l.70, 172-174, 409-416 at base) | Docker Desktop gate | removed UC-004 | Stale / Remove (done by implementation) | `git diff` base…HEAD | checked in AE-12 that nothing asserts the old gate |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| AE-01 | all (units) | server typecheck + unit reach | Reused | IMP-15 (`c8481d8492`) | ran on the code under test |
| AE-02 | UC-002, UC-006, UC-009 | whole `test:integration` | Reused | IMP-16 (`c8481d8492`; watcher INCONCLUSIVE passes alone) | ran on the code under test; the watcher folder is untouched |
| AE-03 | UC-001, UC-002, UC-007 | extensions `npm test` | Reused | IMP-17 (`c41988b`) | same commit |
| AE-04 | UC-012, AC-011 | migration fixtures + registry-tail | Reused | IMP-03 (`9f646363f6`; migration and registry unchanged since: `git diff --stat 9f646363f6 c8481d8492 -- S/src/app-data-migrations S/tests/app-data-migrations` empty) | unchanged code |
| AE-05 | AC-008, web | web guards, web extension specs, contract dist | Reused | IMP-06, IMP-08 (web unchanged since `9000867e74`), IMP-09 (contracts unchanged since `464c44e0d7`) | unchanged code |
| AE-06 | all | whole server unit suite | Existing Test | `pnpm -C autobyteus-server-ts test:unit` | SR-007 added required inputs (`ExtensionStateStore(appDataDir)`, `load(…, shortDir)`) after the last whole run (IMP-02 had 6 failures, fixed and rerun by folder only); TESTING "required input" row |
| AE-07 | all | web typecheck | Existing Test | `pnpm -C autobyteus-web typecheck` | the web typecheck compiles server source, which changed after IMP-07 |
| AE-08 | AC-008 | whole web suite | Existing Test | `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run --maxWorkers=2` (`test:nuxt`) | once per ticket for web source |
| AE-09 | C-3 | SDK contracts package | Existing Test | `pnpm -C autobyteus-application-sdk-contracts test` | contract package source changed |
| AE-10 | all server | whole server E2E | Existing Test | `env -i PATH HOME=<fresh> TMPDIR pnpm test:e2e` (after `test:integration:prepare`) | once per ticket for server source (API/E2E) |
| AE-11 | build | fresh-start build | Existing Test | fresh `git clone --no-local` at `59ea856b4c`, `pnpm install --frozen-lockfile`, desktop job (`build:electron:mac -- --arm64`, verify Prisma and terminal runtime), SDK `verify` job steps | contracts package is a build input |
| AE-12 | AC-006, AC-009, REQ-010, docs | package, skill and docs | Temporary Probe | pack `EXT/computer-engine`, list files, licence notices; `SK/` diff; grep of tests/docs for the old gate | a static review; no durable form adds value |
| CEL-01 | UC-003, UC-008, AC-006, AC-005 (Off part), AC-008 | built node, real tool calls, test catalog | Durable | `computer-engine-live.e2e.test.ts` CEL-01: list unreachable → `COMPUTER_ENGINE_UNAVAILABLE` "cannot be read now"; verified without an entry → not offered; entry for `darwin-x64` only → "no build for darwin-arm64"; contract 4 → "newer AutoByteus"; entry not installed → "install it"; the recording PATH `docker` never called | live refusal path; needs no VM |
| CEL-02 | UC-001, AC-001, REQ-004, QR-005, SR-007 | Install of the real package | Durable | CEL-02: card text (download, disk), progress messages, `installed`/`enabled`/`ready`, status "Stopped: …", `extensions/computer-engine/data` and `vm/<6 hex>` exist, nothing in the node HOME's `~/.lima` or `~/Library/Caches/lima` | VM |
| CEL-03 | UC-002, UC-010, AC-002 (plain), AC-003, AC-005 (On), QR-002, QR-001, R-F | real VM | Durable | CEL-03: plain `create_computer` with a shared folder on a test `/Volumes` disk image → ready; VM process exists; mounts in the VM exactly the roots ro + computers rw; mounts in the container its folders only; the shared file visible; a file written is owned by the Mac user; `run_in_computer` with a time limit; Chromium answers inside; screen port answers RFB; a second computer while running ≤ 30 s; PATH `docker` shim never called | VM |
| CEL-04 | UC-006, AC-004, QR-004 | VM process | Durable | CEL-04: last computer destroyed → no VM process of this instance; status "Stopped" | VM |
| CEL-05 | UC-006, AC-004 (node stop), DS-006 | node lifecycle | Durable | CEL-05: a computer running, node SIGTERM → VM gone; next start: record removed; next create removes the old container at the engine start | VM |
| CEL-06 | UC-007, AC-007 (Off) | extension lifecycle | Durable | CEL-06: live computer, Off → record gone, VM stopped; create → "turned off"; On → create works | VM |
| CEL-07 | UC-007, AC-007 (Update), F-4 | extension lifecycle | Durable | CEL-07: catalog 1.0.1 with the same pins; live computer, Update → record gone, VM stopped, machine kept (no new VM create in the log), next create works | VM |
| CEL-08 | UC-007, AC-007 (Remove), SR-007 | extension lifecycle | Durable | CEL-08: live computer, Remove → record gone, no VM process, `extensions/computer-engine` and `vm/<6 hex>` gone; create → "install it" | VM |
| CEL-09 | UC-001 (quit/crash during Install), DS-001 MP-1 | lifecycle | Durable | CEL-09: Install, node SIGTERM while "Creating the virtual machine" → no VM process; restart → both folders gone, item `notInstalled`; same with SIGKILL | VM |
| CEL-10 | UC-007, AC-007 (Remove), SR-008 FO-2, C-15 | extension lifecycle, Lima processes | Round 1: Temporary Probe (kept as `evidence/api-e2e/CEL-10-probe/probe-case.ts.txt`). Round 2: **Durable** | after CEL-11 (engine on, VM stopped): `create_computer` without awaiting; as soon as `limactl start c` runs, Remove → the mutation answers without errors within 10 s (5 s stop bound + deletion); the create ends `COMPUTER_REMOVED_WHILE_STARTING`; no record; the engine processes listed every 250 ms for 20 s, none left at the end (C-15); the count of Virtualization VM processes back to before; item `notInstalled`, both folders gone, a create refused "install it"; `finally` removes through the product if not yet | the reviewer's plan: the probe becomes a durable case with a process listing |
| CEL-11 | UC-007, AC-007 (Off), DS-004 step 3, SR-008 FO-1 | extension lifecycle | Durable (added in round 1; round 2: tightened) | after CEL-08, Install 1.0.1 fresh (no image); `create_computer` without awaiting; once the record is `starting` and the engine's `docker run` runs (the image pull), wait 10 s, Off → no record when Off answers; the create ends `COMPUTER_REMOVED_WHILE_STARTING`; no record (none `removing`); no "could not be cleaned up" line in the node output; no host Docker call; `finally`: On (CEL-10 removes) | the real-use order an owner produces (turns the engine off while an agent's first computer starts); found from PROBE-TOOL60 |
| CEL-12 | UC-007, AC-007 (Update), SR-009 AR-010 | extension lifecycle | Durable (round 2) | after CEL-07 (one computer, 1.0.1): catalog 1.0.2; destroy the last computer, at once Update → machine still running at Update; Update settles `installed` 1.0.2, on, ready, no failure; no "could not be stopped"/"failed" in the extension log; no record | handoff hint: Update right after the last computer went: no spurious `EXTENSION_STOP_FAILED` |
| CEL-13 | UC-007, AC-007 (Update), SR-008 FO-2, C-15 | extension lifecycle, Lima processes | Durable (round 2) | after CEL-12 (machine stopped): catalog 1.0.3; `create_computer` without awaiting; once the host agent runs (`c/ha.pid` in its command line), Update → create ends `COMPUTER_REMOVED_WHILE_STARTING`; no record; process listing 20 s, none left; VM count back; Update settles 1.0.3 ready; the next create ready ≤ 30 s (the new version starts it) | handoff hint: Update during the boot; a second, later moment of the boot for C-15 |
| CEL-04 (round 2 addition) | C-15 | Lima | Durable | in CEL-04, with the machine stopped: `limactl stop --force c` exits 0 | C-15: a stop that cancelled a start forces a stop also when the machine is listed stopped; a failure would refuse Remove |
| PROBE-VM60 | UC-002 | engine lifecycle | Temporary Probe (added) | `test-engine-host.mjs` in plain Node, a 2-minute pull with the engine's Docker, the host agent watched 4 minutes | the VM died about 60 s after a start under the node in runs 1–2: is it the VM or the node? |
| PROBE-TOOL60 / PROBE-TOOL60b | UC-002, UC-007 | node + engine | Temporary Probe (added) | CEL-02+03 with the evaluator's tool timeout at 60 s, Lima logs kept; then with a spawn trace outside the repo (`NODE_OPTIONS --import`) to find who ran `limactl stop` | finds the caller of the stop; led to CEL-11 |
| RDC-01…03 | UC-012, AC-011 | built node + migration + real Docker | Durable | `remove-docker-desktop-computers-live.e2e.test.ts`: (01) upgrade removes recorded+labelled containers, untouched Docker node and unlabelled ones, records/peers gone, folders kept, ledger SUCCEEDED; (02) second start makes no Docker call; (03) Docker not answering → SUCCEEDED_WITH_WARNINGS naming them, records/peers gone | needs a test-owned Docker (the shared engine) |
| PLC-01…04 | UC-002, UC-006, AC-002, AC-004 | in-process manager, real Docker in the engine | Existing Test | `plain-computer-live` with `COMPUTER_LIVE_E2E_DOCKER_HOST`/`_COMMAND` of the shared engine | as updated by implementation |
| CMP-01…08 | UC-010, REQ-003, AC-002 | built node, node kind, pairing, relay, delegation, restart | Existing Test (updated) | `computer-live` with the engine stand-in provider | 739's suite on the engine |
| DSK-01…07 | UC-002, AC-002 screen, AC-004 idle/limit | in-process routes | Existing Test (updated) | `computer-desktop-live` with the role stand-in | 739's suite on the engine |
| CFA-01…11 | UC-009 | built node, applications | Existing Test (updated) | `application-computers-live` with the engine stand-in provider | 752's suite on the engine |
| MIG-01 | 739 AC-010 (released migration) passing through | built node + released migration | Existing Test (updated) | `sandboxes-migration-live` on the engine's Docker | the earlier migration still runs with the new one appended |
| UI-01 | UC-001, AC-001 (card, progress, On/Ready), UC-007 Remove from the card | isolated packaged desktop instance | Journey | from the fresh-start build: `isolated-app start --from-worktree --data-root /private/tmp/ab770i`, catalog env in `server-data/.env`; drive Settings → Extensions over CDP | the real user's surface; desktop renderer |

- Test progress log needed: `Yes` (`api-e2e-test-progress.md`).

### Round 2 (API-REV-002): what reruns and what is reused

Changed since round 1 (`git diff --name-only 59ea856b4c 188e13049a`, code): `S/src/computers/computer-engine.ts`, `computer-manager.ts`, `S/src/extensions/services/extension-manager.ts`, new `extension-stopping-listeners.ts`, `extension-error.ts`, `S/src/api/rest/extensions.ts`, `S/src/compositions/computer-composition.ts`, two docs, the steerable fixture (`stopError`), unit tests and the run-binding integration test; `EXT/computer-engine/server/index.mjs` (`c41988b..ac4ed3d`: process groups, cancel, forced stop). No manifest, lockfile, workflow, web, contracts, migration or skill file. My merge adds only my test files over the ticket branch (no overlap: the run-binding test and the `forget`/`engineStopped` names are not in my files; the one comment naming `engineStopped`, CEL-11, is rewritten).

| Case | Round 2 decision | Why |
| --- | --- | --- |
| Prior failures CEL-11 (F-1) and the CEL-10 probe (F-2) | rerun first, as durable cases | the round's purpose |
| CEL-01…09, CEL-12, CEL-13 | rerun (whole gated file, one run) | the engine, manager, extension manager and package all changed; the reviewer asks for the VM suite around the change |
| AE-01/IMP-18 server typecheck | Reused + rerun on the merge (`node scripts/typecheck.mjs`: 871/284 baseline) | my test file changed |
| AE-02/AE-06 unit + integration | Reused: IMP-19 (unit folders of extensions, private-network, extension routes, computers, application-computers, architecture; run-binding integration) and IMP-20 (whole integration: 101 passed, 21 skipped files) on `5c8e5f0a48`; my round-1 AE-06 for the unchanged rest | the merge adds only gated e2e files over `5c8e5f0a48` |
| AE-03 extensions `npm test` | Reused: IMP-21 (`ac4ed3d`, 56/56) | same commit |
| AE-04, AE-05, AE-07, AE-08, AE-09 | Reused (round 1) | migration, web, contracts unchanged |
| AE-10 server E2E | rerun: the non-live E2E of the changed areas (`tests/e2e/extensions`, `tests/e2e/computers`, `tests/e2e/applications`, `tests/e2e/shutdown`) | extension manager and REST errors changed; the whole suite ran in round 1 and the rest of the server is unchanged |
| AE-11 fresh-start build | Reused (round 1) | no build-input path changed (no manifest, lockfile, workflow, config, codegen; source-only changes) |
| AE-12 static | rerun on the package's README/diff only (`ac4ed3d`): pins unchanged | the package changed |
| PLC, CMP, CFA, RDC | rerun on a new shared engine (`ac4ed3d`) and a node image rebuilt from this build | every create/destroy/last-computer stop goes through the changed `ComputerEngine` queue (`ensureRunning`/`whenRunning`/epochs) and `ComputerManager` |
| DSK, MIG | Reused (round 1) | DSK: the desktop surface and its routes are unchanged; its engine paths (create, destroy, idle sweep removal) are the ones PLC, CMP and CEL-03/04 rerun; MIG: the released migration and its Docker calls are unchanged |
| UI-01 | Reused (round 1) | web and the desktop shell unchanged; the card calls the same `removeExtension`/`installExtension` mutations CEL-08/CEL-10 rerun |


## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| CEL-01…CEL-09 | `S/tests/e2e/computers/computer-engine-live.e2e.test.ts` (gate `RUN_COMPUTER_ENGINE_LIVE_E2E=1`, `COMPUTER_ENGINE_LIVE_E2E_PACKAGE` = the package folder, `COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS`) | the only test of the shipped package with core on a real VM; repeatable before each engine release (pins change) |
| RDC-01…03 | `S/tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts` (gate `RUN_COMPUTER_LIVE_E2E=1` + the test engine's endpoint) | the migration's real Docker CLI interaction (labels, `rm -f -v`, not answering) |
| (helper) | `S/tests/e2e/computers/helpers/test-engine.ts` | one place for the test engine's endpoint, its Docker runner, the stand-in provider package and its catalog |
| (helper) | `S/tests/e2e/computers/helpers/test-engine-host.mjs` | the shared test engine from the real package, outside any node, for the 739/752 suites |
| CEL-11 | `computer-engine-live.e2e.test.ts` | Off during a computer's start (DS-004 step 3), found during execution |
| CEL-10, CEL-12, CEL-13 (round 2) | `computer-engine-live.e2e.test.ts` (helpers `watchProcesses`, `isLimactlStart`, `isHostAgent`, `TestNode.outputMatching`) | Remove/Update during the boot and Update right after the last computer (SR-008/009); C-15's process listing |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| CMP-01…08 | `S/tests/e2e/computers/computer-live.e2e.test.ts` | node gets the stand-in `computer-engine` provider from a test-signed catalog; Docker checks through the engine CLI; header names the engine | assertions unchanged |
| DSK-01…07 | `S/tests/e2e/computers/computer-desktop-live.e2e.test.ts` | `vi.mock` the role with a stand-in; Docker checks through the engine CLI; header | assertions unchanged |
| CFA-01…11 | `S/tests/e2e/applications/application-computers-live.e2e.test.ts` | as computer-live | assertions unchanged |
| MIG-01 | `S/tests/e2e/computers/sandboxes-migration-live.e2e.test.ts` | container on the engine's Docker; the node's PATH `docker` shim to it; header | assertions unchanged |
| (fixture) | `S/tests/fixtures/agy-failure-cli.mjs` | `client.callTool(params, options)`: the timeout was passed as a third argument, which `@modelcontextprotocol/client` 2.x ignores, so `AGY_FAKE_TOOL_TIMEOUT_MS` did nothing and every scripted tool call gave up at the client's 60 s default | found when the first `create_computer` (about 130 s with the image pull) was cut at 60 s; also affects `teammate-delivery-task-closure-race.e2e.test.ts`, which sets the same setting |

## Durable Coverage To Remove

None beyond the implementation's removal of the Docker Desktop gate tests (checked in AE-12).

## Desktop Application Validation Plan

- Desktop framework / shell: Electron + Nuxt renderer; embedded server.
- Testing guideline, README, or development instructions used: TESTING.md (Isolated desktop instance; Fresh-start build); `docs/isolated-app-instances.md`; lessons on the packaged instance's `server-data/.env` (autobyteus-516).
- Web-equivalent behavior: the Extensions page card (text, Install with progress, On/Ready, Remove).
- Shell-specific or lifecycle behavior: none changed; the embedded server starts the engine's part.
- Chosen validation approach: one journey in the isolated packaged instance built by AE-11, after the node-level cases.
- Server/frontend setup: the catalog URL, public key and the downloads folder in the instance's `server-data/.env`.
- How the run avoids disturbing the running desktop application: an isolated instance with its own data root (`/private/tmp/ab770i`), stopped with `isolated-app stop`; the founder's AutoByteus is never touched.

## Live Environment And Fixture Plan

- Startup order:
  1. Builds (server, then integration prepare).
  2. AE-10 whole E2E.
  3. The VM cases, after the evidence decision: CEL-09 → CEL-02 … CEL-08 → CEL-10.
  4. The shared engine for the 739/752 suites; images pulled.
  5. PLC, RDC, MIG, CMP, DSK, CFA, one at a time.
  6. UI-01.
- Environment choices that materially affect the run:
  - `env -i` with an allowlist.
  - TMPDIR `/private/tmp/ab770t` (short).
  - Data roots under `/private/tmp/ab770w/autobyteus-server-ts/tests/.tmp`.
  - The downloads folder `/private/tmp/ab770p3/downloads` (P-3's verified files).
  - One VM at a time.
- Health / readiness checks: the extension item settles; `docker info` through the engine CLI; computer `ready`.
- Seed data / fixtures: catalog entries; released-shape records for RDC; test disk image for R-F.
- Test identities: launch owner credentials from the helpers; no real accounts.
- Requirement-linked journeys: the cases above.
- Evidence to capture: value-free JSON per case, process listings (`ps` lines filtered to the instance path), mounts, logs, timings.
- Owned processes and temporary state to clean up: test nodes, VMs (Remove, then the exact instance path), `/private/tmp/ab770e`, `/private/tmp/ab770t`, `/private/tmp/ab770i`, the disk image and its mount, the fresh-start clone. The founder's `~/.lima` and `~/Library/Caches/lima` are checked absent before and after.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Every VM case (CEL-02…CEL-11, RDC, PLC, CMP, DSK, CFA, MIG, UI-01) | needed the founder's yes for a VM on his Mac | — | No | decided: DEC-012 (option A); the cases ran in the arranged environment |
| AC-001 on "a clean macOS user account" | creating a macOS account needs an administrator | a first-run difference on a fresh account (Gatekeeper/quarantine of the downloaded `limactl`, vz entitlement) | Yes | delivery takes it to the user |
| AC-010, UC-011 (Linux) | T-2, after P-2 | — | No | later round |
| A real upstream download of the ~1 GB pins | DEC-012: the run uses P-3's verified files through the package's own developer setting (still SHA-checked); IMP-11 checked the pins against upstream | a URL that moved | No | accepted by DEC-012 |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| C-4: Remove during an engine start may leave the VM running | round 1: observed (CEL-10 probe); CRR-003 FO-2, resolved in code by SR-008; round 2 reruns as durable CEL-10 | `evidence/api-e2e/CEL-10-probe/` | — |
| Off during a computer's start leaves its record `removing` (DS-004 step 3 not met) | round 1: product failure (CEL-11); CRR-003 FO-1, resolved in code by SR-008; round 2 reruns CEL-11 | `evidence/api-e2e/CEL-run4/` (round 1) | — |
| Two follow-ups shared the ID FU-770-05 (the Solution Designer's Windows idea, sent as autobyteus-792, and my R-B row) | bookkeeping | `follow-ups.md` | renumbered mine FU-770-07 in round 2; `code-review-revision-record.md` (CRR-002/003 text) still names R-B as FU-770-05: the reviewer's document, told in the handoff |
| The first computer on a fresh engine takes about 2 minutes; agents whose tool call gives up at 60 s lose it (R-B) | follow-up FU-770-07 | CEL-03, PROBE-TOOL60 | Solution Designer |
| TESTING.md § Computers still describes Docker Desktop setup | project document lesson | TESTING.md l.493-501 | Solution Designer → founder (report "Lessons for the project documents") |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`. The repository cases and CEL-01 now; the VM cases on the evidence decision.
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`. Two new gated suites, a helper, and four updated gated suites.
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: —
- Notes: DEC-012 received; the VM cases ran in the arranged environment. No Docker Desktop command was run in this round. Added during execution: CEL-11, PROBE-VM60, PROBE-TOOL60/60b; CEL-10 ran as a temporary probe and left the suite.
- Round 2: Proceed `Yes`. Durable changes: CEL-10 (durable), CEL-12, CEL-13 added, CEL-11 tightened, CEL-04's C-15 check. Order: CEL file (one run) → shared engine + node image → PLC, RDC, CFA, CMP → non-live E2E of the changed areas. DEC-012 still governs the VM runs.
