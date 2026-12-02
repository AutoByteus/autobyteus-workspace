# Implementation Handoff — autobyteus-623 (no test, probe or isolated launch reaches the founder's live data)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected and passed (ARCH-REV-002); Medium / High → `/code_reviewer`.
- Requirements doc: `tickets/in-progress/autobyteus-623-test-data-isolation/requirements-doc.md` (SR-002, Approved)
- Investigation notes: `…/investigation-notes.md`
- Solution revision record: `…/solution-revision-record.md`
- Design spec: `…/design-spec.md` (SR-002)
- Supplemental task artifacts: none
- Design review report: `…/design-review-report.md` (ARCH-REV-002, pass)
- Architecture review revision record: `…/architecture-review-revision-record.md`
- Triggering rework report: N/A (initial)

## Current Implementation Summary

- Implementation cycle: `Rework` (IR-002)
- Implementation revision record: `…/implementation-revision-record.md`
- Current implementation revision ID: `IR-002` (Local Fix CR-001 on IR-001)
- Related solution revision IDs: SR-001, SR-002
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: CRR-001. API/E2E / delivery: N/A
- Triggering finding IDs: CR-001 (IR-002)
- Branch `codex/autobyteus-623-test-data-isolation`, base `origin/personal` `fb5ee68322`; implementation commits `78c968b28a` (IR-001) and `374783f33c` (IR-002, CR-001), local, not pushed.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: design-spec.md → "Task Size And Architectural Risk".
- Classification confirmed or changed: `Confirmed`
- Evidence: about ten source files in three packages, each change inside its existing owner, plus focused tests. It adds a production startup refusal to the server and changes the Electron e2e profile's startup switches.
- Selected route: `Code Review`
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. ASM-001 holds: the refusal only hits a data directory outside `<account home>/.autobyteus` with a root inside it. The desktop app has both inside; Docker and tests have neither.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-002 (DS-1) | A server refuses to start when its database, memory, log or temp-workspace root is inside the app's data folder while its data directory is outside. Desktop and Docker start as today. | `app.ts initializeConfig → AppConfig.initialize()` → (config file, SQLite path, memory path) → `liveDataFolderRefusal(...)` (`src/config/live-data-folder-guard.ts`) → `throw AppConfigError` before `configureLogger()`. The account home comes from `os.userInfo().homedir`, or HOME's folder when that throws (DEC-006). "Inside" is decided after symlink projection and by whole segments. The roots are the database file, and `AUTOBYTEUS_MEMORY_DIR` / `AUTOBYTEUS_LOG_DIR` / `AUTOBYTEUS_TEMP_WORKSPACE_DIR` as `AppConfig.get` reads them (environment first, then the data dir's `.env`). | Done. The message names the setting, the path, the folder and the data directory, plus the remedy, and never a secret (QR-001). A built server runs the same `initialize()`. No built-server e2e for the refusal: a separate process cannot get a fake account home without a test-only production override (DESIGN.md rule 11), and a real-home run is forbidden. |
| BEH-001 (DS-2) | Server test files outside the isolated folders lose `DATABASE_URL`, `DB_TYPE`, `APP_ENV`, `ENABLE_*` and every `AUTOBYTEUS_*` that is not a test knob. Unit, integration and migration folders keep their allowlist. | `tests/setup/test-environment-isolation.ts`: `TEST_KNOBS` (declared next to the allowlist, with the same "a new caller knob uses a kept prefix or joins the list" rule), `isLiveDataVariable`, `isolateTestEnvironment(testPath, env)`. The setup calls it after `captureTestVaultSelection()` and `stripCredentialEnvironment()`. | Done. The audit, repeated at this head over `tests/e2e`, `real-release`, `release`, `architecture`, `agent-work-journal`, `helpers`, `fixtures`, `setup` and `test-support`, finds no caller knob beyond the reviewed list. Every other `AUTOBYTEUS_*` read is set by the test itself, set by the later launch-credential setup, or is the test `DATABASE_URL` from `prisma-env`. Gates such as `RUN_AUTOBYTEUS_*_E2E` are not `AUTOBYTEUS_*` names, so they stay. |
| BEH-003 (DS-3) | `startBuiltTestServer` refuses a runtime root, database or data-root override inside the account folder before anything is materialized or spawned. | `test-support/live-e2e/test-runtime-bootstrap.mjs`: `resolveAccountHome`, `assertOutsideAccountDataFolder(paths, { accountHome })` and `builtTestServerPaths(options)`. They check the runtime root, `databaseUrlOverride`, and `DATABASE_URL`, `AUTOBYTEUS_DATA_DIR`, `_MEMORY_DIR`, `_LOG_DIR` and `_TEMP_WORKSPACE_DIR` in `environment`. They run first in `startBuiltTestServer` and throw `TEST_SERVER_LIVE_DATA_REFUSED`. The options gain `accountHome` (test-support only; tests of the refusal). Types are in `.d.mts`. | Done. The existing checks (runtime root under `tests/.tmp`, database under `db/`) are unchanged. |
| BEH-004 (DS-4) | The isolated Electron main gets only the baseline, the vault selector, extras and the launch values. The e2e app never uses the OS secret store. | `scripts/electron-launch/launchEnvironment.mjs` builds from `electron/server/isolatedBaselineEnv.json` (names, `LC_` prefix, vault selector), then `extraEnv`, then the launch keys. The `...sourceEnv` spread is removed. `electron/launch-profile/e2eSecretStoreIsolation.ts` → `applyE2ESecretStoreIsolation(app.commandLine, process.platform)` is called in `main.ts` right after the profile resolves, for `e2e` only, before bootstrap's first `await` (before ready). | Done. It was proved on this Mac with the in-app switch only (IMP-09). |
| BEH-005 | `CLAUDE_CONFIG_DIR` is in the isolated server baseline; so is `XAUTHORITY` (IR-002, CR-001), the X display's credential, which the Electron main now needs from this list. | `isolatedBaselineEnv.json`, read by `serverRuntimeEnv.ts` (`ISOLATED_SERVER_BASELINE_ENV_NAMES`, `TEST_VAULT_SETTING_NAME`, the prefix rule) and by `launchEnvironment.mjs`. This is the one list. `electron/tsconfig.json` gains `resolveJsonModule`, and `tsc` copies the JSON into `dist/electron/server/`. | Done. |
| BEH-006 | e2e protected paths include the account home's production folders as well as HOME's. | `e2eDataRootSafety.ts`: `resolveAccountHome()` and `protectedProductionPaths(home, platform, env)`. This is the former `defaultProtectedPaths`, moved; the launch preparation loads it from the compiled module it already loads. `resolveElectronLaunchProfile` input gains `accountHome` (required; `main.ts` passes `resolveAccountHome()`) and adds `protectedProductionPaths(accountHome, process.platform)`. `prepareElectronE2ELaunch` protects `protectedProductionPaths(HOME…, platform, sourceEnv)` plus `protectedProductionPaths(options.accountHome ?? resolveAccountHome(), platform)`. | Done. `main.ts`'s HOME-derived `app.getPath(...)` paths stay. |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. TESTING.md is not edited; FAM-1 is untouched.

## Key Files Or Areas

- Server: `autobyteus-server-ts/src/config/live-data-folder-guard.ts` (new), `src/config/app-config.ts` (+11 lines, 499 effective lines), `tests/setup/test-environment-isolation.ts`.
- Test support: `test-support/live-e2e/test-runtime-bootstrap.mjs`, `.d.mts`.
- Web: `scripts/electron-launch/launchEnvironment.mjs`, `scripts/electron-e2e/electronE2ELaunchPreparation.mjs`, `electron/server/isolatedBaselineEnv.json` (new), `electron/server/serverRuntimeEnv.ts`, `electron/tsconfig.json`, `electron/launch-profile/e2eDataRootSafety.ts`, `electron/launch-profile/electronLaunchProfile.ts`, `electron/launch-profile/e2eSecretStoreIsolation.ts` (new), `electron/main.ts`.
- Tests (new or extended):
  - server: `tests/unit/config/live-data-folder-guard.test.ts`, `tests/unit/config/app-config.test.ts` (describe "the app's own data folder"), `tests/unit/setup/test-environment-isolation.test.ts`, `tests/unit/e2e-helpers/built-test-server-live-data.test.ts`;
  - web: `electron/launch-profile/__tests__/{e2eSecretStoreIsolation,e2eDataRootSafety,electronLaunchProfile}.spec.ts`, `electron/server/__tests__/serverRuntimeEnv.spec.ts`, `scripts/electron-launch/__tests__/launchEnvironment.node-test.mjs` (the old "preserves caller values" test rewritten for the new rule), `scripts/electron-e2e/__tests__/electronE2ELaunchPreparation.node-test.mjs`.
- Docs (step 5): `autobyteus-server-ts/docs/design/startup_initialization_and_lazy_services.md` → "The app's own data folder (autobyteus-623)"; `autobyteus-web/docs/electron_packaging.md` → the launch environment and isolated server paragraphs.

## Important Assumptions

- ASM-001 (the requirements). The guard compares canonical paths; `<account home>/.autobyteus` need not exist.
- The launch scripts read the baseline JSON from the worktree (`../../electron/server/isolatedBaselineEnv.json`). They always run from a worktree, even when they launch an installed app.

## Known Risks

- **An installed build launched by `pnpm isolated-app --app <installed>` from before this change** has no in-app secret-store switch: its main applies none. The isolated-launch contract marker is unchanged (the change is additive, not incompatible). Builds from this change on apply it. The design's fallback (the switch on the launchers' command line) was not needed, because the in-app switch is proved (IMP-09).
- **An e2e file that relied on an inherited `AUTOBYTEUS_*` setting outside `TEST_KNOBS`** now sees it unset. The audit found none (above). API/E2E runs the e2e suites (QR-002).
- **`isolated-app stop` forced the test instance** after its 10 s grace in IMP-09. I had opened its main-process inspector, which probably kept it busy. This is not product code of this change; noted only.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: bug fix (safety).
- Reviewed root-cause classification: Missing Invariant.
- Reviewed refactor decision: No Refactor Needed.
- Implementation matched the reviewed assessment: Yes. Each owner absorbed one rule.
- If challenged, routed as `Design Impact`: N/A.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: None.
- Legacy old-behavior retained in scope: No. The `...sourceEnv` spread and `defaultProtectedPaths` are removed, and the old launch-environment test asserting the spread is rewritten.
- Dead code in touched files removed: Yes.
- Dead code found elsewhere: None.
- Shared structures remain tight: Yes.
- Canonical shared design guidance reapplied: Yes.
- **Deviations decided during implementation:**
  1. **The guard returns its refusal text and `AppConfig` throws `AppConfigError`**, instead of the guard throwing `AppConfigError` itself (design: `checkLiveDataFolder(...): void`). The guard importing `AppConfigError` from `app-config.ts`, which imports the guard, would be an import cycle (Principle 9). The behavior and the error type are as designed.
  2. **The guard takes `setting: (name) => this.get(name)`** instead of a precomputed roots list. It resolves the log and temp-workspace folders the way `AppConfig` does (`resolveConfiguredDirectoryPath`, without `mkdir`), keeping `app-config.ts` at 499 effective lines, under the 500 limit. `this.get` reads the environment first, then the data dir's `.env`, exactly as the server does.
  3. **The baseline list owner is a JSON file** (the design's first option), because the launch scripts must work without a compiled `dist/` (an installed app launched by the tool). `serverRuntimeEnv.ts` keeps the exported names as its view of it.
- Changed source files within size guardrails: Yes. `app-config.ts` is at 499 effective lines; no change is over 220 lines.

## Persisted Data Transition Check

- Approved decision: `Not Affected` (paths are only read). Implementation follows it: Yes.

## Environment Or Dependency Notes

- The fresh worktree needed `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts run prepare:source` (Prisma client, shared packages) and `pnpm -C autobyteus-web exec nuxi prepare` before tests ran.
- Every test and app run was under `env -i` with an allowlist (PATH, a fresh temp HOME, TMPDIR; `HOME=/Users/normy` only for install, typecheck and build caches). No `DATABASE_URL`, `ENABLE_*` or `*_API_KEY` was inherited; nothing under `~/.autobyteus` was read; no keychain item was read.

## Checks Run

Evidence files are in `evidence/implementation/` (ANSI colors stripped); the key lines are quoted here.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts exec vitest run --maxWorkers=2 tests/unit/config tests/unit/setup tests/unit/e2e-helpers tests/unit/secret-management/live-e2e-harness.test.ts` | `78c968b28a` (working tree before the commit, same content) | macOS 26, Node 22.23, env -i | guard, AppConfig, setup strip, built test server | AC-001…004, AC-009 | Pass | `green-server.log` | `Test Files 19 passed (19)`, `Tests 162 passed \| 1 skipped (163)` |
| IMP-02 | `pnpm -C autobyteus-web exec vitest run --config electron/vitest.config.ts --maxWorkers=2 electron/launch-profile electron/server` | same | same | launch profile, safety, secret-store switch, server env | AC-006…008 | Pass | `green-electron.log` | `Test Files 21 passed (21)`, `Tests 131 passed (131)` |
| IMP-03 | `node --test scripts/electron-launch/__tests__/*.node-test.mjs scripts/electron-e2e/__tests__/*.node-test.mjs scripts/isolated-app/__tests__/*.node-test.mjs` (in autobyteus-web) | same | same | launch environment, launch preparation, isolated-app lifecycle | AC-005, AC-008 | Pass | `green-node.log` | `# pass 68`, `# fail 0` |
| IMP-04 | **Red run**: source files reset to `fb5ee68322` (`git checkout fb5ee68322 -- <source>`, the new source files moved aside), new tests kept; the three suites above (server folders as listed) | `fb5ee68322` source + the new tests | same | as above | AC-009 | **Fail, as required** | `red-server-red.log`, `red-web-electron-red.log`, `red-web-node-red.log` | Server: 16 new tests fail (both AppConfig refusals, all 8 built-test-server cases, all 6 setup cases); `live-data-folder-guard.test.ts` fails at import. Electron: 5 fail (account-home profile refusal, `protectedProductionPaths`, both `resolveAccountHome`, `CLAUDE_CONFIG_DIR`); `e2eSecretStoreIsolation.spec.ts` fails at import. Node: `not ok 6` (account-home launch preparation), `not ok 7` (baseline-only launch environment). The source was restored and IMP-01…03 rerun green. |
| IMP-05 | `pnpm -C autobyteus-server-ts typecheck` | same | env -i | server src and tests | — | Pass | `server-typecheck.log` | `production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)`, `PASS` |
| IMP-06 | `pnpm -C autobyteus-web typecheck` | same | env -i | Nuxt, Electron main (JSON import), build scripts, cross-package tests | — | Pass | `web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `PASS` |
| IMP-07 | `pnpm -C autobyteus-web build:electron:mac` | same | env -i, HOME this user's (build caches) | the packaged app; `dist/electron/server/isolatedBaselineEnv.json` emitted | REQ-004…006 | Pass | `desktop-build-tail.log` | exit 0; `electron-dist/AutoByteus_enterprise_macos-arm64-1.5.15-beta.7.dmg` |
| IMP-08 | The isolated app from IMP-07: `node autobyteus-web/scripts/isolated-app/cli.mjs start --from-worktree` under `env -i PATH HOME=<scratch> TMPDIR` plus made-up `DATABASE_URL`, `AUTOBYTEUS_DATA_DIR`, `OPENAI_API_KEY`, `ENABLE_X`, `NODE_OPTIONS`; then `ps eww` on the Electron main | same | macOS, scratch HOME | `buildIsolatedLaunchEnvironment` in a real launch | AC-005 | Pass | (quoted) | Main env names: `AUTOBYTEUS_ELECTRON_DATA_ROOT AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE AUTOBYTEUS_ELECTRON_SERVER_PORT HOME PATH TMPDIR`; none of the made-up names. Its args have no `--use-mock-keychain`. |
| IMP-09 | **AC-006 on this Mac (the in-app switch only).** SIGUSR1 on that test app's main → inspector 127.0.0.1:9229 → `safeStorage.encryptString('autobyteus-623 probe')`. The result is compared with the ciphertext Chromium's mock keychain gives (PBKDF2-SHA1("mock_password", "saltysalt", 1003, 16), AES-128-CBC, IV of spaces, `v10`). Then the unified log (securityd, secd, SecurityAgent, authd, com.apple.securityd) for the window, SecurityAgent, the scratch HOME and the login keychain's item names. | same | macOS, scratch HOME | `applyE2ESecretStoreIsolation` via `app.commandLine` before ready | AC-006, REQ-005 | Pass | `imp-09-security-log-app-lines.txt`, `main-eval.mjs`, `mock-cipher.mjs` | `mockKeychainSwitch: true`, `encryptionAvailable: true`, ciphertext `7631308fa9…4d` = the mock key's, byte for byte. No SecurityAgent and no dialog. The test app's processes logged only two code-signing checks of the unsigned build (`-67062`); no keychain item call, and no secd/securityd item call at encryption time. No `Library/Keychains` in the scratch HOME. The login keychain's app-related item names are unchanged. The app was stopped and its data root removed. |

| IMP-10 | CR-001: the IR-002 tests with the IR-001 list (red), then with the fix (green): `node --test scripts/electron-launch/__tests__/*.node-test.mjs scripts/electron-e2e/__tests__/*.node-test.mjs scripts/isolated-app/__tests__/*.node-test.mjs`; `vitest run --config electron/vitest.config.ts electron/launch-profile electron/server` | `374783f33c` | macOS, env -i | baseline list | BEH-004, BEH-005, CR-001 | Pass (red then green) | `cr-001-red-node.log`, `cr-001-red-electron.log`, `cr-001-green-node.log`, `cr-001-green-electron.log` | Red: `not ok 1`, `Tests 1 failed \| 20 passed`. Green: `# pass 68`, `Tests 132 passed (132)` |

- **Not run, and why:**
  - The server e2e, real-release and probe suites (QR-002): left to API/E2E. They are heavy; one suite at a time.
  - Linux `password-store=basic` live: no Linux desktop here. A unit test covers the switch; API/E2E or the operator can check it on ryan-ai-linux.
  - A built-server refusal e2e: not possible without a test-only production override (see BEH-002).

## Frontend Rendered-Result Check

`Not Applicable`: no rendered UI changes. The desktop app was launched only to prove the environment and secret-store isolation (IMP-08, IMP-09).

## Downstream Coverage Hints / Suggested Scenarios

- Run the server e2e folder and `tests/real-release` from a shell that carries made-up live-data variables (`DATABASE_URL`, `AUTOBYTEUS_AGENT_PACKAGE_ROOTS`, …) plus the kept knobs. Expect the same results as a clean `env -i` run, and gated tests (`RUN_*`, `AUTOBYTEUS_E2E_MODEL`, `AUTOBYTEUS_LIVE_STRICT`) still selected.
- `node dist/app.js --data-dir /tmp/x` with `DATABASE_URL` pointing at a synthesized folder can't exercise the refusal: the account home is the real one. Use the AppConfig unit tests instead. The Docker image's start (data in `/home/autobyteus/data`) should be unchanged.
- An isolated launch on Linux (ryan-ai-linux): `safeStorage.getSelectedStorageBackend()` should be `basic_text`.

## Commits

- `78c968b28a` fix (the implementation and its tests); the ticket-docs commit follows it (this file, IR-001, evidence).
