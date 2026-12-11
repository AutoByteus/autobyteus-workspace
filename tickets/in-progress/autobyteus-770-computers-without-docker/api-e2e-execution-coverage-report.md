# API/E2E Execution Coverage Report — autobyteus-770 T-1 (macOS, Apple silicon)

The run record and the result. The plan is `api-e2e-coverage-investigation.md`; the history is `api-e2e-revision-record.md`.

Paths are relative to the validation clone `/private/tmp/ab770w` unless they are absolute; `EV/` = `tickets/in-progress/autobyteus-770-computers-without-docker/evidence/api-e2e/`; `S/` = `autobyteus-server-ts/`.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1; `/code_reviewer` CRR-002 Pass (score 9.95), 2026-12-11
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - CEL-11 added during execution. PROBE-TOOL60 showed that an Off while a computer starts leaves its record, so the case became durable.
  - PROBE-VM60 and PROBE-TOOL60/60b were added to find why the VM stopped about 60 s after a start in runs 1–2. The cause was the scripted evaluator's 60 s tool-call limit, followed by CEL-06's Off.
  - CEL-10 (C-4) ran as a gated `it` in the suite. It was removed afterwards (`EV/CEL-10-probe/probe-case.ts.txt`).
  - The fixture `S/tests/fixtures/agy-failure-cli.mjs` was fixed. Its tool-call timeout setting did nothing, which made the first create give up at 60 s.
  - The shared engine runs from the durable `S/tests/e2e/computers/helpers/test-engine-host.mjs`, not from a probe script.
  - SBM-01 is MIG-01 (renamed in the plan).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-api-e2e/tickets/in-progress/autobyteus-770-computers-without-docker/evidence/api-e2e/` (branch `codex/autobyteus-770-api-e2e`; the runs used the validation clone `/private/tmp/ab770w`, deleted after the push)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (on the round that passes; this round is `Fail`)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | superrepo `59ea856b4c` (code `c8481d8492`) plus this round's test changes | macOS 26 (Darwin 25.5.0), Apple silicon, 10 CPUs | Node 22, pnpm frozen install, `S/dist` built at setup | repository checks; `env -i` with a fresh HOME and TMPDIR `/private/tmp/ab770t` |
| ENV-2 | as ENV-1; extensions `c41988b` (`computer-engine` 1.0.0, and 1.0.1 for Update, packed by the test) | as ENV-1 | test-owned built node (`S/dist/app.js`) per suite, data root under `S/tests/.tmp` (real path ≤ 65 bytes); the real package from a test-signed loopback catalog | DEC-012: `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=/private/tmp/ab770d` (links to P-3's verified files; still SHA-checked); Lima 2.3.1 vz, Ubuntu 26.04, Docker 29.10.2 in the VM; images pulled inside the VM; one VM at a time; the node's PATH starts with a recording `docker`; scripted AGY evaluator (tool-call limit 20 min) |
| ENV-3 | as ENV-2 | as ENV-1 | shared test engine `/private/tmp/ab770e` from the real package (`test-engine-host.mjs`, plain Node), shares `/Users`, `/Volumes`, `/private` ro and `S/tests/.tmp`, `/private/tmp/ab770t` rw | plain image: the pinned `autobyteus/chrome-vnc@sha256:665ba198…`; node image `ab770/autobyteus-server:t1` (`EV/node-image.txt`); test vault `~/.autobyteus-test/vault` (READY) for CMP, DSK-06/07; skills clone `6145f6a` for DSK-07 |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AE-01 | all (units) | server typecheck + unit reach | Reused: IMP-15 (`c8481d8492`) | — | Pass | — | — | ran on the code under test |
| AE-02 | UC-002, UC-006, UC-009 | whole `test:integration` | Reused: IMP-16 (`c8481d8492`) | — | Pass | — | — | ran on the code under test |
| AE-03 | UC-001, UC-002, UC-007 | extensions `npm test` | Reused: IMP-17 (extensions `c41988b`) | — | Pass | — | — | same commit |
| AE-04 | UC-012, AC-011 | migration fixtures + registry tail | Reused: IMP-03 (`9f646363f6`) | — | Pass | — | — | `git diff --stat 9f646363f6 c8481d8492 -- S/src/app-data-migrations S/tests/app-data-migrations` is empty |
| AE-05 | AC-008, web | web guards, extension specs, contract dist | Reused: IMP-06, IMP-08 (web unchanged since `9000867e74`), IMP-09 | — | Pass | — | — | unchanged code |
| AE-06 | all | whole server unit suite | `env -i … pnpm -C autobyteus-server-ts test:unit`; then the architecture test alone after `git add` of this round's new test files | ENV-1 | Pass | `AE-06-server-unit-suite.log`, `AE-06b-tracked-imports-rerun.log` | `1215` files / `10308` tests passed; the 1 failure is the tracked-imports check seeing my untracked helper; rerun `2 passed` | the failure was my own in-progress edit, not product |
| AE-07a | all | server typecheck | `pnpm -C autobyteus-server-ts typecheck` (after the last test edit) | ENV-1 | Pass | `AE-07a-server-typecheck.log` | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)` | |
| AE-07 | all | web typecheck | `pnpm -C autobyteus-web typecheck` | ENV-1 | Pass | `AE-07-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` | |
| AE-08 | AC-008 | whole web suite | `env -i … NUXT_TEST=true pnpm exec vitest run --maxWorkers=2` in `autobyteus-web` | ENV-1 | Pass | `AE-08-web-suite.log` | `Test Files  867 passed | 1 skipped (868)`, `Tests  6869 passed | 3 skipped (6872)` | |
| AE-09 | C-3 | SDK contracts package | `pnpm -C autobyteus-application-sdk-contracts test` | ENV-1 | Pass | `AE-09-contracts-test.log` | `# pass 15`, `# fail 0` | |
| AE-10 | all server | whole server E2E | `pnpm -C autobyteus-server-ts test:integration:prepare`, then `env -i PATH="$PATH" HOME=<fresh> TMPDIR=/private/tmp/ab770t pnpm test:e2e` | ENV-1 | Pass | `AE-10-server-e2e.log` | `Test Files  151 passed | 197 skipped (348)`, `Tests  689 passed | 943 skipped (1632)` | the skipped files are the gated live suites (this round ran the computer ones on their own, above) |
| AE-11 | build | fresh-start build | `evidence/api-e2e/scripts/ae11.sh desktop` and `ae11.sh sdk`. Each starts from a fresh `git clone --no-local` at `59ea856b4c` and runs `pnpm install --frozen-lockfile`. Desktop: `GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=… CSC_IDENTITY_AUTO_DISCOVERY=false pnpm build:electron:mac -- --arm64`, then the job's Prisma and terminal-runtime checks. SDK: the `verify` job's steps | ENV-1 | Pass (this change's part) | `AE-11-fresh-start-build.log` | desktop (`AE-11-fresh-start-build.log`): `prisma ok`, `[terminal-runtime] ok: node-pty spawn probe`, `AE-11 desktop done`, `exit 0`, and `AutoByteus_personal_macos-arm64-1.5.16-beta.3.dmg`/`.zip` built. SDK (`AE-11-fresh-start-sdk.log`): workflow unittest `OK`; four packages built; tests `# pass 15`, `# pass 34`, `Tests 10 passed`, `# pass 102`, release test `# pass 13`; `the packed packages at 0.1.4 install, create a starter, pack and validate` (`exit 0`) | Attempt 1 (`AE-11-fresh-start-build-attempt1.log`) stopped at `Unable to resolve GitHub updater repository`: the runner sets `GITHUB_REPOSITORY`, and the local clone's origin is a folder. The signing-policy check needs the Apple identity and is Not Tested. The publish-job npm check was not installed here. The workflow-faithful `verify-packed` fails at `corepack pnpm@latest` (pnpm 12.29.0 with corepack 0.34.0). That fails on any commit and is out of scope: FU-770-06, urgent, sent to the Solution Designer. With the runner's standalone pnpm 10.28.2 and `--installed-pnpm-only` it passes |
| AE-12 | AC-006, AC-009, REQ-010 | package, skill, docs | pack listing, licence notices, `SK/` diff, grep of tests/docs for the old gate | ENV-1 | Pass | `AE-12-static.txt` | package = `extension.json`, `server/index.mjs`, `ui/index.html`, no binaries; licence notices for Lima, Ubuntu (Canonical), Moby and Docker CLI (Apache-2.0); `HOME`/`LIMA_HOME` confined to the extension's folders; no Docker Desktop gate left in the suites | |
| CEL-01 | UC-003, UC-008, AC-006, AC-005 (Off part), AC-008 | built node, real tool calls, test catalog | `env -i … RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=<EXT>/computer-engine … vitest run S/tests/e2e/computers/computer-engine-live.e2e.test.ts -t CEL-01` | ENV-2 | Pass | `CEL-01.log`, `CEL/CEL-01.json` | 7 states with C-3's codes and texts (cannot be read / not offered / `no build for darwin-arm64` / newer AutoByteus / install it / failed: `the test's install fails on purpose` / turned off); `hostDockerCalls: []` | |
| CEL-09 | UC-001, DS-001 MP-1 | lifecycle | the VM suite, run 4 (`/private/tmp/ab770t/run4.sh`: `env -i` … `-t "CEL-0[2-9]\|CEL-1"`, process sampler every 2 s) | ENV-2 | Pass | `CEL/CEL-09.json`, `CEL-run4/CEL-process-samples.log` | both rounds `processesAfterHalt: []`, `nextStart: {item: notInstalled, extension: false, machine: false, machineProcesses: []}`; SIGTERM halt 427 ms | SIGKILL leaves the VM to the next start's sweep (design l.376) |
| CEL-02 | UC-001, AC-001 (test node), REQ-004, QR-005, SR-007 | Install of the real package | as CEL-09 | ENV-2 | Pass | `CEL/CEL-02.json` | `installMs: 145303`; progress `Downloading … (2 of 4)`, `Creating the virtual machine`, `Installing Docker in the virtual machine`; item `installed`, `enabled`, `ready`, `Stopped: starts when an agent creates a computer`; no `~/.lima` in the node's HOME | 142.9 s in the probe run |
| CEL-03 | UC-002, UC-010, AC-002 (plain), AC-003, AC-005 (On), QR-001, R-F, R-B | real VM | as CEL-09 | ENV-2 | Pass | `CEL/CEL-03.json` | `vmMounts` exactly `/Users`, `/Volumes`, `/private` ro + `<data>/computers` rw; `containerMounts` only `shared/inputs` ro + `workspace` rw; `shared from a volume`, `touch=1`, `/Users`, `/Volumes`, `/private` not in the container; `ownedByMacUser: true`; `timedOut: true`; `Chrome/156`; `RFB 003.008`; `secondReadyMs: 2011`; `firstReadyMs: 127716` with the pull; `hostDockerCalls: []` | R-B measured (FU-770-05) |
| CEL-04 | UC-006, AC-004, QR-004, QR-002 | VM process | as CEL-09 | ENV-2 | Pass | `CEL/CEL-04.json` | `stopMs: 3276`, `limaStatus: Stopped`, `nextReadyMs: 11075` (≤ 30 s from a stopped engine) | |
| CEL-05 | UC-006, AC-004 (node stop), DS-006 | node lifecycle | as CEL-09 | ENV-2 | Pass | `CEL/CEL-05.json` | `halted` SIGTERM in 3309 ms; `recordsAfterStart: 0`; `oldContainerLeft: false` after the next create; `folderKept: true` | |
| CEL-06 | UC-007, AC-007 (Off) | extension lifecycle | as CEL-09 | ENV-2 | Pass | `CEL/CEL-06.json` | `COMPUTER_ENGINE_UNAVAILABLE` "turned off"; `nextReadyMs: 10853` after On | |
| CEL-07 | UC-007, AC-007 (Update), F-4 | extension lifecycle | as CEL-09 | ENV-2 | Pass | `CEL/CEL-07.json` | `installedVersion: 1.0.1`, `the virtual machine is kept: its pinned files did not change`, `nextReadyMs: 9648`; log `stop: not stopped in time (timed out after 3000 ms); stopping it by force` | the graceful stop of a VM with a computer took longer than 3 s; the forced stop followed as designed |
| CEL-08 | UC-007, AC-007 (Remove), SR-007 | extension lifecycle | as CEL-09 | ENV-2 | Pass | `CEL/CEL-08.json` | `left: {extension: false, machine: false, machineProcesses: []}`; create → "install it" | |
| CEL-11 | UC-007, AC-007 (Off during a start), DS-004 step 3 | extension lifecycle + manager | as CEL-09 | ENV-2 | **Fail** | `CEL/CEL-11.json`, `CEL/Off-during-a-start-removes-the-record-timeout.json`, `CEL/cel-node-output-4.log` l.180, `CEL/Off-during-a-start-removes-the-record-ha.stderr.log` | `recordsAtOff: ["…:starting"]`; create `COMPUTER_START_FAILED` (`docker run` died); `recordsAfter: ["cmp_75855fa5b5:removing"]`, `gone: false` after 120 s; `[ERROR] [computers] Computer cmp_75855fa5b5 could not be cleaned up after a failed start: Error: docker rm failed: failed to connect to the docker API at unix:///…/c/sock/docker.sock` | product failure; see Preliminary Classification |
| CEL-10 | C-4 (held Unclear) | lifecycle | `/private/tmp/ab770t/run5.sh` (`-t "CEL-02 \(\|CEL-10 \("`, probe setting on): Install, create (engine starting), Remove during `limactl start c`, 60 s of process samples | ENV-2 | Observation: C-4 happens | `CEL-10-probe/CEL-10-probe.json`, `CEL-10-probe/process-samples.log`, `CEL-10-probe/probe-case.ts.txt` | `removeErrors: ENOTEMPTY: directory not empty, rmdir '…/extensions/computer-engine'` (`EXTENSION_REQUEST_FAILED`); item `notInstalled`; `folders: {extension: true, machine: false}`; the host agent `limactl hostagent --pidfile …/vm/c8ce75/c/ha.pid` alive in all 6 samples (60 s); create `COMPUTER_START_FAILED` | the probe killed the host agent by its exact pidfile path; the case is not durable |
| PROBE-VM60 | UC-002 | engine outside a node | `test-engine-host.mjs` in plain Node; a 2-minute pull; the host agent watched 4 min | ENV-3 | Observation | `PROBE-VM60.log` | VM alive 4 min; host agent pid unchanged; it is its own session | the VM is not what stopped in runs 1–2 |
| PROBE-TOOL60 / 60b | UC-002, UC-007 | node + engine | CEL-02+03 with the evaluator's tool limit at 60 s; then a spawn trace outside the repo | ENV-2 | Observation | `PROBE-TOOL60/`, `PROBE-TOOL60b/spawn-trace.log` | the `limactl stop c` came from the part's queue at the Off; record left `removing` | led to CEL-11 and to the fixture fix |
| PLC-01…04 | UC-002, UC-006, AC-002, AC-004 | in-process manager, the engine's Docker | `/private/tmp/ab770t/suite.sh PLC S/tests/e2e/computers/plain-computer-live.e2e.test.ts` (sets `RUN_COMPUTER_LIVE_E2E=1`, the three `COMPUTER_LIVE_E2E_DOCKER_*`, the images, the evidence folders) | ENV-3 | Pass | `PLC/run.log`, `PLC/*.json` | `Tests 4 passed (4)` | |
| RDC-01…03 | UC-012, AC-011 | built node + migration + real Docker CLI (the engine's, through a PATH shim) | `suite.sh RDC …/remove-docker-desktop-computers-live.e2e.test.ts` | ENV-3 | Pass | `RDC/run.log`, `RDC/RDC-0{1,2,3}.json`; first run `RDC-run1/` | `Tests 3 passed (3)`; RDC-01 recorded + labelled containers gone, Docker-node, unlabelled and other-host containers kept, ledger `SUCCEEDED`; RDC-02 no new Docker call; RDC-03 `SUCCEEDED_WITH_WARNINGS`, `Remove these containers in Docker Desktop: autobyteus-cmp_…, autobyteus-cmp_…`, records and computer peer gone; `sweepMs` 251/252 | first run: RDC-03 test defect (the node was stopped mid start sweep), fixed |
| MIG-01 | 739 AC-010 (passing through) | built node + released migration | `suite.sh MIG …/sandboxes-migration-live.e2e.test.ts` | ENV-3 | Pass | `MIG/run.log` | `Tests 1 passed (1)` | |
| DSK-01…07 | UC-002, AC-002 screen, AC-004 idle/limit, REQ-003 | in-process Studio routes | `suite.sh DSK …/computer-desktop-live.e2e.test.ts` + vault, node image, skills, `ANTIGRAVITY_CLI_COMMAND` | ENV-3 | Pass | `DSK/run.log`, `DSK/DSK-0{1..7}.json` | `Tests 7 passed (7)` (884 s); DSK-06 `workedS: 247`, `removedAfterAnswerS: 165`; DSK-07 `toolsUsed` Skill, create_computer, Bash, run_in_computer, destroy_computer, `signedInByUserTyping: true`, `secretReported: true` | |
| CMP-01…08 | UC-010, REQ-003, AC-002 | built node, node kind, pairing, relay, delegation, restart | `suite.sh CMP …/computer-live.e2e.test.ts` + vault, `COMPUTER_LIVE_E2E_IMAGE=ab770/autobyteus-server:t1` | ENV-3 | Pass | `CMP/run.log`, `CMP/CMP-0{1..8}.json`; first run `CMP-run1/` | `Tests 8 passed (8)`; CMP-08 `COMPUTER_SHARED_FOLDER_INVALID`, `left: {records: 0, computerPeers: 0}` | first run: CMP-08 test defect (shared the test process's home, not the node's), fixed |
| CFA-01…11 | UC-009 | built node, applications | `suite.sh CFA S/tests/e2e/applications/application-computers-live.e2e.test.ts` | ENV-3 | Pass | `CFA/run.log`, `CFA/*.json` | `Tests 11 passed (11)` (383 s) | |
| UI-01 | UC-001, AC-001 (card, progress, On/Ready), UC-007 Remove | isolated packaged desktop instance | 1. The AE-11 build (unsigned) started with `pnpm isolated-app start --app <fresh clone>/autobyteus-web/electron-dist/mac-arm64/AutoByteus.app --data-root /private/tmp/ab770i`, then stopped. 2. `server-data/.env` gets `AUTOBYTEUS_EXTENSIONS_CATALOG_URL`/`_PUBLIC_KEY` (the dev catalog `probes/api-e2e/ui01-catalog.mjs`: loopback HTTP, a throwaway key, the real package packed by the extensions repository's `pack.mjs`, SHA-256 `18a405c2…`) and `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS`. 3. Start again. 4. `probes/api-e2e/ui01-driver.mjs card`, then `install`, then `remove` over CDP on Settings → Extensions | ENV-2 (packaged app instead of a built node) | Pass | `UI-01/UI-01-{card,install,remove}.{json,png}`, `UI-01/UI-01-after-{install,remove}.txt` | card: `Downloads about 1 GB when installed, then uses about 4 GB of disk; … to 100 GB at most, and Remove frees it all … No administrator password`, button Install; install: `seen` `Downloading Ubuntu 26.04 (2 of 4) 17%` … `Creating the virtual machine`, `Installing Docker in the virtual machine`, then state `On`, message `Stopped: starts when an agent creates a computer`, `installMs: 158626`; `vm/c8ce75` 2.7G inside the data root, no `~/.lima`; remove: `Not installed` in 538 ms, `extensions/computer-engine` and `vm/c8ce75` gone | The founder's running AutoByteus was not touched (own data root, ports and process group). The `limactl processes: 3` line in the after-files counted the check's own command line; the correction line in each file has the exact count, 0 |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result (`Proven`/`Not Proven`/`Only The User Can Check`/`Accepted Unverified Risk (DEC-*)`) | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | CEL-02, CEL-09, CEL-01 (failed install text), UI-01 | Proven on a test node (and through the packaged app's card, UI-01); the "clean macOS account" part: Only The User Can Check | a new macOS account needs an administrator; a first run there (quarantine of the downloaded `limactl`, the vz entitlement) is checked by the user |
| AC-002 | Yes | CEL-03, PLC-01…04, DSK-01…07, CMP-01…08 | Proven | — |
| AC-003 | Yes | CEL-03 (mounts in the VM and in the container) | Proven | — |
| AC-004 | Yes | CEL-04, CEL-05, PLC-03/04, CMP-07, CFA-08 | Proven | — |
| AC-005 | Yes | CEL-01, CEL-03…08, CMP-08, CFA-09 (`hostDockerCalls: []`, recording PATH `docker`) | Proven (DEC-012: the recording shim is the proof; no Docker Desktop listing) | — |
| AC-006 | Yes | CEL-01, AE-12 (skill diff) | Proven | — |
| AC-007 | Yes | CEL-06, CEL-07, CEL-08; **CEL-11 Fail**; C-4 observed (CEL-10) | **Not Proven**: Off during a computer's start leaves its record; Remove during the engine's start leaves the VM running and fails | — |
| AC-008 | No | AE-05 (reused), CEL-01, AE-08 | Proven | — |
| AC-009 | No | AE-12 | Proven | — |
| AC-010 | — | — | Not in this round (T-2, Linux) | — |
| AC-011 | Yes | AE-04 (reused), RDC-01…03 | Proven | — |
| R-F | — | CEL-03 | Proven: a folder on a test `/Volumes` disk image is shared into a computer, read-only | — |
| QR-001 / QR-002 / QR-004 / QR-005 | — | CEL-03 (2011 ms), CEL-04 (11.1 s from stopped), CEL-04/05/08 (no process), CEL-02 (145 s) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

Post-repository = after AE-01…AE-12 and CEL-01, before any VM case. Final = after the VM cases, the 739/752 suites on the engine and UI-01.

| Confidence Category | Post-Repository Score (`0-100%`/`N/A`) | Final Score (`0-100%`/`N/A`) | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 60% | 50% | AC-001…006, AC-008, AC-009, AC-011, R-F and QR-001/002/004/005 proven (CEL, PLC, RDC, DSK, CMP, CFA, MIG, UI-01) | AC-007 (critical) fails: F-1 (CEL-11), F-2 (C-4) | the fixes, then CEL-11 and a C-4 case rerun |
| Changed-boundary execution directness | 70% | 95% | the real package on a real VM through a built node's tools (CEL); the real card in the packaged app (UI-01) | the 739/752 suites reach the engine through a stand-in provider | — |
| Cross-boundary integration realism and mock gap | 60% | 90% | real Lima/vz, Docker in the VM, image pulls, pairing and relay with real models (CMP, DSK-06/07), migration with a real Docker CLI (RDC) | Docker Desktop's own CLI output (DEC-012: not listed); the stand-in provider in the 739/752 suites | — |
| Environment, configuration, identity, and fixture fidelity | 80% | 90% | `env -i` nodes, the packaged unsigned build from a fresh clone, the real package from a signed catalog | pinned files from a local folder (DEC-012); a clean macOS account (only the user) | the user's check on a clean account |
| Failure, edge-case, lifecycle, and recovery evidence | 60% | 50% | quit/crash during Install (CEL-09), node stop (CEL-05), Off/Update/Remove (CEL-06…08), Docker not answering (RDC-03) | Off and Remove during a start fail (F-1, F-2) | the fixes, then CEL-11 and a C-4 case |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | UI-01 (card text, Install progress, On/Ready, Remove) in the packaged app; DSK and CFA screens | the card's Failed state was proven only through the API (CEL-01) | — |
| Durable regression coverage quality and relevance | 85% | 90% | CEL-01…09, CEL-11, RDC-01…03 added; five 739/752 suites reworked to the engine; the fixture fixed | C-4 has no durable case (a probe this round) | a durable C-4 case after its fix |

- Overall post-repository confidence: 70%
- Overall final confidence: 80%
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No` (AC-007)
- Any final applicable category below `90%`: `Yes`: requirement and acceptance-criteria proof 50%; failure, edge-case, lifecycle and recovery evidence 50%
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: F-1 and F-2 (AC-007); FU-770-05 (the first computer takes about 2 minutes, R-B).

## Broader Validation Decision (Mandatory)

- Decision: `Required`, and executed.
- Execution mode: `Lifecycle` and `Live API` on a real VM (CEL; the 739/752 suites on a shared engine), plus `Project Desktop Validation` (UI-01).
- Confidence gap or residual risk it addresses, and the expected gain:
  - Repository tests reach the engine only through fakes: a scripted `limactl` and a fake Docker.
  - The live boundary is the VM's processes and mounts, the real package's answers, and the real Docker CLI in the migration.
  - It found F-1 and F-2.
- Browser validation needed, and why or why not: the card is a user surface changed by this ticket (a new extension and its texts). It was proven in the packaged app (UI-01) rather than a browser.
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
| `S/tests/e2e/computers/computer-engine-live.e2e.test.ts` | Added | CEL-01…09, CEL-11 | — |
| `S/tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts` | Added | RDC-01…03 | — |
| `S/tests/e2e/computers/helpers/test-engine.ts` | Added | all engine suites | — |
| `S/tests/e2e/computers/helpers/test-engine-host.mjs` | Added | shared engine (ENV-3) | — |
| `S/tests/e2e/computers/computer-live.e2e.test.ts` | Updated | CMP-01…08 | CMP-07's "the host removes the container at start" became "the engine's next start removes it" (DS-006); CMP-08 shares the host node's own home |
| `S/tests/e2e/computers/computer-desktop-live.e2e.test.ts` | Updated | DSK-01…07 | — |
| `S/tests/e2e/applications/application-computers-live.e2e.test.ts` | Updated | CFA-01…11 | CFA-08 checks the container goes at the engine's next start (DS-006) |
| `S/tests/e2e/computers/sandboxes-migration-live.e2e.test.ts` | Updated | MIG-01 | — |
| `S/tests/e2e/computers/plain-computer-live.e2e.test.ts` | Updated | PLC-01…04 | — |
| `S/tests/fixtures/agy-failure-cli.mjs` | Updated | every scripted-AGY suite | `callTool(params, options)`: the timeout setting now works |

- Added or updated paths attached for proportional test-code review: `Not Applicable` this round (`Fail`); they go with the passing round
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The Computer Engine's provider in the 739/752 suites (CMP, CFA via a catalog; DSK via `vi.mock` of the role) | a stand-in provider whose `start` answers the shared test engine's endpoint and whose `stop` does nothing | one VM at a time; the engine's own lifecycle is CEL's | the role's real start/stop is proven by CEL only |
| Pinned downloads | `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS` (P-3's verified files, still SHA-checked) | DEC-012 | a moved upstream URL (IMP-11 checked the pins) |
| Docker Desktop | a recording PATH `docker` that answers as a Mac without Docker | DEC-012: never touch Docker Desktop | the real Docker Desktop CLI output in the migration (RDC uses the engine's CLI) |
| The agent | the scripted AGY evaluator (`CALL_TOOL:`); real models in CMP, DSK-06/07 | deterministic tool calls | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| CEL test nodes and their VMs (data roots `S/tests/.tmp/cel-*`) | Yes | Remove through the product (CEL-08; CEL-11's end); the suite's cleanup; `removeOwnedTestRuntime` | none left (`CEL/CEL-cleanup.json` `machineProcesses: []`) |
| The interrupted probe run's data root `cel-61c495` and test volume `/Volumes/cel03754e` | Yes | its processes ended with the run; folder deleted by exact name; `hdiutil detach` and its fixture folder deleted | done (progress log 19:43) |
| C-4 probe's left host agent (`…/vm/c8ce75/c/ha.pid`) | Yes | SIGKILL by its exact pidfile path (in the probe) | gone |
| Shared test engine `/private/tmp/ab770e` (VM, images `chrome-vnc@sha256:665ba198…`, `autobyteus-server:1.5.16-beta.3`, `ab770/autobyteus-server:t1`) | Yes | SIGTERM (its part's stop), then folder deleted by exact name | done |
| Test containers in the shared engine | Yes | the suites' failsafes; `docker ps -a` empty after CMP's first run | gone with the engine |
| Isolated instance `iso-58977-7c42` (and the first start `iso-58829-8c0d`), data root `/private/tmp/ab770i`, dev catalog probe | Yes | `isolated-app stop`; Remove through the card; catalog stopped; data root deleted by exact name | done |
| Fresh-start clones `/private/tmp/ab770f`, `/private/tmp/ab770g`, `/private/tmp/ab770g-tarballs` | Yes | deleted by exact name | done |
| Download links `/private/tmp/ab770d`; TMPDIR `/private/tmp/ab770t` (homes, corepack scratch cache, a pnpm wrapper, run scripts kept in `EV/scripts/`) | Yes | deleted by exact name | done |
| `/private/tmp/ab770p3/downloads` | No (the Solution Designer's) | left in place as asked | kept |
| The validation clone `/private/tmp/ab770w` | Yes | deleted after the commit is pushed to the ticket repository (branch `codex/autobyteus-770-api-e2e`) | see the handoff |
| Final machine check | — | `EV/final-machine-check.txt` | 0 `limactl` processes; one Virtualization VM process (pid 12238, up 10 days: not this run's); no `~/.lima`, no `~/Library/Caches/lima` |

## Preliminary Classification (On `Fail`)

Two product failures, both in AC-007 (Off/Update/Remove while computers exist). Each enters through a real owner action during an agent's computer start.

**F-1: Off while a computer starts leaves its record (CEL-11).** Recommended: `Local Fix`, implementation engineer.
- Real use: the first computer on a fresh engine takes about 2 minutes (the image pull). An owner who turns the Computer Engine Off in that window hits it.
- Expected (design DS-004 step 3):
  - The start in flight fails.
  - `engineStopped()` forgets the engine and removes every record, the starting one included, with no container call.
- Observed (`EV/CEL/CEL-11.json`, `EV/CEL/cel-node-output-4.log` l.180):
  1. The Off stops the VM, and the in-flight `docker run` dies.
  2. The create's own cleanup (`computer-manager.ts` l.158) claims the record, `starting` → `removing`.
  3. `removeClaimed` runs `docker rm` through `engine.whenRunning`. The engine is stopped but not yet forgotten, so it tries to connect: `docker rm failed: failed to connect to the docker API at unix:///…/c/sock/docker.sock`.
  4. The claimed state `starting` is not put back (l.459 restores only `ready`).
  5. The cleanup error is logged and counted as the start's own cleanup (l.160–162), so the agent gets `COMPUTER_START_FAILED`.
  6. `engineStopped()` then skips the record, because `claimRemoval` returns `null` for `removing` (l.434).
- Result:
  - The record (`removing`) and its folders stay until the next node start, where `leftRemoving` sweeps them.
  - The record counts toward the limit of four.
  - Off, Update and Remove never remove it.
- Why `Local Fix`: the design already says what must happen. The implementation's claim rule and its cleanup path keep the remover from doing it.
- The same path was reached three times before this case existed: runs 1–2 through CEL-06's Off, and PROBE-TOOL60.

**F-2: Remove during the engine's start leaves the VM running (CEL-10 probe; CRR-002 C-4, held as `Unclear`).** Recommended: `Unclear`, for the code reviewer to place.
- Real use: an owner presses Remove while an agent's create is starting a stopped engine (about 8–10 s).
- Observed (`EV/CEL-10-probe/CEL-10-probe.json`):
  - `removeExtension` answers `EXTENSION_REQUEST_FAILED` "ENOTEMPTY: directory not empty, rmdir '<data>/extensions/computer-engine'".
  - The item says `notInstalled`, but `extensions/computer-engine` is still there. The machine folder `vm/c8ce75` is gone.
  - The VM's host agent (`limactl hostagent --pidfile …/vm/c8ce75/c/ha.pid`) keeps running from the deleted instance folder through all 60 s sampled, until the probe killed it.
  - The create answers `COMPUTER_START_FAILED`.
  - Inferred, not run: nothing on the node can stop that VM afterwards, because the part is unloaded and its machine folder is gone.
- Why `Unclear`: the cause sits between core's bounded lifecycle stop and folder deletion on one side, and the part's queue on the other. In that queue a `stop` waits behind the running `limactl start`, longer than the stop budget. It may be a core or package fix, or a design gap (DS-004/SR-007 do not cover deleting the folders while the part's start is in flight).

Test-side defects found and fixed this round (my own, not product):
- CEL-03's `exitCode` expectation (the field is absent) and its skipped `destroy`.
- RDC-03 stopped the node during its start sweep.
- CMP-08 shared the test process's home, not the node's.
- The fixture's ignored tool-call timeout.
- CEL-09's SIGKILL expectation, CEL-02's progress polling, and CEL-07's `update` value (runs 1–3).

## Lessons For The Project Documents

- TESTING.md § Environments "Computers" (l.493-501) still says a test creates computers with Docker and checks `docker ps -a --filter label=autobyteus.computer` on the host. Under DEC-009 computers run only in the Computer Engine. The live suites now take the test engine's three settings (`COMPUTER_LIVE_E2E_DOCKER_HOST`, `_COMMAND`, `_CONFIG`) from `S/tests/e2e/computers/helpers/test-engine-host.mjs`, and their Docker checks go to that engine's own CLI. The node image for a computer with AutoByteus is the base release's image with the worktree's `dist` folders replaced (`docker create`, `rm`, `docker cp`, `docker commit` with the engine's Docker). Proposed wording for the founder's yes: "Computers. A test that creates computers does it from a test-owned host node with the test engine (`helpers/test-engine-host.mjs` installs the real Computer Engine package outside any node and prints its settings), never Docker Desktop or the user's AutoByteus; every Docker check goes through that engine's own CLI; afterwards the engine's `docker ps -a` shows none of the test's containers."
- A scripted evaluator's tool-call limit must cover the slowest tool call a case makes. The first computer on a fresh engine takes about 2 minutes, and the MCP client's default is 60 s. `S/tests/fixtures/agy-failure-cli.mjs` passed its limit where the 2.x client ignores it.
- A live test that stops a node right after it answers must first let the node's background start work finish (RDC-03's first run).
- TESTING.md § Fresh-Start Build: a local fresh clone's `origin` is a folder, so `autobyteus-web/build/build.ts` cannot resolve the updater repository (`Unable to resolve GitHub updater repository`) unless `GITHUB_REPOSITORY` (the runner's variable) or `AUTOBYTEUS_UPDATER_REPOSITORY` is set. The section's command list could name it, along with `CSC_IDENTITY_AUTO_DISCOVERY=false`, which keeps a local unsigned build from picking a signing identity out of the keychain.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk:
  - AC-007 Not Proven: F-1 (CEL-11) and F-2 (CEL-10 probe, C-4).
  - AC-001 on a clean macOS account: Only The User Can Check.
  - AC-010: T-2, not in this round.
- Evidence decisions requested: DEC-012 (VM on the founder's Mac; requested 2026-12-11 18:1x, decided 18:21).
- Preliminary classification and recommended owner: F-1 `Local Fix`, implementation engineer; F-2 `Unclear`, code reviewer to place (C-4).
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review).
- Notes:
  - Follow-ups FU-770-05 (R-B) and FU-770-06 (SDK verify job vs pnpm 12; urgent, sent to the Solution Designer).
  - Next round: rerun CEL-11, a durable C-4 case after its fix, and CEL-02…08 around the fix. Reuse the rest under the reuse rules.
  - The durable test changes go to test-code review with the passing round.
