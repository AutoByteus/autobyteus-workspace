# Design Spec — autobyteus-623: no test, probe or isolated launch reaches the founder's live data

## Solution And Approval Basis

- Requirements: `requirements-doc.md` SR-002 (SR-001 + ARCH-REV-001 AR-001 refinement), Approved by the Solution Designer within the direction (user informed, 2026-12-02).
- Investigation: `investigation-notes.md` (F-01…F-11, INC-1…3, FAM-1).
- Authorities read: `architecture-design.md`, `design-principles.md` (skill references); `DESIGN.md` (repository root) incl. rules 1, 4, 5, 11, 12 and "Server startup" (`startup_initialization_and_lazy_services.md` pointer). No conflict found. TESTING.md is not changed (autobyteus-691).
- Design approval: not required by the direction; no `Needs user` decision.

## Current-State Read

Four paths let an inherited variable reach live data, each with an existing owner that lacks the rule:

1. `AppConfig` (server) takes `DATABASE_URL`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR`, `AUTOBYTEUS_TEMP_WORKSPACE_DIR` from `process.env` before its own data directory (`app-config.ts:189-215, 226-232, 319-352, 480-485`), so `--data-dir <test>` does not keep a server on test data (INC-2).
2. The vitest setup strips `tests/e2e` only of credentials (`tests/setup/test-environment-isolation.ts`), so in-process e2e code and 19 e2e files that spawn a server with `...process.env` inherit live roots (INC-1, F-04).
3. `startBuiltTestServer` checks the database location but not `runtimeRoot` or `options.environment` (`test-runtime-bootstrap.mjs:282-305`).
4. `buildIsolatedLaunchEnvironment` hands the Electron main the caller's whole environment (`scripts/electron-launch/launchEnvironment.mjs:15-31`); the e2e profile never isolates the OS secret store; its protected paths follow `HOME` (`electron/main.ts:18-26`, `scripts/electron-e2e/electronE2ELaunchPreparation.mjs:43-60`); the isolated server baseline lacks `CLAUDE_CONFIG_DIR` (`electron/server/serverRuntimeEnv.ts:21-66`).

## Task Size And Architectural Risk (Mandatory)

- `task_size`: **Medium**: about ten source files in three packages (server config, server test setup, test-support, web launch scripts, Electron e2e profile), each change inside its existing owner, plus focused tests.
- `architectural_risk`: **High**: it adds a production startup refusal to the server (`AppConfig`) and changes the Electron e2e profile's startup switches; both are security and startup behavior.
- Evidence: Change Scope below. Escalation trigger: if the server refusal would hit any supported launcher (ASM-001), return to the Solution Designer.

## Architecture Investigation Evidence

- See investigation-notes.md F-01…F-11. Additional reads for design: `app.ts:56-66` (config initializes before anything opens the database), `app-config.ts:66-110` (initialize order: config file → SQLite path → memory path → logger), autobyteus-ts `memory/path-resolver.ts:16` (memory writes follow `process.env.AUTOBYTEUS_MEMORY_DIR`), `electronLaunchProfile.ts` and `electronLaunchProfilePaths.ts` (the e2e profile owner), both launchers call `buildIsolatedLaunchEnvironment` (`instanceLifecycle.mjs:226`, `electronE2ELaunchPreparation.mjs:132`).

## Intended Change

Each owner gets the rule it is missing; nothing new sits between them.

## Change Scope (Mandatory)

| Area | Files | Change |
| --- | --- | --- |
| Server config | `autobyteus-server-ts/src/config/app-config.ts`; new `src/config/live-data-folder-guard.ts` | Refuse startup when a root is inside the account's AutoByteus folder and the data directory is not (REQ-002, 008) |
| Server test setup | `autobyteus-server-ts/tests/setup/test-environment-isolation.ts` | Remove live-data classes in `tests/e2e` too (REQ-001) |
| Test support | `test-support/live-e2e/test-runtime-bootstrap.mjs` | Refuse a runtime root or environment path inside the account folder before spawning (REQ-003) |
| Web launch scripts | `autobyteus-web/scripts/electron-launch/launchEnvironment.mjs`; `scripts/electron-e2e/electronE2ELaunchPreparation.mjs` | Electron main gets only the baseline (REQ-004); protected paths include the account home's (REQ-007) |
| Electron | `autobyteus-web/electron/main.ts`, `electron/launch-profile/electronLaunchProfile.ts` (or a new `e2eSecretStoreIsolation.ts` beside it), `electron/server/serverRuntimeEnv.ts` | e2e profile isolates the OS secret store (REQ-005); protected paths include the account home's (REQ-007); `CLAUDE_CONFIG_DIR` in the baseline (REQ-006) |
| Tests | unit tests beside each owner (see Guidance) | REQ-009 |
| Docs | `autobyteus-server-ts/docs/design/startup_initialization_and_lazy_services.md` (or the config module doc) and `autobyteus-web/docs/` isolated-launch doc where the e2e profile is described | One paragraph each, by delivery's docs sync |

Deliberately left alone: the 75 server spawns that already build an explicit environment (F-04); agent-shell environments of the live server (FAM-1 → FU-623-01); TESTING.md.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior | Trigger | Target path | Spine |
| --- | --- | --- | --- |
| BEH-002 | Any server start (desktop, Docker, test helper, probe, hand run, in-process test) | `app.ts initializeConfig → AppConfig.initialize → (SQLite path, memory path) → LiveDataFolderGuard.check → logger, Prisma` | DS-1 |
| BEH-001 | vitest loads a test file | `vitest setupFiles → test-environment-isolation → prisma-env → test file` | DS-2 |
| BEH-003 | A test calls `startBuiltTestServer` | `startBuiltTestServer → materializeTestRuntime → account-folder check → spawn` | DS-3 |
| BEH-004…006 | isolated-app CLI / Electron e2e launch | `launcher → buildIsolatedLaunchEnvironment → Electron main → resolveElectronLaunchProfile (protected paths) → e2e secret-store switches → app ready → buildServerProcessEnv (baseline)` | DS-4 |

## Task Design Health Assessment (Mandatory)

- Change posture: bug fix (safety).
- Root cause classification: **Missing Invariant**. The right owners exist (AppConfig for the server's roots, the vitest setup for test inputs, the helper for built test servers, the launch-environment builder and the e2e profile for isolated launches); none enforces "do not reach the account's live data".
- Refactor needed now: no. Each owner absorbs one rule.

## Terminology

- **Account's AutoByteus folder**: `<account home>/.autobyteus`, where the desktop app keeps its data (`electron/appDataPaths.ts`); **account home**: the home from the OS account record (`os.userInfo().homedir`), not `HOME`. These are design words for this change; no project glossary entry is needed (they are not product vocabulary). Error texts call it "the AutoByteus app's own data folder".

## Legacy Removal Policy (Mandatory)

- Clean cut: `buildIsolatedLaunchEnvironment` stops spreading `sourceEnv`; no option keeps the old behavior.

## Data Contract

N/A: no stored or exchanged shape changes. Error messages are new text only.

## Persisted Data / State Transition Decision

`Not Affected`: the change only reads paths.

## Data-Flow Spine Inventory

| ID | Scope | Start | End | Governing owner | Why |
| --- | --- | --- | --- | --- | --- |
| DS-1 | Server startup | process start with `--data-dir` and env | config initialized or refused | `AppConfig` | INC-2; covers every launcher |
| DS-2 | Test file load | vitest worker | test file imports | `test-environment-isolation` | INC-1 |
| DS-3 | Built test server | test calls helper | child spawned or refused | `startBuiltTestServer` | early, clear error |
| DS-4 | Isolated desktop | launcher | app running on test data, no secret store | `buildIsolatedLaunchEnvironment` → e2e launch profile | INC-3 |

## Spine Narratives (Mandatory)

- **DS-1.** `app.ts` → `AppConfig.initialize()` loads the data directory's `.env`, resolves the SQLite location and the memory root as today, then calls `checkLiveDataFolder({ dataDir, roots, accountHome })` **before** `configureLogger()` and before anything creates a directory under a root. The check resolves `<accountHome>/.autobyteus` (projected through existing ancestors with `realpath`, so a symlink into it counts) and decides "inside" by whole path segments (`path.relative`), so `~/.autobyteus-test/vault` is outside. Account home = `os.userInfo().homedir`; when `os.userInfo()` throws (no account record, e.g. a container user without a passwd entry), `HOME` / `os.homedir()` is used (DEC-006). If the data directory is inside that folder it returns (the desktop app, or the owner deliberately running on his data). Otherwise, for each root that resolves inside the folder, it throws `AppConfigError` naming the setting, the path and the remedy: "`DATABASE_URL` points at /…/.autobyteus/server-data/db/production.db, inside the AutoByteus app's own data folder, but this server's data directory is /tmp/x. This usually comes from a shell started by the AutoByteus app. Start the server with a clean environment (`env -i …`) or point the setting inside /tmp/x." Roots checked: the database file (`operationalDatabaseLocation`), `AUTOBYTEUS_MEMORY_DIR` as `process.env` holds it after `initMemoryPath`, and the configured `AUTOBYTEUS_LOG_DIR` and `AUTOBYTEUS_TEMP_WORKSPACE_DIR` (resolved without `mkdir`). Fixed subfolders of the data directory need no check.
- **DS-2.** `test-environment-isolation.ts` keeps its allowlist for unit, integration and migration folders. For every other folder (`tests/e2e`, `tests/real-release`, `tests/release`, `tests/architecture`, `tests/agent-work-journal`, any later one) it deletes the live-data classes: `DATABASE_URL`, `DB_TYPE`, `APP_ENV`, `ENABLE_*`, and `AUTOBYTEUS_*` except **test knobs a person passes in** (`TEST_KNOBS`, declared next to `TEST_ENVIRONMENT_ALLOWLIST`, with the same comment rule "a new caller-supplied knob uses a kept prefix or joins this list"): the prefixes `AUTOBYTEUS_TEST_`, `AUTOBYTEUS_E2E_`, `AUTOBYTEUS_LIVE_E2E_` and the names `AUTOBYTEUS_LIVE_STRICT` (read through `LIVE_STRICT_GATE`, `test-support/test-vault/live-provider-test.ts:12`), `AUTOBYTEUS_VOICE_INPUT_REAL_E2E` and `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` / `_PUBLIC_KEY` (`tests/real-release/voice-input-extension.real-release.test.ts:6-26`, read by `extension-catalog-source.ts:34`), `AUTOBYTEUS_DOWNLOAD_TEST_URL`, `AUTOBYTEUS_GITHUB_AGENT_PACKAGE_TEST_URL`. The SR-002 audit (every covered folder and test-support; names read without being set by the test, including through a constant) found these; implementation repeats the audit on its head and adds any newer one. None of the kept names points at user data: they are gates, a strictness switch, a model choice and a catalog location. Credentials and the vault selector are handled as today. `prisma-env.ts` then sets the test `DATABASE_URL` as today. The 19 spawning e2e files then pass a clean `process.env` without edits.
- **DS-3.** `startBuiltTestServer` checks `materialized.runtimeRoot`, the database path and every `DATABASE_URL`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR`, `AUTOBYTEUS_TEMP_WORKSPACE_DIR`, `AUTOBYTEUS_DATA_DIR` in `options.environment` against the account folder, and throws `TEST_SERVER_LIVE_DATA_REFUSED` before materializing or spawning. (A test runtime is never the founder's deliberate data, so no "data dir inside" exception here.)
- **DS-4.** `buildIsolatedLaunchEnvironment` builds the Electron main's environment from the baseline names only (the same list the isolated server baseline uses, `LC_*`, the test-vault selector), then `extraEnv`, then the launch-profile values, as today. The app's e2e profile (owner: `resolveElectronLaunchProfile` / `main.ts` bootstrap) adds the account home's protected paths next to the `HOME`-derived ones, using one per-platform list (`protectedProductionPaths(home, platform, env)` in `e2eDataRootSafety.ts`: `.autobyteus`, and on macOS `Library/Application Support/{autobyteus,AutoByteus}` and `Library/Logs/AutoByteus`, on Linux the config folders, on Windows the AppData folders, as `electronE2ELaunchPreparation.mjs:43-60` lists today) that both `main.ts` and the launch-preparation script (through the compiled module it already loads) call for `HOME` and for the account home, and, before the app is ready, applies `use-mock-keychain` on macOS and `password-store=basic` on Linux. `buildServerProcessEnv`'s baseline gains `CLAUDE_CONFIG_DIR`. `electronE2ELaunchPreparation.mjs`'s `defaultProtectedPaths` is replaced by that function (removal plan).

## Ownership Map

| Owner | Owns (new) |
| --- | --- |
| `AppConfig` + `live-data-folder-guard.ts` | The server-side invariant "a server on other data never touches the app's own data folder" (pure function, account home injected) |
| `test-environment-isolation.ts` | Which inherited variables a server test file never sees |
| `startBuiltTestServer` | Refusing a built test server on the account folder |
| `buildIsolatedLaunchEnvironment` | The isolated Electron main's environment |
| e2e launch profile (Electron) | Protected paths and secret-store isolation of an isolated app |
| `serverRuntimeEnv.ts` | The isolated server baseline list (single list; the launch builder reads it) |

## Removal / Decommission Plan (Mandatory)

- The `...sourceEnv` spread in `buildIsolatedLaunchEnvironment`.
- `defaultProtectedPaths` in `electronE2ELaunchPreparation.mjs` (moved to `protectedProductionPaths` in `e2eDataRootSafety.ts`, one owner for both callers). No dead code found in touched files at design time; implementation checks with the compiler as usual.

## Off-Spine Concerns Around The Spine

- Account-home resolution: one call (`os.userInfo().homedir`) at each package's owner, injectable for tests.

## Dependency Rules

- The server guard depends on nothing new (Node `os`, `fs`, `path`).
- `launchEnvironment.mjs` reads the baseline list from its single owner. `serverRuntimeEnv.ts` is TypeScript and the scripts are plain ESM, so the list moves to a data file both read (`electron/server/isolatedBaselineEnvNames.json`, imported by `serverRuntimeEnv.ts` and read by the script), or the script reads the compiled module as `electronE2ELaunchPreparation.mjs` already reads `e2eDataRootSafety.js`. Implementation picks the one the Electron build and the isolated-app tool's build step support; a second copy of the list is not allowed.
- Forbidden: the server importing anything from `autobyteus-web` or `test-support`; test-support importing server `src`.

## Interface Boundary Mapping

- `checkLiveDataFolder(input: { dataDir: string; roots: ReadonlyArray<{ setting: string; path: string }>; accountHome: string }): void`: throws `AppConfigError`. `AppConfig` passes `os.userInfo().homedir`; the guard's own tests pass a temp folder; `AppConfig` tests stub `os.userInfo`.
- test-support: `assertOutsideAccountDataFolder(paths, { accountHome = os.userInfo().homedir })`.
- Electron: `resolveElectronLaunchProfile` input gains `accountHome` (default from `os.userInfo()` in `main.ts`), used for protected paths; a small `applyE2ESecretStoreIsolation(app.commandLine, platform)` called only for the e2e profile.

## Existing Capability / Subsystem Reuse Check

- Reuses `isWithin` / `isSameOrDescendant` style checks already in each package (`test-runtime-bootstrap.mjs:54-57`, `e2eDataRootSafety.ts`), including `projectCanonicalPathWithoutMutation` for symlink-safe projection on the Electron side.

## Reusable Owned Structures Check

- The "account's AutoByteus folder" rule exists in three packages (server, test-support, web) that share no code module. Deviation recorded: a shared package for a three-line path rule would add a cross-package build dependency (DESIGN.md rule 12) for no behavior gain; each package's copy is one function with a test using the same cases (inside / outside / symlink into / data dir inside).

## Concrete Examples / Shape Guidance

- Refused (server): `env DATABASE_URL=file:<acct>/.autobyteus/server-data/db/production.db node dist/app.js --data-dir /tmp/x` → exit with the message above; nothing created under `<acct>/.autobyteus`.
- Allowed: the desktop app (`--data-dir <acct>/.autobyteus/server-data`, `DATABASE_URL` inside it); Docker (`/home/autobyteus/data`, no `.autobyteus` involvement); a test (`--data-dir /tmp/x`, database in `autobyteus-server-ts/db`).
- Wrong shape: refusing any path under `~/.autobyteus` in the server unconditionally (would stop the founder's own app).

## Backward-Compatibility Rejection Log (Mandatory)

- No flag to keep the inherited Electron main environment; no opt-out of the server check.

## Change / Refactor Sequence

1. Server guard + unit tests (red on old code: the unit test calls `AppConfig.initialize()` with a synthesized account home and an inherited `DATABASE_URL`; on old code it opens nothing but does not refuse).
2. vitest e2e strip + test.
3. `startBuiltTestServer` check + test.
4. Launch environment, baseline list owner, `CLAUDE_CONFIG_DIR`, protected paths, secret-store switches + tests.
5. Docs paragraphs.

## Key Tradeoffs

- Server-side check (DEC-001) over helper-only guards: covers hand runs, which caused INC-2, and in-process servers; costs a production startup rule limited to an unsupported mismatch.

## Risks

- `app.commandLine.appendSwitch('use-mock-keychain')` must take effect when applied in the main process before ready. 661 proved the switch on the command line. Implementation proves the app-side switch on this Mac (scratch HOME, unified-log check for keychain calls, no dialog). If it does not take effect, both launchers pass the switch on the command line instead (`buildInstanceArgs` and the e2e launcher's args), and the profile asserts it is present.
- An e2e file that relied on an inherited `AUTOBYTEUS_*` setting outside the kept knobs would now see it unset; F-11 found none. API/E2E runs the e2e suites.

## Guidance For Implementation

- Tests (all with synthesized paths; never read the real home's `.autobyteus`, a keychain or a `.env`):
  - `tests/unit/config/live-data-folder-guard.test.ts` (inside/outside/symlink/data-dir-inside, each root kind; message names setting and path, never a secret).
  - An `AppConfig.initialize()` test with `os.userInfo` stubbed (`vi.spyOn`) to return a temp account home, an inherited `DATABASE_URL` / `AUTOBYTEUS_MEMORY_DIR` inside `<temp home>/.autobyteus` and `--data-dir` elsewhere: refused, and nothing created under `<temp home>/.autobyteus`. No production option or variable exists only to inject the home (DESIGN.md rule 11).
  - No built-server e2e for the refusal: a separate process cannot be given a fake account home without such an override, and a real-home run is forbidden. The built server runs the same `initialize()` code; say so in the handoff.
  - vitest setup: a test that runs the setup for a path under `tests/e2e` and one under `tests/real-release` with synthesized variables and asserts what remains (AC-001), including every kept knob.
  - Guard path cases include the sibling `<home>/.autobyteus-test/vault` (outside) and `os.userInfo()` throwing (HOME used).
  - `startBuiltTestServer`: unit test with an injected account home (AC-004).
  - `buildIsolatedLaunchEnvironment` (AC-005), `buildServerProcessEnv` (AC-007), launch profile protected paths with an injected account home and a scratch HOME (AC-008), secret-store switches for darwin/linux/win32 (AC-006).
  - Each new test must fail on `fb5ee68322`; record the red run.
- Every server or app a test starts runs under `env -i` with an allowlist (Task constraint).
