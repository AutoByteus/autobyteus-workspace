# Implementation Handoff — autobyteus-623 (no test, probe or isolated launch reaches the founder's live data)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected and passed on the revised scope (ARCH-REV-005); Large / High → `/code_reviewer`.
- Requirements doc: `tickets/in-progress/autobyteus-623-test-data-isolation/requirements-doc.md` (SR-004; SR-003/SR-004 intent the founder's, DEC-008)
- Investigation notes: `…/investigation-notes.md`
- Solution revision record: `…/solution-revision-record.md`
- Design spec: `…/design-spec.md` (SR-004; the Data Contract is the settings contract)
- Supplemental task artifacts: none
- Design review report: `…/design-review-report.md` (ARCH-REV-005, pass)
- Architecture review revision record: `…/architecture-review-revision-record.md`
- Earlier implementation rounds: IR-001 (CRR-001 Fail, CR-001), IR-002 (CRR-002 Pass), IR-003 (CRR-003 Fail: CR-002, CR-003, CR-004)
- Code review report: `…/code-review-report.md` (Round 3, CRR-003) and `…/code-review-revision-record.md`

## Current Implementation Summary

- Implementation cycle: `Local Fix` (IR-004: CRR-003's CR-002, CR-003, CR-004, on top of IR-003, the revised design)
- Implementation revision record: `…/implementation-revision-record.md`
- Current implementation revision ID: `IR-004`
- Related solution revision IDs: SR-001…SR-004
- Related architecture-review revision IDs: ARCH-REV-001…005
- Related code-review revision IDs: CRR-001, CRR-002 (IR-001/IR-002), CRR-003 (IR-003). API/E2E, delivery: N/A
- Triggering finding IDs: CR-002, CR-003, CR-004 (CRR-003)
- Branch `codex/autobyteus-623-test-data-isolation`, base `origin/personal` `fb5ee68322`. Commits (local, not pushed): `ec52666872` (REQ-001, 003–009 as reviewed), `ac4debce3d` (docs), `85c55fe2de` (CR-001), `5a59c9a09d` (docs), then the IR-003 commits (Commits below). The guard commit `b79ce6a949` is dropped (design: Removal Plan).

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: design-spec.md → "Task Size And Architectural Risk".
- Classification confirmed or changed: `Confirmed`
- Evidence: the server's settings contract changed with its writers (desktop, dev launcher, release gate, Docker files, public launcher, Android script, starter self-check, standalone host, templates) and the test infrastructure moved its databases into data folders (setup, helper and 46 callers, 35 built-server spawns, 16 startup tests).
- Selected route: `Code Review`
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. No supported launcher needed a state location outside its data folder (escalation trigger in the design).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-002 (DS-1, REQ-002) | The data folder is the one source of the server's database, memory and logs; `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` are not inputs; old `.env` lines retired at startup (file only) | `AppConfig.initialize()` → `discardRetiredSettings()` (now also `retiredLocationSettingNames`: removes the lines from the file and `configData`, never touches `process.env`) → `initSqlitePath()` (`<data dir>/db/<development\|test\|production>.db` from `APP_ENV`; no `get("DATABASE_URL")`; the `DB_TYPE` branch and check removed) → `initMemoryPath()` (assigns `<data dir>/memory`) → `getLogsDir()` (`<data dir>/logs`). `get()` has no `DATABASE_URL` branch (IR-004, CR-004a): it answers only what the environment or `.env` holds, and nothing in production reads `get("DATABASE_URL")`; `set()` refuses the three retired names. Standalone host materializer no longer writes `DATABASE_URL`. Prisma binding stays explicit (`server-runtime.ts`, standalone host, `writable-vault-target.ts`, the migrate child). | Done. `app-config.ts` at 478 effective lines. Built-server proof IMP-16. |
| BEH-002 (REQ-010) | The desktop passes `--data-dir` only; no `DATABASE_URL`/`DB_TYPE`/`AUTOBYTEUS_DATA_DIR`; a new `.env` names no location | `buildServerProcessEnv` (no own location values; `appDataDir` input removed; inherited `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` dropped in both policies), `baseServerManager` call, `AppDataService.buildDefaultEnvFileContents` (`APP_ENV`, `LOG_LEVEL`, `AUTOBYTEUS_SERVER_HOST`). `prismaSqliteUrl.ts` and its spec removed (no user left). | Done. Dropping the inherited names is a decision of this round (Deviations 2). |
| BEH-002 (REQ-012) | Every launcher passes `--data-dir` and real settings only | Dev launcher (`development-runtime.mjs`: template `APP_ENV`, `AUTOBYTEUS_SERVER_HOST`; writes none of the locations; still deletes the inherited names it owned incl. `AUTOBYTEUS_TEMP_WORKSPACE_DIR` and `AUTOBYTEUS_DATA_DIR`; `.env.development`); release gate (`verify-packaged-server-startup.mjs`: `.env` `APP_ENV=production`, no locations, inherited names dropped as the desktop); Docker `entrypoint.sh`, `docker-compose.yml`, `docker/.env.example`; public launcher `container-config.sh`, `ContainerConfig.ps1` (`-e DB_TYPE=sqlite` removed); `android-run-server-termux.sh`; `starter/self-check.mjs`; `.env.example`; README. Docker's `AUTOBYTEUS_DATA_DIR` stays: it is the entrypoint's own input for `--data-dir`. | Done. `pnpm dev` keeps `db/development.db`; `materializeDevelopmentRuntime()` no longer returns a `databaseUrl` (IR-004, CR-004b). |
| BEH-003 (DS-3, REQ-003, REQ-011) | Built test servers' database inside the runtime root; refusal only for a runtime root or temp-workspace override inside the account folder | `test-runtime-bootstrap.mjs`: `testRuntimeDatabase(runtimeRoot)` = `<runtimeRoot>/db/test.db`; fixed keys `APP_ENV`, `AUTOBYTEUS_SERVER_HOST` (`.env.test` the same); a runtime `.env`'s stale `DATABASE_URL`/`DB_TYPE`/`AUTOBYTEUS_LOG_DIR` lines dropped; `databaseUrlOverride`, `resolveTestDatabaseLocation`, `TEST_DATABASE_PATH_UNSAFE`, `testDatabaseRoot` removed; `removeOwnedTestRuntime(runtimeRoot)` removes the root and the database with it; refusal paths: runtime root and `environment.AUTOBYTEUS_TEMP_WORKSPACE_DIR`. Live harness derives its database from `AUTOBYTEUS_TEST_RUNTIME_ROOT`; `run-live-e2e.mjs` no longer passes `AUTOBYTEUS_TEST_DATABASE_URL`. 46 callers updated. | Done. |
| BEH-001 (DS-2, REQ-011) | In-process tests share one migrated test data folder; tests on their own folder get a migrated copy | `prisma-test-config.ts` (`tests/.tmp/server-data`, its `.env` `APP_ENV=test`), global setup migrates its `db/test.db`; `prisma-env.ts` points `repository_prisma`'s `DATABASE_URL`/`DATABASE_URL_TEST` at it and wraps `AppConfigProvider.initialize`/`getConfig` so a config made without a folder lands there (a test that names a folder gets exactly that); `tests/helpers/migrated-test-database.ts` (`useMigratedTestDatabase(location)`: copy + bind Prisma, returns a restore), used by the GitHub and available-runtimes e2e. 35 built-server spawns pass no `DATABASE_URL`; 16 startup tests read the database `APP_ENV=test` names; `current-database-import-lifecycle` restarts its built server with a `DATABASE_URL` in env and `.env` and proves its own database is opened and the line retired. | Done. AC-010: `<server>/db` absent after every run. |
| BEH-002 (REQ-010, AC-003, AC-010), IR-004 | The web probes pass no database location; the desktop isolation probe proves REQ-010 | CR-003: the 51 web probes under `autobyteus-web/tests/e2e` no longer write `DATABASE_URL`/`DB_TYPE` (child env, the data folder's `.env`, or the key lists that copy env into it), and no longer pre-migrate a file the server does not open (26 migrations removed, with the variables, `mkdir`s and `pathToFileURL` imports left unused). Where a probe still reads, copies or seeds its database it uses the derived `<data dir>/db/<APP_ENV>.db`: `delegated-launch-defaults` (reads `development.db`, its pre-migration removed: the server migrates before the probe reads), `token-statistics-ui` (seeds `development.db` before the server starts, so its migration stays, with Prisma's `DATABASE_URL` given to that one child only), `blocked-team-root-reason` (copies the kept `production.db`; now pins `APP_ENV=production`), `application-configuration` (scans the `db` folder), `response-blocks` (its refusal derives the database from `stack.dataDir` and `APP_ENV`). The probes' `AUTOBYTEUS_LOG_DIR`/`AUTOBYTEUS_MEMORY_DIR` entries that named the data folder's own `logs/`/`memory/` are gone too (25 probes): the server no longer reads them. `isolated-app-lifecycle` now asserts no location setting reaches the server, `--data-dir <dataRoot>/server-data` on its command line and the reported database on disk. CR-002: `electron-launch-profile-probe` asserts that the backend child's environment holds none of `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` and that `<serverData>/db/production.db` exists. | Done; parses (IMP-21). Not run (heavy probes): API/E2E. |
| BEH-001, 004–006 | REQ-001, 004–009 | As IR-001/IR-002 (`ec52666872`, `85c55fe2de`), unchanged except `isolatedBaselineEnv.json` readers (unchanged) and `serverRuntimeEnv.ts` (above) | Reviewed (CRR-001/002) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. TESTING.md not edited; FU-623-01 (FAM-1) untouched.

## Key Files Or Areas

- Server: `src/config/app-config.ts`, `src/config/app-config-setting-policy.ts`, `src/standalone-application-host/config/standalone-host-config-materializer.ts`, `.env.example`, `.env.development`, `.env.test`, `README.md`, `docs/design/startup_initialization_and_lazy_services.md`, Docker `entrypoint.sh`, `docker-compose.yml`, `.env.example`, `starter/self-check.mjs`.
- Server tests: `tests/setup/prisma-test-config.ts`, `prisma-global-setup.ts`, `prisma-env.ts`; `tests/helpers/migrated-test-database.ts` (new); `tests/unit/config/app-config.test.ts`; `tests/unit/secret-management/{live-e2e-harness,legacy-source-non-authority}.test.ts`; `tests/unit/e2e-helpers/built-test-server-live-data.test.ts`; `tests/e2e/startup/data-folder-state-locations.e2e.test.ts` (new); `tests/e2e/secret-management/current-database-import-lifecycle.e2e.test.ts`; ~80 e2e files (helper callers, built-server spawns, startup tests).
- Test support: `test-support/live-e2e/test-runtime-bootstrap.mjs`, `.d.mts`, `live-e2e-harness.ts`, `run-live-e2e.mjs`.
- Web/desktop: `electron/server/serverRuntimeEnv.ts`, `baseServerManager.ts`, `services/AppDataService.ts` (+ specs; `prismaSqliteUrl.ts` removed), `scripts/verify-packaged-server-startup.mjs`, `docs/electron_packaging.md`; IR-004: 51 probes in `tests/e2e/` (list: `git diff --stat 324059a9df -- autobyteus-web/tests/e2e`).
- Repo scripts: `scripts/development/development-runtime.mjs`, `run-dev.test.mjs`, `scripts/public/docker/autobyteus-docker.d/{bash/container-config.sh,powershell/ContainerConfig.ps1}`, `scripts/android-run-server-termux.sh`.

## Important Assumptions

- ASM-001 as before; the design's validation holds: desktop `production.db`, Docker `production.db`, `pnpm dev` `development.db`, built test servers and in-process tests `test.db`.
- A `.env`'s retired line also reached `process.env` through `dotenv` at load; the server neither reads nor deletes it (the design: file only). It no longer reaches the next start because the line is gone from the file.

## Known Risks

- **The 51 changed web probes were checked for syntax and by `git grep` only (IMP-21), not run.** The edits were mechanical (scripted, each replacement matched exactly once) and reviewed in the diff; a probe that relied on a removed pre-migration before its server started would now fail at that point. The ones that read or seed the database first were found and handled (BEH-002 IR-004 row). A representative probe run is API/E2E's (CRR-003).
- The probes still inherit or pass other caller settings as before (`...process.env` in some): out of this ticket's scope; the server ignores every location setting now.
- **The PowerShell launcher change** (one `-e` line) has not run on the Windows runner (TESTING.md); left to API/E2E/delivery.
- **FU-623-02, FU-623-03:** failures that are not this ticket's (see `follow-ups.md`).
- `isolated-app --app <older installed build>`: as IR-001 (no in-app secret-store switch).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: bug fix (safety). Reviewed root-cause classification: Missing Invariant (SR-004: one source of the state locations). Reviewed refactor decision: No Refactor Needed. Implementation matched: Yes. Routed as Design Impact: N/A.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: None (no fallback that reads `DATABASE_URL`, no `DB_TYPE` mode).
- Legacy old-behavior retained in scope: No.
- Dead code in touched files removed: Yes (`prismaSqliteUrl.ts`, `buildServerProcessEnv`'s `appDataDir`, the helper's database location API, the release gate's unused `mkdir`, the dev launcher's location values).
- Dead code found elsewhere: None.
- IR-004 also removed, in the probes it touched, the variables, `mkdir`s and `pathToFileURL` imports the removal left unused, and the `AUTOBYTEUS_LOG_DIR`/`AUTOBYTEUS_MEMORY_DIR` entries the server no longer reads (Deviation 5).
- Shared structures remain tight: Yes.
- **Deviations decided during implementation:**
  1. (IR-001, accepted in CRR-001) as recorded there.
  2. **The desktop and the release gate drop inherited location names** (`DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR`) in both policies, not only their own writes: AC-003 says the desktop's server environment holds none; the server ignores them, and passed on they would only reach agent shells.
  3. **The in-process provider hook wraps `initialize`/`getConfig`** (test code) instead of re-initializing in `resetForTests`: an eager instance changed tests that name their own folder (`setCustomAppDataDir` created `memory/` early; `general-agent-identity` failed); the lazy hook keeps their behavior exactly.
  4. **`prisma-env.ts` does not set `APP_ENV=test` in `process.env`** (design DS-2 lists it): the shared folder's `.env` holds `APP_ENV=test`, and a process value would override every test's own `.env` `APP_ENV` (the server reads the environment first).
  5. **(IR-004) The probes' `AUTOBYTEUS_LOG_DIR`/`AUTOBYTEUS_MEMORY_DIR` entries were removed with the `DATABASE_URL`/`DB_TYPE` ones** (CR-003 named only the latter): they are the same kind of second source (REQ-002), each named the data folder's own folder, and the server no longer reads them. The electron and isolated-app probes keep theirs: there they are the caller's production settings whose dropping the probe asserts.
- Changed source files within size guardrails: Yes.

## Persisted Data Transition Check

- Approved decision: data files `Directly Usable — No Migration`; the `.env`'s three lines retired by `discardRetiredSettings` (file only). Implementation follows it: Yes (AC-003 unit test: other bytes unchanged; IMP-16 on a built server).

## Environment Or Dependency Notes

- Fresh worktree: `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts run prepare:source`, `pnpm -C autobyteus-server-ts test:integration:prepare` (Brief Studio package), `pnpm -C autobyteus-web exec nuxi prepare`, `pnpm -C autobyteus-server-ts build` before built-server tests.
- Every run under `env -i` (PATH, a resolved temp HOME, TMPDIR); `HOME=/Users/normy` only for install, typecheck and builds. Nothing under `~/.autobyteus`, no keychain, no `.env` of the founder.

## Checks Run

Evidence files are in `evidence/implementation/` (ANSI colors stripped); the key lines are quoted here. IMP-02, 03, 07–10 (IR-001/002) still hold for the code they exercised, which IR-003 did not change except `serverRuntimeEnv.ts` (rerun in IMP-17). IMP-01, 04–06 are superseded by IMP-11…20.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-02 | `pnpm -C autobyteus-web exec vitest run --config electron/vitest.config.ts --maxWorkers=2 electron/launch-profile electron/server` | same | same | launch profile, safety, secret-store switch, server env | AC-006…008 | Pass | `green-electron.log` | `Test Files 21 passed (21)`, `Tests 131 passed (131)` |
| IMP-03 | `node --test scripts/electron-launch/__tests__/*.node-test.mjs scripts/electron-e2e/__tests__/*.node-test.mjs scripts/isolated-app/__tests__/*.node-test.mjs` (in autobyteus-web) | same | same | launch environment, launch preparation, isolated-app lifecycle | AC-005, AC-008 | Pass | `green-node.log` | `# pass 68`, `# fail 0` |
| IMP-07 | `pnpm -C autobyteus-web build:electron:mac` | same | env -i, HOME this user's (build caches) | the packaged app; `dist/electron/server/isolatedBaselineEnv.json` emitted | REQ-004…006 | Pass | `desktop-build-tail.log` | exit 0; `electron-dist/AutoByteus_enterprise_macos-arm64-1.5.15-beta.7.dmg` |
| IMP-08 | The isolated app from IMP-07: `node autobyteus-web/scripts/isolated-app/cli.mjs start --from-worktree` under `env -i PATH HOME=<scratch> TMPDIR` plus made-up `DATABASE_URL`, `AUTOBYTEUS_DATA_DIR`, `OPENAI_API_KEY`, `ENABLE_X`, `NODE_OPTIONS`; then `ps eww` on the Electron main | same | macOS, scratch HOME | `buildIsolatedLaunchEnvironment` in a real launch | AC-005 | Pass | (quoted) | Main env names: `AUTOBYTEUS_ELECTRON_DATA_ROOT AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE AUTOBYTEUS_ELECTRON_SERVER_PORT HOME PATH TMPDIR`; none of the made-up names. Its args have no `--use-mock-keychain`. |
| IMP-09 | **AC-006 on this Mac (the in-app switch only).** SIGUSR1 on that test app's main → inspector 127.0.0.1:9229 → `safeStorage.encryptString('autobyteus-623 probe')`. The result is compared with the ciphertext Chromium's mock keychain gives (PBKDF2-SHA1("mock_password", "saltysalt", 1003, 16), AES-128-CBC, IV of spaces, `v10`). Then the unified log (securityd, secd, SecurityAgent, authd, com.apple.securityd) for the window, SecurityAgent, the scratch HOME and the login keychain's item names. | same | macOS, scratch HOME | `applyE2ESecretStoreIsolation` via `app.commandLine` before ready | AC-006, REQ-005 | Pass | `imp-09-security-log-app-lines.txt`, `main-eval.mjs`, `mock-cipher.mjs` | `mockKeychainSwitch: true`, `encryptionAvailable: true`, ciphertext `7631308fa9…4d` = the mock key's, byte for byte. No SecurityAgent and no dialog. The test app's processes logged only two code-signing checks of the unsigned build (`-67062`); no keychain item call, and no secd/securityd item call at encryption time. No `Library/Keychains` in the scratch HOME. The login keychain's app-related item names are unchanged. The app was stopped and its data root removed. |
| IMP-10 | CR-001: the IR-002 tests with the IR-001 list (red), then with the fix (green): `node --test scripts/electron-launch/__tests__/*.node-test.mjs scripts/electron-e2e/__tests__/*.node-test.mjs scripts/isolated-app/__tests__/*.node-test.mjs`; `vitest run --config electron/vitest.config.ts electron/launch-profile electron/server` | `374783f33c` | macOS, env -i | baseline list | BEH-004, BEH-005, CR-001 | Pass (red then green) | `cr-001-red-node.log`, `cr-001-red-electron.log`, `cr-001-green-node.log`, `cr-001-green-electron.log` | Red: `not ok 1`, `Tests 1 failed \| 20 passed`. Green: `# pass 68`, `Tests 132 passed (132)` |
| IMP-11 | `pnpm -C autobyteus-server-ts exec vitest run --maxWorkers=2 tests/unit/config tests/unit/secret-management/live-e2e-harness.test.ts tests/unit/e2e-helpers/built-test-server-live-data.test.ts tests/unit/setup` | `1b7be45124` (the tree before the commit, same content) | macOS 26, Node 22.23, env -i | `AppConfig` contract, setting policy, built-test-server helper, setup strip | AC-001, AC-003, AC-004 | Pass | `ir-003-e2e-fix2.log` (the same files, rerun with the final setup hook) | `Tests  1 failed \| 118 passed \| 1 skipped` across that run; the 1 failure is the terminal test (IMP-15), the config/setup/helper files all pass |
| IMP-12 | `pnpm -C autobyteus-server-ts exec vitest run --maxWorkers=4 tests/unit tests/integration tests/app-data-migrations` (after `test:integration:prepare`), final setup hook | `1b7be45124` (the tree before the commit, same content) | env -i, HOME a resolved temp folder | the whole server unit, integration and migration suites | AC-010, QR-002 | Pass except FU-623-02 | `ir-003-unit-integ-final.log`, `ir-003-registry-order-on-base.log` | `Test Files  1 failed \| 1205 passed \| 25 skipped (1231)`, `Tests  1 failed \| 9742 passed`; the 1 is `app-data-migration-registry-order.test.ts`, which fails on `fb5ee68322` too (`Tests  1 failed \| 5 passed (6)`). `ls autobyteus-server-ts/db` → `No such file or directory` |
| IMP-13 | `pnpm -C autobyteus-server-ts exec vitest run --maxWorkers=3 tests/e2e tests/real-release tests/release` (needs `pnpm -C autobyteus-server-ts build`; ungated only) | `1b7be45124` before its last fixes (IMP-14) | env -i | every ungated server e2e, real-release and release file | AC-002, AC-003, AC-010, QR-002 | Pass after IMP-14 | `ir-003-e2e-full.log` | `Test Files  5 failed \| 133 passed \| 184 skipped (322)`; the 5 are fixed or explained in IMP-14/15/FU-623-03. `ls db` → `No such file or directory` |
| IMP-14 | The failing and changed e2e files again after their fixes: `vitest run tests/e2e/agent-collaboration/message-sender-built-server… tests/e2e/app-data-migrations tests/e2e/agent-org-runs/org-container-package… tests/e2e/llm-management/qwen-configuration-lifecycle-graphql…`; then `general-agent-identity`, `github-private-repository-graphql`, `available-agent-runtimes-graphql` | `1b7be45124` (the tree before the commit, same content) | env -i | 16 startup tests now reading `db/test.db`; the migrated-database helper; the lazy provider hook | AC-010, REQ-011 | Pass (except FU-623-03) | `ir-003-e2e-rerun.log`, `ir-003-qwen.log`, `ir-003-e2e-fix2.log` | `Tests  1 failed \| 31 passed \| 24 skipped (56)` (the 1 is the ungated `message-sender-upgrade`, FU-623-03, and Qwen before its fix); Qwen `Tests  1 passed`; the three in-process files pass in `ir-003-e2e-fix2.log` |
| IMP-15 | `vitest run tests/e2e/terminal/terminal-websocket-lifecycle.e2e.test.ts` with `HOME="$(cd "$(mktemp -d)" && pwd -P)"` | `1b7be45124` (the tree before the commit, same content) | env -i | terminal PTY home | — | Pass | `ir-003-terminal.log` | `Tests  4 passed (4)`; with an unresolved `/var/…` HOME it failed only on `/private/var` vs `/var` |
| IMP-16 | AC-002: `vitest run tests/e2e/startup/data-folder-state-locations.e2e.test.ts` (built server, clean env, `DATABASE_URL`/`AUTOBYTEUS_MEMORY_DIR`/`AUTOBYTEUS_LOG_DIR` → `<tmp>/elsewhere`, a `.env` with the retired lines) | `1b7be45124` (same content), rebuilt `dist` | env -i | DS-1 in the built server | AC-002, AC-003 | Pass | `ir-003-ac002.log` | `Tests  1 passed (1)` |
| IMP-17 | Desktop: `pnpm -C autobyteus-web exec vitest run --config electron/vitest.config.ts --maxWorkers=2 electron/server`; dev launcher: `node --test scripts/development/run-dev.test.mjs` | `1b7be45124` (the tree before the commit, same content) | env -i | `buildServerProcessEnv`, `AppDataService`, platform environment handoff, dev launcher | AC-003, REQ-010, REQ-012 | Pass | `ir-003-electron-server.log`, `ir-003-run-dev.log` | `Test Files  16 passed (16)`, `Tests  111 passed (111)`; `# pass 4`, `# fail 0` |
| IMP-18 | **Red on `fb5ee68322`**: a worktree of the base (`pnpm install --frozen-lockfile`, `prepare:source`, `build`, `nuxi prepare`) with this round's new/changed tests copied in: `app-config.test.ts`, `live-e2e-harness.test.ts`, `data-folder-state-locations.e2e.test.ts`, `serverRuntimeEnv.spec.ts`, `platformServerEnvironment.spec.ts`, `AppDataService.spec.ts`, `run-dev.test.mjs` | `fb5ee68322` + the new tests | env -i | the old contract | AC-009 | **Fail, as required** | `ir-003-red-server-red.log`, `ir-003-red-web-red.log`, `ir-003-red-devrun-red.log` | AC-002 test fails on the base server; all 7 new `AppConfig` cases fail; the 4 harness cases fail; the desktop server-env spec fails throughout (the base composer needs the removed `appDataDir`); dev launcher `# fail 3` |
| IMP-19 | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | `1b7be45124` (the tree before the commit, same content) | env -i | all server and web code and tests | — | Pass | `ir-003-server-typecheck.log`, `ir-003-web-typecheck.log` | `production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)`; `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-21 | CR-002/CR-003: `bash /tmp/623-logs/probe-checks.sh` = `node --check` on each of the 51 changed probes; leftover database variables, unused `pathToFileURL` imports and whitespace-only lines; `git grep -nE "DATABASE_URL\|DB_TYPE" -- autobyteus-web/tests/e2e` | IR-004 working tree on `324059a9df` (same content as the IR-004 commit) | macOS | the probes' text | AC-010, REQ-010 | Pass | `ir-004-probe-checks.log` | No `SYNTAX` line; the `git grep` leaves 4 lines, none a write to a server: `blocked-team-root-reason:87` (drops an inherited `DATABASE_URL`), `electron-launch-profile:304` and `isolated-app-lifecycle:216` (absence assertions), `token-statistics-ui:336` (Prisma's input to its own migrate child). The rest of `autobyteus-web`: absence tests, the docs paragraph and old ticket docs only |
| IMP-22 | CR-004: `vitest run tests/unit/config tests/unit/standalone-application-host --maxWorkers=2`; `node --test scripts/development/run-dev.test.mjs`; `node --test autobyteus-web/scripts/isolated-app/__tests__/*.node-test.mjs` | same | env -i, resolved temp HOME | `AppConfig.get`, the standalone materializer, the dev launcher, the isolated-app report | AC-001, AC-003, REQ-012 | Pass | `ir-004-focused-checks.log` | `Test Files  10 passed (10)`, `Tests  119 passed \| 1 skipped`; `# pass 4`, `# fail 0`; `# pass 31`, `# fail 0` |
| IMP-23 | `pnpm -C autobyteus-server-ts typecheck` | same | env -i | server code and tests | — | Pass | `ir-004-server-typecheck.log` | `production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)` |
| IMP-20 | `pnpm -C autobyteus-server-ts build` | `1b7be45124` (the tree before the commit, same content) | env -i | the server build and its smoke checks | — | Pass | — | `Sanitized built-module/bootstrap smoke passed without DATABASE_URL.` |

- **Not run, and why:**
  - The web probes after IR-004, incl. `pnpm -C autobyteus-web test:e2e:electron:isolation` (CR-002) and a representative set for CR-003 (`token-statistics-ui`, `delegated-launch-defaults`, `blocked-team-root-reason`, `isolated-app-lifecycle`, one `*-live` probe): heavy; left to API/E2E as CRR-003 asks.
  - IR-004 changed no server source besides `AppConfig.get`; IMP-12…16 and IMP-18 were not rerun (no reader of `get("DATABASE_URL")` exists; IMP-22 covers the config tests).
  - Gated live and AGY/Codex suites (skipped in IMP-13): need live opt-ins.
  - The PowerShell launcher on the Windows runner, Docker image start, the Android script: left to API/E2E/delivery.
  - Linux isolated launch (`basic_text`): as IR-002, left to API/E2E.

## Frontend Rendered-Result Check

`Not Applicable`: no rendered UI changes.

## Downstream Coverage Hints / Suggested Scenarios

- AC-002 by hand: `env -i … DATABASE_URL=file:<tmp>/elsewhere/x.db node dist/app.js --data-dir <tmp>/x` → `<tmp>/x/db/production.db`, nothing in `<tmp>/elsewhere` (IMP-16 automates it).
- The desktop: first start on an existing data folder whose `.env` holds `DB_TYPE`/`DATABASE_URL` → lines gone, same `production.db`.
- `pnpm dev` on an existing `.autobyteus/development/server-data` → same `development.db`; runtime `.env` without the location lines.
- Docker image and the public launcher (bash, PowerShell on the Windows runner): start without `DB_TYPE`; `production.db` unchanged.
- AC-010 check after the suites: `ls autobyteus-server-ts/db` absent.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- QR-002 suites with the live/gated opt-ins API/E2E uses, the web probes (above: the isolation probe and a representative CR-003 set), the Windows-runner launcher job, the Docker start, the Linux isolated launch.
- For delivery's docs sync (CRR-003): `autobyteus-server-ts/docs/ARCHITECTURE.md:100` and `docs/modules/secret_management.md:20, 30, 62, 344` still describe `DATABASE_URL` as an input.

## Commits

- IR-004: see the IR-004 entry of the revision record (one commit: the CRR-003 Local Fixes, this file, the revision record, evidence, and the reviewer's CRR-003 report).
- IR-003: `1b7be45124` (implementation and tests); the ticket-docs commit follows it (this file, IR-003, follow-ups, evidence, and the Solution Designer's and reviewer's revised package). Earlier: `ec52666872`, `ac4debce3d`, `85c55fe2de`, `5a59c9a09d`.
