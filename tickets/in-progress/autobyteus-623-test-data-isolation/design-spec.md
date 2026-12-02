# Design Spec — autobyteus-623: no test, probe or isolated launch reaches the founder's live data

## Solution And Approval Basis

- Requirements: `requirements-doc.md` SR-004 (SR-003, the founder's decision DEC-008: a server's data folder is the single source of its state locations; SR-004 completes its settings contract after ARCH-REV-003).
- Approval: SR-001/SR-002 by the Solution Designer within the direction (user informed); SR-003/SR-004 intent by the user (founder), 2026-12-02 (reference in requirements-doc.md Document Status). The founder's direction does not require a separate design approval.
- Investigation: `investigation-notes.md` (F-01…F-11, INC-1…3, FAM-1) and the SR-003/SR-004 entries of `solution-revision-record.md`.
- Authorities read: `architecture-design.md`, `design-principles.md` (skill references); `DESIGN.md` (repository root), incl. rules 1, 4, 5, 7, 9, 11, 12 and the Data Migration Guideline pointer; `startup_initialization_and_lazy_services.md`. TESTING.md is not changed (autobyteus-691); its rule that a PowerShell launcher change runs on the Windows runner applies.
- Architecture review history: ARCH-REV-001 (Fail, AR-001), ARCH-REV-002 (Pass, SR-002), ARCH-REV-003 (Fail, AR-002, AR-003; DEC-008 accepted as a ruling).

## Current-State Read

1. **Two sources for a server's state locations.** `AppConfig` takes `DATABASE_URL`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` from the process environment or the data folder's `.env` before its own data folder (`app-config.ts:189-232, 319-352, 480-485`). `--data-dir <test>` therefore does not keep a server on test data (INC-2). Launchers write the same locations again: the desktop (`serverRuntimeEnv.ts:88-104`, `AppDataService.ts:193-204`), `pnpm dev` (`scripts/development/development-runtime.mjs:248-279`), the release gate (`autobyteus-web/scripts/verify-packaged-server-startup.mjs:113-142`), the standalone host (`standalone-host-config-materializer.ts:26`), and the test helper (`test-support/live-e2e/test-runtime-bootstrap.mjs`).
2. **Server tests inherit the live app's settings.** The vitest setup strips only unit, integration and migration folders (`tests/setup/test-environment-isolation.ts`). In-process e2e code and the 19 e2e files that spawn servers with `...process.env` inherit live roots (INC-1, F-04).
3. **The test helper** keeps databases outside runtime roots (`resolveTestDatabaseLocation`, under `<server>/db/`) and does not check its runtime root.
4. **The isolated desktop launch** hands the Electron main the caller's whole environment (`launchEnvironment.mjs:15-31`). The e2e profile never isolates the OS secret store, its protected paths follow `HOME` (`electron/main.ts:18-26`, `electronE2ELaunchPreparation.mjs:43-60`), and the isolated server baseline lacks `CLAUDE_CONFIG_DIR` (`serverRuntimeEnv.ts:21-66`).

## Task Size And Architectural Risk (Mandatory)

- `task_size`: **Large**. The server's settings contract for state locations changes. Its writers change: desktop, dev launcher, release gate, Docker files and the public launcher, Android script, standalone host. The server test infrastructure moves its databases into data folders: setup, the built-server helper and its ~50 callers, in-process tests with their own data folder.
- `architectural_risk`: **High**. Startup configuration of every server, the desktop launch, a release gate, the public Docker launcher (served from `personal`) and the Electron e2e profile's startup switches.
- Escalation trigger: a supported launcher that needs a state location outside its data folder → back to the Solution Designer.

## Intended Change

Each owner gets one rule. The server derives its state locations; launchers and tests stop writing them; the test setups and the isolated launch stop inheriting the live app's settings.

## Change Scope (Mandatory)

| Area | Files | Change | REQ |
| --- | --- | --- | --- |
| Server config | `autobyteus-server-ts/src/config/app-config.ts`, `src/standalone-application-host/config/standalone-host-config-materializer.ts` | Derive database, memory and log locations from the data folder; retire `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR` | REQ-002 |
| Desktop | `autobyteus-web/electron/server/serverRuntimeEnv.ts`, `electron/server/services/AppDataService.ts` | `--data-dir` only; no `DATABASE_URL`/`DB_TYPE`/`AUTOBYTEUS_DATA_DIR`; template without `DB_TYPE`/`DATABASE_URL`; `CLAUDE_CONFIG_DIR` in the isolated baseline | REQ-006, 010 |
| Dev launcher | `scripts/development/development-runtime.mjs`, `run-dev.test.mjs`, `autobyteus-server-ts/.env.development` | Stop writing the retired and derived locations; the template no longer needs `DATABASE_URL`/`DB_TYPE` | REQ-012 |
| Release gate | `autobyteus-web/scripts/verify-packaged-server-startup.mjs` | Mirrors the desktop: `--data-dir` only | REQ-012 |
| Docker and scripts | `autobyteus-server-ts/docker/entrypoint.sh`, `docker/docker-compose.yml`, `docker/.env.example`, `docker/starter/self-check.mjs`, `scripts/public/docker/autobyteus-docker.d/bash/container-config.sh`, `…/powershell/ContainerConfig.ps1`, `scripts/android-run-server-termux.sh`, `autobyteus-server-ts/.env.example` | Drop `DB_TYPE` (and `DATABASE_URL` where written) | REQ-012 |
| Server test setup | `tests/setup/test-environment-isolation.ts`, `prisma-env.ts`, `prisma-test-config.ts`, `prisma-global-setup.ts`, `autobyteus-server-ts/.env.test`, new `tests/helpers/migrated-test-database.ts` | Strip live-data classes outside the allowlisted folders; one shared test data folder | REQ-001, 011 |
| Test support | `test-support/live-e2e/test-runtime-bootstrap.mjs` and its callers | Database inside the runtime root; refuse a runtime root inside the account folder | REQ-003, 011 |
| E2E files | the spawning e2e files that set `DATABASE_URL`; `secret-management/current-database-import-lifecycle.e2e.test.ts`; tests that read `AUTOBYTEUS_LOG_DIR`/`DB_TYPE` | Follow the new contract | REQ-011 |
| Web launch scripts | `autobyteus-web/scripts/electron-launch/launchEnvironment.mjs`, `scripts/electron-e2e/electronE2ELaunchPreparation.mjs` | Baseline-only Electron main; one protected-path list | REQ-004, 007 |
| Electron | `electron/main.ts`, `electron/launch-profile/electronLaunchProfile.ts`, `e2eDataRootSafety.ts`, a small `e2eSecretStoreIsolation.ts` | e2e secret-store isolation; protected paths incl. the account home's | REQ-005, 007, 008 |
| Docs (delivery's sync) | `autobyteus-server-ts/README.md`, `ARCHITECTURE.md`, `docs/design/startup_initialization_and_lazy_services.md`, `autobyteus-web/docs/electron_packaging.md`, Docker README, isolated-launch doc | The settings contract below | — |

Deliberately left alone: the 75 server spawns that build an explicit environment (F-04); `AUTOBYTEUS_TEMP_WORKSPACE_DIR` as a setting (see contract); agent-shell environments of the live server (FU-623-01, open with the founder); TESTING.md.

## Data Contract: the settings contract of a server's state locations

The stored shape that changes is the data folder's `.env` and the environment a launcher gives a server. Each name, its meaning after the change, its writers and its readers:

| Name | After the change | Writers (decision) | Readers (decision) |
| --- | --- | --- | --- |
| `--data-dir` (argument) | The one input that places a server's state; default: the app root | Desktop, Docker starter (C4, unchanged), dev launcher, release gate, test helper, probes | `app.ts` → `AppConfig` (keep) |
| Database location | **Derived**: `<data folder>/db/<name>.db`, `name` = `development` when `APP_ENV=development`, `test` when `APP_ENV=test`, otherwise `production` | — | `getOperationalDatabaseUrl()` → `initializePrisma({ datasourceUrl })` (`server-runtime.ts:136`), the standalone host (`:152`), `createConfiguredPrismaClient`, `writable-vault-target.ts:35`, the migrate child (`startup/migrations.ts:210-214`, given `DATABASE_URL` explicitly) (keep) |
| `DATABASE_URL` | **Not an input of the server.** It survives only as (a) what the server passes to the Prisma CLI child, and (b) `repository_prisma`'s own input in the in-process test setup | Desktop env and `.env` template, dev launcher env/`.env`/template, release gate, standalone host, `.env.example`, `.env.development`, `.env.test`, test helper runtime `.env` and `databaseUrlOverride`, spawning e2e files (**all removed**); `tests/setup/prisma-env.ts` (keeps, for `repository_prisma` only) | `AppConfig.initSqlitePath` (**removed**); `get("DATABASE_URL")` answers the derived location; a data folder's `.env` line is retired at startup (file only; a process value is never read or deleted) |
| `DB_TYPE` | **Removed** (one accepted value, `sqlite`; Principle 7) | Desktop env and template, dev launcher, release gate, Docker `entrypoint.sh:23`, `docker-compose.yml:17`, `docker/.env.example`, the public launcher (`container-config.sh:62`, `ContainerConfig.ps1:74`), `android-run-server-termux.sh:176`, `starter/self-check.mjs:53`, `.env.example`, `.env.development`, `.env.test`, `README.md:56` (**all removed**) | `app-config.ts:90, 308` (**removed**); retired `.env` line |
| `AUTOBYTEUS_LOG_DIR` | **Removed**; logs are `<data folder>/logs` | Dev launcher (`<dataRoot>/logs`, equal to the derived path) (**removed**), unit tests (rewritten) | `AppConfig.getLogsDir` setting (**removed**); retired `.env` line |
| `AUTOBYTEUS_MEMORY_DIR` | **Not an input; an output.** The server sets `process.env.AUTOBYTEUS_MEMORY_DIR = <data folder>/memory` (assignment, so an inherited value never wins) | Dev launcher (**removed**); `AppConfig.initMemoryPath` (keep, as the publisher) | autobyteus-ts `memory/path-resolver.ts:16` (keep: reads the published value); tests that set it as an input (rewritten) |
| `AUTOBYTEUS_DATA_DIR` | **Removed** (no reader) | Desktop `serverRuntimeEnv.ts:104`, release gate (**removed**) | none |
| `AUTOBYTEUS_TEMP_WORKSPACE_DIR` | **Stays a setting.** It is where agents work, not the server's own state: the sandbox deliberately puts it inside its container (`sandbox-manager.ts:231`), and an owner may choose it. An inherited value no longer arrives in the cases that mattered: tests strip it (REQ-001), the isolated app passes only the baseline, the desktop never set it | Sandbox manager (keep), dev launcher (`<dataRoot>/temp_workspace`, equal to the default: **removed** as redundant) | `AppConfig.getTempWorkspaceDir` (keep) |
| `APP_ENV` | Stays; also names the database file (above) | Desktop template (`production`), Docker entrypoint, dev launcher (`development`), test helper (`test`) | `AppConfig` (keep) |

### Data Contract Validation

- **Desktop:** `--data-dir ~/.autobyteus/server-data`, `APP_ENV=production` → `…/db/production.db`, the file its template has always named (`AppDataService.ts:193-204`). Memory and logs stay where they are. The `.env` loses its `DB_TYPE` and `DATABASE_URL` lines at the first start; nothing else changes.
- **Docker:** `--data-dir /home/autobyteus/data` (C4); the entrypoint's `.env` has `APP_ENV=production` and no `DATABASE_URL` → `…/db/production.db`, its database today (ARCH-REV-003 confirmed). The public launcher's `-e DB_TYPE=sqlite` goes. Old and new images are fine either way: the old server defaults to `sqlite`, and the new server never reads it.
- **`pnpm dev`:** `--data-dir <ws>/.autobyteus/development/server-data`, `APP_ENV=development` → `db/development.db`, its database today. Logs, memory and temp workspace are the same derived paths it set explicitly. Developers keep their data.
- **Release gate:** `--data-dir <tmp>`, `APP_ENV=production` → `<tmp>/db/production.db`, as the desktop.
- **Built test server:** `--data-dir <runtimeRoot>`, `APP_ENV=test` → `<runtimeRoot>/db/test.db`, migrated by the server's own startup.
- **In-process tests:** the provider's data folder is `tests/.tmp/server-data` with `APP_ENV=test` → `tests/.tmp/server-data/db/test.db`. The global setup migrates exactly that file, and `prisma-env` points `repository_prisma` at it.
- **The INC-2 hand run:** `env DATABASE_URL=<live> node dist/app.js --data-dir /tmp/x` → `/tmp/x/db/production.db`. The live file is never opened (AC-002).
- **Refusals:** none remain for locations. A non-SQLite `DB_TYPE` used to be refused; the setting no longer exists.

## Persisted Data / State Transition Decision

- Data files (database, memory, logs): `Directly Usable — No Migration`. The derived locations are the ones the desktop app, Docker nodes and `pnpm dev` use today (Validation above).
- The data folder's `.env`: its `DATABASE_URL`, `DB_TYPE` and `AUTOBYTEUS_LOG_DIR` lines become retired settings, removed at startup by the existing `discardRetiredSettings`, from the file only. That is the repository's mechanism for a retired setting. Nothing else in the file changes, and a missing line changes nothing (Data Migration Guideline, tolerant reader).
- Representative data: the desktop and Docker templates (cited above). The founder's own `.env` is not read (Task constraint).
- Unsupported: a data folder whose `.env` named a database outside it (DEC-008). Such a server opens its data folder's own database.

## Data-Flow Spine Inventory

| ID | Scope | Start | End | Governing owner | Why |
| --- | --- | --- | --- | --- | --- |
| DS-1 | Server startup | `node dist/app.js --data-dir X` (any launcher) | Prisma bound to `X/db/<name>.db`, memory published | `AppConfig` | INC-2; one source |
| DS-2 | Test file load | vitest worker | the test file imports with a clean environment and the shared test data folder | `test-environment-isolation` → `prisma-env` | INC-1 |
| DS-3 | Built test server | a test calls the helper | a server on `<runtimeRoot>` (or a refusal) | `startBuiltTestServer` | early, clear error |
| DS-4 | Isolated desktop | launcher | the app on test data, no OS secret store | `buildIsolatedLaunchEnvironment` → e2e launch profile | INC-3 |

## Spine Narratives (Mandatory)

- **DS-1.** `app.ts initializeConfig` → `AppConfig.initialize()`:
  1. Load the data folder's `.env`.
  2. `discardRetiredSettings()`, whose retired names now include `DATABASE_URL`, `DB_TYPE` and `AUTOBYTEUS_LOG_DIR`, removes those lines from the file only.
  3. `initSqlitePath()` sets the operational database location to `<dataDir>/db/<name>.db` from `APP_ENV`. It never calls `get("DATABASE_URL")`.
  4. `initMemoryPath()` sets `process.env.AUTOBYTEUS_MEMORY_DIR = <dataDir>/memory`.
  5. The logger writes to `<dataDir>/logs`.
  6. `server-runtime.ts` binds `repository_prisma` with `initializePrisma({ datasourceUrl: <derived> })` before the app-data migrations, and the migrate child receives the same URL explicitly.

  Nothing else changes. Example: `env DATABASE_URL=file:/live.db AUTOBYTEUS_MEMORY_DIR=/live/memory node dist/app.js --data-dir /tmp/x` → database `/tmp/x/db/production.db`, memory `/tmp/x/memory`.
- **DS-2.** `test-environment-isolation.ts` keeps its allowlist for unit, integration and migration folders. In every other folder (`tests/e2e`, `tests/real-release`, `tests/release`, `tests/architecture`, `tests/agent-work-journal`, any later one) it deletes:
  - `DATABASE_URL`, `DB_TYPE`, `APP_ENV`, `ENABLE_*`;
  - `AUTOBYTEUS_*` except `TEST_KNOBS`, declared beside the allowlist with the rule "a new caller-supplied knob uses a kept prefix or joins this list". `TEST_KNOBS` holds the prefixes `AUTOBYTEUS_TEST_`, `AUTOBYTEUS_E2E_`, `AUTOBYTEUS_LIVE_E2E_` and the names `AUTOBYTEUS_LIVE_STRICT`, `AUTOBYTEUS_VOICE_INPUT_REAL_E2E`, `AUTOBYTEUS_EXTENSIONS_CATALOG_URL`, `AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY`, `AUTOBYTEUS_DOWNLOAD_TEST_URL`, `AUTOBYTEUS_GITHUB_AGENT_PACKAGE_TEST_URL` (SR-002 audit; implementation repeats it on its head).

  Credentials and the vault selector are handled as today. Then `prisma-env.ts`:
  - sets `APP_ENV=test`;
  - initializes the config provider's data folder to `tests/.tmp/server-data`;
  - points `repository_prisma`'s own `DATABASE_URL` / `DATABASE_URL_TEST` at the derived `tests/.tmp/server-data/db/test.db`, which the global setup migrated.

  `appConfigProvider.resetForTests()` must leave the next config on that folder: the provider's test reset re-applies the shared test data folder through the setup, not through a production option (DESIGN.md rule 11). Implementation picks the mechanism inside test code and proves that no test run creates or opens `<server>/db/*.db`.

  A test that moves `AppConfig` to its own folder and opens the database through it gets a migrated copy from `tests/helpers/migrated-test-database.ts`. The helper copies the migrated file to `<dir>/db/test.db` and binds `repository_prisma` to it when the test also uses repositories. The 19 spawning e2e files pass a clean `process.env` without edits, except those that set `DATABASE_URL` for a child: that line goes. `current-database-import-lifecycle.e2e.test.ts` now proves the new contract: databases named by the environment, a cwd `.env` or `.env.test` are ignored, and the data folder's database is opened.
- **DS-3.** `startBuiltTestServer` / `materializeTestRuntime`:
  - It refuses (`TEST_SERVER_LIVE_DATA_REFUSED`) before materializing or spawning when the runtime root, or an `AUTOBYTEUS_TEMP_WORKSPACE_DIR` in `options.environment`, is inside the account folder (REQ-003, REQ-008: account home from the OS account record, `HOME` when it has none; whole path segments).
  - The runtime `.env` holds `APP_ENV=test` and no `DATABASE_URL`. The database is `<runtimeRoot>/db/test.db`, migrated by the server.
  - `databaseUrlOverride`, `resolveTestDatabaseLocation` and `TEST_DATABASE_PATH_UNSAFE` go. `removeOwnedTestRuntime` removes the runtime root, and the database with it.
- **DS-4.** `buildIsolatedLaunchEnvironment` builds the Electron main's environment from the isolated baseline names (one list, owned by `serverRuntimeEnv.ts`, read by the script without a second copy), `LC_*`, the test-vault selector, then `extraEnv`, then the launch-profile values. The e2e profile:
  - adds the account home's protected paths next to `HOME`'s through one per-platform list, `protectedProductionPaths(home, platform, env)` in `e2eDataRootSafety.ts`, used by `main.ts` and, through the compiled module, by the launch-preparation script;
  - before ready, applies `use-mock-keychain` on macOS and `password-store=basic` on Linux.

  The isolated server baseline gains `CLAUDE_CONFIG_DIR` and `XAUTHORITY`.

## Ownership Map

| Owner | Owns |
| --- | --- |
| `AppConfig` | Deriving the server's state locations from its data folder; publishing the memory location; retiring the three `.env` lines |
| Each launcher (desktop `buildServerProcessEnv` / `AppDataService`, `pnpm dev`, release gate, Docker entrypoint/launcher, Android script, standalone host) | Passing `--data-dir` and real settings only; no state locations |
| `test-environment-isolation.ts` + `prisma-env.ts` | What a server test file inherits; the shared test data folder |
| `startBuiltTestServer` | Built test servers' data folder and its refusal |
| `buildIsolatedLaunchEnvironment` + the e2e launch profile | The isolated Electron main's environment, protected paths, secret-store isolation |

## Removal / Decommission Plan (Mandatory)

- `AppConfig`: reading `DATABASE_URL`; the `DB_TYPE` setting and its checks; the `AUTOBYTEUS_LOG_DIR` setting; `??=` on the memory location.
- Every writer listed as removed in the contract table, incl. the desktop's `AUTOBYTEUS_DATA_DIR`.
- The test helper's `databaseUrlOverride`, `resolveTestDatabaseLocation`, `TEST_DATABASE_PATH_UNSAFE` and the `<server>/db/` cleanup; `.env.test`'s and `.env.development`'s `DATABASE_URL`/`DB_TYPE`.
- The dropped guard commit `b79ce6a949` (never merged).
- The `...sourceEnv` spread in `buildIsolatedLaunchEnvironment`; `defaultProtectedPaths` in `electronE2ELaunchPreparation.mjs`.
- Tests of removed behavior, rewritten to observe the new contract (rule 11).

## Off-Spine Concerns Around The Spine

- Account-home resolution (REQ-008) at the test helper and the e2e profile only: `os.userInfo().homedir`, `HOME` when the OS has no record. The server no longer needs it.

## Dependency Rules

- The server imports nothing from `autobyteus-web` or `test-support`; test-support does not import server `src`.
- The baseline list has one owner. The script reads it through the compiled module or a shared data file, whichever the Electron build and the isolated-app tool's build support; never a second copy.

## Interface Boundary Mapping

- `AppConfig` keeps its public getters (`getOperationalDatabaseUrl`, `getMemoryDir`, `getLogsDir`, `getTempWorkspaceDir`); only their inputs change.
- test-support: `assertOutsideAccountDataFolder(paths, { accountHome })` inside the helper.
- Electron: `resolveElectronLaunchProfile` input gains `accountHome`; `protectedProductionPaths(home, platform, env)`; `applyE2ESecretStoreIsolation(commandLine, platform)`, called for the e2e profile only.

## Existing Capability / Subsystem Reuse Check

- Retiring settings reuses `discardRetiredSettings`. Path containment reuses `isWithin` (`test-runtime-bootstrap.mjs:54-57`) and `projectCanonicalPathWithoutMutation` (`e2eDataRootSafety.ts`).

## Reusable Owned Structures Check

- The account-folder rule lives in two packages (test-support, web) that share no module. That is a recorded deviation: a shared package for a few lines would add a cross-package build dependency (DESIGN.md rule 12). Both copies use the same test cases.

## Concrete Examples / Shape Guidance

- Good: `node dist/app.js --data-dir /tmp/x`, whatever the environment holds → everything under `/tmp/x`.
- Good: `pnpm dev` → `.autobyteus/development/server-data/db/development.db`, as before.
- Wrong: a launcher writing `DATABASE_URL=<data folder>/db/production.db` "to be safe". It is a second source that can drift; the server ignores it, and it is removed.

## Backward-Compatibility Rejection Log (Mandatory)

- No fallback that reads `DATABASE_URL` when present; no mode keeping `DB_TYPE`; no flag keeping the inherited Electron main environment.

## Change / Refactor Sequence

1. The server contract (`AppConfig`, standalone host) with unit tests, plus the built-server e2e for AC-002 (red on the old code).
2. Test infrastructure: setup and shared test data folder, the helper and its callers, the e2e files, `current-database-import-lifecycle`. Prove no `<server>/db/*.db` is touched.
3. Launchers and their tests: desktop, dev launcher, release gate, Docker files, public launcher (bash and PowerShell, with the Windows runner job), Android script, starter self-check.
4. The parts already built and reviewed (REQ-001, 003–009), rebased on the above: commits `ec52666872`, `ac4debce3d`, `85c55fe2de`, `5a59c9a09d`. Drop `b79ce6a949`.
5. Docs paragraphs listed in Change Scope.

## Key Tradeoffs

- One source (DEC-008) over the earlier guard. It covers every path, not only `~/.autobyteus`, and leaves no refusal to maintain. Its cost is moving the test infrastructure's databases into data folders.

## Risks

- `resetForTests()` (79 calls) must land on the shared test data folder; the AC-010 check proves it.
- Volume: ~50 helper callers and an unknown set of in-process tests with their own folder; the suites find them.
- The public launcher is served from `personal` at merge. Removing `-e DB_TYPE=sqlite` is harmless for old and new images (contract validation).
- `appendSwitch('use-mock-keychain')` timing: proven on this Mac (IMP-09). The Linux half is proven under DEC-007.

## Guidance For Implementation

- Tests use synthesized paths only; never the real home's `.autobyteus`, a keychain or a `.env` of the founder.
- AC-002: a built-server e2e under `env -i` with `DATABASE_URL`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` pointing at `<tmp>/elsewhere` and `--data-dir <tmp>/x`. It is red on `fb5ee68322`.
- AC-003: `AppConfig` unit tests for retirement (file only; other lines byte-identical), the `APP_ENV` naming, and the memory output overriding an inherited value; desktop `buildServerProcessEnv` / `AppDataService` tests; dev launcher (`run-dev.test.mjs`) and release-gate checks.
- AC-010: the server suites pass, and a check that no test run creates or opens `<server>/db/*.db` (e.g. the folder is absent or unchanged after the suites).
- Every server or app a test starts runs under `env -i` with an allowlist (Task constraint). The PowerShell launcher change runs on the Windows runner (TESTING.md).
- The dev launcher, when it stops writing the derived locations, keeps deleting inherited values of the names it owned before starting the backend: `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR`, `AUTOBYTEUS_MEMORY_DIR` and especially `AUTOBYTEUS_TEMP_WORKSPACE_DIR`, which stays an input (ARCH-REV-004 note).

## SR-005 addition (INC-4): launcher tests cannot reach the real Docker daemon (REQ-013)

- The shared fake-docker helpers (`scripts/tests` Python `fake_docker_environment`, `scripts/tests/windows/docker.ps1` smoke) put the fake first on `PATH`, set `DOCKER_HOST=unix://<test temp>/no-docker.sock` (unreachable), unset `DOCKER_CONTEXT` and set `DOCKER_CONFIG=<test temp>/docker-config`. A real `docker` that runs anyway then fails instead of reaching the daemon. A helper test proves it (AC-011).
- TESTING.md: the founder-requested rule (written by API/E2E, moved from his checkout into this branch) ships here. Wording adjusted to the final launcher decision.
- **Launcher ownership (REQ-014, DEC-011; revised for ARCH-REV-006 AR-004, AR-005).** Owners:
  - the launcher's node and container lookups in `scripts/public/docker/autobyteus-docker.d/bash/docker-runtime.sh`: `managed_node_names` :67, `managed_container_names` :87, `container_for_node` :18, `resolve_destroy_target` :22-63, `managed_container_image_ids`, `next_node_name` :200, `volume_prefix_for` :210;
  - `container-config.sh` (labels :54-56, volumes :65) and the node file (`core.sh:127-147`);
  - the PowerShell twins in `autobyteus-docker.d/powershell/`.
  - **The default state folder** is the default root under the **account home from the OS account record**, not under `HOME` (REQ-008):
    - bash (revised SR-007): one function `account_home()`.
      - Take `u="$(id -un)"`. On macOS read `dscl . -read "/Users/$u" NFSHomeDirectory` (strip the `NFSHomeDirectory: ` prefix); elsewhere read `getent passwd "$u" | cut -d: -f6`.
      - The name is always quoted, never `eval`'d. Tilde expansion is not used: `~$(id -un)` does not expand, because tilde expansion runs before command substitution (verified on this Mac: it prints `~normy`).
      - Use `HOME` only when the lookup returns nothing (no record, or no tool) (DEC-006).
      - Verified on this Mac: `dscl` gives `/Users/normy` with `HOME=/tmp/scratch`, and nothing for an unknown user;
    - PowerShell: `[Environment]::GetFolderPath('LocalApplicationData')` (the shell API), not `$env:LOCALAPPDATA`;
    - the default roots are `<account home>/.autobyteus/docker-server` and `<LocalApplicationData>\AutoByteus\docker-server`.
  - **State identity:**
    - `default` when the canonical state root (no override, or an override equal to it) is that default folder;
    - otherwise `s` plus the first 10 hex characters of the SHA-256 of the canonical state root.
    - So a launcher run with a scratch HOME and no override is NOT `default`.
  - **Label:** every container the launcher creates or recreates carries `com.autobyteus.launcher.state=<identity>`.
  - **Ownership, one function per twin, used by every daemon lookup.** A container is this state's when ANY of these holds:
    - (1) it is named in one of this state's node files (`CONTAINER_NAME`, else `NODE_NAME`); covers existing nodes of a non-default folder, which are still unlabelled;
    - (2) its state label equals this state's identity;
    - (3) for the `default` identity only, it is a launcher-labelled container without a state label (today's nodes of the founder and every default user).
    - An unlabelled container named in a non-default folder's node files is claimed by both that folder and the default folder until its first recreate. That is today's behaviour for such two-folder users, and it ends at their next `upgrade`: the label then names their folder, and rule 3 no longer applies.
  - **Names:**
    - The node file gains `VOLUME_PREFIX`. A node created after the change records it; under a non-default identity, the container name and volume prefix carry the identity (`autobyteus-server-<identity>-<n>`).
    - A node whose file has no `VOLUME_PREFIX` keeps deriving it as today (`volume_prefix_for` from the node name) and keeps its container name. So existing nodes, default or not, keep their volumes on every recreate.
    - The default identity creates names exactly as today.
  - `next_node_name` treats a name as taken when any container on the daemon has it (names are global).
  - **Refusals:** `start_node` (create/recreate), `destroy`, `stop` and `update` refuse, with a clear error and a non-zero exit, a container or volume that exists but is not this state's by the ownership rule. They never create a volume whose name exists unless this state owns a container using it, or its node file names that prefix.
  - **Images:** removal stays global-usage safe (`image_id_in_use`, :375).
  - Frozen contracts C1–C4 are untouched.
  - **Tests (AC-012), on the fake docker and the Windows runner (DEC-010):**
    - three unlabelled default-named containers, every command from a temporary state folder: none touched; a new node gets identity names;
    - **a scratch HOME with no override** and the same three containers: none touched (AR-005);
    - from the default folder: the three upgrade as today, keep their volumes and gain the `default` label;
    - **test seam for every case, with no production option (rule 11):**
      - the Python helper puts a fake `id` first on `PATH` that prints a user with no account record (`autobyteus-launcher-test-no-account`) for `-un`, so `account_home()` falls back to the test's scratch `HOME` (DEC-006); the "default folder" of case (c) is then `<scratch HOME>/.autobyteus/docker-server`;
      - no launcher test ever reads or writes the founder's real `~/.autobyteus/docker-server` (REQ-009);
      - case (b) runs with the real `id` and a scratch `HOME`, and proves the scratch root is NOT default while only computing (never reading) the real default path;
      - the Windows smoke runs only on CI.
    - **a non-default folder with an existing unlabelled node in its node file:** `upgrade` keeps its container name and volumes and gains its identity label; `destroy` works; afterwards the default folder no longer claims it (AR-004).
- **Docker use by checks (DEC-012):** only the three listed uses, under the listed rules; never the launcher against the real daemon.
