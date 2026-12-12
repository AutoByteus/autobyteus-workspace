# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report.

Paths: `S/` = `autobyteus-server-ts/`, `T/` = this ticket folder, `EV/` = `T/evidence/api-e2e/`, `X/` = the extensions repository (`autobyteus-808-extensions`, branch `codex/autobyteus-808-share-any-folder`).

## Investigation Meta

- Requirements Doc: `T/requirements-doc.md`
- Investigation Notes: `T/investigation-notes.md`
- Solution Revision Record: `T/solution-revision-record.md` (through SR-027, DEC-045 at efa4fc5d82; DEC-040 and DEC-041 still apply)
- Design Spec (required on every route): `T/design-spec.md`
- Supplemental Task Artifacts: `T/shared-folders-flow.md`, `T/product-design-brief.md`, `T/evidence-decision-dec-040.md`, `T/linux-handoff-note.md`, `T/probes/p2/` (fetch.sh, walk.mjs)
- Design Review Report: `T/design-review-report.md`
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Implementation Handoff: `T/implementation-handoff.md`
- Implementation Revision Record: `T/implementation-revision-record.md`
- Code Review Report: `T/code-review-report.md` (CRR-013, Pass; CR-11 open Low; also api-e2e-test-review-report.md through CRR-012)
- Code Review Revision Record: `T/code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): delivery-revision-record.md and release-deployment-report.md on codex/autobyteus-808-share-any-folder (untracked, read in place)
- Relevant Delivery Revision IDs: DR-001 and DR-002 (base conflicts, Local Fix); DR-003 (Design Impact, host contract)
- API/E2E Revision Record (created after the first completed result): `T/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-006`
- Current Investigation Round: 6 (IR-008, ARCH-REV-004, CRR-013 after CRR-012 and DR-003; see deltas at end)
- Initial trigger: `/code_reviewer` CRR-002 Pass, ready for API/E2E; Solution Designer's evidence decision DEC-040 (option A with A′-1: real-VM runs on this Mac, test-owned only); the user, directly: "Don't have to wait for the load" (overrides DEC-040's load ≤ 20 wait; every other DEC-040 condition holds).
- Prior Investigation Reviewed: API-REV-001 through API-REV-005, including F-808-1 and F-808-2, both resolved. Round 3: /code_reviewer after the full update-path re-audit. The subsequent receipt in 3146d2047d only updates implementation records, not the validation tree.
- Latest Authoritative Investigation: this file

Initial tested commits: superrepo `92cd7ce4c1` (implementation `e49777df4c` + review `a5c1271019` + SR-021/DEC-040 docs), extensions `a0eb4a5`, skills `c30007e`.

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

## API-REV-003 plan — CRR-007, IR-005 / SR-025

- Reviewed implementation aaec5ea6ea and review 5168fb45c4, X 7990933, skills c30007e. Read deltas after 273a6499b8 through ARCH-REV-003, IR-004/005 and CRR-007. CRR-006 superseded without execution. Carry unchanged investigation, full baseline upstream package, root TESTING.md, AGENTS.md and package instructions. Large/High; DEC-040 with owner's load override (not a concurrency override), DEC-041, SR-023 and DEC-043. Same safety and cleanup limits. No Linux handoff here. No new compatibility path; earlier discard/rebuild decisions stand. New valid stamp value has one reader; check on disk and through start/update, not a migration.
- Merge 97c70c5a71 = a17ddc74bc (API-REV-002 + CRR-005) + 5168fb45c4. Review docs identical at a17ddc74bc/acbe44fbdc, only conflicts, took latest docs. Relative to reviewed commit: API tests and evidence/records only. Relative to API-REV-002: core extension manager/installer, item/GraphQL, engine notice, catalog, generated fragment, specs and docs; X stamp and package tests. No target-base merge. Intersection: test nodes, update, startup, removal, Settings card. No changed registration lists. No product decision in merge.
- First F-808-2 / CR-7, UC-017 (AC-027), S-8/S-9 C-D/C-J DS-015 and UC-024 extension lifecycle. SKL-11: test catalog old/current, real package/VM, kept Research with notes and test login. Make only the stopped test VM disk temporarily inaccessible at boot during Update, restore its mode unconditionally. Observe all changed pins marked replacing, image and disk identity, not ready, start refused, extension card detail/steps from actual GraphQL and retry through Update clearing the notice and restoring current versions, same VM, login and files. SKL-11-card uses real renderer on captured payloads, not an end-to-end Electron click. No forced timing, no attribution of the prior SSH timeout. Keep full host-agent logs locally on recurrence. Temporary probe only: machine-specific failure setup; ordinary live SKL and IMP-40/42/45 are durable. No stale change to normal SKL success assertions.
- Reuse the unchanged prior supported folder, account, agent, stream and Linux rules cases (round 2 including CR-6, QR-002 and real mounts); update/delete and affected CEL lifecycle checks on this candidate. Reuse IMP-40…46 per implementation logs and CRR-007; injected publish errors accepted at unit boundary. No contrived S-10. No new durable test gap identified. Typechecks and codegen:check on union. Whole gates pending AE-03, AE-04, AE-05 and DSK-APP as planned. Fresh-start Mac required now (generated/graphql.ts): separate --no-local clean clone, frozen install alone then arm64 packaging and workflow verifications; use it for DSK-APP. No signing or release.
- SKL-11 also checks a pre-marker download failure separately after the successful retry: withhold one pinned test download from the next test catalog release, restore it, check last installed stamp and actual working version, login and files, then Remove. Complements IMP-40. No package code changes.
- Review of DSK-APP draft against NodeManager.vue and pages/nodes.vue: target the actual /nodes?nodeTab=manage page (not a nonexistent Settings query section); require visible management panel and populated rows for negative as well as positive checks. Verify executable under Z/electron-dist and data root and port before CDP. CEL-09,02,03,07,12,13,08 in suite order: interrupted install, setup and active computer needed for same-pin update, stop/boot races with Update, Remove. Prior CEL-01,04…06,10,11 cover unchanged refusal, idle, shutdown/off/removal bodies, no broad rerun. Common install/swap also covered by SKL and server E2E.
- DSK-APP also require a visible connected desktop and nontrivial canvas for each Create and for explicit Open, then the matching running computer back in Settings. ComputersManager.vue auto-opens the Computers tab when create finishes; sampling only a running row in Settings could miss the transition.
- AE-03 Nuxt skips two packaged artifact checks without a package in W. Run just those files after DSK-APP-build in Z; private network pairing gate unrelated.
- AE-05: diagnose MSP-83-5 before any durable edit. Phone A Continue, phone B Switch and continue (two independently paired clients). Their Playwright clicks race with the first accepted turn closing both cards. Whole-run B control initially visible then detached; scripted Codex recorded A's continue. No diff from a8d348cd22 in the test, turn card, client stream or continuation. Reproduce in a temporary W-only timing probe, observe B's buttons on either side of A's acceptance. This tests the harness, not a contrived product finding. If confirmed fixture race, TESTING.md rules 9/12: separate baseline test fix, no product changes or weakened assertions; rerun just MSP-83-5.
- Confirmed baseline fixture issue (AE-05-timing): after A's Continue alone, B's picker goes from open and enabled to absent, one turn, in 176 ms. TurnFailureSegment.vue shows the picker only while the failed message is last and not continued. Repro matches the original Playwright detached target and the same-thread turn log. Two async locator.click calls do not guarantee two commands. Validity: Needs Update, one separate baseline test edit per TESTING.md §9/12. On this run's two phone sockets only, hold real outbound CONTINUE_TURN frames until both clicks send, assert one per phone, release back-to-back in each order. No replies or UI faked. Preserve one-turn and both cards' original assertions; no run/stream/product change. Targeted retry only; no unrelated task or waived failure.
- Separate baseline test commit 5e9b989630, probe file only. W restored after focused case; fresh Z clones W at 97c70c5a71 with no other test change. No changed program, build input, test registration, or production renderer since the earlier gates. FU-808-06 is separate from the Playwright timeout.
- DSK-APP-build: isolated HOME resolved pnpm store to pkg-home/Library/pnpm/store/v10 rather than the frozen install store in node_modules/.modules.yaml. For r2, start again in a fresh clone and use the same explicit store for the build (verified pnpm store path in both environments); no preparatory builds or project changes.
- DSK-APP-open-Lab: record the window context and require the UIS-006 empty title and New agent in the new window when Lab has no agents (CR-5, SR-020, DEC-039, UXJ-007); look at actual initial contents before interpreting a mismatch. Also inspect the stopped computer label on Nodes before opening.
- DSK-APP-install: the Install succeeded, but the probe did not click Show settings (ExtensionCard.vue:154-155 gates the slot). Add the user step before looking for panels, resume in-place, not a second Install.
- DSK-APP-open-Lab: the existing window path opened the correct remote entry but went to Chat with Daily Assistant. Before the stop, Lab showed 1 Agent. DEC-039 is conditional on **no agents at all**, not just no user-created ones. Check the real Agents page in that same window without altering its data; retain the initial state for UXJ-007 comparison and check whether it has the built-in agent (built-in-agent-registry.ts). For negative Nodes snapshots use the actual node-list-empty and paired-list-empty signals (NodeList.vue:15,52), not an unrelated remote node: the embedded node is not a remote row.
- DSK-APP offline receipt check: correlate live rows, entry IDs, window context, both destructive confirmations and list results across separate CDP sessions; do not read credentials or collect uncontrolled screenshots. Treat DEC-039 empty as conditional, not as the landing page for a populated node.

## API-REV-004 — DR-001 base conflict resolution (CRR-009 / IR-006)

- Trigger: /code_reviewer. Reviewed IR-006 base merge 3d8ddd65d6 (fc62797871 plus 441b6f8666), X 7990933, skills c30007e. Local API branch fast-forward from CRR-008 43e9ecb7e7 to ce0090cf94, no further non-ticket delta. Untracked delivery-revision-record.md and release-deployment-report.md read in the implementation worktree; preserve there. Authority unchanged SR-025, DEC-040/041/043, ARCH-REV-003. R3 and CRR-008 existing proofs stand outside recorded intersections.
- Follow implementation-handoff.md “Base merge (round 6, DR-001)” and shared/reusing-test-results.md. Updated TESTING.md rules apply. Reuse cheap gates and affected units/specs IMP-47…53/56…59, 14 unaffected files IMP-55; recheck IMP-54 and its blocked five, built configuration E2Es, merged MSP-83 cases after rebuilding, CFA and SKL-09 on a DEC-040 isolated real engine. No new durable test planned. Check setup authority before dependency work.
- DEC-044, SR-026 f6e346bf98 clarified in 786ec28d95: owner direction on load unchanged, one heavy job at a time. Frozen pnpm workspace in W only, offline first then locked missing dependencies only; test:integration:prepare itself rebuilds server, SDK and contract 7 package. Isolated integration and E2E processes; no host tooling install. Decisions and review receipts only on implementation branch after ce0090cf94.
- Scope from the four-group merge plan, no new product requirements. (1) IMP-47…53/56…59 current cheap checks, migration and impacted test results stand. No new import/build job from 808's resolutions; actual mobile merge identical to 441b6f8666; no repeat of the full release matrix or whole suites. (2) MSP-83 resolves the phone conflict; use the six cases from the merged file, including its response-frame assertions. Studio and standalone composition intersections: MERGE-prepare (also the server build), MERGE-int and MERGE-app. (3) CFA, all eleven grouped cases on the new contract 7, application startup and ownership. SKL-09 focused temporary setup reusing the actual test body, first add alpha and inputs and seed a live kept Research; new tooling only in W. (4) IMP-53 includes the computer-kept application exclusion and updated owner permissions, IMP-55 the binding queue/worker stack; MERGE-app runs the two built configuration E2E files at their real entry points. No provider, click, new release or signing gate.
- DEC-044: default-store offline install succeeded. Test homes, settings and server fixtures in W/D, direct test host only with narrow D/cfa-tmp and S/tests/.tmp shares. Use only current four pin lines of the P-2 fetch script, no old-pin Update recheck. One VM at a time; stop/delete via product and helper.
- AC-023 extra negative (CFA-DS013): IMP-53 includes the negative unit but a fake run lookup cannot establish the new merged Studio wiring. In the same disposable guest after CFA, launch a separate built Studio with the unchanged CFA harness and two contract-7 packages, create a kept Research via the user API, stop it, have an actual application agent request it by name. Require COMPUTER_NOT_YOURS, still stopped, absent from app list and no host Docker calls. Complement the unchanged positive SKL-09 body against a separately installed engine. No new permanent CI timing or coupling.

## API-REV-005 — DR-002 second base advance, IR-007 / CRR-011

- Trigger /code_reviewer. Take 38db0eeebc (c69052d922, product-identical to API-REV-004 3d8ddd65d6, plus 5e81330a61). Extension 7990933, skills c30007e. Local API tip fast-forwarded from CRR-010 to 0dda869e97 including IR-007 and review docs. Same requirements SR-026, design, LEGACY and persisted state decisions, root TESTING.md and package instructions. No new lockfile, release build input at the intersection or test foundation change. Use the existing four-group plan in implementation-handoff.md “Base merge (round 7, DR-002)” and unchanged earlier proofs. No unresolved product failure to recheck.
- Reused IMP-60…69 (this merge), including locale guards and both sides' specs for result shapes, cards, computers, remote delegation and agents. Same eight durable 808 tests, PANEL, CMP and DSK probes Still Valid. No change to a requirement or stale assertion. No new durable test; the temporary setup only binds an existing repository probe to a test-owned guest, not a second version of the probe.
- CMP-03/06 and DSK-06 (computer-peer delegation, access, files and idle lifecycle): compare caller arguments, parser, remote dispatch, receiver, launch resolution, relay, usage and cleanup to 778's explicit choice branch. Assess whether the prior observed no-choice behavior plus merged repository tests suffice. Preserve the final CMP run on the founder's separate Mac gate; no live provider calls here.
- PANEL CP-02 (UC-024; supports UC-015, AC-019/024): the incoming result extraction and ToolCallIndicator meet the 808 computer list and Open path. Require a single Open on the successful create_computer, none on the executing card, then disconnect and click and see a new View stream for that particular ID. Use the full existing single-journey computers-panel-probe.mjs (no case switch); browser, Nuxt, actual VNC in the isolated VM, stub list and connection bridge. No claim about authorization from that stub.
- DEC-040 plus load override; no host programs or package installs (DEC-044's clone install was specific to DR-001). Use a new private clone at 38db0eeebc with isolated copies of the implementation worktree's existing dependencies and web contract dists; current checked pins, one test engine at a time, no host Docker or installed app. Clean up the page/container, test guest via helper --remove and scratch by exact path. No new desktop package, worker, migration, phone or recovery proof needed on this intersection.
- Setup detail: leave the three tracked contract dists in W; copy only the two untracked application SDK dists. Web uses cached 10.28.1, root 10.28.2. Both present locally; no fetch/install. No change to a test. Mobile-turn-failure-cases.mjs differs from beta.7, including tighter frame capture and switch verification in MSP-83-5, but is exactly the incoming base 5e81330a61 version. No 808 edit left there; do not extend R4's execution claim to the new base probe (IR-007; IMP-67 checks mobile case IDs).

## API-REV-006 — DR-003 released host contract (SR-027, DEC-045)

- /code_reviewer, IR-008 / CRR-013 after ARCH-REV-004. Fast-forward from API-REV-005 through 6fc6cc5320 (its receipts, CRR-012) to e69fa6cbb3. Validation pair b107081ab4 + X eeb89b5; skills c30007e. Read the DR-003 delivery records in place, approved SR-027, C-2 version boundary and guidance, review and implementation deltas incl legacy removal and persisted-data checks. Same TESTING.md, AGENTS.md, shared reuse rules, DEC-040 and load override. No new base merge, build-input change or altered persistence. CR-8/9/10 fixed (comment, log, import move); CR-11 wording only.
- First address DR-003: reuse IMP-70's check of the actual three released tags, IMP-71…76/78/79/81 on reviewed code incl role parser and packer negatives and moved import. IMP-77/80 are not strict passes; the changed upstream branch awaits delivery integration. Reuse earlier API results except where the new version boundary meets real installation and start. No new phone, provider, desktop or VM upgrade run: no other change reaches those behaviors, package executable differs only in comments. No fallback or old-engine reader. Stand-in helper and CEL refusal fixture updated by IR-008 (4 and 5 respectively), Still Valid; recheck CEL-01 on a fresh isolated built node. Earlier eight API test paths remain valid, no additional durable coverage planned.
- SR-027 / REQ-012, AC-004/005, UC-006/014: SKL-02/03 focused final-pair probe. Use current package unmodified from X in a verified test-only catalog, actual GraphQL offer and Install, two test-owned listed folders outside the node home and data, one Read and one Read, write. Create a plain computer through the node. Require exactly four VM shares incl AutoByteus-Shared and computers, exact paths and modes, guest root RO write denial even after remount attempt, host-owned RW write through the computer. Check no unrelated host root, home/data siblings or marker, no host Docker. Destroy and Remove through the product. Temporary probe only: the durable SKL-03 has a third added folder and old-pin prerequisites, and QR-002 alone bypasses app discovery. No change to those tests.
- W=/private/tmp/ab808w detached on reviewed code. No package install: private copies of existing local dependencies and generated prerequisites, rebuild the server, no user app or Desktop, no real provider. New engine and all test data disposable. No release catalog, release signing or publication.
- SKL-03 fixture correction: the first probe requested write access on a path under the test temp root outside HOME. REQ-014 permits Read only there (computer-folder-refusals.ts:148, shared-folders.ts:135). Correct the test setup, not the product. Repeat that PATCH as an explicit negative for alpha; use the existing SKL disk setup with hdiutil and the disposable /Volumes path for inputs. Keep home and node data otherwise unlisted. Fresh Install required as the failsafe removed the first VM.
