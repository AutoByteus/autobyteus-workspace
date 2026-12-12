# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report.

Paths: `S/` = `autobyteus-server-ts/`, `T/` = this ticket folder, `EV/` = `T/evidence/api-e2e/`, `X/` = the extensions repository (`autobyteus-808-extensions`, branch `codex/autobyteus-808-share-any-folder`).

## Investigation Meta

- Requirements Doc: `T/requirements-doc.md`
- Investigation Notes: `T/investigation-notes.md`
- Solution Revision Record: `T/solution-revision-record.md` (to SR-021, DEC-040)
- Design Spec (required on every route): `T/design-spec.md`
- Supplemental Task Artifacts: `T/shared-folders-flow.md`, `T/product-design-brief.md`, `T/evidence-decision-dec-040.md`, `T/linux-handoff-note.md`, `T/probes/p2/` (fetch.sh, walk.mjs)
- Design Review Report: `T/design-review-report.md`
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Implementation Handoff: `T/implementation-handoff.md`
- Implementation Revision Record: `T/implementation-revision-record.md`
- Code Review Report: `T/code-review-report.md` (CRR-002, Pass)
- Code Review Revision Record: `T/code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `T/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: `/code_reviewer` CRR-002 Pass, ready for API/E2E; Solution Designer's evidence decision DEC-040 (option A with A′-1: real-VM runs on this Mac, test-owned only); the user, directly: "Don't have to wait for the load" (overrides DEC-040's load ≤ 20 wait; every other DEC-040 condition holds).
- Prior Investigation Reviewed: none (first round)
- Latest Authoritative Investigation: this file

Tested commits: superrepo `92cd7ce4c1` (implementation `e49777df4c` + review `a5c1271019` + SR-021/DEC-040 docs), extensions `a0eb4a5`, skills `c30007e`.

## Current Requirement And Design Basis

Agents' computers can share any folder the user lists (C-A, the Shared folders list: AutoByteus-Shared, always shared and made when missing, plus up to 10 added folders, each "Read" or "Read, write"), with each refused place refused by real path (C-A `checkShareable`). The engine's VM mounts exactly the listed folders, AutoByteus-Shared and the computers folder, each at `/host/<r|w><real path>` (C-2 `mountPoint`, `vmPathOf`). A folder added or switched while computers run waits for the engine's restart ("Restart now", or the last computer closing), and an agent gets `PENDING`. The user keeps up to 4 computers (C-B records with `owner`, `applied`, named volumes): `docker start` when nothing changed, a rebuild with the home kept when folders, access, image or port changed; a kept computer With AutoByteus is paired and its node can give an access code; at a new release it is rebuilt from the new image. Agents list computers (`list_computers`), run in a kept one by name, and cannot delete it. The engine updates in place (DS-015, the stamp `engine.json`). Delete removes a kept computer's container and volumes; the engine's Remove forgets kept computers (DS-016b), and the desktop removes their node entries (CR-2). Persisted data: the old `computers/computers.json` is discarded; a stamp without `image` means not set up.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001…UC-007, UC-010…UC-022 (new or changed), UC-008, UC-009 (re-proved).
- Real-use scenarios added from investigating the implemented behavior:
  - UC-014: AutoByteus-Shared deleted while the engine is stopped is made again at the next start (AC-018's edge; the real trigger is the engine's start).
  - UC-017: a file written just before AutoByteus quits (SIGTERM) is kept (AC-025), through the engine's lifecycle stop.
  - UC-022: the access code a kept computer With AutoByteus gives is exchanged at `127.0.0.1:<port>` and its credential still reads the node after a rebuild on a new release (REQ-025).
  - The first computer's image download shows progress in the list (C-E `progress`), and a node image that does not exist refuses `COMPUTER_IMAGE_UNKNOWN` (CR-1).
- Scenarios that fit no listed use case: None.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived`: none tested.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, UC-003, UC-005, UC-013 (share a listed folder by name or path) | New | REQ-001, REQ-005, REQ-011, REQ-015 | real VM: SKL-03, SKL-04; reused units |
| UC-002, UC-014 (AutoByteus-Shared) | New | REQ-006, REQ-007, REQ-017 | SKL-01, SKL-02, SKL-03, SKL-04 |
| UC-004, UC-007 (list, refusals) | New | REQ-002, REQ-004, REQ-008, REQ-009 | SKL-01 on the built node's routes; reused units |
| UC-006 (VM's view) | New | REQ-003 | SKL-03 (findmnt, remount, ls) |
| UC-008, UC-009 (live files, per-computer folders) | Passing through | REQ-005, REQ-010 | SKL-03 |
| UC-010 (computer with AutoByteus) | Changed (record shape, list) | CMP suite | CMP-01…08 on the shared test engine |
| UC-011 (Read, write) | New | REQ-014 | SKL-01, SKL-05 |
| UC-012 (restart to apply) | New | REQ-006 | SKL-05 |
| UC-015, UC-016, UC-017, UC-020 (kept computers) | New | REQ-018…REQ-021, REQ-024 | SKL-06…SKL-08, SKL-11 |
| UC-018 (agent uses a kept computer) | New | REQ-022 | SKL-09 |
| UC-022 (new release) | New | REQ-025 | SKL-10 |
| UC-017 engine update | New | REQ-026, DS-015 | SKL-02 + SKL-11 (older pins → current) |
| Delete / Remove | New | DS-011, DS-016b, CR-2 | SKL-12; desktop CR-2 in the isolated packaged app (DSK-APP) |
| 739/752/770 suites (plain, CMP, DSK, CFA, MIG, RDC, CEL) | Passing through, record path and list changed | implementation handoff | rerun on the 808 package and core |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `SharedFolders`, `ComputerKept`, `ComputerManager`, refusals, images, pulls | IMP-21, IMP-24 units (real temporary folders) | real VM mounts and Docker behavior | built node + real VM (SKL) |
| API / transport / contract | Yes | C-E routes, C-F tools, C-2 `mountPoint` | route units | the built node's routes and the package's start | SKL through the routes and tools |
| Frontend component / state | Yes | Shared folders, Computers list, Remove question | IMP-27 (25 spec files) | whole web suite not run | whole web suite; computers-panel probe |
| Browser integration / user journey | Yes | the panel against `/rest/computers` | IMP-29 rendered | the probe against the single list | `computers-panel-probe.mjs` |
| Authentication / session / permissions | Yes | owner routes; access code | route permission units | exchange at the computer's node | SKL-10 |
| Desktop renderer / web-equivalent UI | Yes | as above | IMP-27 | — | web suite |
| Desktop shell / Electron-specific integration | Yes | `electronApplication.ts` removes nodes on Remove (CR-2), preload | IMP-15 specs | the packaged app with a real engine Remove | isolated packaged app (DSK-APP) |
| Process / lifecycle | Yes | engine restart, node quit, kept start/stop, in-place update | units with fakes | the real VM and Docker | SKL-05…SKL-12, CEL |
| Persisted-data transition | Yes | old `computers/computers.json` discarded; stamp | units | — | reused units (IMP-21, IMP-01) |
| Worker / queue / distributed coordination | Yes | engine queue, Restart now | units | real timing | SKL-05 (QR-003) |
| External integration | Yes | Docker Engine API pull, Lima | units | real pulls, unknown tag | SKL-03 progress, SKL-10 unknown tag |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e` (branch `codex/autobyteus-808-api-e2e`); validation clone `/private/tmp/ab808w` (same commit; short data roots ≤ 65 bytes).
- Project type and runtime stack: pnpm monorepo; Node server (Fastify, GraphQL), Nuxt web and Electron; the Computer Engine extension (Lima, Docker in an Ubuntu VM).
- Project testing guideline path(s): `TESTING.md` (root); the closer package instructions `autobyteus-server-ts/AGENTS.md`, `autobyteus-web/AGENTS.md`.
- Conflicting, missing, or unclear project instructions: TESTING.md § Computers still describes Docker on the host (770 lesson, unchanged); the suites follow 770's test engine. The documented `test-engine-host.mjs` command shares `/Users`, `/Volumes`, `/private` read-only, which the 808 package refuses (no `mountPoint`); updated here.
- Changed build-input paths: None (`git diff --name-only a8d348cd22...HEAD` matches no listed build input). A packaged desktop app is still built from the validation clone for CR-2 (DSK-APP).
- Required environment variables or secrets available: test vault `~/.autobyteus-test/vault` for CMP (relayed turns); no other secret. No key is read from a file or the environment.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Computers, Docker server nodes, Rules | test layers, live gates, node images | test-owned host nodes only; node image = release image + this build's server package; one computer at a time where possible |
| `TESTING.md` § Fresh-start build | build inputs | none changed |
| `T/evidence-decision-dec-040.md` | the evidence decision | real VM on this Mac, test-owned; untouched: the founder's app, `~/.autobyteus`, his home, his Docker nodes and Docker Desktop; cleanup rules |
| `S/tests/e2e/computers/*.e2e.test.ts` headers | each suite's gate and command | env -i, built server, test engine settings |
| 770 `evidence/api-e2e/scripts/` | how 770 ran them | `suite.sh`, node image by `docker create/cp/commit` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| validation clone | `/private/tmp/ab808w` | `pnpm install --frozen-lockfile`, `pnpm build` | Node 22 | build log | deleted by exact name at the end |
| shared test engine | `/private/tmp/ab808e` | `S/tests/e2e/computers/helpers/test-engine-host.mjs --dir /private/tmp/ab808e/d --short-dir /private/tmp/ab808e/v --share-rw <S/tests/.tmp> --share-rw <TMPDIR> --remove` | VM: all CPUs, half the memory | prints the three settings | SIGTERM: stops and deletes the VM and both folders |
| each SKL/CEL node's own engine | the node's data root | the suite installs it through the node's Extensions | as above | the suite | Remove through the product; failsafe `limactl delete` by exact folder |
| isolated packaged app | a test data root under `/private/tmp` | built from the clone | its own data and HOME | window and its node | quit; data deleted by exact name |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| engine package | `TestExtensionCatalog` (test-signed loopback catalog) | never the real catalog | in memory |
| pinned and older files | `T/probes/p2/fetch.sh` → `/private/tmp/ab808d` | each SHA-checked | deleted at the end |
| node images | `EV/scripts/node-image.sh`, `node-images-skl.sh` in the test engine; archive `/private/tmp/ab808t/node-images.tar` | built from this build's dists over the published `1.5.16-beta.5` | gone with the VM; archive deleted |
| test disk | `hdiutil create/attach` in the suite | under `/Volumes`, a test name | detached by the suite |
| test homes | `mkdtemp` under TMPDIR | no `AutoByteus-Shared` at start | removed by the suites |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Discard or Rebuild` (old `computers/computers.json` is not read; a stamp without `image` is "not set up").
- Design-spec and implementation-handoff references: design-spec "persisted-data decision"; implementation handoff Persisted Data Transition Check.
- Representative existing-data setup and required behavior: covered by the units (IMP-21: an old file is ignored; IMP-01: a stamp without `image` installs again). The real VM runs start from empty data.
- Evidence planned: reuse IMP-21 and IMP-01; SKL-02 installs on a clean data root.
- Migration-specific completion/recovery scenarios: N/A.
- Upstream ambiguity or reroute required: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `S/tests/e2e/computers/helpers/test-engine-host.mjs` | starts the shared test engine with `hostFolders` without `mountPoint` | C-2 | Needs Update | the 808 package's `mountPointOf` refuses a missing mount point | add `/host/<r|w><real path>` mount points; the doc names the folders to share |
| `S/tests/e2e/computers/computer-engine-live.e2e.test.ts` CEL-02 | status text "Stopped: starts when an agent creates a computer" | X `TEXT.stopped` changed in 808 | Needs Update | `X/computer-engine/server/index.mjs` | text "Stopped: starts when a computer starts" |
| CEL-03 | shares a disk folder by `{path, name}`; VM mounts `/Users`, `/Volumes`, `/private` | REQ-001, REQ-003, C-2 | Needs Update | `{path}` outside the list is NOT_LISTED; the VM now mounts `/host/r|w<path>` | add the disk folder to the list, ask by name; expect the three 808 mounts |
| CEL (whole file) | `TestNode` and the engine helpers inside the file | — | Needs Update (refactor) | the new SKL suite needs the same node | moved to `helpers/engine-test-node.ts`; CEL imports them |
| CEL-01, 04…10, 12…13 | engine lifecycle | 770 | Still Valid | — | rerun |
| `computer-live.e2e.test.ts` CMP-01 | shares `fixtures/shared` by `{path, name}` | REQ-011 | Needs Update | not listed → NOT_LISTED | the folder is `<home>/AutoByteus-Shared/inputs`, asked by `{name}`; result has `access: "read"` |
| CMP-02…08 | node kind, pairing, relay | 739 | Still Valid | — | rerun |
| `plain-computer-live`, `computer-desktop-live`, `sandboxes-migration-live` | updated by the implementation (record path, owner, list) | — | Still Valid | handoff; PLC, DSK, MIG passed on the first run | rerun on the 808 engine |
| `remove-docker-desktop-computers-live.e2e.test.ts` RDC-01, RDC-03 | read the records at the old `computers/computers.json` and expect them gone after the release | design-spec "Discard or Rebuild" (the old file is neither read nor deleted) | Needs Update (found by running: `EV/RDC/run.log`, 2 failed, containers, volumes and peer correct) | the records are in `computer-lists/computers.json`; the old file keeps its records | `records()` reads the new list and expects it empty; `releasedRecords()` shows the old file kept, as designed |
| `application-computers-live.e2e.test.ts` CFA-02, CFA-11 | `lastUsedAt` and the node's computer IDs read the old records path | C-B record path | Needs Update (found by running: `EV/CFA/run.log`, 9/11; `usedAtStart` null, `listedBefore` false) | the records moved | both read `computer-lists/computers.json` |
| `autobyteus-web/tests/e2e/computers-panel-probe.mjs` | panel on the single list | C-E | Still Valid | handoff | rerun |
| server and web units, integration | per IMP-* | — | Still Valid | implementation handoff | reused (see Planned Cases) |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| AE-R1 | all units | server units | Reused | IMP-05, IMP-21, IMP-24 | same commit (implementation `e49777df4c`; review commit `a5c1271019` changed only docs and the files CRR-002 checked; IMP-21/24 ran after it) |
| AE-R2 | extensions | package units | Reused | IMP-01 (`a0eb4a5`, 59/59) | same commit |
| AE-R3 | Electron, web specs, typechecks, guards, rendered | web/Electron | Reused | IMP-15, IMP-17, IMP-25, IMP-26, IMP-27, IMP-29 | same commit |
| AE-01 | typecheck after test edits | server tests | Durable | `node ./scripts/typecheck.mjs` in `S/` | the new and changed test files |
| AE-02 | integration | server integration | Reused | IMP-08/09 | same commit |
| AE-03 | whole web suite | web | Existing Test | `pnpm -C autobyteus-web test` (vitest) | never run on this commit (handoff) |
| AE-04 | non-live server e2e of the changed areas | server e2e | Existing Test | `vitest run tests/e2e` (live suites skip without gates) | routes and tools end to end in process |
| SKL-01…12 | see the suite header | built node + real VM | Durable | `EV/scripts/engine-suite.sh SKL S/tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts` (env -i, the gate settings) | the reviewer's live list; DEC-040 |
| CEL | AC-001 disk, 770 lifecycle on the 808 package | built node + real VM | Existing Test (updated) | `EV/scripts/engine-suite.sh CEL S/tests/e2e/computers/computer-engine-live.e2e.test.ts` | the package changed (C-2, stamp, update) |
| PLC, CMP, DSK, CFA, MIG, RDC | 739/752/770 on the 808 core | shared test engine | Existing Test | `EV/scripts/suite.sh <NAME> <file>` | the record path, owner and list changed |
| PANEL | Computers panel | browser | Existing Test | `node autobyteus-web/tests/e2e/computers-panel-probe.mjs --image=<plain>` | the panel on the single list |
| DSK-APP | CR-2, Open its AutoByteus, the Remove question naming kept computers | packaged desktop app, isolated | Journey | packaged build from the clone; isolated data root and HOME | Electron main's Remove → node entries removed |

- Test progress log needed: Yes (`T/api-e2e-test-progress.md`).

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| SKL-01…12 | `S/tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts` | the real VM's mounts, access, restart, kept computers, release change, update and Remove have no live coverage; units use fakes |
| (helper) | `S/tests/e2e/computers/helpers/engine-test-node.ts` | the built node with the real engine, shared by CEL and SKL |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| (helper) | `helpers/test-engine-host.mjs` | C-2 mount points | doc comment names the folders to share |
| CEL-02, CEL-03 | `computer-engine-live.e2e.test.ts` | status text; list + name + `/host` mounts | helpers moved out |
| CMP-01 | `computer-live.e2e.test.ts` | the shared folder in AutoByteus-Shared, `{name}`; `access` | — |
| RDC-01, RDC-03 | `remove-docker-desktop-computers-live.e2e.test.ts` | the new records path; the old file is kept (`releasedRecords`) | stale assertion found by the first run |
| CFA-02, CFA-11 | `application-computers-live.e2e.test.ts` | the new records path | stale assertion found by the first run |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron (`autobyteus-web/electron`).
- Testing guideline, README, or development instructions used: TESTING.md § Fresh-start build (desktop command), `autobyteus-web/AGENTS.md`.
- Web-equivalent behavior: Shared folders and Computers panels (web suite, probe).
- Shell-specific or lifecycle behavior: CR-2 — after the engine's Remove, the desktop removes the kept computers' node entries from Settings → Nodes; "Open its AutoByteus" opens a controlled node's window.
- Chosen validation approach: a packaged app built from the clone, started with its own data root and HOME (the founder's running app and `~/.autobyteus` untouched), driven through its UI and its node.
- Server/frontend setup: the packaged app's own embedded node.
- How the run avoids disturbing the running desktop app: separate data root and HOME, separate app bundle path, its own ports; no single-instance lock shared with the founder's app (checked before launch).

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: shared test engine (`test-engine-host.mjs`) → node images → PLC, MIG, RDC, CFA, CMP, DSK one at a time → stop the test engine (`--remove`) → CEL → SKL → DSK-APP. One heavy run at a time.
- Environment choices: `env -i` with PATH, HOME, USER, LOGNAME, TMPDIR; data roots under `S/tests/.tmp` in the clone (≤ 65 bytes); the downloads folder `/private/tmp/ab808d`.
- Health / readiness checks: the engine host's printed settings; the suites' own waits.
- Seed data / fixtures: test homes, a test disk, a test site on loopback (a lasting cookie for the login).
- Test identities: the built nodes' launch owner credentials (in memory); the access code's credential (in memory, never printed).
- Requirement-linked journeys: the SKL cases.
- Evidence to capture: one JSON per case, the node output (credential lines removed), run logs.
- Owned processes and temporary state to clean up: the VMs (through the product, or `limactl delete` by exact folder), `/private/tmp/ab808w`, `ab808t`, `ab808d`, `ab808e`, `skl-outside-*` made by the suite (removed by it), the isolated app's data root.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| AC-001 `/opt/<t>` and AC-009/AC-016 `/opt/<t>` on the real Mac | `/opt` is root-owned; DEC-040 moves it to the final Mac run | a path outside the home and disks behaves like `/private/tmp/<t>` (same rule: outside the home and other disks) | Yes (final Mac run) | DEC-040 |
| AC-012 (Linux) | the Linux PTM's run | — | No | Linux PTM |
| AC-007 Finder opens AutoByteus-Shared | by hand on the Mac | — | Yes | final Mac run |
| the final Mac run on the final package | release gate | — | Yes | DEC-040 |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: Yes (added SKL and the helper; updated test-engine-host, CEL-02/03, CMP-01, RDC-01/03, CFA-02/11)
- Reroute Required Before Validation Execution: No
- Recommended Owner If Reroute Required: —
- Notes: the base image for the node images is the published `1.5.16-beta.5` (the release this branch is built on; DEC-040 named beta.3); no dependency or Prisma change since beta.3, so this build's dists over it run this build.

## Execution findings and adjusted plan

- CEL-11 Needs Update: `docker run` + 10s now observes *ready* because CR-1 pulls via Engine API first (CEL/CEL-11.json). Observe `starting` with actual byte progress; rerun CEL-11 then CEL-10 (its cleanup).
- SKL is sequential, not twelve independent environments. Corrected fixture assumptions in SKL/r2 (see Cases). r3 observed a real startup refusal on the older test pins after a folder edit and engine restart, followed by repeated failed starts. r4 interrupted after 09; retain partial JSON as observations only. Continue on that exact test-owned machine by restarting its node, waiting for the startup sweep, restoring the local test login, then 10–12 with unchanged assertions. Never reuse that temporary continuation on another machine.
- Add SKL-R (UC-006/012/017, DS-002, AC-004/006/021): separate the VM startup symptom from the retry path. After Docker did not answer at start and the kept computer returned to stopped, a user adds a folder, then retries once Docker answers. Check the real engine package's generated mount plan against what core claims it applied. Use the existing manager harness and extension's scripted Lima/Docker fixture to control that one service outage without provoking host load. This is diagnostic only, not a VM substitute.
- Whole web suites use separate --run --maxWorkers=2 commands; server E2E uses the root pnpm test:e2e with a clean resolved HOME. Where a product finding stops this round, outstanding gates stay required next round.
- SKL-01 only: add the exact 20-deep QR-001 case and .ssh copy on test disk, and preserve the literal .. segment (path.join normalized the earlier input before the POST). No install or VM needed.

## API-REV-002 delta — CRR-004

- Reviewed fix IR-003 49e54cf513, CRR-003 + CRR-004, 273a6499b8, X d2bf61e, skills c30007e. Same requirements, investigation, design, SR-021, DEC-040, TESTING.md and package instructions. Prior complete read applies to unchanged files. Re-read changes from 92cd7ce4c1. The owner's explicit 13:55 instruction supersedes waiting for load, not serialization, host isolation or cleanup. No release, signing of the app, host install or publication.
- 6f0944bacb is the union of b6caffac3c (30493eb648 tests + CRR-003) with 273a6499b8. Same content for CRR-003 on both branches before CRR-004; take latest review docs, no source conflict; diff to 273a6499b8 only test paths and prior validation ticket files. Not a new target-base merge. IMP-30/31/32 cover new package and core, guards and server typecheck; retain unaffected prior results for shared engine stand-in, panel, other server/web units, guards and integration. No build input change. Cheap typechecks on the combined tree. No rerun of already-proven whole suites.
- CR-6 / S-7 under UC-006, UC-012, UC-017 (DS-002 C-2) resolved by implementation; verify F-808-1 with unchanged SKL-R diagnostic first (provider stopped as well as requested vs applied vs actual mounts). Then SKL-08/09 on real VM in one sequential live SKL-01…12 (new images built from the current tree). If timeouts recur collect only test VM Docker journal and host agent logs; initial r3 outage not attributed. Check affected real-engine lifecycle. No repeated broad live agent tests.
- Open checks: AE-03 Nuxt and Electron one at a time (2 workers); AE-04 isolated server E2E; mobile applicability; QR-002 two vs twelve mounts (same VM/pins, clean stops); DSK-APP isolated current package, registry and native actions. No production code changes. Test-owned files only. Critical gaps go to failure review or evidence decision; Linux and final owner gate stay separate.

- AC-007/008 proof adjustment: no native Finder/clipboard side effects on the user's session. Add durable SharedFolderRow.spec.ts to AE-03's renderer coverage: mount actual menu, row and store, click Open and Copy for shared and added entries, assert complete path at both platform seams, Remove only on added entries. Native Finder itself stays at final Mac by hand. Replaces overwriting the user's clipboard with a throwaway path.
- Mobile shell included: shared localization, agent list and workspace components enter the renderer. No conversation, hydration or run-history order change. QR-002 through the real package, also prove Running with changed mounts in a real test guest and no reboot on identical list.

- SR-022 DEC-041 (1232126e22), received 17:48: AC-012 belongs to the Linux build's gate, not to 808; no risk waiver. FU-808-05 belongs to Solution Designer. Reuse IMP-30 C-2 and IMP-31 real temporary-folder units. Check the Linux list and vmPathOf in the built JS in our disposable Linux container, with no network or binds, in addition to those checks. This is not a Linux-host VM run.

- SR-023 fd8519f495 (wording only, received during SKL): SKL-03 has three added entries for coverage and asserts five mounts. Extend the QR-002 real VM's CR-6 transition to exactly two added (RO and RW) plus shared and computers. Check exact four guest virtiofs targets, visibility of test markers and absence of anything else from test home/data; guest root write refused even after remount. No host files used.

- Plan delta 18:06: SKL-11 failed in the real package Update (not CR-6). Stop broad gates for failure-origin review as in round one, but finish the new renderer assertions and focused QR-002/CR-6/SR-023 and DEC-041 evidence on this candidate. No blind SKL rerun. AE-03 whole suites, AE-04, phone, DSK-APP and other affected lifecycle checks stay required.

- Added SKL-11-card diagnosis: render the real extension card with the observed SKL-11 item (update available, installed 1.0.0, status message returned by the update route). Capture the rendered text for comparison against the negative AC-027 clause and design's Update fails midway row; do not make a keyword test out of prose or permanently pin a transient fault.
