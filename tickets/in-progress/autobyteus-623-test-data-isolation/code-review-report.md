# Code Review Report — autobyteus-623 (no test, probe or isolated launch reaches the founder's live data)

## Review Round Meta

- Review entry point: `Implementation Review`, round 1, scope **`Full Review`**.
- Implementation: commit **78c968b28a** on `codex/autobyteus-623-test-data-isolation` (base origin/personal fb5ee68322); ticket docs bae1c2f342. Both are local. The worktree has no tracked changes, and the commit was read with `git show`.
- Basis:
  - `requirements-doc.md` (SR-002, REQ-001…009, AC-001…009, QR-001/002);
  - `design-spec.md` (DS-1…DS-4, Ownership Map, Removal Plan, Interface mapping);
  - `design-review-report.md` (ARCH-REV-002 pass);
  - `implementation-handoff.md` (IR-001, three deviations, IMP-01…09);
  - `DESIGN.md` rules 1, 4, 5, 11, 12.
- Current Code Review Revision ID: `CRR-001`.

## Routing Classification Review

- `Medium` / `High`, confirmed. A production startup refusal in `AppConfig`, plus startup switches of the Electron e2e profile.

## Upstream Behavior And Production-Path Basis Confirmation

| Behavior | Status | Implementation path and evidence |
| --- | --- | --- |
| BEH-002 (DS-1) | Confirmed | `app.ts startServer → initializeConfig → AppConfig.initialize()`: config file → `initSqlitePath` (sets `operationalDatabaseLocation`; mkdirs only the data dir's own `db/` when `DATABASE_URL` is unset) → `initMemoryPath` (creates nothing outside the data dir) → **`liveDataFolderRefusal`** → `configureLogger` (the first `mkdir` of a configured root). So the guard runs before any folder under a checked root is created and before Prisma opens anything. `bootstrap()` is `void`-called at module load; the server reads no `AUTOBYTEUS_DATA_DIR` (only `--data-dir`, `app.ts:47-53`), so an inherited data-dir variable cannot redirect it. `setCustomAppDataDir` (from `--data-dir`) resets `AUTOBYTEUS_MEMORY_DIR` to the data dir, and the guard still reads the effective value through `this.get`. |
| BEH-001 (DS-2) | Confirmed | `test-environment-isolation.ts`: the vault is captured and credentials stripped first, then `isolateTestEnvironment(testPath)`. Isolated roots keep the allowlist, exactly as before. Every other folder drops `^(DATABASE_URL\|DB_TYPE\|APP_ENV\|ENABLE_.+\|AUTOBYTEUS_.+)$` except `TEST_KNOBS`. `RUN_*` gates are not `AUTOBYTEUS_*`, so they stay. |
| BEH-003 (DS-3) | Confirmed | `startBuiltTestServer`: `assertOutsideAccountDataFolder(builtTestServerPaths(options))` is the first statement, before the build check, materialization and spawn. It checks the runtime root, `databaseUrlOverride`, and `DATABASE_URL`, `AUTOBYTEUS_DATA_DIR`, `_MEMORY_DIR`, `_LOG_DIR` and `_TEMP_WORKSPACE_DIR` in `environment`. |
| BEH-004 (DS-4) | Confirmed, with CR-001 | `buildIsolatedLaunchEnvironment`: baseline names from `isolatedBaselineEnv.json`, case-insensitively, plus `LC_*` and the vault selector, then `extraEnv`, then the launch keys. The `...sourceEnv` spread is gone, and `ELECTRON_RUN_AS_NODE` is no longer passed. `main.ts`: `applyE2ESecretStoreIsolation(app.commandLine, platform)` runs inside `bootstrap()` before its first `await`. `bootstrap()` is `void`-called at module load, so the switch is set before ready (IMP-09 proved it live). |
| BEH-005 | Confirmed | `CLAUDE_CONFIG_DIR` is in the one list (JSON), read by `serverRuntimeEnv.ts` and `launchEnvironment.mjs`. `tsc` emits the JSON (IMP-07). |
| BEH-006 | Confirmed | `protectedProductionPaths(home, platform, env)` has one owner (`e2eDataRootSafety.ts`). It protects the account home in `resolveElectronLaunchProfile`, and both HOME and the account home in `prepareElectronE2ELaunch`. `main.ts`'s HOME-derived `app.getPath(...)` paths stay. |

## Supported Product Scenario And Reachability Gate

| Scenario | Validity | Use |
| --- | --- | --- |
| SCN-001…004 (requirements) | Supported Normal | Use |
| SCN-L: an engineer starts an isolated desktop app on **Linux** with `pnpm isolated-app start`, or the Electron e2e launcher. `instanceLifecycle.mjs:45-46,109`: "supports macOS and Linux". REQ-005 names Linux; the handoff plans a check on ryan-ai-linux. The isolation practice now uses a scratch `HOME` (TESTING.md; FU-661-12). | Supported Normal | Use (CR-001) |

## Candidate Finding And Mechanism Gate

| ID | Observation | Scenario | Disposition | Scope | Reason / response |
| --- | --- | --- | --- | --- | --- |
| CR-001 | **`XAUTHORITY` is not in the isolated baseline**, which now also decides the Electron main's environment. Before this change the main got the caller's whole environment, `XAUTHORITY` included. An X11 client (Electron on X11, or on XWayland, its default under a GNOME Wayland session) finds its auth cookie through `$XAUTHORITY`, otherwise `$HOME/.Xauthority`. GDM and mutter's XWayland keep the cookie under `/run/user/<uid>/…`, and `xvfb-run` uses a temp file; with the isolation rule's scratch `HOME`, even `~/.Xauthority` is absent. The list carries `DISPLAY` but not its credential, so on such a session the isolated Electron main cannot open its display, unless the X server allows unauthenticated local clients. | SCN-L | **Promote** | This ticket (the change narrowed the main's environment): **Local Fix** | Add `XAUTHORITY` to `isolatedBaselineEnv.json`'s names. It is a path to the display's auth file, and the embedded server ignores it. Pair the fix with the Linux check the handoff already plans (an isolated launch on ryan-ai-linux: the window opens, and `safeStorage.getSelectedStorageBackend()` is `basic_text`). Proof is a spec case in `launchEnvironment` / `serverRuntimeEnv` that `XAUTHORITY` passes. |
| C-2 | Three copies of `resolveAccountHome` / `canonicalPath` / inside-by-segments (server, test-support, web) | Design deviation (Reusable Owned Structures) | Reject | — | Recorded in the design, with the reason accepted by ARCH-REV-002: no shared package without a cross-package build dependency (rule 12). Each copy has its own test with the same cases. |
| C-3 | `startBuiltTestServer({ accountHome })` and `prepareElectronE2ELaunch({ accountHome })`: options only tests pass | DESIGN.md rule 11 | Reject | — | Rule 11 is about production code. These are test-support and launch tooling, test infrastructure whose callers are tests. The production `AppConfig` has no such option; its test stubs `os.userInfo`, as the design required. |
| C-4 | `builtTestServerPaths` resolves relative paths against `serverRoot`; the server resolves them against its data dir or the Prisma schema | REQ-003 | Reject | — | A relative inherited path that climbs into `~/.autobyteus` is contrived. Absolute inherited paths, the incident shape, are covered, and the server guard covers anything left. |
| C-5 | Electron main now loses `NODE_OPTIONS`, `DEBUG`, `ELECTRON_ENABLE_LOGGING` and the like | REQ-004 | Reject | — | Intended. An explicit `extraEnv` is the way in (REQ-004: "the caller's explicit extras"). |

## Structural / Design Checks

| Check | Result | Evidence |
| --- | --- | --- |
| Design health assessment preserved (Missing Invariant; each owner absorbs one rule) | Pass | The four owners are as designed; nothing new sits between them |
| Behavior-defining supplements | Pass | — |
| Data-flow spines | Pass | DS-1…DS-4 as above |
| Ownership boundaries | Pass | The server imports nothing from web or test-support; test-support imports no server `src` (`git grep`) |
| Off-spine concerns | Pass | Account-home resolution at each package's owner |
| Capability reuse | Pass | Web reuses `resolveExistingSafeE2EDataRoot` and moves `defaultProtectedPaths` to one owner. The server has no existing ancestor-projection helper (`git grep realpathSync`). |
| Reusable owned structures, one list | Pass | `isolatedBaselineEnv.json` is the single baseline list (no second copy), read by TS and ESM |
| Repeated coordination | Pass | — |
| Empty indirection | Pass | No new wrapper. `applyE2ESecretStoreIsolation` owns a per-platform rule. |
| SoC / file responsibility | Pass | The guard is a pure function, separate from `AppConfig` |
| Dependency direction (deviation 1) | Pass, deviation accepted | The guard returns text and `AppConfig` throws `AppConfigError`, avoiding an `app-config ↔ guard` import cycle. Same error type and behavior. |
| Visible dependencies | Pass | `accountHome` is an explicit input everywhere; the production default is resolved at the owner |
| Interface clarity (deviation 2) | Pass, deviation accepted | `setting: (name) => this.get(name)` reads exactly what the server reads (environment, then the data dir's `.env`), and the guard resolves the folders as `AppConfig` does, without `mkdir` |
| Naming / vocabulary | Pass | "account home" and "the AutoByteus app's own data folder", as the design's terminology |
| Dead code | Pass | `tsc --noUnusedLocals --noUnusedParameters`: nothing in the changed server or Electron files. `defaultProtectedPaths` and the `sourceEnv` spread are removed; the old spread test is rewritten. |
| Tests | Pass | Synthesized paths only. The account home is stubbed or injected; "creates nothing" is asserted. Covered cases: the sibling `.autobyteus-test`, symlinks, `os.userInfo()` throwing, a secret value never in the message (QR-001), every isolated and non-isolated folder (AC-001), desktop-like and Docker-like starts (AC-003). |
| Red on old (AC-009) | Pass | IMP-04: server 16 failed plus the guard test at import; Electron 5 plus 1 at import; node 2. Then green again. |
| API/E2E readiness | Blocked by CR-001 | Small |

## Source File Size And Structure Audit

| File | Before | After | `>500` | `>220` delta | Note |
| --- | --- | --- | --- | --- | --- |
| `server src/config/app-config.ts` | 488 | 499 | Pass, at the edge | Pass | +11. The next growth here must move code out, for example the directory resolvers. |
| `server src/config/live-data-folder-guard.ts` | — | 73 | Pass | Pass | |
| `web electron/launch-profile/e2eDataRootSafety.ts` | 128 | 166 | Pass | Pass | |
| `web electron/server/serverRuntimeEnv.ts` | 140 | 99 | Pass | Pass | The list moved to JSON |
| `web scripts/electron-launch/launchEnvironment.mjs` | 30 | 41 | Pass | Pass | |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` | 349 | 395 | Pass | Pass | Test support |
| `web electron/main.ts` | 55 | 60 | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No compatibility mechanisms | Pass | No flag keeps the inherited main environment; no opt-out of the server check |
| No legacy retention | Pass | `...sourceEnv` and `defaultProtectedPaths` are removed |
| Persisted data | Pass | `Not Affected` |

## Docs-Impact Verdict

- `startup_initialization_and_lazy_services.md` and `electron_packaging.md` have their paragraphs. After CR-001, `electron_packaging.md`'s baseline description should name `XAUTHORITY` beside `DISPLAY`.

## Review Scorecard

| # | Category | Score | Why | Holding it down | Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.4 | Each guard sits on its owner's spine at the right point (before mkdir, before spawn, before ready) | — | — |
| 2 | Ownership / Boundaries | 9.4 | No new layer; one baseline list; no cross-package imports | — | — |
| 3 | API / Interface | 9.2 | Explicit `accountHome`; pure guard | — | — |
| 4 | Separation / Placement | 9.1 | | `app-config.ts` at 499 | Move code out before it grows |
| 5 | Shared-Structure Tightness | 9.1 | One JSON list | Three small path-rule copies (accepted deviation) | — |
| 6 | Naming / Readability | 9.3 | | — | — |
| 7 | API/E2E Readiness | 8.6 | Strong unit and red-on-old evidence; live macOS proof | CR-001 on Linux | Add `XAUTHORITY`; Linux launch check |
| 8 | Runtime Correctness | 8.6 | Ordering verified in code | CR-001 | — |
| 9 | No Legacy | 9.5 | Clean cut | — | — |

## Checks I Ran

- Under `env -i` with a fresh HOME:
  - server `live-data-folder-guard`, `app-config`, `tests/unit/setup` and `built-test-server-live-data`: **4 files, 69/69**;
  - web `launchEnvironment.node-test.mjs`: **2/2**.
- `tsc --noUnusedLocals --noUnusedParameters`, server `tsconfig.build.json` and Electron `tsconfig.typecheck.json`, filtered to the changed files: nothing.
- `git grep` checks: the server's data-dir inputs; `realpathSync` helpers; who uses the new exports; Linux support in the launch scripts.
- I did not rerun IMP-01…09; their code has not changed since.

## Findings

- **CR-001** (Local Fix, implementation): add `XAUTHORITY` to `electron/server/isolatedBaselineEnv.json`, with a spec case that it passes, and run the Linux isolated launch the handoff plans.

## Follow-ups

- None added.

## Latest Authoritative Result

- **Fail — Local Fix (CR-001)** → `/implementation_engineer`. Medium / High.
- Everything else passes. After the fix: a targeted review, then API/E2E (QR-002 suites; the Linux launch).
