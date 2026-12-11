# API/E2E Execution Coverage Report — autobyteus-770 T-1 (macOS, Apple silicon)

The run record and the result. The plan is `api-e2e-coverage-investigation.md`; the history is `api-e2e-revision-record.md`.

Paths are relative to the validation clone `/private/tmp/ab770w` unless they are absolute; `EV/` = `tickets/in-progress/autobyteus-770-computers-without-docker/evidence/api-e2e/`; `S/` = `autobyteus-server-ts/`.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-003` (round 2's result `API-REV-002`, then CRR-005's two comment fixes)
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 2; `/code_reviewer` CRR-004 Pass (round-3 source review of IR-003: SR-008/009, answering CRR-003 FO-1/FO-2), 2026-12-11
- Prior round reviewed: round 1, `API-REV-001` (`Fail`: F-1 CEL-11, F-2 the CEL-10 probe / C-4). Both rechecked first (CEL-11, CEL-10), now `Pass`
- Base merged since the prior round: `No` (the target branch was not merged). My branch `codex/autobyteus-770-api-e2e` took the ticket branch at `188e13049a` (merge `03e696a866`); over the ticket branch it adds only my gated E2E files, so the implementation's checks on `5c8e5f0a48` apply to the merged code
- Deviations from the investigation's plan, and why:
  - Round 1's deviations are in this report as of commit `b9630189d6`. Round 2 ran as planned: the whole CEL file once, then the shared engine with PLC, RDC, CFA and CMP, then the non-live E2E of the changed areas.
  - The suite chain first ran inline and was refused by the tool's shell (bash 3.2); it ran from `EV/scripts/suites-r2.sh` instead. No test ran in the refused attempt.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-api-e2e/tickets/in-progress/autobyteus-770-computers-without-docker/evidence/api-e2e/` (branch `codex/autobyteus-770-api-e2e`; the runs used the validation clone `/private/tmp/ab770w`, deleted after the push). Round 2's folders end in `-r2`; round 1's folders stay as they were

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`: requested with this `Pass` (round 2)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | superrepo `59ea856b4c` (code `c8481d8492`) plus this round's test changes | macOS 26 (Darwin 25.5.0), Apple silicon, 10 CPUs | Node 22, pnpm frozen install, `S/dist` built at setup | repository checks; `env -i` with a fresh HOME and TMPDIR `/private/tmp/ab770t` |
| ENV-2 | as ENV-1; extensions `c41988b` (`computer-engine` 1.0.0, and 1.0.1 for Update, packed by the test) | as ENV-1 | test-owned built node (`S/dist/app.js`) per suite, data root under `S/tests/.tmp` (real path ≤ 65 bytes); the real package from a test-signed loopback catalog | DEC-012: `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=/private/tmp/ab770d` (links to P-3's verified files; still SHA-checked); Lima 2.3.1 vz, Ubuntu 26.04, Docker 29.10.2 in the VM; images pulled inside the VM; one VM at a time; the node's PATH starts with a recording `docker`; scripted AGY evaluator (tool-call limit 20 min) |
| ENV-3 | as ENV-2 | as ENV-1 | shared test engine `/private/tmp/ab770e` from the real package (`test-engine-host.mjs`, plain Node), shares `/Users`, `/Volumes`, `/private` ro and `S/tests/.tmp`, `/private/tmp/ab770t` rw | plain image: the pinned `autobyteus/chrome-vnc@sha256:665ba198…`; node image `ab770/autobyteus-server:t1` (`EV/node-image.txt`); test vault `~/.autobyteus-test/vault` (READY) for CMP, DSK-06/07; skills clone `6145f6a` for DSK-07 |
| ENV-1r2 | round 2: `codex/autobyteus-770-api-e2e` with the ticket branch merged at `188e13049a` (merge `03e696a866`; code `5c8e5f0a48`) plus this round's test changes | as ENV-1 | as ENV-1 (fresh clone, frozen install, `S/dist` built at setup) | as ENV-1 |
| ENV-2r2 | as ENV-1r2; extensions `ac4ed3d` (`computer-engine` 1.0.0; 1.0.1, 1.0.2, 1.0.3 for Update, packed by the test); pins unchanged from `c41988b` | as ENV-1 | as ENV-2 | as ENV-2; HOME `/private/tmp/ab770t/home6` |
| ENV-3r2 | as ENV-2r2 | as ENV-1 | shared test engine `/private/tmp/ab770e` from the package at `ac4ed3d` (`EV/shared-engine-r2.log`) | plain image as ENV-3; node image `ab770/autobyteus-server:t1` rebuilt from this build's dists (`EV/node-image-r2.log`, `EV/scripts/node-image-r2.sh`); test vault for CMP |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AE-01 | all (units) | server typecheck + unit reach | round 2 Reused: IMP-18 (`5c8e5f0a48`: typecheck 871/284 baseline) and IMP-19 (unit folders of extensions, private-network, extension routes, computers, application-computers, architecture; the run-binding integration file) | — | Pass | `implementation-handoff.md` Checks Run | — | ran on the code under test; my merge adds only gated E2E files (round 1: IMP-15) |
| AE-02 | UC-002, UC-006, UC-009 | whole `test:integration` | round 2 Reused: IMP-20 (`5c8e5f0a48`: `101 passed | 21 skipped` files, `596 passed | 72 skipped` tests) | — | Pass | `implementation-handoff.md` Checks Run | — | ran on the code under test (round 1: IMP-16) |
| AE-03 | UC-001, UC-002, UC-007 | extensions `npm test` | round 2 Reused: IMP-21 (extensions `ac4ed3d`, 56/56, incl. stop during start cancels it within the bound) | — | Pass | `implementation-handoff.md` Checks Run | — | same commit (round 1: IMP-17 at `c41988b`) |
| AE-04 | UC-012, AC-011 | migration fixtures + registry tail | Reused: IMP-03 (`9f646363f6`) | — | Pass | — | — | `git diff --stat 9f646363f6 c8481d8492 -- S/src/app-data-migrations S/tests/app-data-migrations` is empty |
| AE-05 | AC-008, web | web guards, extension specs, contract dist | Reused: IMP-06, IMP-08 (web unchanged since `9000867e74`), IMP-09 | — | Pass | — | — | unchanged code |
| AE-06 | all | whole server unit suite | `env -i … pnpm -C autobyteus-server-ts test:unit`; then the architecture test alone after `git add` of this round's new test files | ENV-1 | Pass | `AE-06-server-unit-suite.log`, `AE-06b-tracked-imports-rerun.log` | `1215` files / `10308` tests passed; the 1 failure is the tracked-imports check seeing my untracked helper; rerun `2 passed` | the failure was my own in-progress edit, not product Round 2: reused for the code IR-003 did not touch; the touched folders are IMP-19's |
| AE-07a | all | server typecheck | round 2: `node ./scripts/typecheck.mjs` in `S/` after the last test edit | ENV-1r2 | Pass | progress log 23:27 row | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)`, `PASS` | round 1 `AE-07a-server-typecheck.log` |
| AE-07 | all | web typecheck | `pnpm -C autobyteus-web typecheck` | ENV-1 | Pass | `AE-07-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` | |
| AE-08 | AC-008 | whole web suite | `env -i … NUXT_TEST=true pnpm exec vitest run --maxWorkers=2` in `autobyteus-web` | ENV-1 | Pass | `AE-08-web-suite.log` | `Test Files  867 passed | 1 skipped (868)`, `Tests  6869 passed | 3 skipped (6872)` | |
| AE-09 | C-3 | SDK contracts package | `pnpm -C autobyteus-application-sdk-contracts test` | ENV-1 | Pass | `AE-09-contracts-test.log` | `# pass 15`, `# fail 0` | |
| AE-10 | all server | whole server E2E | `pnpm -C autobyteus-server-ts test:integration:prepare`, then `env -i PATH="$PATH" HOME=<fresh> TMPDIR=/private/tmp/ab770t pnpm test:e2e` | ENV-1 | Pass | `AE-10-server-e2e.log` | `Test Files  151 passed | 197 skipped (348)`, `Tests  689 passed | 943 skipped (1632)` | the skipped files are the gated live suites (this round ran the computer ones on their own, above) |
| AE-11 | build | fresh-start build | `evidence/api-e2e/scripts/ae11.sh desktop` and `ae11.sh sdk`. Each starts from a fresh `git clone --no-local` at `59ea856b4c` and runs `pnpm install --frozen-lockfile`. Desktop: `GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=… CSC_IDENTITY_AUTO_DISCOVERY=false pnpm build:electron:mac -- --arm64`, then the job's Prisma and terminal-runtime checks. SDK: the `verify` job's steps | ENV-1 | Pass (this change's part) | `AE-11-fresh-start-build.log` | desktop (`AE-11-fresh-start-build.log`): `prisma ok`, `[terminal-runtime] ok: node-pty spawn probe`, `AE-11 desktop done`, `exit 0`, and `AutoByteus_personal_macos-arm64-1.5.16-beta.3.dmg`/`.zip` built. SDK (`AE-11-fresh-start-sdk.log`): workflow unittest `OK`; four packages built; tests `# pass 15`, `# pass 34`, `Tests 10 passed`, `# pass 102`, release test `# pass 13`; `the packed packages at 0.1.4 install, create a starter, pack and validate` (`exit 0`) | Attempt 1 (`AE-11-fresh-start-build-attempt1.log`) stopped at `Unable to resolve GitHub updater repository`: the runner sets `GITHUB_REPOSITORY`, and the local clone's origin is a folder. The signing-policy check needs the Apple identity and is Not Tested. The publish-job npm check was not installed here. The workflow-faithful `verify-packed` fails at `corepack pnpm@latest` (pnpm 12.29.0 with corepack 0.34.0). That fails on any commit and is out of scope: FU-770-06, urgent, sent to the Solution Designer. With the runner's standalone pnpm 10.28.2 and `--installed-pnpm-only` it passes |
| AE-12 | AC-006, AC-009, REQ-010 | package, skill, docs | pack listing, licence notices, `SK/` diff, grep of tests/docs for the old gate | ENV-1 | Pass | `AE-12-static.txt` | package = `extension.json`, `server/index.mjs`, `ui/index.html`, no binaries; licence notices for Lima, Ubuntu (Canonical), Moby and Docker CLI (Apache-2.0); `HOME`/`LIMA_HOME` confined to the extension's folders; no Docker Desktop gate left in the suites | |
| AE-12r | AC-006, AC-009 | package (round 2) | `git diff c41988b ac4ed3d` in `EXT/`: README and `server/index.mjs` | ENV-1r2 | Pass | progress log; `EXT/` history | pins (`url`, `sha256`, `file`) unchanged; README describes the cancelling stop; no new files or binaries | |
| AE-10r | all server (changed areas) | non-live server E2E of the changed areas | `pnpm -C autobyteus-server-ts test:integration:prepare`, then `env -i PATH HOME=/private/tmp/ab770t/home-ae10 TMPDIR=/private/tmp/ab770t pnpm --filter autobyteus-server-ts test --run tests/e2e/extensions tests/e2e/computers tests/e2e/applications tests/e2e/shutdown` | ENV-1r2 | Pass | `AE-10r-server-e2e-changed-areas.log` | `Test Files  12 passed | 10 skipped (22)`, `Tests  69 passed | 54 skipped (123)`, `exit 0` (the skipped files are the gated live suites, run above) | the whole E2E ran in round 1 (AE-10); IR-003 changed only the extension manager, the computers and the REST error map |
| TF-fix | CRR-005 TF-1, TF-2 (comments) | the two test files | commit `a69d192b9c`; fresh clone `/private/tmp/ab770w`, frozen install, `pnpm build`, `node ./scripts/typecheck.mjs` in `S/`; then `vitest run` of the two files without their gates | ENV-1r2 | Pass | — (command output in the handoff) | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)`, `PASS`; no error in either file; `Test Files 2 skipped (2)`, `Tests 20 skipped (20)` | only comments changed, plus CEL-11's `finally` no longer asserts (its On step); no live suite rerun, as CRR-005 says |
| CEL-01 | UC-003, UC-008, AC-006, AC-005 (Off part), AC-008 | built node, real tool calls, test catalog | round 2: `EV/scripts/run-r2.sh` (`env -i` … `RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=<EXT>/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=/private/tmp/ab770d … vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts`, the whole file, process sampler every 2 s) | ENV-2r2 | Pass | `CEL-r2/CEL-01.json`, `CEL-r2/run.log` | 7 states with C-3's codes and texts; `hostDockerCalls: []`; `Tests 13 passed (13)` for the file | round 1 Pass (`CEL/CEL-01.json`) |
| CEL-09 | UC-001, DS-001 MP-1 | lifecycle | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-09.json`, `CEL-r2/process-samples.log` | both rounds `processesAfterHalt: []`, `nextStart: {item: notInstalled, extension: false, machine: false, machineProcesses: []}` | round 1 Pass |
| CEL-02 | UC-001, AC-001 (test node), REQ-004, QR-005, SR-007 | Install of the real package | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-02.json` | `installMs: 144216`; progress `Downloading … (2 of 4)`, `Creating the virtual machine`, `Installing Docker in the virtual machine`; item `installed`, `enabled`, `ready`, `Stopped: starts when an agent creates a computer`; machine `<data>/vm/c8ce75` | round 1: 145.3 s |
| CEL-03 | UC-002, UC-010, AC-002 (plain), AC-003, AC-005 (On), QR-001, R-F, R-B | real VM | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-03.json` | `vmMounts` exactly `/Users`, `/Volumes`, `/private` ro + `<data>/computers` rw; `containerMounts` only `shared/inputs` ro + `workspace` rw; `shared from a volume`, `touch=1`; `ownedByMacUser: true`; `timedOut: true`; `Chrome/156`; `RFB 003.008`; `secondReadyMs: 2019`; `firstReadyMs: 126911` with the pull; `hostDockerCalls: []` | R-B measured again (FU-770-07) |
| CEL-04 | UC-006, AC-004, QR-004, QR-002; C-15 | VM process, Lima | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-04.json` | `stopMs: 3259`, `limaStatus: Stopped`, `nextReadyMs: 10687`; **`forcedStopOfStopped: {code: 0}`** with Lima's `The host agent process seems already stopped` | round 2 adds C-15's check: a forced stop of a stopped machine succeeds |
| CEL-05 | UC-006, AC-004 (node stop), DS-006 | node lifecycle | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-05.json` | SIGTERM `exitCode: 0`; `recordsAfterStart: 0`; `oldContainerLeft: false` | |
| CEL-06 | UC-007, AC-007 (Off) | extension lifecycle | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-06.json` | `COMPUTER_ENGINE_UNAVAILABLE` "turned off"; next create ready after On | |
| CEL-07 | UC-007, AC-007 (Update) | extension lifecycle | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-07.json` | `installedVersion: 1.0.1`, `the virtual machine is kept: its pinned files did not change`, no `creating the virtual machine` | |
| CEL-12 | UC-007, AC-007 (Update right after the last computer), SR-009 AR-010 | extension lifecycle | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-12.json` | `processesAtUpdate`: the host agent still running after the destroy; item `installed` `1.0.2`, `ready: true`, `failureMessage: null`; log `update: computer-engine 1.0.2 installed`, no `could not be stopped`/`failed`; `records: []` | new in round 2 |
| CEL-13 | UC-007, AC-007 (Update during the boot), SR-008 FO-2, C-15 | extension lifecycle, Lima processes | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-13.json` | `atUpdate`: `limactl start c --tty=false` and `limactl hostagent --pidfile …/c/ha.pid`, record `starting`; create `COMPUTER_REMOVED_WHILE_STARTING` in `refusedMs: 201`; `recordsAfterRefusal: []`; `processesAfterUpdate: {seen: [], emptyAfterMs: 49, last: []}`; `virtualMachines: {before: 1, after: 1}`; log `start failed: The Computer Engine was stopped while it started.`, `update: computer-engine 1.0.3 installed`; `nextReadyMs: 9491` | new in round 2 |
| CEL-08 | UC-007, AC-007 (Remove), SR-007 | extension lifecycle | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-08.json` | `left: {extension: false, machine: false, machineProcesses: []}`; create → "install it" | |
| CEL-11 | UC-007, AC-007 (Off during a start), DS-004 step 3, SR-008 FO-1 | extension lifecycle + manager | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-11.json` | `recordsAtOff: ["cmp_27ef821f28:starting"]` (the image pull running); Off answered in `offMs: 2154` with `recordsWhenOffAnswered: []`; create `COMPUTER_REMOVED_WHILE_STARTING`; `recordsAfterRefusal: []`; `cleanupFailures: []` (no `could not be cleaned up` line); `hostDockerCalls: []` | round 1: **Fail** (record left `removing`; `CEL-run4/`, report l."Preliminary Classification" of API-REV-001); resolved by SR-008 |
| CEL-10 | UC-007, AC-007 (Remove during the boot), SR-008 FO-2, C-15 | extension lifecycle, Lima processes | as CEL-01 | ENV-2r2 | Pass | `CEL-r2/CEL-10.json`, `CEL-r2/process-samples.log` | `atRemove`: `limactl start c --tty=false` and `limactl hostagent --pidfile …/vm/c8ce75/c/ha.pid`, record `starting`; `removeMs: 784`, `errors: []`, state `notInstalled`; create `COMPUTER_REMOVED_WHILE_STARTING`; `recordsAfterRefusal: []`; `processesAfterRemove: {seen: [], emptyAfterMs: 48, last: []}`; `left: {extension: false, machine: false}`; `virtualMachines: {before: 1, after: 1}`; next create "install it"; no `~/.lima` | round 1: probe observation (C-4: `ENOTEMPTY`, host agent alive 60 s; `CEL-10-probe/`); durable since round 2 |
| PROBE-VM60 | UC-002 | engine outside a node | `test-engine-host.mjs` in plain Node; a 2-minute pull; the host agent watched 4 min | ENV-3 | Observation | `PROBE-VM60.log` | VM alive 4 min; host agent pid unchanged; it is its own session | the VM is not what stopped in runs 1–2 |
| PROBE-TOOL60 / 60b | UC-002, UC-007 | node + engine | CEL-02+03 with the evaluator's tool limit at 60 s; then a spawn trace outside the repo | ENV-2 | Observation | `PROBE-TOOL60/`, `PROBE-TOOL60b/spawn-trace.log` | the `limactl stop c` came from the part's queue at the Off; record left `removing` | led to CEL-11 and to the fixture fix |
| PLC-01…04 | UC-002, UC-006, AC-002, AC-004 | in-process manager, the engine's Docker | round 2: `EV/scripts/suites-r2.sh` → `suite.sh PLC-r2 tests/e2e/computers/plain-computer-live.e2e.test.ts` (sets `RUN_COMPUTER_LIVE_E2E=1`, the three `COMPUTER_LIVE_E2E_DOCKER_*`, the images, the evidence folders) | ENV-3r2 | Pass | `PLC-r2/run.log`, `PLC-r2/*.json` | `Tests 4 passed (4)` | round 1 Pass (`PLC/`) |
| RDC-01…03 | UC-012, AC-011 | built node + migration + real Docker CLI (the engine's, through a PATH shim) | round 2: `suites-r2.sh` → `suite.sh RDC-r2 …/remove-docker-desktop-computers-live.e2e.test.ts` | ENV-3r2 | Pass | `RDC-r2/run.log`, `RDC-r2/RDC-0{1,2,3}.json` | `Tests 3 passed (3)`; RDC-01 `SUCCEEDED`, `containersLeft` plain/nodeKind/unrecorded `false`, dockerNode/unlabelled/otherHost `true`; RDC-03 `SUCCEEDED_WITH_WARNINGS` `Remove these containers in Docker Desktop: autobyteus-cmp_…, autobyteus-cmp_…`, records `[]`, peers `["lan-peer"]`; `sweepMs: 252` | round 1 Pass (`RDC/`; its first run `RDC-run1/` had a test defect, fixed) |
| MIG-01 | 739 AC-010 (passing through) | built node + released migration | round 2 Reused (round 1: `suite.sh MIG …/sandboxes-migration-live.e2e.test.ts`) | ENV-3 | Pass | `MIG/run.log` | `Tests 1 passed (1)` | the released migration and its Docker calls did not change in IR-003 |
| DSK-01…07 | UC-002, AC-002 screen, AC-004 idle/limit, REQ-003 | in-process Studio routes | `suite.sh DSK …/computer-desktop-live.e2e.test.ts` + vault, node image, skills, `ANTIGRAVITY_CLI_COMMAND` | ENV-3 | Pass | `DSK/run.log`, `DSK/DSK-0{1..7}.json` | `Tests 7 passed (7)` (884 s); DSK-06 `workedS: 247`, `removedAfterAnswerS: 165`; DSK-07 `toolsUsed` Skill, create_computer, Bash, run_in_computer, destroy_computer, `signedInByUserTyping: true`, `secretReported: true` | Round 2: reused: the desktop routes are unchanged, and the engine paths they use (create, destroy, idle removal, last-computer stop) are rerun in PLC-r2, CMP-r2 and CEL-03/04 |
| CMP-01…08 | UC-010, REQ-003, AC-002 | built node, node kind, pairing, relay, delegation, restart | round 2: `suites-r2.sh` → `suite.sh CMP-r2 …/computer-live.e2e.test.ts AUTOBYTEUS_TEST_VAULT=/Users/normy/.autobyteus-test/vault COMPUTER_LIVE_E2E_IMAGE=ab770/autobyteus-server:t1` (node image rebuilt from this build) | ENV-3r2 | Pass | `CMP-r2/run.log`, `CMP-r2/CMP-0{1..8}.json` | `Tests 8 passed (8)` (156 s); CMP-01 `readyMs: 8290`, host peer `paired`, `computer: true`; CMP-08 `COMPUTER_SHARED_FOLDER_INVALID`, `left: {records: 0, computerPeers: 0}` | round 1 Pass (`CMP/`). CMP-02 accepts turns without content (FU-770-03), as in round 1 |
| CFA-01…11 | UC-009 | built node, applications | round 2: `suites-r2.sh` → `suite.sh CFA-r2 tests/e2e/applications/application-computers-live.e2e.test.ts` | ENV-3r2 | Pass | `CFA-r2/run.log`, `CFA-r2/*.json` | `Tests 11 passed (11)` (382 s) | round 1 Pass (`CFA/`, 383 s) |
| UI-01 | UC-001, AC-001 (card, progress, On/Ready), UC-007 Remove | isolated packaged desktop instance | 1. The AE-11 build (unsigned) started with `pnpm isolated-app start --app <fresh clone>/autobyteus-web/electron-dist/mac-arm64/AutoByteus.app --data-root /private/tmp/ab770i`, then stopped. 2. `server-data/.env` gets `AUTOBYTEUS_EXTENSIONS_CATALOG_URL`/`_PUBLIC_KEY` (the dev catalog `probes/api-e2e/ui01-catalog.mjs`: loopback HTTP, a throwaway key, the real package packed by the extensions repository's `pack.mjs`, SHA-256 `18a405c2…`) and `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS`. 3. Start again. 4. `probes/api-e2e/ui01-driver.mjs card`, then `install`, then `remove` over CDP on Settings → Extensions | ENV-2 (packaged app instead of a built node) | Pass | `UI-01/UI-01-{card,install,remove}.{json,png}`, `UI-01/UI-01-after-{install,remove}.txt` | card: `Downloads about 1 GB when installed, then uses about 4 GB of disk; … to 100 GB at most, and Remove frees it all … No administrator password`, button Install; install: `seen` `Downloading Ubuntu 26.04 (2 of 4) 17%` … `Creating the virtual machine`, `Installing Docker in the virtual machine`, then state `On`, message `Stopped: starts when an agent creates a computer`, `installMs: 158626`; `vm/c8ce75` 2.7G inside the data root, no `~/.lima`; remove: `Not installed` in 538 ms, `extensions/computer-engine` and `vm/c8ce75` gone | The founder's running AutoByteus was not touched (own data root, ports and process group). The `limactl processes: 3` line in the after-files counted the check's own command line; the correction line in each file has the exact count, 0. Round 2: reused: web and shell unchanged; the card's `installExtension`/`removeExtension` mutations are the ones CEL-02/08/10 rerun on the merged build |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result (`Proven`/`Not Proven`/`Only The User Can Check`/`Accepted Unverified Risk (DEC-*)`) | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | CEL-02, CEL-09, CEL-01 (failed install text), UI-01 | Proven on a test node (and through the packaged app's card, UI-01); the "clean macOS account" part: Only The User Can Check | a new macOS account needs an administrator; a first run there (quarantine of the downloaded `limactl`, the vz entitlement) is checked by the user |
| AC-002 | Yes | CEL-03, PLC-01…04, CMP-01…08 (round 2); DSK-01…07 (round 1, reused) | Proven | — |
| AC-003 | Yes | CEL-03 (mounts in the VM and in the container) | Proven | — |
| AC-004 | Yes | CEL-04, CEL-05, PLC-03/04, CMP-07, CFA-08 | Proven | — |
| AC-005 | Yes | CEL-01, CEL-03…08, CMP-08, CFA-09 (`hostDockerCalls: []`, recording PATH `docker`) | Proven (DEC-012: the recording shim is the proof; no Docker Desktop listing) | — |
| AC-006 | Yes | CEL-01, AE-12 (skill diff) | Proven | — |
| AC-007 | Yes | CEL-06 (Off), CEL-07 (Update), CEL-08 (Remove) with a computer; CEL-11 (Off during a computer's start); CEL-12 (Update right after the last computer); CEL-13 (Update during the boot); CEL-10 (Remove during the boot); CEL-04 (C-15: forced stop of a stopped machine) | Proven (round 2; round 1 Not Proven: F-1, F-2) | — |
| AC-008 | No | AE-05 (reused), CEL-01, AE-08 | Proven | — |
| AC-009 | No | AE-12 | Proven | — |
| AC-010 | — | — | Not in this round (T-2, Linux) | — |
| AC-011 | Yes | AE-04 (reused), RDC-01…03 | Proven | — |
| R-F | — | CEL-03 | Proven: a folder on a test `/Volumes` disk image is shared into a computer, read-only | — |
| QR-001 / QR-002 / QR-004 / QR-005 | — | CEL-03 (2019 ms), CEL-04 (10.7 s from stopped), CEL-13 (9.5 s after Update), CEL-04/05/08/10/13 (no process), CEL-02 (144 s) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

Round 2. Post-repository = after the reused implementation checks (IMP-18…23), the typecheck rerun, AE-12r and CEL-01, before any VM case. Final = after the CEL file on a real VM, PLC/RDC/CFA/CMP on the shared engine and AE-10r. Round 1's scores (70% / 80%) are in `API-REV-001`.

| Confidence Category | Post-Repository Score (`0-100%`/`N/A`) | Final Score (`0-100%`/`N/A`) | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | every critical criterion proven on the merged build: AC-001…007, AC-011, R-F and the QRs (CEL-01…13, PLC, RDC, CMP, CFA; DSK, MIG, UI-01 reused) | AC-001 on a clean macOS account is the user's (not a gap here) | — |
| Changed-boundary execution directness | 75% | 95% | the changed boundary is Off/Update/Remove against the real package's cancelling stop while Lima boots or Docker pulls: CEL-10/11/12/13 drive it through the node's own mutations and the agent's real `create_computer` | — | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | real Lima/vz processes, Lima's host agent and pid file, Docker in the VM, an image pull cut by Off, pairing and relay (CMP), the migration's real Docker CLI (RDC) | the 739/752 suites reach the engine through a stand-in provider (the real provider's lifecycle is CEL's); Docker Desktop's own CLI output is not listed (DEC-012) | — |
| Environment, configuration, identity, and fixture fidelity | 85% | 95% | `env -i` built nodes, the real package from a signed test catalog, a node image rebuilt from this build | pinned files from a local folder (DEC-012, still SHA-checked); a clean macOS account (only the user) | — |
| Failure, edge-case, lifecycle, and recovery evidence | 70% | 95% | Off during the pull (CEL-11), Remove and Update during the boot (CEL-10, CEL-13), Update while the machine's stop runs (CEL-12), quit/crash during Install (CEL-09), node stop (CEL-05), Docker not answering (RDC-03); every case listed the engine's processes afterwards | C-15's narrowest window (a host agent launched but without its pid file yet) lasts milliseconds and cannot be aimed at through real use; both boot cases (Remove at `limactl start`, Update with the host agent up) left nothing within 50 ms | — |
| User-surface, browser, and desktop-shell confidence | 95% | 95% | UI-01 (round 1, reused: web and shell unchanged; the card's mutations rerun in CEL-02/08/10) | — | — |
| Durable regression coverage quality and relevance | 85% | 95% | CEL-10 now durable (process listing), CEL-12 and CEL-13 added, CEL-11 tightened to `COMPUTER_REMOVED_WHILE_STARTING` with no record left, CEL-04 checks C-15's forced stop | gated behind a real VM (run before each engine release, as the file says) | — |

- Overall post-repository confidence: 80%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: C-15's millisecond window (above); FU-770-07 (the first computer takes about 2 minutes, R-B; measured again: 126.9 s).

## Broader Validation Decision (Mandatory)

- Decision: `Required`, and executed.
- Execution mode: `Lifecycle` and `Live API` on a real VM (the CEL file; the 739/752 suites on a shared engine). `Project Desktop Validation` (UI-01) reused from round 1.
- Confidence gap or residual risk it addresses, and the expected gain: IR-003's change is an ordering between core, the package and Lima's own processes during a start. Unit tests use a scripted `limactl`; only a real VM shows whether the host agent, which runs in its own session, ends, and whether no record is left `removing`. It closed F-1 and F-2.
- Browser validation needed, and why or why not: not this round. The web and the desktop shell are unchanged; the card calls the same mutations CEL reran (UI-01 reused).
- If `Blocked`: —

## Desktop Application Validation (When Applicable)

- Approach executed: as planned. One isolated packaged instance of the AE-11 fresh-start build with its own data root, driven over CDP. The development catalog went in through the data root's own `.env` (the documented developer override).
- Web-equivalent behaviour proven: the card's text, Install progress, On/Ready and Remove (UI-01).
- Shell-specific or lifecycle behaviour: none changed. The packaged build started, and the embedded server installed and removed the extension (UI-01, AE-11).
- Effect on any already-running desktop application: `None`. The founder's AutoByteus (`/Applications/AutoByteus.app`, port 29695) kept running untouched.
- Behaviour not directly proven: a first run on a clean macOS account (quarantine, entitlement). Only the user can check it.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected` for `computers.json` and peers (the start sweep removes them); a sealed one-time migration (C-4) for Docker Desktop's containers that writes no app data.
- Representative existing data used: released-shape `computers.json` (one plain, one node-kind record), a `computer` peer and a normal peer, node identity, result folders (RDC); labelled containers on a test-owned Docker (the engine's), a Docker-node container, an unlabelled one and one of another host.
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the outcome: RDC-01 (removal and what stays), RDC-02 (never twice: no Docker call), RDC-03 (Docker not answering: warnings naming the containers; records and peers still removed); MIG-01 (the earlier migration still runs with this one appended).
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: the real Docker Desktop CLI's output (DEC-012: no Docker Desktop listing); the migration calls the same CLI commands through the engine's Docker CLI 29.10.2.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (`computer-platform.ts` and its Docker Desktop gate are gone from `S/dist`; AE-12)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Upstream recipient notified: not applicable

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change (`Added`/`Updated`/`Removed`) | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `S/tests/e2e/computers/computer-engine-live.e2e.test.ts` | Added (round 1); Updated (round 2) | CEL-01…13 | round 2: CEL-10 durable (Remove during the boot, with the process listing `watchProcesses`), CEL-12 and CEL-13 added, CEL-11 tightened (`COMPUTER_REMOVED_WHILE_STARTING`, no record when Off answers, no cleanup-failure line; its `finally` turns On and CEL-10 removes), CEL-04 checks `limactl stop --force` of a stopped machine; helper `TestNode.outputMatching`; nothing removed. CRR-005 TF-1: header index, run order and the VM describe title updated; CEL-11's `finally` (On) no longer asserts |
| `S/tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts` | Added | RDC-01…03 | — |
| `S/tests/e2e/computers/helpers/test-engine.ts` | Added | all engine suites | — |
| `S/tests/e2e/computers/helpers/test-engine-host.mjs` | Added | shared engine (ENV-3) | — |
| `S/tests/e2e/computers/computer-live.e2e.test.ts` | Updated | CMP-01…08 | CMP-07's "the host removes the container at start" became "the engine's next start removes it" (DS-006); CMP-08 shares the host node's own home |
| `S/tests/e2e/computers/computer-desktop-live.e2e.test.ts` | Updated | DSK-01…07 | CRR-005 TF-2: the header says `ComputerEngineRole` itself is mocked and where the real role and provider are proven |
| `S/tests/e2e/applications/application-computers-live.e2e.test.ts` | Updated | CFA-01…11 | CFA-08 checks the container goes at the engine's next start (DS-006) |
| `S/tests/e2e/computers/sandboxes-migration-live.e2e.test.ts` | Updated | MIG-01 | — |
| `S/tests/e2e/computers/plain-computer-live.e2e.test.ts` | Updated | PLC-01…04 | — |
| `S/tests/fixtures/agy-failure-cli.mjs` | Updated | every scripted-AGY suite | `callTool(params, options)`: the timeout setting now works |

- Added or updated paths attached for proportional test-code review: `Yes`. Round 2's change is `computer-engine-live.e2e.test.ts` (diff `git diff a28a44cfe5 HEAD -- autobyteus-server-ts/tests/e2e/computers/computer-engine-live.e2e.test.ts` on the branch). Round 1's added and updated paths above were never test-reviewed (round 1 was `Fail`), so they go to review with this round too
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The Computer Engine's provider in the 739/752 suites (CMP, CFA via a catalog; DSK via `vi.mock` of the role) | a stand-in provider whose `start` answers the shared test engine's endpoint and whose `stop` does nothing | one VM at a time; the engine's own lifecycle is CEL's | the role's real start/stop is proven by CEL only |
| Pinned downloads | `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS` (P-3's verified files, still SHA-checked) | DEC-012 | a moved upstream URL (IMP-11 checked the pins) |
| Docker Desktop | a recording PATH `docker` that answers as a Mac without Docker | DEC-012: never touch Docker Desktop | the real Docker Desktop CLI output in the migration (RDC uses the engine's CLI) |
| The agent | the scripted AGY evaluator (`CALL_TOOL:`); real models in CMP, DSK-06/07 | deterministic tool calls | — |

## Temporary Methods And Cleanup

Round 2. Round 1's rows are in this report as of commit `b9630189d6`; all of them were done then.

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| CEL test node and its VM (data root `S/tests/.tmp/cel-891223`), the test volume `/Volumes/cel…` | Yes | Remove through the product (CEL-08, then CEL-10 at the file's end); the suite's `afterAll`: `hdiutil detach`, `removeOwnedTestRuntime` | none left: `CEL-r2/CEL-cleanup.json` `machineProcesses: []`, `volumeLeft: false`; no `/Volumes/cel*` |
| Shared test engine `/private/tmp/ab770e` (VM; images `chrome-vnc@sha256:665ba198…`, `autobyteus-server:1.5.16-beta.3`, `ab770/autobyteus-server:t1`) | Yes | SIGTERM to `test-engine-host.mjs` (its part's stop; `shared-engine-r2.log` `SIGTERM: stopping the engine`), then the folder deleted by exact name | done |
| Suite nodes' data roots and homes | Yes | the suites' own cleanup; homes under `/private/tmp/ab770t` | deleted with `/private/tmp/ab770t` |
| Download links `/private/tmp/ab770d`; TMPDIR `/private/tmp/ab770t` (homes, build logs, scratch) | Yes | deleted by exact name after the push | see `EV/final-machine-check-r2.txt` |
| `/private/tmp/ab770p3/downloads` | No (the Solution Designer's) | left in place as asked | kept |
| The validation clone `/private/tmp/ab770w` | Yes | deleted after the commit is pushed to the ticket repository (branch `codex/autobyteus-770-api-e2e`) | see the handoff |
| Final machine check | — | `EV/final-machine-check-r2.txt` | 0 `limactl` processes; one Virtualization VM process (pid 12238, up 10 days: not this run's); no `~/.lima`, no `~/Library/Caches/lima`; `ab770d`, `ab770e`, `ab770t` deleted; `ab770p3/downloads` kept |

## Preliminary Classification (On `Fail`)

Not applicable: round 2 is `Pass`. Round 1's F-1 (CEL-11) and F-2 (the CEL-10 probe, C-4) and their evidence are in `API-REV-001` and `CEL-run4/`, `CEL/`, `CEL-10-probe/`; both now pass (CEL-11, CEL-10). No product or test defect was found in round 2.

## Lessons For The Project Documents

- TESTING.md § Environments "Computers" (l.493-501) still says a test creates computers with Docker and checks `docker ps -a --filter label=autobyteus.computer` on the host. Under DEC-009 computers run only in the Computer Engine. The live suites now take the test engine's three settings (`COMPUTER_LIVE_E2E_DOCKER_HOST`, `_COMMAND`, `_CONFIG`) from `S/tests/e2e/computers/helpers/test-engine-host.mjs`, and their Docker checks go to that engine's own CLI. The node image for a computer with AutoByteus is the base release's image with the worktree's `dist` folders replaced (`docker create`, `rm`, `docker cp`, `docker commit` with the engine's Docker). Proposed wording for the founder's yes: "Computers. A test that creates computers does it from a test-owned host node with the test engine (`helpers/test-engine-host.mjs` installs the real Computer Engine package outside any node and prints its settings), never Docker Desktop or the user's AutoByteus; every Docker check goes through that engine's own CLI; afterwards the engine's `docker ps -a` shows none of the test's containers."
- A scripted evaluator's tool-call limit must cover the slowest tool call a case makes. The first computer on a fresh engine takes about 2 minutes, and the MCP client's default is 60 s. `S/tests/fixtures/agy-failure-cli.mjs` passed its limit where the 2.x client ignores it.
- A live test that stops a node right after it answers must first let the node's background start work finish (RDC-03's first run).
- TESTING.md § Fresh-Start Build: a local fresh clone's `origin` is a folder, so `autobyteus-web/build/build.ts` cannot resolve the updater repository (`Unable to resolve GitHub updater repository`) unless `GITHUB_REPOSITORY` (the runner's variable) or `AUTOBYTEUS_UPDATER_REPOSITORY` is set. The section's command list could name it, along with `CSC_IDENTITY_AUTO_DISCOVERY=false`, which keeps a local unsigned build from picking a signing identity out of the keychain.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk:
  - AC-001 on a clean macOS account: Only The User Can Check (as in round 1: a new macOS account needs an administrator).
  - AC-010: T-2, not in this round.
- Evidence decisions requested: none this round (DEC-012 still governs the real-VM runs).
- Preliminary classification and recommended owner: not applicable.
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review of the durable test changes).
- Notes:
  - Prior failures: F-1 (CEL-11) and F-2 (CEL-10, C-4) resolved by SR-008/009 and proven on a real VM.
  - C-15: `limactl stop --force` of a stopped machine succeeds (CEL-04). Remove and Update during the boot left no `limactl` or host agent (CEL-10 at `limactl start`, CEL-13 with the host agent up). The millisecond window between the host agent's launch and its pid file was not aimed at (real use cannot aim at it); it stays a residual, named for delivery.
  - Follow-ups: FU-770-07 (R-B; renumbered from my round-1 FU-770-05, an ID the Solution Designer had already used) and FU-770-06 (urgent, sent in round 1).
