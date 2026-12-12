# API/E2E Execution Coverage Report — autobyteus-810 Applications in TypeScript

The run record and the result. The plan is [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md); the
history is [api-e2e-revision-record.md](api-e2e-revision-record.md).

## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md) / `API-REV-004`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: round 4; code review CRR-007 Pass of IR-004 (`/code_reviewer`, 2026-12-12): CR-003, the API-10
  failure, fixed by `df3d9a19ff` (option (b): the fixture's folder in `MANIFEST_EXCLUDES`, two new licensing tests).
  Round 3: delivery DR-001 (`/delivery_engineer`, 2026-12-12): blocked at the pre-tag licensing check,
  which fails on this ticket's own change; the release rules send it to API/E2E to reproduce from a fresh start and put
  the check where it belongs (API-10). Round 2: code review CRR-004 Pass of IR-003 (`/code_reviewer`, 2026-12-12): SR-008 brought FU-006
  into the ticket as REQ-015 / AC-013 (D-10, test-only commit `e0dd1a4823`, one devkit test file). Round 1: CRR-002 Pass.
- Prior round reviewed: round 3 (API-REV-003, Fail: API-10) first. Since `346be21c54`, outside `tickets/` only
  `scripts/check_licensing.py` and `scripts/tests/test_check_licensing.py` changed: no file any other case exercises.
  Round 2 (API-REV-002, Pass 96%) and round 1. Round 3 runs only API-10: the delivery commits
  after `7c80f49322` change documents and `RELEASE.md` only. Round 1 (API-REV-001, Pass 96%): `git diff --name-only 6cfea3b348 3a64fcce69` outside `tickets/` is
  only `autobyteus-application-devkit/tests/application-config-terminal.test.mjs`, which no round-1 case other than API-03
  runs, so every other round-1 result still holds for the code under test.
- Base merged since the prior round: `No`. autobyteus-789 is not merged into `origin/personal` (fetched 2026-12-12 16:16),
  so the implementation handoff's Step 0 rerun plan has nothing to rerun yet (API-09, `Not Tested`).
- Deviations from the investigation's plan, and why:
  - Round 3, a gap in round 1's own fresh-start proof: API-02 ran the desktop workflow's build job but not the checks
    its earlier `Resolve Release Metadata` job runs (`check_repository_artifact_hygiene.py`, `check_licensing.py`),
    because TESTING.md's "How" named only the build job's steps. TESTING.md now says to read the whole workflow and puts
    both checks in the cheap gates (Durable Coverage Changed).
  - Round 2: AC-013 asks for Linux "where available". Docker Desktop (linux/arm64) was available, so API-03L ran the
    gate in a throwaway container instead of leaving Linux unproven.
  - The isolated instance was started with `node autobyteus-web/scripts/isolated-app/cli.mjs start` instead of
    `pnpm isolated-app start`: under a fresh `HOME`, corepack tries to fetch pnpm 12, which it cannot start.
  - API-07 compares the sha256 in API-06a (same release file, `release-files/ts-journey-0.1.0.tar.gz`) instead of again
    in API-07.
  - API-08 needed a signed-in Codex runtime for the examples' Enter button (their default runtime slot). The
    repository's scripted runtime CLI (`autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs`) was put first
    on the instance server's `PATH` as `codex`, with `codex-account=signedIn`; no model runs in these journeys.
  - API-01 ran in two parts: in part 1 one devkit test timed out under host load; part 2 resumed the job at the devkit
    step and ran every remaining step (API-01 Notes).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript/tickets/in-progress/autobyteus-810-applications-typescript/evidence/api-e2e`
  (the journey and setup scripts are in its `scripts/`).

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not Applicable` — API/E2E changed no repository test file in either round
  (Durable Coverage Changed below). Round 2's test change `e0dd1a4823` is the implementation's, already reviewed in
  CRR-004. Round 1's only repository change was `TESTING.md` text.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `b3dd5ccecd` (code `7042a9ea91..df06fa4152` + `1fe7795f0f`); fresh `git clone --no-local` at `/private/tmp/ab810-api/clone`, `pnpm install --frozen-lockfile` | macOS Darwin 25.5.0 arm64 | Node 22.21.1, pnpm 10.28.2, npm 10.9.8 | every run under `env -i PATH HOME=<fresh folder under /private/tmp/ab810-api> TMPDIR USER LANG`; no `AUTOBYTEUS_*`, `DATABASE_URL`, `ENABLE_*` or key variables; host load 10–90 during the round |
| ENV-2 | starter from ENV-1's packed 0.2.0 tarballs (`/private/tmp/ab810-api/sdk-tarballs`, kept by API-01's `verify-packed --keep`) | same | npm 10.9.8 install, Node 22 | `/private/tmp/ab810-api/starter/ts-journey`, own local git; the API-06 probe app adds `src/backend/pricing.ts` (throws with the configured secret in its message) and a declared secret `priceServiceKey` set to a made-up `synthetic-810-…` value |
| ENV-3 | ENV-1 | same | AutoByteus.app 1.5.16-beta.5 built by API-02 from the clone (`clone/autobyteus-web/electron-dist/mac-arm64/AutoByteus.app`); `autobyteus-app dev --autobyteus <that .app>`: the engine runner and the worker run as its Electron binary in Node mode; headless Chromium 145 (Playwright 1.58.2) for the page | ENV-2 project; `HOME=/private/tmp/ab810-api/home-dev`; data under the project's `.autobyteus/dev` |
| ENV-4 | ENV-1 | same | the ENV-3 AutoByteus.app as an isolated instance `iso-51175-bf99` (control port 51175, server 51176), driven over CDP with Playwright `connectOverCDP` | data root `/private/tmp/ab810-api/instance`; `HOME=/private/tmp/ab810-api/home-inst`; server `PATH` led by `/private/tmp/ab810-api/fakebin` (scripted `codex`, signed in); never `/Applications/AutoByteus.app` or `~/.autobyteus` |
| ENV-5 | `e0dd1a4823` (round 2), depth-1 fetch from the repository mounted read-only, `pnpm install --frozen-lockfile` | Linux 6.12.54-linuxkit aarch64, Debian 12 (Docker Desktop container `node:22-bookworm`, removed after the run) | Node 22.23.5, Python 3.11.2, pnpm 10.28.2 | `agy` = the repository's scripted runtime CLI (`agy-account=signedIn`); container env has none of the host's variables; nothing of the host mounted writable except the output folder |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R01 | UC-008, AC-009 (CR-001) | contracts, backend SDK, apps, server type gate | Reused: IMP-13 | — | Pass | — | — | ran on `1fe7795f0f`, the code under test |
| API-R02 | UC-001, UC-003, UC-006, UC-007, UC-010; AC-001, AC-003, AC-007, AC-008, AC-011 refusals | devkit | Reused: IMP-14 (116/116) | — | Pass | — | — | ran on `1fe7795f0f`; also re-run by API-01 part 2 (116/116) |
| API-R03 | CR-001, CR-002 guards | contracts, dev sessions | Reused: IMP-15 | — | Pass | — | — | ran on `1fe7795f0f` |
| API-R04 | UC-004, AC-004 (plain Node), QR-002 | server worker stack report | Reused: IMP-07, IMP-12 | — | Pass | — | — | `git diff --name-only df06fa4152 1fe7795f0f` touches no server file and no SDK runtime file the worker loads |
| API-R05 | UC-008, AC-009 guard; undeclared tool | backend SDK, Brief Studio | Reused: IMP-04, IMP-06 | — | Pass | — | — | the files changed after `df06fa4152` only by the `\| null` value types, which IMP-13/IMP-15 re-ran |
| API-R06 | REQ-014 prerequisites | release workflow test, versions | Reused: IMP-03 | — | Pass | — | — | workflow and version files untouched since; also re-run in API-01 part 2 (`application-sdk-release.test.mjs` 13 pass) |
| API-R07 | UC-005, AC-005 | apps' `typecheck`/`test` | Reused: IMP-01 (test), IMP-13 (typecheck) | — | Pass | — | — | `git diff df06fa4152 1fe7795f0f -- applications` is empty |
| API-01 | UC-001, UC-002, UC-008, UC-009, UC-010; AC-001, AC-002, AC-009, AC-010, AC-011 (file written); REQ-014 readiness | SDK release workflow `verify` job, fresh start | `scripts/api-01-sdk-verify-job.sh` then `scripts/api-01b-sdk-verify-job-rest.sh` in the clone: the job's steps in order — build the four packages; test contracts, frontend SDK, backend SDK, devkit, `node --test scripts/application-sdk/application-sdk-release.test.mjs`; `pnpm application-sdk:verify`; `pnpm application-sdk:verify-packed --keep /private/tmp/ab810-api/sdk-tarballs`; `npm publish <tgz> --access public --dry-run` for each of the four | ENV-1 | Pass | `API-01-sdk-verify-job-part1.log`, `API-01-sdk-verify-job-part2.log`, `API-01-watcher-test-isolated.txt` | part 1: `# pass 15` (contracts), `# pass 34` (frontend SDK), `Test Files  3 passed` (backend SDK); part 2: `# pass 116` (devkit), `# pass 13` (release test), `Application SDK versions are consistent.`, `[verify-packed] the packed packages at 0.2.0 install, create a starter, typecheck, test, pack, validate and release`, `== API-01 ALL STEPS PASSED` | verify-packed ran npm, pnpm 10.28.2, 11.29.1 and 12.29.0 (pnpm 11/latest installed with npm into its scratch folder). Part 1: devkit test "project watcher replaces resolved input subscriptions after config changes" timed out at its fixed 5 s once at load ~52 (`# pass 115`); alone 5/5 in about 0.5 s at load ~90; part 2's full run 116/116. Timing of an existing test, not this change: FU-008 |
| API-02 | build inputs (manifests, lockfile, server `src`); prerequisite of API-06/07/08 | desktop release job, fresh start | `scripts/api-02-desktop-build.sh` in the clone: `pnpm -C autobyteus-web build:electron:mac -- --arm64` with TESTING.md's release variables (guards, web typecheck, `prepare-server`, packaging), then the job's Prisma arm64 and terminal-runtime verify steps; `git status` for tracked changes | ENV-1 | Pass | `API-02-desktop-build.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `[terminal-runtime] ok: node-pty spawn probe`, `(no tracked change)`, `== API-02 ALL STEPS PASSED` | app version 1.5.16-beta.5 ≥ the devkit's minimum 1.5.16-beta.4 |
| API-03 | UC-006 with `config`; AC-007 (the `.ts` config through the real engine) | devkit `config` commands against the built engine | `pnpm -C autobyteus-application-devkit test:engine-config` in the clone, `PATH` led by `/private/tmp/ab810-api/fakebin` (`agy` = the repository's scripted runtime CLI, `agy-account=signedIn`; `scripts/fakebin-agy.sh`) | ENV-1 | Pass (in scope); 1 pre-existing failure out of scope | `API-03-engine-config.log`, `scripts/api-03-base-check.sh` | `# tests 33`, `# pass 32`, `# fail 1`; the `.ts`-config cases (`config --dev`, tests 2, 3, 10) `ok`; the failure: `not ok 31 - a bare Escape key before Enter: the line still ends there does not change the secret: it is saved as "abc"` with `OSError: [Errno 5] Input/output error` | Test 31 fails alone 3/3 and fails the same way on base `a8d348cd22` (fresh install and prepare; log tail in `API-03-engine-config.log`): the PTY driver's last empty `os.write` after the command exited. Round 1 classed it out of scope as FU-006, urgent (a test that also fails on the base commit; sent to the Solution Designer 2026-12-12). Round 2: SR-008 brought it into the ticket (REQ-015, D-10); API-R08 and API-03L supersede this row's 32/33. IMP-08's block (the gate needs the host's signed-in Antigravity) is FU-007 |
| API-R08 | REQ-015, AC-013 on macOS arm64 | devkit engine-config terminal test driver (D-10) | Reused: IMP-16 (`test:engine-config` 33/33), IMP-17 (the "before Enter" case alone 3/3), IMP-18 (guard: the old write put back fails with EIO) | — | Pass | — | — | ran on `e0dd1a4823`, the code under test; replaces API-03's 32/33 and IMP-08's blocked result. Evidence checked: `IMP-16-ir003-engine-config.log` `# pass 33` / `# fail 0`; `IMP-18-ir003-guard.txt` `OSError: [Errno 5]` and `restored: 0 changed lines` |
| API-03L | REQ-015, AC-013 on Linux; UC-006 with `config` (AC-007) on Linux | devkit `config` against the built engine; the PTY driver | `scripts/api-03-linux-in-container.sh` in `docker run --rm node:22-bookworm` (linux/arm64): depth-1 fetch of `e0dd1a4823`, frozen install, `pnpm -C autobyteus-application-devkit test:engine-config` with the scripted `agy` first on `PATH`, then `node --test --test-name-pattern="before Enter: the line still ends there" tests/application-config-terminal.test.mjs` 3 times | ENV-5 | Pass | `API-03L-linux-engine-config.log`, `scripts/api-03-linux-in-container.sh` | `ok 31 - a bare Escape key before Enter: the line still ends there does not change the secret: it is saved as "abc"`, `# tests 33`, `# pass 33`, `# fail 0`, `== test:engine-config exit 0`; `## alone run 1..3` each `ok 1 - a bare Escape key before Enter…` / `# pass 1` | the old-write guard (IMP-18) is a macOS proof: there the post-exit write raised EIO; it was not repeated on Linux |
| API-04 | UC-004 host side, QR-002; the worker / supervisor change | server application E2E on built servers | `scripts/api-04-server-app-e2e.sh`: `pnpm -C autobyteus-server-ts test:integration:prepare`, then `pnpm exec vitest run <23 files> --no-watch` (the files that start an application worker or a standalone host, or read worker logs; list in the script) | ENV-1, `HOME=/private/tmp/ab810-api/home-e2e` | Pass | `API-04-server-app-e2e.log`, `scripts/api-04-server-app-e2e.sh` | `Test Files  17 passed | 6 skipped (23)`, `Tests  92 passed | 22 skipped (114)`, `== API-04 vitest exit 0`; `✓ … API-22 redacts the value the backend returns, prints, notifies…` (its lines 483-486 read `worker.stderr.log`: no secret, the redaction marker present) | the 6 skipped files are opt-in live gates (`RUN_*_E2E`): the 3 that start a standalone host and its worker ran in API-04b; computers-live (Docker desktops), the short-folders upgrade (needs a base build) and list-running-agents (Antigravity failure) do not reach the changed code. Whole-E2E-suite decision: Notes below the table |
| API-04b | UC-004 host side, QR-002; the supervisor's stderr echo on a standalone host | gated server E2E on the built standalone host | `scripts/api-04b-gated-host-e2e.sh`: `RUN_NATIVE_STANDALONE_SHUTDOWN_E2E=1 RUN_BUSY_STOP_NOW_E2E=1 RUN_NATIVE_APP_TOOL_SEARCH_E2E=1 pnpm exec vitest run` on `native-standalone-host-shutdown`, `busy-run-stop-now`, `native-application-tool-search` (local scripted inference, no credentials) | ENV-1, `HOME=/private/tmp/ab810-api/home-e2e2` | Pass | `API-04b-gated-host-e2e.log`, `scripts/api-04b-gated-host-e2e.sh` | `Test Files  3 passed (3)`, `Tests  7 passed (7)`, `== API-04b vitest exit 0` | the standalone host with the stderr echo starts, runs application tools, terminates busy runs and shuts down as before |
| API-05 | UC-001, UC-009; AC-001 (backend, shared, `document` in backend), AC-010 (broken assertion fails) | the packed starter with npm 10 | `scripts/starter-setup.sh`, `scripts/api-05-starter-probe.sh`: `npm test`; break the example test's `expect` → `npm test`; restore; a type error in `src/backend/index.ts` → `npm run typecheck`, `npm run build`; `document` in the backend → `typecheck`; a type error in `src/shared/greeting.ts` → `typecheck`, `build`; fix → both pass | ENV-2 | Pass | `API-05-starter-test-and-type-errors.log` | `Tests  2 passed (2)` / `-> exit 0`; `AssertionError: expected { message: 'hello', length: 5 } to deeply equal { message: 'hello', length: 6 }` / `-> exit 1 (expected nonzero)`; `src/backend/index.ts(45,14): error TS2322`; `src/backend/index.ts(45,22): error TS2584: Cannot find name 'document'`; `src/shared/greeting.ts(2,40): error TS2322`; after the fix `-> exit 0 (expected 0)` | Observation (Low, no AC fails): each backend or shared error is printed twice, once per `tsc -b` program (backend and frontend), because the frontend program also reaches backend files (design P1). A developer sees duplicate lines |
| API-06a | UC-004, UC-010; AC-004 (`build` has no maps), AC-011 (file, sha256, refusals) | the packed starter's `build`, `pack --source-maps`, `release` | `scripts/api-06-make-app.sh` (probe app), `scripts/api-06a-maps-and-release.sh`: `npm run build` and count `.map` / `sourceMappingURL`; `autobyteus-app pack --source-maps` and count; `npm run release`, `shasum -a 256` of the file, list the archive; version `0.1` → `release`; a type error in `pricing.ts` → `release` | ENV-2 | Pass | `API-06a-maps-and-release.log` | build: `.map files: 0`, `files with sourceMappingURL: 0`; `--source-maps`: `files with sourceMappingURL: 2`; `printed:       sha256 2f96fe8e…2e1e` and `SHA256 MATCH`; `release needs package.json "version" as x.y.z; found "0.1".` / `exit=1; files: 0`; the type-error release writes no file | the file `dist/ts-journey-0.1.0.tar.gz` (17 KB) is the one API-07 installs |
| API-06 | UC-003, UC-004; AC-003, AC-004, QR-002; R-007 (Electron Node mode), DEC-003 | a real `dev` session on the built desktop's engine | `scripts/api-06-dev-journey.mjs`: `config set-secret --dev priceServiceKey`; `autobyteus-app dev --autobyteus <ENV-3 .app> --no-open`; open the dev page, wait for the echo, click Quote (the handler in `pricing.ts` throws with the secret in its message); save a type error in `src/frontend/app.ts`, wait for the reload, fix it; Ctrl-C; process check; secret scan of terminal, worker log, page and `.autobyteus` files | ENV-3 | Pass | `API-06-dev-terminal.txt`, `API-06-worker.stderr.log.txt`, `API-06-result.json`, `API-06-page-after-quote.png`, `API-06-driver.log` | terminal: `[err] Application backend request invokeApplicationCommand failed:`, `[err] Error: Price service refused 11 x widget for key <redacted-secret>`, `[err]     at priceFor (/private/tmp/ab810-api/starter/ts-journey/src/backend/pricing.ts:6:11)`; the same in the worker log, whose last frame is `…/AutoByteus.app/Contents/Resources/server/dist/application-engine/worker/application-worker-entry.js:78:42`; result: `"pageAnswer": "error: Price service refused 11 x widget for key <redacted-secret>"` (message only), `secretScan` all `False` with `redactionMarkerInTerminal: True`; AC-003: `[typecheck] src/frontend/app.ts(56,7): error TS2322`, `Found 1 error`, then `Standalone application ready` again and `"pageAfterTypeErrorReload": "page rendered…"`, then `Found 0 errors`; `"devExit": {"code": 0}` | `processes` shows the engine runner as `…/AutoByteus.app/Contents/MacOS/AutoByteus …/autobyteus-engine-runner.js`; the host spawns the worker with `process.execPath`, so source maps resolved under Electron's Node mode (R-007). The page's console 500 is the intended failing `quote` command. The listed "leftover" processes are the probe's own shell and script |
| API-07 | UC-010, UC-004 in Studio; AC-011 (host's file install), DEC-008 | the desktop's "Install from file or folder" and the Studio worker log | `scripts/inst.mjs` + `step-install-file.mjs`, `step-open-app.mjs`: in the isolated instance open Settings → Applications → Install from file or folder, choose `ts-journey-0.1.0.tar.gz` (API-06a), read the warning, Install; open TS Journey, wait for the backend echo; click Quote with no secret set; read `server-data/applications/ts-journey/logs/worker.stderr.log` and `server.log` | ENV-4 | Pass | `API-07-install.json.txt`, `API-07-file-warning.png`, `API-07-after-install.png`, `API-07-open.json.txt`, `API-07-app-open.png`, `API-07-studio-worker.stderr.log.txt`, `API-07-instance-server.log.txt` | install: `Not checked by AutoByteus…Install it only if you trust who sent it.`, `"outcome": "dialog closed"`, `InstalledTS JourneyFrom a file`; open: `Backend checked at …; echo: Hello from bundle-app__…`, `"clickResult": "error: The secret is not set."`; worker log: `Application backend request invokeApplicationCommand failed:` / `ApplicationConfigurationError: The secret is not set.` with `at` frames; `server.log`: one `"statusCode":500` line for `/backend/commands/quote` and 0 `ApplicationConfigurationError` or stack lines | DEC-008 holds: in Studio the stack goes only to the application's worker log; the page and `server.log` get no stack. The console 500 is that one intended request |
| API-08 | UC-005; AC-005 (the converted TypeScript examples run in the host) | the three examples' bundled pages in a running AutoByteus | in the clone `pnpm install --frozen-lockfile --offline`, `pnpm -C applications/<app> build` for brief-studio, socratic-math-teacher, computer-desk; in the instance `step-install-folder.mjs` imports each `dist/importable-package`; `step-open-app.mjs` / `step-brief.mjs` enter each and read its frame; Brief Studio: create a brief through the page | ENV-4 | Pass | `API-08-build.log.txt`, `API-08-install-<app>.json.txt`, `API-08-installed-<app>.png`, `API-08-open-<app>.json.txt`, `API-08-open-<app>.png`, `API-08-brief-create.json.txt`, `API-08-brief-studio-created.png` | build: `Generated importable package` ×3; each install `"outcome": "dialog closed"`; Socratic: `Socratic Math Teacher is ready` and `Lessons`; Computer Desk: `No computers yet` and `EVENTS THE BACKEND RECEIVED None yet`; Brief Studio: `"listed": true`, `API-08 TypeScript brief 1797090616730 Not_started`; the three apps' `worker.stderr.log` files are empty (0 bytes) | the console 500s in the Brief Studio probe are replays of the earlier TS Journey quote 500; the instance `server.log` has exactly one 500 |
| API-10 | REQ-014 / UC-011 readiness (a tag from this tree must pass the release workflows); the AC-008 fixture as a tracked file | the release workflows' pre-build checks, fresh start | fresh depth-1 fetch of the branch tip `0f47bbb266` and of base `a8d348cd22`; from each clone's root under `env -i`: `python3 scripts/check_repository_artifact_hygiene.py`, then `python3 scripts/check_licensing.py` (the order of `release-desktop.yml` `Resolve Release Metadata`; the server Docker, Android and iOS workflows run the licensing check too) | macOS arm64, system Python 3 | Fail | `API-10-release-prebuild-checks.log` | tip: `autobyteus-application-devkit/tests/fixtures/starter-0.2.0/package.json (license missing; expected Apache-2.0)`, `check_licensing exit 1`; base: `Licensing is consistent.`, `check_licensing exit 0`; hygiene `exit 0` on both | the only file flagged is the 0.2.0 starter fixture added by `d14dccaa02` (AC-008). `scripts/check_licensing.py` exempts `autobyteus-application-devkit/templates/` (the starter's own `package.json` has no license either: it is the developer's application); the fixture is that same kind of file outside the exemption. Introduced by this ticket (the base passes). Fix options from delivery: add `"license": "Apache-2.0"` to the fixture, or add its folder to `MANIFEST_EXCLUDES` (then `scripts/tests/test_check_licensing.py`). After the fix: the licensing check exits 0, the devkit `test` and its 0.2.0-fixture case pass |
| API-10 (round 4) | REQ-014 readiness; the AC-008 fixture as a tracked file; CR-003 | the release workflows' pre-build checks, fresh start | fresh depth-1 clone of the tip `f5827dd1cb` (contains `df3d9a19ff`); under `env -i`: `python3 scripts/check_repository_artifact_hygiene.py`, `python3 scripts/check_licensing.py`, `python3 -m unittest scripts/tests/test_check_licensing.py -v`; in the worktree `git diff --stat d14dccaa02 HEAD -- <fixture folder>` | macOS arm64, Python 3.9.6 | Pass | `API-10-round4-fixed-commit.log` | `hygiene exit 0`; `Licensing is consistent.` / `check_licensing exit 0`; `test_devkit_starter_0_2_0_fixture_manifest_is_ignored … ok`, `test_other_devkit_fixture_manifest_is_checked … ok`, `Ran 14 tests`, `OK`; the fixture diff is empty | supersedes the round-3 row above. The fixture stays the unchanged 0.2.0 starter source (AC-008) |
| API-R09 | AC-008 (the 0.2.0 fixture case); CR-003 guard | devkit `test`; licensing exclusion guard | Reused: IMP-20 (devkit `test` 116/116 on `df3d9a19ff`; with the exclusion removed, the fixture is flagged and the new test fails), IMP-19 (licensing tests 14 OK) | — | Pass | — | — | ran on `df3d9a19ff`, the code under test; the tip after it adds documents only. Evidence checked: `IMP-20-ir004-guard-and-devkit-test.txt` `# pass 116` / `# fail 0` and `FAILED (failures=1)` for the guard |
| API-09 | Step 0 rerun plan after the autobyteus-789 rebase | — | the implementation handoff's Step 0 list | — | Not Tested | — | — | autobyteus-789 is not merged into `origin/personal`; the stage that merges the base runs the handoff's Step 0 plan (TESTING.md "Rerun by impact") |

API-04 scope decision: TESTING.md asks for the server's E2E suite on a server change. This change touches seven server
`src` files, all on the application worker path (worker entry and its source-map switch, the request-error stack report
through the redactor, the supervisor's stderr echo for standalone hosts, and their wiring). The 23 files chosen are every
E2E file that starts an application worker or a standalone host, reads a worker log, or installs or migrates
applications; the rest of the suite (agent runs, messaging, memory, projects UI APIs) does not reach that code. The
server's integration tests for the stack report (API-R04) and its typecheck (IMP-13) are reused.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01 (verify-packed npm, pnpm 10/11/12: typecheck, type-error build refusal), API-05 (backend, shared, `document` in backend, both commands), API-R02 | Proven | — |
| AC-002 | Yes | API-01 (frontend SDK type test 34/34, backend SDK type programs), API-R01 | Proven | — |
| AC-003 | Yes | API-06 (real `dev` on the built engine), API-R02 | Proven | — |
| AC-004 | Yes | API-06 (Electron Node mode: `pricing.ts:6:11` in terminal and worker log, page answer unchanged, secret redacted), API-06a (`build` has no maps), API-07 (Studio: worker log only), API-R04, API-04 | Proven | — |
| AC-005 | Yes | API-R07, API-08 (built, imported and used in a running AutoByteus) | Proven | — |
| AC-006 | No | — | Not in this stage: delivery's docs sync | — |
| AC-007 | Yes | API-R02, API-01 (devkit 116/116), API-03 (`.ts` config through the real engine) | Proven | — |
| AC-008 | Yes | API-R02, API-01 (devkit 116/116) | Proven | — |
| AC-009 | Yes | API-R01, API-R05, API-01 (backend SDK type programs) | Proven | — |
| AC-010 | Yes | API-01 (verify-packed `test` with npm and pnpm 10/11/12), API-05 (broken assertion: exit 1) | Proven | — |
| AC-011 | Yes | API-06a (file, sha256 match, version `0.1` and type-error refusals), API-07 (installed through AutoByteus's own file install, entered and used) | Proven | — |
| AC-012 | Yes | — | Not in this stage: delivery's step 9 (release, npm publication) | — |
| REQ-014 readiness (pre-tag) | Yes | API-10 (round 4), API-R09 | Proven: both pre-build checks exit 0 on a fresh clone of the fixed tip (round 3 failed; CR-003 fixed it) | — |
| AC-013 | Yes | API-R08 (macOS arm64: 33/33, alone 3/3, old-write guard fails), API-03L (Linux arm64: 33/33, alone 3/3); `git diff` of `e0dd1a4823` touches only that test file (Round) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 97% | API-01, API-05, API-06, API-06a, API-07, API-08, reused IMP cases | AC-006/AC-012 belong to delivery; Step 0 after the 789 rebase | the merging stage's Step 0 reruns |
| Changed-boundary execution directness | 85% | 96% | API-06 (worker under the desktop's Electron binary), API-07 (host's C-2 checks on a devkit file), API-01 (packed packages) | the Electron proof is macOS arm64 only | Windows/Linux desktop builds (same Electron/Node feature) |
| Cross-boundary integration realism and mock gap | 80% | 96% | API-06, API-07, API-08 (real host, real pages, real worker); API-04, API-04b | the examples' runtime slot is a scripted Codex CLI (no model turn needed for render and Brief Studio create) | none needed for this change |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | fresh clone, frozen install, release-job steps (API-01, API-02), `env -i` fresh homes, isolated instance | scripted `agy`/`codex` stand in for signed-in runtimes | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 96% | type errors in each part (API-05), broken test (API-05), release refusals (API-06a), throwing handler with secret (API-06), missing secret (API-07), dev type error and recovery (API-06), dev exit and process check (API-06) | — | — |
| User-surface, browser, and desktop-shell confidence | 60% | 95% | API-07, API-08 (desktop UI install from file and folder, app iframes), API-06 (dev page) | macOS only | — |
| Durable regression coverage quality and relevance | 95% | 96% | devkit 116, verify-packed, type programs, worker stack integration test, server E2E; round 2: `test:engine-config` green on macOS and Linux (API-R08, API-03L) | the AC-011 cross-package path has no durable test (each side tests the frozen C-2 contract) | a starter toolchain inside the server E2E (not proportionate) |

- Overall post-repository confidence: 84%
- Overall final confidence: 96% (round 2 unchanged: the round adds AC-013's proof on both platforms and changes no product code)
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` for this stage's criteria; AC-012 is delivery's, AC-006 is delivery's docs sync.
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the Step 0 reruns after the autobyteus-789 rebase (API-09); desktop source maps proven on macOS arm64 only.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `CLI` (fresh-start release jobs, packed starter, real `dev` session) and `Project Desktop Validation` (isolated instance of the built AutoByteus).
- Confidence gap or residual risk it addresses, and the expected gain: R-007 (source maps under Electron's Node mode) had no
  repository proof; AC-011 needed the host's own file install of a devkit-written file; AC-005 needed the TypeScript
  bundles in the real host page; verify-packed had not run after `1fe7795f0f`. Each was closed by API-06, API-07, API-08
  and API-01.
- Browser validation needed: yes, through the desktop app's own renderer (API-07, API-08) and the dev page (API-06); not
  a separate web build, since the web app is unchanged.

## Desktop Application Validation (When Applicable)

- Approach executed: the AutoByteus.app built by API-02 from the clone; `dev --autobyteus <.app>` (API-06); an isolated
  instance with its own data root, ports and `HOME`, driven over CDP (API-07, API-08). Deviation: `cli.mjs start`
  directly (Round).
- Web-equivalent behavior: API-07, API-08 (Applications settings, install dialogs, app iframes). Shell-specific: API-06
  (engine runner and worker run by the Electron binary in Node mode), API-07/08 (the desktop's embedded server spawning
  workers).
- Effect on any already-running desktop application: `None` (the founder's `/Applications/AutoByteus.app` and
  `~/.autobyteus` were never used).
- Behavior not directly proven: Windows and Linux desktop engines (same Electron/Node feature); no confidence reduction
  beyond the noted residual.

## Persisted-Data Transition Checks (When Applicable)

Not applicable: the design's decision is `Not Affected`; the file and folder installs (API-07, API-08) behaved as before.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
  (AC-008's 0.2.0 starter is the supported current contract, not a compatibility branch).
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No` test file. Round 3 adds the durable
  local check as a TESTING.md rule (below): a test would only re-run the same script, and the gap was that nothing
  before delivery ran it.

None.

- Added or updated paths attached for proportional test-code review: `Not Applicable`
- Repository documentation changed by this round: `TESTING.md` (Test layers rows "Application SDK and devkit" and
  "In-repository applications", the Fresh-start SDK paragraph, Rule 13): verify-packed now installs pnpm 11 and the latest
  with npm, not corepack; the apps now have `typecheck` and `test`, and all three apps are listed, with the build order
  that works from a fresh clone. Committed separately as `docs(testing)`.
  Round 3: `TESTING.md` "Cheap gates" now runs `python3 scripts/check_licensing.py` and
  `python3 scripts/check_repository_artifact_hygiene.py` after every change and every merge (2 s each), and
  "Fresh-start build" says to read the whole workflow, running these checks first. Committed separately as `docs(testing)`.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Antigravity CLI sign-in (API-03) | the repository's scripted runtime CLI linked as `agy`, `agy-account=signedIn` | the tests need a signed-in runtime only to pass the engine's readiness gate; the founder's login must not be used | none for `config`; no model turn is part of these tests |
| Codex CLI sign-in (API-08) | the same scripted CLI linked as `codex`, `codex-account=signedIn` | the examples' Enter button waits for the default runtime slot to be ready | the journeys do not start an agent turn; app rendering and Brief Studio's backend do not depend on it |
| Price service (API-06) | the probe handler throws on purpose | it is the error the journey must show | none |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| fresh clone `/private/tmp/ab810-api/clone` (with the built AutoByteus.app) | Yes | removed by exact path | Done |
| base clone for the API-03 base check | Yes | removed by exact path | Done |
| starter, SDK tarballs, release file, fake CLIs, homes, isolated-instance data root, CDP evidence scratch (`/private/tmp/ab810-api/*`), and the instance's log in `$TMPDIR/autobyteus-isolated-app/` | Yes | removed by exact path, then the empty `/private/tmp/ab810-api` | Done |
| `dev` session (API-06) | Yes | Ctrl-C; process check | Done: exit 0, no engine or worker left |
| isolated instance `iso-51175-bf99` | Yes | `cli.mjs stop iso-51175-bf99` | Done: `wasRunning: true`, ports released |
| journey and setup scripts | Yes | kept in `evidence/api-e2e/scripts/` | Kept |
| round 2: Docker container `ab810-api-ac013-linux` (`--rm`), scratch `/private/tmp/ab810-api2` (script and output) | Yes | container removed by `--rm` (checked with `docker ps -a`); scratch removed by exact path | Done |

## Latest Authoritative Result

- Result: `Pass` (round 4). API-10's round-3 failure (CR-003) is resolved by `df3d9a19ff`; every other result from rounds
  1–2 stands (the fix touches only the licensing script and its tests).
- Final confidence: 96% (unchanged; the scorecard above holds).
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None` in this stage. AC-006 and
  AC-012 are delivery's. API-09 (Step 0 after the 789 rebase) is `Not Tested`.
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (Pass on the reviewed Large/High route; test-code review
  `Not Applicable`: API/E2E changed no test file; the licensing tests are the implementation's, reviewed in CRR-007).
- Notes: round 3 added the licensing and hygiene checks to TESTING.md's cheap gates and fresh-start build (`32a63439ac`).
  Rounds 1–2: AC-013 proven on macOS arm64 (API-R08) and Linux arm64 (API-03L); follow-ups FU-006 (fixed in this ticket
  by D-10), FU-007, FU-008; Low observation: duplicate `tsc -b` error lines for backend and shared files (API-05).

## Preliminary Classification (On `Fail`)

Round 3 (API-10), resolved in round 4 by `df3d9a19ff` (CR-003): `Local Fix`, a manifest correction in a test fixture this ticket added
(`autobyteus-application-devkit/tests/fixtures/starter-0.2.0/package.json`), or in the licensing script's exclusion list.
Recommended owner: implementation engineer. Not a requirement or design question: the design keeps the fixture as the
unchanged 0.2.0 starter source (AC-008), and either fix keeps that. The failure-origin review (CRR-006) confirmed it.

## Round 3 Result (superseded by round 4)

- Result: `Fail` (round 3, API-10). Rounds 1 and 2 (`Pass`, 96%) stand for everything else: the commits since
  `7c80f49322` change documents and `RELEASE.md` only.
- Criteria not proven, parts only the user can check, or accepted as unverified risk: REQ-014 readiness: a tag from this
  tree fails the desktop, server Docker, Android and iOS release workflows at `check_licensing.py` (API-10). AC-006 and
  AC-012 are delivery's. API-09 (Step 0 after the 789 rebase) is `Not Tested`.
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Local Fix`, implementation engineer (fix options in API-10 Notes).
- Next recipient from `get_handoff_rules`: `/code_reviewer`, focused failure-origin review (API/E2E's failure route;
  delivery asked for the defect to go on as Local Fix to implementation).
- After the fix, API/E2E reruns: API-10 on a fresh clone of the fixed commit (both checks exit 0); the devkit `test`
  (the 0.2.0-fixture case included); `scripts/tests/test_check_licensing.py` if the script changes.
- Notes: TESTING.md rule added (Durable Coverage Changed). Rounds 1–2: AC-013 proven on macOS arm64 (API-R08) and Linux
  arm64 (API-03L); follow-ups FU-006 (fixed in this ticket by D-10), FU-007, FU-008; Low observation: duplicate
  `tsc -b` error lines for backend and shared files (API-05).
