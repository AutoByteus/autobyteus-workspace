# API/E2E Coverage Investigation — application-sdk-npm-publishing (autobyteus-45)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-004 basis; REQ-001..REQ-013, AC-001..AC-011)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (current `SR-006`)
- Design Spec (required on every route): `design-spec.md` (SR-006)
- Supplemental Task Artifacts: `follow-ups.md` (FU-001..FU-003), `handoff.md` (Solution Designer's)
- Design Review Report: `design-review-report.md` (ARCH-REV-004 Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-002; Checks Run IMP-01..IMP-25; for round 6 `IR-004`, checks IMP-32..IMP-35, the publish-step fix)
- Implementation Revision Record: `implementation-revision-record.md` (IR-003 for round 2)
- Code Review Report: `code-review-report.md` (CRR-002, Pass; code commit `9214f64a94`, review documents `e994f45b01`)
- Code Review Revision Record: `code-review-revision-record.md` (CRR-003 failure origin of API-REV-001; CRR-004 Pass of IR-003; CRR-008 failure origin of API-REV-005, CR-008; CRR-009 Pass of IR-004; CRR-010 test-code review Fail: CR-009, CR-010)
- Delivery Revision Record (delivery re-entry only): `delivery-revision-record.md`, `release-deployment-report.md`, `handoff-summary.md` (round 3)
- Relevant Delivery Revision IDs: `DR-002` (round 3), `DR-003` (round 5)
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-007` (round 7, Pass); round 6 was `API-REV-006` (Pass), round 5 `API-REV-005` (Fail), round 4 `API-REV-004` (Pass), round 3 `API-REV-003` (Fail)
- Current Investigation Round: `7` (`API-REV-007`; see Round 7 Plan)
- Trigger: round 1: code review `CRR-002` Pass on the `Large` / `High` route. Round 2: code review `CRR-004` Pass of the targeted delta `IR-003` (code commit `469f029b11`, head `accb11f6c3`), which resolves `CR-005` (starter `pnpm install` on pnpm 11+) and `CR-006` (the starter's `.gitignore` lost by npm pack) that my round-1 `Fail` (API-10, API-20) led to
- Prior Investigation Reviewed: round 1 of this document and `api-e2e-execution-coverage-report.md` (API-REV-001, Fail: API-10, API-20)
- Latest Authoritative Investigation: this document

## Current Requirement And Design Basis

A developer builds an AutoByteus application outside the repository: installs the four published packages, packs without AutoByteus, validates and develops with the engine of an installed AutoByteus (a separate process, stop rule runner 10 s < controller 15 s < command 30 s, with IPC `stop`, SIGINT, SIGTERM, SIGHUP, disconnect), and a recorded GitHub workflow verifies and publishes the packages. Code review passed the implementation with fake-installation, pseudo-terminal and real-server-folder evidence. What has not run is everything that needs a **real released installation** (AC-003, AC-005, AC-007), the **empty machine** (AC-004, AC-002), a **running AutoByteus** (AC-006), **GitHub** (AC-009), the **docs read literally** (AC-010), and the project-document update (`TESTING.md`). AC-011 (the registry) belongs to delivery after Ryan's owner actions.

The released installation I can use here is the extracted Linux arm64 AppImage of the newest AutoByteus release `v1.5.15-beta.7` (the devkit's development minimum), and `v1.5.14` as the older installation (below the minimum). The last change to the three SDK `src` folders (`8bc8a19c1f`) is in no `v*` tag, so beta.7's engine may not know every detail of the current SDK; running the current starter on it is part of the proof, not an assumption.

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (create and install), SCN-002 (pack), SCN-003 (validate, no installation, engine too old), SCN-004 (dev/start, edit, stop, no installation, rebuild failure), SCN-005 (`dev --host studio`), SCN-006 (in-repo samples), SCN-007 (publishing: the dry run on GitHub; the credential path is not reachable here).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - **A developer's terminal window closes while `dev` or `start` runs** (REQ-006, QR-003, SR-006): trigger = the terminal's master closing (a pseudo-terminal), against the real released engine. Code review had the real server folder (IMP-19); the released AppImage's Electron-Node is a different process image.
  - **The developer kills the devkit with `kill -9`, or `kill` (SIGTERM)** while the host runs (disconnect and SIGTERM triggers), against the real engine.
  - **The environment variable instead of the option** (`AUTOBYTEUS_INSTALLATION`), a wrong explicit path, a packed `.AppImage` given by mistake, a folder that is not an installation: the refusal messages a person reads (REQ-003), on real folders.
  - **The port is already taken** when `dev` or `start` runs: the engine's failure reaches the developer with exit 1 and leaves no process (unexpected-exit-before-ready rule).
  - **A failing rebuild during `dev`** (AC-005 alternate outcome): a source edit that breaks the build keeps the previous package and the host serving, then a fix is picked up.
  - **A configuration-declaring package on an old engine** (AC-007): the starter edited the way a developer adds a configuration field.
  - **An engine-only defect** on `validate` (AC-003 alternate): a defect the devkit's own checks cannot see.
  - **The developer follows the docs word for word** (AC-010) with a registry in front of the packed packages, so `npx`/`pnpm dlx` and `npm install` resolve `@autobyteus/*` the way they will after publishing.
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): none recorded.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001/002 packages published form, starter | Added | design DS-005, `verify-packed-packages.mjs` | Tarball install in empty folders with npm and pnpm; docs walkthrough; GitHub `verify` run |
| BEH-003 `pack` engine-free | Changed | `package-assembler.ts` | Empty-folder starter with no installation discoverable |
| BEH-004 `validate` engine check in the installation's engine | Changed | `validate.ts`, `src/engine/*` | Real released engine (beta.7) pass and engine-only failure; no-installation refusal |
| BEH-005/007 `dev`/`start` host in the engine process | Changed | session, controller, runner | Real released engine: URL, page, edit→restart, every stop path, no process left |
| BEH-006 `dev --host studio` | Preserved | `studio-*` (untouched) except `waitForDevelopmentShutdown` (SIGHUP) | Running AutoByteus (test-owned node); compare with the base devkit |
| BEH-008 in-repo samples | Preserved | sample scripts | Quick rerun of both samples' build and validate; start/dev stand on IMP-17 |
| BEH-009/010 publishing and versions | Added | workflow, release script, RELEASE.md | Fresh-clone reproduction of the `verify` job; the real GitHub `verify` run; contract constants unchanged |
| BEH-011 identity line and minimum refusal | Added | controller | Real beta.7 line; v1.5.14 refusal before engine work |
| `development-process-lifetime.ts` SIGHUP | Changed | SR-006 | Terminal close with the real engine; Studio mode SIGHUP (shared helper) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | none (server untouched; one test added) | IMP-14 (10/10), IMP-22 | — | — |
| API / transport / contract | Yes | R1..R4 devkit↔runner IPC; R2 devkit↔installed engine (cross-version) | 70 devkit tests with a fake installation (a real process boundary), real server folder (IMP-18) | A released Electron-Node installation, a released engine older and newer than the current SDK sources | CLI against extracted released AppImages |
| Frontend component / state | No | starter page served unchanged | — | The served page of a packed starter renders | Headless Chromium load of the served page |
| Browser integration / user journey | Yes (small) | `dev` opens a browser; the page it serves | none | the served page loads and the app mounts | Headless Chromium |
| Authentication / session / permissions | Yes (small) | Studio client sends no credential to a real node | the Studio client test (fake) | A real node's access gate answers the Studio client | `dev --host studio` against a test-owned real node, with and without the credential, base vs ticket devkit |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | Yes | the installation's executable run in Node mode (`ELECTRON_RUN_AS_NODE=1`); `process.resourcesPath`; asar version read | fake installation wrapper only | The real Electron executable, real asar | CLI against the extracted AppImage |
| Process / lifecycle | Yes | spawn, IPC, stop rule, SIGINT/SIGTERM/SIGHUP/disconnect, force-kill, orphan prevention | pty tests with a stand-in engine; real server folder (IMP-17..IMP-19) | The same with the released Electron-Node engine | Lifecycle probes with a pty and process-group signals |
| Persisted-data transition | No (`Not Affected`) | `.autobyteus/dev/data`, `.autobyteus/standalone-data` keep their place | IMP-07 shows the path | — | Observe the folders after the real run |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | GitHub Actions `verify` run; npm packaging (`npm pack`, `npm publish --dry-run`); the released installations | local scripts and the workflow's own structure tests (fake `npm`) | The workflow on GitHub; `npm publish --dry-run` as the runner does it | GitHub run; fresh-clone reproduction of the job |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing` (branch `codex/application-sdk-npm-publishing`)
- Project type and runtime stack: pnpm monorepo (Node 22.23.5 here), TypeScript devkit built with `tsc`, plain `node --test` suites for the devkit, vitest for the server, Python unittest for the workflow structure; Linux arm64 root container (Ubuntu 24.04)
- Project testing guideline path(s): `TESTING.md` (repository root; read in full). No closer `TESTING*.md`. Updated by this round (below).
- Conflicting, missing, or unclear project instructions: `TESTING.md` says nothing about the application devkit's tests (the "Other packages" row covers `pnpm -C <package> test`), the packed-package check, the pseudo-terminal tests' needs (python3 and bash), or that the in-repo samples now need a built server folder. This round adds them. The "Fresh-start build" section lists build inputs by path pattern; the new workflow `release-application-sdk.yml` is covered by `.github/workflows/**`, but the section describes only the desktop, Docker and Android jobs: the verify job of the SDK workflow is added.
- Changed build-input paths (`git diff --name-only origin/personal...HEAD`): `pnpm-lock.yaml`, `package.json`, `*/package.json` (the four SDK packages, two sample apps), `scripts/application-sdk/**`, `.github/workflows/release-application-sdk.yml`. **Fresh-start build cases: API-01 (the SDK workflow's `verify` job from a fresh clone) and API-22 (the desktop job from a fresh clone, because a build input of the desktop job changed: the lockfile and the SDK packages' manifests that the desktop's server packaging reads).**
- Required environment variables or secrets available: no secret is needed or read. `AUTOBYTEUS_TEST_VAULT` is not needed (no provider call). `gh` is signed in (used for release downloads and for the branch's workflow run).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `AGENTS.md`, `TESTING.md`, `RELEASE.md`, `DESIGN.md` | project rules | Secret Gate before the first push of the ticket branch (`scripts/check_secrets.sh origin/personal..HEAD`); stage paths explicitly (untracked `*/dist/` of the four packages); one heavy run at a time; Node 22 |
| `RELEASE.md` "Application SDK packages (npm)" | publishing rules | Dry run = push the ticket branch and read the `verify` run (`gh run list --workflow release-application-sdk.yml --branch <branch>`); the branch run never reaches the credential |
| `.github/workflows/release-application-sdk.yml` | the job to reproduce | verify steps in order: install `--frozen-lockfile`; build contracts → frontend → backend → devkit; their tests plus `node --test scripts/application-sdk/application-sdk-release.test.mjs`; `application-sdk:verify`; `application-sdk:verify-packed --keep`; `npm publish --dry-run` per tarball |
| `autobyteus-application-devkit/package.json` | devkit test command | `pnpm -C autobyteus-application-devkit test` builds, then runs four files with `node --test` (pty tests need python3 and bash) |
| `docs/custom-application-development.md`, devkit README, starter README | AC-010 text | commands to follow literally |
| `docs/isolated-app-instances.md`, my memory notes | running a released engine safely | extracted AppImage in Node mode; own data roots; never touch the production AutoByteus on port 8000 (PID 136 here) |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Released installation `v1.5.15-beta.7` (current-enough engine) | `/root/.autobyteus-e2e/ab45-api/ex-beta7/` | downloaded with `gh release download`, sha256 checked against `release.json`, `./<AppImage> --appimage-extract` (no FUSE) | Electron Node 24.19.0, 1.2 GB extracted | `ELECTRON_RUN_AS_NODE=1 squashfs-root/autobyteus -p process.resourcesPath` | delete the folders at the end |
| Released installation `v1.5.14` (older than the minimum) | `…/ex-v1514/` | same | same | same | same |
| Starter project from packed tarballs (npm and pnpm installs) | `…/starter-*/` (outside any checkout) | `pnpm pack` of the four (via `verify-packed-packages.mjs --keep`), `autobyteus-app create`, `npm install` | no `autobyteus-server-ts` anywhere on its path | `autobyteus-app pack` | delete |
| A test-owned running AutoByteus for AC-006 | `…/ex-beta7/squashfs-root/resources/server` run in Node mode with an owned data root and port | `ELECTRON_RUN_AS_NODE=1 <autobyteus> resources/server/dist/app.js --port N --data-dir <owned>`, applications enabled | the real node access gate applies; the owner credential is never printed | GraphQL `__typename` with the launch credential | SIGTERM, delete the data root |
| Tiny scoped registry for AC-010 | `…/registry/` | a script that serves the four tarballs as `@autobyteus/*` packuments on a loopback port; `npm_config_@autobyteus:registry=http://127.0.0.1:N`; all other packages come from the public registry | script kept outside the evidence of untrusted data; only `@autobyteus/*` served | `npm view @autobyteus/application-devkit --registry …` | stop the server |
| GitHub run | GitHub Actions | `git push origin codex/application-sdk-npm-publishing` (same-named branch only; never `personal`) after the Secret Gate | public repository | `gh run list --workflow release-application-sdk.yml --branch codex/application-sdk-npm-publishing` | none (runs expire) |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Starter app | `autobyteus-app create` | scratch under `/root/.autobyteus-e2e/ab45-api/` | deleted; evidence keeps command output |
| Configuration-declaring package | add `configurationFields` to the starter's `application.json` as the SDK documents | scratch copy only | deleted |
| Engine-only defect | a package the devkit accepts and the engine rejects (found by trying a Team-scope default or the older engine's unsupported key) | scratch copy only | deleted |
| Studio node identity | the launch owner credential of my own test node, passed to the devkit only through a throwaway preload (the devkit has no credential option, as in autobyteus-39) | never printed, never written to evidence | node stopped, data root deleted |
| HOME | an empty throwaway HOME for "no installation discoverable" runs | no `~/Applications` entry exists on Linux | deleted |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (`design-spec.md`, "Persisted Data / State Transition Decision").
- Design-spec and implementation-handoff references: as above; implementation handoff "Persisted Data Transition Check".
- Representative existing-data setup and required behavior: after the real `dev` and `start` runs, `.autobyteus/dev/data` and `.autobyteus/standalone-data` exist at the same relative locations (observed, case API-14/API-15); no migration is claimed.
- Evidence planned for the approved outcome: the folder listing in API-14/API-15.
- Migration-specific completion/recovery scenarios: `N/A`
- Upstream ambiguity or reroute required: none.

## Existing Durable Coverage Inventory

Read first: the implementation handoff's Checks Run. Rule applied: `reusing-test-results.md`. HEAD `e994f45b01` differs from the code commit `9214f64a94` only in ticket documents and evidence (`git diff --name-only 9214f64a94 HEAD`), so recorded results stand unless a case below says otherwise.

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-application-devkit/tests/application-devkit.test.mjs` (24) | create/pack/validate/dev/start behavior of the devkit; the changed `pack`-without-engine test | REQ-004; AC-002 | Still Valid | IMP-13 (70/70 on `9214f64a94`) | none; rerun once inside API-01 on the fresh clone |
| `tests/autobyteus-installation.test.mjs` (13) | location rules per kind and OS | REQ-003; DEC-006 | Still Valid | IMP-13 | same |
| `tests/autobyteus-engine.test.mjs` (20) | runner and controller protocol with a fake server folder and `.app`; stop rule; budgets; pty terminal close | REQ-006/007, QR-003 | Still Valid | IMP-13, IMP-23..25 (mutations) | same |
| `tests/autobyteus-cli-engine.test.mjs` (13) | CLI-level `validate`/`start`/`dev`, Ctrl-C, wedge force-kill, no-installation messages | AC-004, AC-005 (fake) | Still Valid | IMP-13, IMP-25 | same |
| `scripts/application-sdk/application-sdk-release.test.mjs` (13), `scripts/tests/test_application_sdk_release_workflow.py` (7) | version/minimum rules; workflow structure (credential in one step only) | REQ-008, REQ-009; AC-009 | Still Valid | IMP-03, IMP-24 | rerun the node file inside API-01 (the job runs it); the python file once in API-02 |
| `autobyteus-server-ts/tests/integration/application-backend/standalone-package-portable-defaults.integration.test.ts` | engine rejects incomplete Team-scope defaults, accepts complete ones | AC-003 alternate | Still Valid | IMP-14 (10/10) | stands |
| `autobyteus-server-ts/tests/architecture/application-framework-boundaries.test.ts` | application framework boundaries | AC-008 | Still Valid | IMP-22 | stands |
| SDK package tests (`sdk-contracts`, `frontend-sdk`, `backend-sdk`) | contract constants and SDK behavior | REQ-011; AC-008 | Still Valid | IMP-02 (no SDK source changed since) | rerun inside API-01 (the job runs them) |
| `autobyteus-server-ts/tests/unit/standalone-application-host/*`, `tests/e2e/shutdown/*-fixture.mjs`, `tests/e2e/projects/projects-startup-migration.e2e.test.ts` | the server's own `startStandaloneApplicationHost` (R2) | REQ-013 | Out Of Scope | no server code changed | none |
| `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs`, `application-configuration-probe.mjs` | web probes that use the devkit's `esbuild` only | — | Out Of Scope | they import `esbuild` through the devkit's package path, not the CLI | none |

**Tests made untrue by this change (searched):** every repository consumer of the devkit (`grep` for `application-devkit`, `autobyteus-app`, `packApplicationProject`, `validateStandaloneApplicationPackage`, `startStandaloneApplicationHost`). Only `autobyteus-server-ts/scripts/integration-test-prerequisites.mjs` uses the CLI (`pack`, no engine) and its one comment was corrected; the old devkit test that expected `pack` to reject a Team-scope default was already rewritten by implementation (IMP-13) and its engine-side replacement is IMP-14. No stale test found.

## Planned Cases

Narrowest first. Heavy runs one at a time. Case kinds: `Reused` (implementation result stands), `Existing Test`, `Journey`, `Durable`, `Temporary Probe`.

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Kind | Planned Command Or Steps (for `Reused`: the implementation check ID) | Why (Temporary Probe: why not durable; `Reused`: why it still holds) |
| --- | --- | --- | --- | --- | --- |
| API-R1 | AC-008; REQ-011 | SDK packages' tests, contract constants | Reused | IMP-02 | no SDK `src` changed since `70ff73b05e`; API-01 reruns them on the fresh clone anyway |
| API-R2 | AC-003 alternate; BEH-004 | server engine Team-scope check | Reused | IMP-14 | test file and server code unchanged since `f14b24d1da` |
| API-R3 | AC-008 | server typecheck, web typecheck, architecture test | Reused | IMP-20, IMP-21, IMP-22 | no TypeScript of server/web changed since `f14b24d1da` |
| API-R4 | QR-003, BEH-009 | the tests' ability to fail (mutation checks) | Reused | IMP-23, IMP-24, IMP-25 | tests and sources unchanged since; mutated copies were restored (`files still changed after restore: 0`) |
| API-01 | AC-001, AC-002 (tarballs), AC-009 (local part), QR-002, REQ-001, REQ-008 | Fresh-start build proof of the SDK workflow's `verify` job | Journey (existing tests inside) | fresh `git clone --no-local` of HEAD into an empty folder; `pnpm install --frozen-lockfile` alone; the job's `run:` steps in order (build four; test four plus `node --test scripts/application-sdk/application-sdk-release.test.mjs`; `pnpm application-sdk:verify`; `pnpm application-sdk:verify-packed --keep`; `npm publish <tarball> --access public --dry-run` ×4) | A local build can pass on what an earlier step left; the runner has nothing |
| API-02 | AC-009; QR-001, QR-002 | Repository checks | Existing Test | `python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v`; `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `scripts/check_secrets.sh origin/personal..HEAD` (also the Secret Gate before the push) | cheap whole-tree checks; evidence changes since IMP-16 are only documents |
| API-10 | AC-001, AC-002, REQ-001/004 | Starter from tarballs in empty folders, no installation discoverable | Journey | packed tarballs (from API-01's `--keep` folder); `autobyteus-app create` through the tarball devkit; `npm install` (project A) and `pnpm install` (project B); `autobyteus-app pack`; check `dist/importable-package/applications/<id>/…`; no `workspace:`/`autobyteus-server-ts` in `node_modules/@autobyteus/*/package.json`; `HOME` empty, `AUTOBYTEUS_INSTALLATION` unset | AC-002's precondition is the empty machine |
| API-11 | AC-004; REQ-003 | `validate`, `dev`, `start` with no installation | Journey | same starter, `HOME` empty, env unset: each command, check exit code 1, the message names how to install or point to one, no stack trace; `pack` and `validate --target package` pass | behavior by absence must be an explicit refusal |
| API-12 | AC-003; REQ-005, REQ-003, REQ-013 | `validate` against the real released engine (beta.7) | Journey | `validate --package-root dist/importable-package --autobyteus <ex-beta7>/squashfs-root`: pass, output names the installation and version, exit 0; the same through `AUTOBYTEUS_INSTALLATION`; an engine-only defect (found by trying) fails with the engine's message and exit 1 | the engine check is the authoritative gate |
| API-13 | AC-007; REQ-007 | Minimum refusal with real v1.5.14 | Journey | starter edited with a `configurationFields` entry; `validate`, `dev`, `start` with `--autobyteus <ex-v1514>/squashfs-root`: exit 1, the message names 1.5.14 and the minimum and says to update, before any engine work (no engine start line, no `unsupported key`), no process left; control: the v1.5.14 engine alone says `unsupported key 'configurationFields'` | proves the refusal is the devkit's, ahead of the engine |
| API-14 | AC-005; REQ-006, REQ-002 | `dev` against the real released engine (beta.7) | Journey | `dev --no-open --port N --autobyteus <ex-beta7>/squashfs-root`: URL printed; HTTP 200 and the page renders (headless Chromium DOM); source edit → rebuild → restarted host serves the change; a breaking edit → error reported, previous package kept and served; fix → serves again; IPC stop on each restart; Ctrl-C (SIGINT to the process group): host `close()` log line, no engine process left, port refused; data folder `.autobyteus/dev/data` | the main developer loop on a real installation |
| API-15 | AC-005; REQ-006, QR-003 | `start` and every stop path against the real engine | Journey | `start --port N`: serves the existing build; Ctrl-C to the group; SIGTERM to the devkit only; `kill -9` of the devkit (disconnect closes the host); port busy at start (exit 1, no process); engine killed (`kill -9` of the engine process: `start` exit 1) ; no process left each time; folder `.autobyteus/standalone-data` | QR-003 across every ending |
| API-16 | AC-005; REQ-006, QR-003, SR-006 | Terminal close against the real engine | Journey | `start` and `dev` as jobs in a real pseudo-terminal (`tests/helpers/terminal-window.mjs`/`pty-terminal.py` or my own `pty.fork`), page 200, close the master; host `close()` runs once; devkit and engine gone within seconds; port refused | the release-blocking developer behavior of SR-006, on the released engine |
| API-17 | AC-006; REQ-006, BEH-006 | `dev --host studio` against a running test-owned AutoByteus | Journey | the extracted beta.7 server run in Node mode with an owned data root (applications enabled); `autobyteus-app dev --host studio --studio-url <it>` with and without the owner credential; base devkit (`origin/personal` `5dd41fbd33`) against the same node; import, edit, reload; the production AutoByteus on port 8000 is not touched | proves the Studio path from the npm install is unchanged |
| API-18 | AC-008; REQ-011, BEH-008 | In-repo samples | Journey | in the worktree with devkit `dist/` rebuilt from HEAD: `pnpm -C applications/brief-studio build` and `validate`; `socratic-math-teacher` the same; contract constants unchanged (`git diff origin/personal...HEAD -- autobyteus-application-sdk-contracts/src` empty); start/dev run stands on IMP-17 (devkit source unchanged since) | preserved behavior; cheap |
| API-19 | AC-009; REQ-009, QR-001 | GitHub `verify` run of the ticket branch | Journey | Secret Gate; `git push origin codex/application-sdk-npm-publishing`; `gh run list/watch` for `release-application-sdk.yml` on the branch; check the `verify` job passed, no `publish` job ran, the tarball artifact exists, and the log shows no credential | the runner is the only place the workflow's own environment exists |
| API-20 | AC-010; REQ-010 | The docs read literally | Journey | in an empty folder with the scoped local registry: `pnpm dlx --package @autobyteus/application-devkit autobyteus-app create …`, `pnpm install`, `pnpm build`, `autobyteus-app validate …`, `autobyteus-app dev`, `pnpm start`, the CI recipe's lines with the arm64 AppImage, `npx autobyteus-app validate … --autobyteus squashfs-root`, then "Import into AutoByteus" against the test-owned node; each doc sentence checked against the observed result | the docs are a promise |
| API-21 | AC-004, REQ-003 | Locator refusals on real folders | Journey | wrong `--autobyteus` path; the packed `.AppImage` file; a folder that is not an installation; `AUTOBYTEUS_INSTALLATION` precedence (`--autobyteus` wins); no fall-through | messages a person reads |
| API-22 | the desktop job's inputs; AC-008 | Fresh-start build proof of the desktop job (linux-arm64) | Journey | fresh clone; the `build-linux-arm64` job's steps from `release-desktop.yml`, in order, with the build-only trust (`scripts/desktop-package/prepare-build-trust.mjs build-only`), Go 1.27.4 toolchain first on PATH; the root-limited `node --test scripts/desktop-package/*.test.mjs` step recorded as such | A build input of this job changed (lockfile, SDK manifests) |
| API-23 | REQ-006 (detached app-server on close) | Terminal close with a live agent run | Temporary Probe (time-boxed) | Brief Studio (or a fixture) hosted by the released engine with a real Codex run active, terminal closed: no detached Codex app-server left | the one residual risk code review names; attempted only if a run can be started through the product path without spending beyond one short turn |
| API-10b | AC-001; REQ-001 | `pnpm install` of the starter on the pnpm majors users have (found while running API-10) | Temporary Probe | `corepack pnpm@10.28.2 / @11.29.0 / @12.25.1 install` in a fresh starter, without and with candidate settings (`pnpm.onlyBuiltDependencies` in package.json; `allowBuilds` in `pnpm-workspace.yaml`); `scripts/api10b-pnpm-matrix.sh` | API-10's pnpm install exited 1 on pnpm 11/12; the matrix shows which settings make the install pass (a probe: the product is not changed) |
| API-17b | AC-005, AC-006; QR-003 | Terminal close (SIGHUP to the process group) under `dev --host studio`, three moments (after ready, after an edit's reload, twice in a row) | Journey | `scripts/api17b-hup.sh` against the test-owned node | the shared shutdown helper is the changed code under Studio mode; the first API-17 run's SIGHUP result could not be trusted, so the case was rerun with pid files |
| API-20c | AC-010; REQ-010 | Import into AutoByteus | Journey | `importApplicationPackage` (the GraphQL call of Settings → Application Packages → Import Package) with the generated package root, then with the source root; `scripts/api20c-import.sh` | the Settings dialog itself is not drivable here (no desktop window), its API call is |

- Test progress log needed (more than one case, or a case that runs long): `Yes` (`api-e2e-test-progress.md`)

## Round 2 Plan (API-REV-002)

What changed since round 1 (`git diff --name-only 00891adc10 HEAD`, non-document paths): `autobyteus-application-devkit/src/template/template-materializer.ts`, `templates/basic/{gitignore,pnpm-workspace.yaml,README.md}`, `tests/application-devkit.test.mjs`, `scripts/application-sdk/verify-packed-packages.mjs`, `RELEASE.md`, the devkit README, `docs/custom-application-development.md`. No lockfile, manifest, workflow, engine, session or Studio file changed.

Reuse decision (`reusing-test-results.md`): the round-1 cases below stand because the files changed since do not touch the code they exercise: API-11 and API-21 (locator and no-installation refusals), API-12 and API-13 (`validate` on the released engines, the v1.5.14 refusal), API-14, API-15, API-16 (dev/start lifecycle on the released engine), API-17 and API-17b (Studio mode), API-20c (the import of a packed package root), API-22 (the desktop job: no lockfile or manifest changed), API-R1..API-R4. They keep their IDs and evidence from round 1.

Rerun, because their code changed: the cases below. Heavy runs one at a time (the verify job's clone, then the registry cases; no desktop build this round).

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, AC-002, AC-009 (local part); CR-005, CR-006 | Fresh-start build proof of the `verify` job on the new head | Journey (existing tests inside) | as round 1 on `accb11f6c3` (the job's steps in order, `verify-packed --keep`); the script now also runs pnpm 11 and the latest through corepack | `verify-packed-packages.mjs` changed |
| API-02 | AC-009 | Repository checks | Existing Test | release workflow unit test, `check_licensing.py`, `check_repository_artifact_hygiene.py`; Secret Gate (passed before the push: 20 commits) | cheap whole-tree checks |
| API-10 | AC-001, AC-002 | The shipped starter from the packed tarballs, no installation discoverable | Journey | as round 1 (through the scoped registry: `create` with the packed devkit; npm install; pnpm install with the default corepack pnpm, and with 10.28.2, 11.29.0, 12.25.1; `pack`; `validate --target package`; installed manifests) with the starter as shipped, no extra file | the failing case of round 1 |
| API-10b | AC-001 | Does `pnpm install` of the shipped starter pass on pnpm 10.28.2, 11.29.0, 12.25.1; does pnpm 10 read `allowBuilds` (the template's comment says so); how a newly published `@autobyteus` version behaves under pnpm 11+'s release-age rule | Temporary Probe | `scripts/api10b-pnpm-matrix.sh` with the variant "none"; the registry run once with old and once with fresh publication times | the remedy's claims in the template comment; the first-publish moment (AC-011) |
| API-10c | AC-001, AC-010; CR-006 | The packed devkit's `create` writes `.gitignore` | Journey | `npx --package @autobyteus/application-devkit autobyteus-app create` and `pnpm dlx --package … create` through the registry: the starter has `.gitignore` with `node_modules/`, `dist/`, `.autobyteus/`, a `pnpm-workspace.yaml`, no stray `gitignore`; the tarball lists `package/templates/basic/gitignore` and `…/pnpm-workspace.yaml` | CR-006 was found by code review, not by me: I check the packed form too |
| API-M1 | QR-003; the durable check for AC-001/AC-010 | The durable check can fail (my own mutation run on a scratch copy) | Temporary Probe | scratch clone: (M1) delete `templates/basic/pnpm-workspace.yaml`; (M2) put the template's `gitignore` back to `.gitignore`: `verify-packed-packages.mjs` must fail naming the pnpm 11 / latest lines, and the tarball, respectively; the unmutated copy passes | the implementation engineer's mutation checks (IMP-28) are a reused result; I run one myself because this script is the durable check I planned |
| API-18 | AC-008 | In-repository samples | Journey | as round 1 with the devkit rebuilt from the new head | the devkit's `create` changed; cheap |
| API-19 | AC-009 | The GitHub `verify` run of the new head (also the runner's first use of corepack pnpm@11/latest) | Journey | run `46960679223` (push of `accb11f6c3`): jobs, steps, artifact, credential scan | code review names it as not yet run on a real runner |
| API-20 | AC-010; REQ-010 | The docs read literally, as merged | Journey | in an empty folder with the scoped registry: `pnpm dlx … create`, `pnpm install`, `pnpm build`, `pnpm validate` (installation via the variable), `pnpm dev --no-open`, `pnpm start`, the literal `pnpm dev` without Chrome, the CI recipe with the real arm64 AppImage download and `validate`; all on the default corepack pnpm (12.25.1) and the `pnpm dev --no-open` line also on 10.28.2; each doc sentence of the changed paragraphs checked against what happened | the failing case of round 1; the docs changed |

Cases added while running round 2 (kept out of the table above because they were not planned): API-02b (the devkit's own 72-test suite, because `template-materializer.ts` changed and it now asserts the starter's `.gitignore` and `pnpm-workspace.yaml`), API-20d (`pnpm dev` with `AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE` and what Ctrl-C leaves of the controlled browser, run twice), API-20e (the literal `pnpm dev` with a headed Chromium window on a virtual display of my own: it closes the "headless only" limit that API-20d left, and the 90% user-surface uncertainty with it), API-M3 (the mutation that switches the static checks off, so the dynamic pnpm 11 leg is proven on its own).

Not rerun, with the reason: the `GH_TOKEN` step of the CI recipe as GitHub Actions runs it (it is a workflow of the user's repository, not of this one; what `gh` does without a token was observed in round 1, exit 4); API-23 (no Codex credential in the test vault); macOS and Windows (DEC-006).

## Round 3 Plan (API-REV-003)

Trigger: delivery `DR-002`, a check before tagging failed on this ticket's own test (`evidence/DEL-16`): `env -u NODE_ENV pnpm -C autobyteus-application-devkit test`, 71 pass, 1 fail, `Ctrl-C on dev and on start force-stops an engine whose close never yields`, while the same content passed in CI (`DEL-18`). Delivery's reading (`DEL-17`): `dev` prints `Standalone application ready` before its file watcher is up, and the case edits a source file at once. Code under test: `df62bd338f` (release preparation `15afd6528f`: minimum AutoByteus `1.5.15-beta.8`).

What this round must do (a release failure handed over by delivery): reproduce it from a fresh start; turn it into a durable local check that fails deterministically now and turns green with the fix; report the failing case so it follows the failure route. The fix is not mine.

Existing coverage judged: the three `dev` cases of `tests/autobyteus-cli-engine.test.mjs` that act right after `dev` reports something (restart on change; engine crash then change; the force-kill case) are `Needs Update`: their assertions are right, their setup relies on how soon the watcher is up. The terminal-close case acts at "ready" too, but nothing it asserts depends on the watcher; left as it is.

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-24 | AC-009; the failed check | The `verify` job's build and test steps from a fresh clone | Journey (existing tests inside) | `git clone --no-local`, `pnpm install --frozen-lockfile`, build four, test four + release test | the fresh-start proof the handoff asks for |
| API-25 | AC-005; cause | The window between "ready" and the watcher, and whether an edit in it is lost, with nothing delayed | Temporary Probe | 20 starts of `dev` with the fake engine: edit as the test does, record the window and whether the edit is noticed. No load is generated (`TESTING.md`, Machine load) | settles test mistake against product behavior with numbers |
| API-26 | AC-003, AC-005, AC-007 (new minimum) | The packed devkit against the released `v1.5.15-beta.8` | Journey | extracted AppImage; starter through a local registry; `validate`, `start`, `dev` with a source change, Ctrl-C | added: the release preparation made beta.8 the minimum and no run had used that engine; a published version cannot be taken back |
| API-27 | the failed check; QR-003 | The durable check: the `dev` cases with a late watcher | Durable (update) | a test-only preload starts the watcher 1.5 s late in every `dev` run of the CLI tests, each case asserts that the fault applied | makes the failure deterministic |
| API-28 | the check's neutrality | The check turns green under either kind of fix | Temporary Probe (scratch clone, nothing committed) | (A) product: report "ready" after the watcher is up; (B) test only: save again until `dev` reports the change | the failure route chooses the fix; the check must not choose it |
| API-29 | AC-009 | The check on the real runner | Journey | push the ticket branch; read the `verify` run | CI had passed the same race; the check must fail there too |

## Round 4 Plan (API-REV-004)

Trigger: failure-origin review `CRR-006` of `API-REV-003`: the origin is invalid synchronization in three durable `dev` cases (`CR-007`, a test-code `Local Fix`, API/E2E-owned); no product change. The reviewer's fix: the late-watcher preload also prints a marker once the watcher is up, and each case waits for it before its first edit (the crash case after its crash report); keep the late-watcher fault and its assertions. Product source is as at `df62bd338f`.

Existing coverage judged: the three `dev` cases `Needs Update` (done: they wait for the marker); the late-watcher preload `Needs Update` (done: the marker); the terminal-close case stays as it is (its assertions do not depend on the watcher; it does not use the preload).

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-30 | AC-009 | The `verify` job's build and test steps from a fresh clone, at the fix | Journey (existing tests inside) | as API-24 (`git clone --no-local`, install alone, build four, test four) | the fresh-start proof for the changed test code |
| API-31 | AC-009; CR-007 | The CLI engine tests with the late watcher on, three runs | Existing Test (updated) | `node --test tests/autobyteus-cli-engine.test.mjs`, 3 times | the fix must make a file that fails every time pass every time |
| API-32 | QR-003; CR-007 | Each added wait is needed | Temporary Probe | a temporary copy of the test file with one wait removed, for each of the three; each case must fail | a wait nothing depends on would be a silent no-op |
| API-33 | AC-009 | The GitHub `verify` run of the fix | Journey | push of the ticket branch; read the run | the runner that failed the check must pass it |
| API-34 | AC-005, QR-003 | The round-1 shutdown set on the released `v1.5.15-beta.8` | Journey | the round-1 lifecycle script with beta.8 and the packed packages of the fix | added: the minimum engine of a release that cannot be taken back; the code reviewer judged it not required (product source unchanged); run for the confidence it closes |

## Round 5 Plan (API-REV-005)

Trigger: delivery `DR-003`, a release failure handed over (`evidence/DEL-22-tag-run-publish-failed.log`): the tag run `47093203881` of `application-sdk-v0.1.0` (commit `c7810e742c`): job `Verify the four packages` passed, job `Publish to npm` failed at its first `npm publish` with `npm error command git --no-replace-objects ls-remote ssh://git@github.com/tarballs/autobyteus-application-sdk-contracts-0.1.0.tgz.git`. Nothing is on npm. Delivery's reading: the publish step passes `tarballs/<base>-<version>.tgz` (a relative path with no `./`), which npm reads as a GitHub `user/repo` shorthand; the `verify` job's dry run passes an absolute path (a file) and the workflow test runs the step against a fake `npm` that records the argument and asserts the wrong call. Code under test: head `a339d871b1` (the workflow is as at the tag commit). The fix is not mine (the workflow is product source); the check is.

What this round must do: (1) reproduce the failure from a fresh start with the real npm, not a recording fake; (2) turn it into a durable local check that fails on this defect now and passes under any correct fix; (3) look at the rest of the publish chain (`--provenance`, the registry login, the job's permissions and npm version) and say which part a local check reaches and which only the first real publish shows; (4) report the failing case so it follows the failure route. `TESTING.md` is mine.

Existing coverage judged:

| Existing coverage | Decision | Why |
| --- | --- | --- |
| `scripts/tests/test_application_sdk_release_workflow.py` `ApplicationSdkPublishStepTest` (2 tests, a fake `npm` that appends `$*` to a file) | `Replace` | Their assertions are the defect: `^publish tarballs/{base}-0\.1\.0\.tgz --access public --provenance$` and `tarballs/{BASES[2]}-0.1.0.tgz`. A fake that records the argument cannot say what npm makes of it. Obsolete assertion recorded here; replacement: the same step run with the real `npm` against a stand-in registry. |
| the same file's `ApplicationSdkWorkflowStructureTest` (5 tests) | `Still Valid`, plus one added assertion | they read the workflow text; the login surface (`registry-url` of the publish job's `setup-node`, which writes the `.npmrc` that carries `NODE_AUTH_TOKEN`) is not asserted |
| the `verify` job's `npm publish "${tarball}" --access public --dry-run` over `${RUNNER_TEMP}/application-sdk-tarballs/*.tgz` | `Still Valid`, gap recorded | it dry-runs a different command (an absolute path, no `--provenance`, a different loop) than the publish step runs; it cannot see the publish step's own spelling |
| the python workflow test file in the gates | gap | no `TESTING.md` row and no workflow step runs it (`grep` finds it only in ticket documents); delivery ran it by hand. A check nothing runs does not fail before merge |

Surfaces: release pipeline (a GitHub Actions `run:` block), the real `npm` CLI (argument parsing, tarball read, registry requests), a registry (npmjs.org: not reachable from here, stood in for), `setup-node`'s `.npmrc`.

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-35 | AC-009; the failed run | The publish step's own script, extracted from the workflow, run with the real `npm` 11.21.3 (the version the failed job installed) on the four packed tarballs of a fresh clone, through a stand-in registry and `setup-node`'s `.npmrc` | Journey (release failure delivery handed over) | fresh `git clone --no-local` of `a339d871b1`, `pnpm install --frozen-lockfile` alone, the `verify` job's four builds, `application-sdk:verify --tag application-sdk-v0.1.0`, `verify-packed --keep`, then the step verbatim | the fresh-start proof for the release failure; must reproduce the runner's error line |
| API-36 | AC-009; QR-001 | The durable check: the step run with the real npm; the old fake-npm tests on the same workflow | Durable (replace) | `python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py` on the defective workflow: the new tests fail, the old tests pass (they are blind) | the check must fail now |
| API-37 | AC-009; the check's neutrality | The check under correct fixes and under mutations of the workflow, in scratch copies (nothing committed) | Temporary Probe | candidates: `./tarballs/...`, an absolute path from `${GITHUB_WORKSPACE}`, the artifact downloaded to `${RUNNER_TEMP}`; mutations: relative path again, order swapped, skip removed, `--provenance` dropped, `--access public` dropped | the failure route chooses the fix; the check must not choose it, and each assertion must be able to fail |
| API-38 | AC-009, AC-011 | The rest of the publish chain | Temporary Probe + reading the failed run's log | the real `npm` 11.21.3 locally: a real publish past the spec (`--provenance` outside GitHub, with GitHub variables and no ID-token variables, a real `PUT` without `--provenance` to the stand-in); the failed run's log (npm version, secret presence, registry reachability); each package's `repository.url`; npm's `oidc.js` | says which risk a local check reaches and which only the first real publish shows |
| API-39 | AC-009 | The check on the runner | Journey | wire the test file into the `verify` job's test step; push the ticket branch; read the `verify` run | the branch run must go red for this defect before any merge |

## Round 6 Plan (API-REV-006)

Trigger: code review `CRR-009` (`Pass`, a targeted delta review of `IR-004`): the implementation engineer's fix of `CR-008`, commit `c88d328edc` (one workflow file, +8/−2). The `publish` job now downloads the artifact to `${{ runner.temp }}/application-sdk-tarballs`, the folder the `verify` job packed into, dry-ran from and uploaded from, and the publish step passes npm the absolute path `"${RUNNER_TEMP}/application-sdk-tarballs/<base>-*.tgz"`. Order, `set -euo pipefail`, the `npm view` skip, `--access public --provenance` and the token's scope are unchanged. The code reviewer pushed `04550afa04`. Delivery (`DR-003`) wants the branch `verify` run on the fixed head confirmed before it cuts `0.1.1`.

What this round must do: (1) rerun API-36 and API-37 on the fixed workflow; (2) read the branch `verify` run on `04550afa04`; (3) send the passing round with the proportional test-code review request for the new test file and the `verify` job's wiring step. Not adopted by the implementation, accepted by the code reviewer: `--provenance` in the `verify` job's dry run (that job has no `id-token: write`; my check asserts the dry run omits the flag) and an `npm whoami` before the loop.

What changed since round 5 (`git diff --name-only 667656abcc HEAD -- <the four packages> scripts TESTING.md .github pnpm-lock.yaml package.json`): one file, `.github/workflows/release-application-sdk.yml`. The test file and the wiring step are byte-identical to `70ba0ec139`.

Existing coverage judged:

| Existing coverage | Decision | Why |
| --- | --- | --- |
| `scripts/tests/test_application_sdk_release_workflow.py` (10 tests, round 5) | `Still Valid` | it was written to pass under any correct fix (API-37) and is unchanged; this round shows it green on the delivered fix |
| the `verify` job's first step that runs it | `Still Valid` | unchanged |
| `scripts/api37-candidates.py` (round 5, temporary) | `Replace` | its transforms patch the defective line, which no longer exists; successor `api42-fixed-workflow-variants.py` takes the fixed workflow as its baseline |
| `scripts/api35-…`, `scripts/api38-…` (round 5, temporary) | `Needs Update` | their tool paths and the `./tarballs` assumption: API-40 and API-43 are their successors (the artifact only in `${RUNNER_TEMP}/application-sdk-tarballs`, failing `git` and `ssh` stubs, no edit of the step) |
| implementation's `IMP-32`..`IMP-34` | not reused as proof | I run my own from a fresh clone and with other variants; they are expected to agree |

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-40 | AC-009; the failed run | The `publish` step verbatim with the real npm 11.21.3 on the four packed tarballs of a fresh clone of `04550afa04`; the `verify` job's dry-run step with npm 10.9.9 | Journey (the round-5 procedure on the fix) | fresh clone, frozen install alone, the four builds, `application-sdk:verify --tag`, `verify-packed --keep`; both steps from the workflow text; no `./tarballs` in the work folder | the case that failed with `exit 128` must pass |
| API-41 | AC-009; QR-001 | The committed check on the fixed workflow | Durable (rerun) | `python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v` with npm 10.9.9 and 11.21.3; the file and the wiring compared with `70ba0ec139` | the check red in API-36 must be green without an edit |
| API-42 | AC-009; QR-003 | The check under the fixed workflow, another correct spelling, the defect in four forms and twelve mutations | Temporary Probe | `api42-fixed-workflow-variants.py` with both npm versions | neutrality and the ability to fail, now with the fix as the baseline |
| API-43 | AC-009, AC-011 | The rest of the chain against the delivered step, unedited | Temporary Probe | the seven probes of API-38, with `git` and `ssh` stubs counted | the fix must not have changed anything after the tarball read |
| API-44 | AC-009 | The branch `verify` run on `04550afa04` | Journey | `gh run view 47105457774` and its log | the check and the whole job on the runner |

## Round 7 Plan (API-REV-007)

Trigger: code review `CRR-010` (`api-e2e-test-review-report.md`): the test-code review of round 6's durable test paths failed with two `Local Fix`es in the check's CI wiring, both API/E2E-owned. `CR-009`: the `verify` job runs the check only with the runner's npm (10.9.9); the `publish` job installs `npm@^11.5.1` and publishes with it, and the spec floats. `CR-010`: `scripts/tests/test_application_sdk_release_workflow.py` is not in the workflow's `push.paths`, so a branch that changes only the check does not run it. The reviewer found the check itself, `artifact_directory()`, the failed-publish case and the machine dependence sound; the product needs no change.

What this round must do: change the wiring to run the check under both npms and keep the specs equal (a structure assertion), add the file to `push.paths` and to the structure test's expected list; run the check under both npms; read a branch `verify` run that shows both runs; send it back for the review. `TESTING.md` rule 14 and the SDK row follow (my document).

Existing coverage judged:

| Existing coverage | Decision | Why |
| --- | --- | --- |
| the check's ten cases (round 5) | `Still Valid` | unchanged |
| `test_triggers_are_the_sdk_tag_prefix_and_never_the_app_release_tags` | `Needs Update` | its expected `push.paths` list gains the check's file (`CR-010`) |
| the `verify` job's wiring step (one `python3 -m unittest …` line) | `Needs Update` | two runs, with the publish job's npm installed under `${RUNNER_TEMP}` and put first on `PATH`, a guard, both versions printed (`CR-009`) |
| structure tests of the workflow | add one | the wiring's npm spec equals the publish job's; the install, the PATH export and the second run exist and are in order; the guard exists |
| `scripts/api37-…`, `api42-…` (temporary) | not needed | they test the publish step; the new variants script tests the wiring and the path entry |

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-45 | AC-009; `CR-009` | The wiring step verbatim, run for real in a clean export with the network on | Journey | `git archive`, the step from the workflow text, `env -i … bash -e`: its own `npm install` of `npm@^11.5.1`, the check under it | the reviewer's "run the check under both npms" with the step's own commands |
| API-46 | AC-009; QR-003; `CR-009`, `CR-010` | The structure assertions and the step under variants | Temporary Probe | spec drift (wiring, publish job), second run removed, PATH export removed, install removed, order, guard removed, the one-run form, the path entry removed or wrong; the step run for real with the PATH export removed and an unresolvable spec; the check instrumented in the scratch copy to print its npm | each new assertion and guard must be able to fail, and the second run must use npm 11 |
| API-47 | AC-009; `CR-009` | The branch `verify` run showing both runs | Journey | push, `gh run view` | the reviewer's "read a branch `verify` run that shows both runs" |
| API-48 | AC-009; `CR-010` | A push that changes only the check's file | Journey | a commit that changes only the test file (its docstring now says where CI runs it), push, count the runs for its head | direct proof of the filter on GitHub; documents-only pushes started no run |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-10 / API-20 | `scripts/application-sdk/verify-packed-packages.mjs` (changed by IR-003: the starter installed and built with npm and with pnpm 10.28.2, 11 and the latest through corepack; the starter's `.gitignore` and `pnpm-workspace.yaml` and the tarball's `gitignore` entry checked) | **Round 2 decision:** the implementation owner added the check inside `verify-packed-packages.mjs` itself, which is what I had planned to add, so I add no second check. I judge it by its evidence (IMP-27, IMP-28) and by my own mutation run (API-M1). Round 1's text: the starter's `pnpm install` exited 1 on pnpm 11 and 12 while the existing check, run with the repository's pnpm 10.28.2 (as is the runner), passed. |
| (none other) | — | The durable layers (devkit tests with a fake installation and a pseudo-terminal, release script and workflow tests, server integration test) already prove the code paths; what is missing is evidence on real installations, which needs a downloaded released AppImage and is not suitable for a repository test (350 MB, release-dependent, no FUSE). The CI recipe in the docs is the durable form for an application repository. A durable check is added only if a case fails and a test would have caught it. |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-18 / TESTING.md | `TESTING.md` | add the devkit's layer rows (devkit tests need python3 and bash for the pseudo-terminal tests; no server build needed), the packed-package check command, the in-repo samples' need for a built server folder, and the SDK workflow's `verify` job in the Fresh-start build section | owned by API/E2E (design spec); a project document, not a test |
| API-36 / API-39 | `scripts/tests/test_application_sdk_release_workflow.py` and the `verify` job of `.github/workflows/release-application-sdk.yml` | replace the two fake-npm publish-step tests with three that run the step with the real npm (a stand-in registry, `setup-node`-style `.npmrc`, failing `git`/`ssh` stubs); assert `registry-url`, the shared artifact name, the `verify`-job wiring and the manifests' `repository.url`; run the file as the `verify` job's first step | owned by API/E2E (a durable check); the `publish` job's defect is the implementation owner's |
| API-41 (round 6) | the same test file and the `verify` job's wiring step | none: `Still Valid`, byte-identical to `70ba0ec139`; they are attached for the proportional test-code review | owned by API/E2E |
| API-45..API-48 (round 7) | the same test file (the structure test of the wiring, the path entry, the docstring), the `verify` job's wiring step and `push.paths` of `.github/workflows/release-application-sdk.yml`, `TESTING.md` | `CR-009` and `CR-010` of `CRR-010` | owned by API/E2E |
| API-38 / `TESTING.md` | `TESTING.md` | the SDK row, the fresh-start bullet and Rule 14 (a release step is run with the tool it calls; what only the first real publish shows) | project document, owned by API/E2E |

## Durable Coverage To Remove

| Existing Path / Test | Obsolete Assertion And Why | Requirement / Acceptance Criteria / Design Evidence | Replacement Coverage Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `ApplicationSdkPublishStepTest.test_publishes_the_four_in_order_with_public_access_and_provenance` and `test_a_package_already_on_npm_is_skipped` (the fake `npm`) | the assertions `^publish tarballs/{base}-0\.1\.0\.tgz --access public --provenance$` and `[f"tarballs/{BASES[2]}-0.1.0.tgz", …]` encode the call npm reads as a GitHub repository | `DEL-22`, API-35 | the three real-npm tests of round 5 (API-36) |

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron. The devkit uses the shell only as a Node runtime (`ELECTRON_RUN_AS_NODE=1`); it never opens the window.
- Testing guideline, README, or development instructions used: `TESTING.md` (Choosing the path: desktop-shell behavior → an isolated desktop instance), `docs/isolated-app-instances.md` (the way the repository already runs an extracted AppImage's server).
- Web-equivalent behavior: the served starter page (headless Chromium).
- Shell-specific or lifecycle behavior: the real released Electron executable in Node mode, `process.resourcesPath`, the asar version, signals to the process group. No window is shown, so an isolated desktop instance (the whole app) is not the right surface; the extracted installation run exactly as the devkit runs it is.
- Chosen validation approach and why it fits: CLI and lifecycle cases against extracted released AppImages (API-12..API-16), because the changed boundary is the devkit→installation-executable process boundary.
- Server/frontend setup when browser validation is used: the installation's own engine serves the starter page; Chromium (`/usr/bin/chromium`) loads it headless.
- How the run avoids disturbing an already-running desktop application: the production AutoByteus on this machine (port 8000, `/home/autobyteus/server-packages/packages/1.5.15-beta.7`) is never contacted; every instance has its own data root and port.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: download → sha256 → extract → API-10 starter → API-11/21 (no installation) → API-12 → API-13 → API-14 → API-15 → API-16 → API-17 (node, devkit studio runs) → API-20 → API-18 → API-01/02 → push → API-19 → API-22.
- Environment choices that materially affect the run: Linux arm64 root container; `NODE_ENV=production` in the shell (npm omits dev dependencies: `env -u NODE_ENV` for `npm install` by hand); the real installation's own Node (24.19.0) for the engine, the system Node 22.23.5 for the devkit; `HOME` throwaway; ports chosen free and recorded.
- Health / readiness checks: the devkit's own "ready" line, `curl` of the URL, `ss -ltn` for the port; `ps --ppid`/process-group listings for orphans.
- Seed data / fixtures: described above; nothing seeded in any real data root.
- Test identities, authentication, permissions, or session state: test node's launch credential in an environment variable of the preload process only.
- Requirement-linked journeys or scenarios: the table above.
- DOM, screenshot, log, API, process, or other evidence to capture: command output with exit codes, process lists before/after, port probes, headless DOM text, the GitHub run's job list.
- Owned processes and temporary state to clean up: every process started with its pid recorded in the progress log; scratch folders under `/root/.autobyteus-e2e/ab45-api/`; the two extracted AppImages (kept until the round ends).

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| macOS and Windows default discovery, Windows executable path and run-as-node, Windows console close | Linux arm64 only here (DEC-006, accepted by the design) | a wrong default path: fixed with a patch version; an explicit path always works | Yes (Ryan's Mac at delivery, optional) | none; accepted `DEC-006` |
| AC-011 (registry run `verify-packed --registry`) | the packages are not published; Ryan's owner actions first | none for this round | No | delivery after publishing |
| `publish` job and the credential path on GitHub | needs Ryan's environment and secret; running it would publish irreversibly. Rounds 5 and 6 ran the publish step itself with the real npm against a stand-in registry (API-35..API-43); the GitHub ID token, Sigstore and npmjs.org's acceptance of the token are reached by no local run | the workflow structure tests, the real-npm check and the branch run prove everything that does not need the credential | Yes (Ryan) | delivery watches the first tag run (`0.1.1`) |
| Direct execution of a packed `.AppImage` without FUSE | non-goal | — | — | — |
| Default discovery of the managed Linux install (`/opt/autobyteus-desktop/…`) | FU-002 (follow-up, not this ticket) | Linux developers pass `--autobyteus` | No | FU-002 |

## Ambiguities Or Reroute Triggers

| Issue | Classification (`Requirement Gap`/`Design Impact`/`Unclear`/`Local Fix`) | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| Studio client has no credential option and real nodes require one on every request (node access model); AC-006 says "as today" | Unclear (to be settled by API-17: if the base devkit behaves the same, it is a pre-existing follow-up, not this ticket) | `studio-application-client.ts` sends no `Authorization`; `node_access_model.md` gate check 4 | decided after API-17 |
| The 0.1.0 row of the compatibility table has no number for the minimum AutoByteus version (`implementation-handoff.md` Known Risks) | not a defect: the design has the release commit fill it | `docs/custom-application-development.md` "Versions and compatibility" | delivery (release step) |
| The newest release `v1.5.15-beta.7` does not carry the last SDK `src` change `8bc8a19c1f`, so the minimum written by the release step cannot yet be set | not a defect of the code; a release-order fact the design records (step 6) | `application-sdk:verify --tag`/`version` refusals (IMP-04) | delivery / Ryan (an AutoByteus release first) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No` (tests); `TESTING.md` is updated as a project document
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the plan is updated in place as evidence changes the decisions. Round 6 changed no durable test code (the round-5 file and wiring stand); round 7 changed the wiring, `push.paths`, one structure test and `TESTING.md` (`CRR-010`).
