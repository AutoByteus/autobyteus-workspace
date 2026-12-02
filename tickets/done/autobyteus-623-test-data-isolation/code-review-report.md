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

---

## Round 2 — Targeted Delta Review of CR-001 (CRR-002)

(Restored on 2026-12-02: this section and its revision-record entry were lost when the branch was rebased for SR-004.)

- Commits: fix 85c55fe2de (originally 374783f33c) plus its docs (IR-002). Scope: the CR-001 files only.
- `isolatedBaselineEnv.json` gains `"XAUTHORITY"` after `WAYLAND_DISPLAY`. It is the one list, so both the Electron main and the embedded server get it.
- Spec cases: `serverRuntimeEnv.spec.ts` (`DISPLAY` and `XAUTHORITY` reach the isolated server env); `launchEnvironment.node-test.mjs` (exact equality includes both). Red with the IR-001 list, green with the fix (IMP-10). I reran `launchEnvironment` 2/2 under env -i.
- Docs: `electron_packaging.md` names `XAUTHORITY` beside the display buses.
- **Result: Pass.** CR-001 resolved.

---

# Round 3 — IR-003, the revised design (SR-004, DEC-008): Full Review of the new contract (CRR-003)

## Meta

- Implementation **1b7be45124**; docs 324059a9df. Earlier commits ec52666872 / 85c55fe2de carry CRR-001/002's review; they are unchanged, except that `serverRuntimeEnv.ts` was reviewed again here. The guard commit b79ce6a949 is dropped: `live-data-folder-guard.ts` exists nowhere in the tree.
- Basis: `requirements-doc.md` SR-004 (REQ-002 replaced, REQ-010…012, AC-002/003/010; DEC-008/009); `design-spec.md` (the Data Contract = the settings contract; DS-1…4; Removal Plan); ARCH-REV-005; the handoff (IR-003, deviations 2–4, IMP-11…20).
- Scope: **Full Review** of the new contract (server config, desktop, release gate, dev launcher, Docker and the public launcher, test setup, the helper and its callers). REQ-001 and REQ-003…009 carry forward from CRR-001/002.
- Size / risk: **Large / High**, confirmed.

## DS-1, traced in code

1. `app.ts startServer → initializeConfig → AppConfig.initialize()`.
2. dotenv load → `discardRetiredSettings()`: `retiredLocationSettingNames` (`DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR`) is removed from `configData` and the `.env` file. `process.env` is not touched, as the design says.
3. `initSqlitePath()`: `<dataDir>/db/<development|test|production>.db` from `APP_ENV`, with no `get("DATABASE_URL")`; the `DB_TYPE` branches are gone.
4. `initMemoryPath()`: `setRuntimeValue` assigns `process.env.AUTOBYTEUS_MEMORY_DIR`, the output; `setCustomAppDataDir` also assigns it.
5. `getLogsDir()` = `<dataDir>/logs`.
6. `server-runtime.ts`: logs → `runMigrations({ databaseUrl })`. The child gets `DATABASE_URL` explicitly (`buildPrismaCommandEnv` overrides an inherited one; its Docker probe asserts that) → `initializePrisma({ datasourceUrl })` before any repository use.

Checked against `repository_prisma` 1.0.10:
- Its lazy fallback binds to `process.env.DATABASE_URL` only when a repository runs before `initializePrisma`. On the startup path nothing does, and a later explicit bind to another target is rejected as a conflict, which fails loudly. `createConfiguredPrismaClient` (app-data migrations) passes the derived URL explicitly.
- Its provider detection now reads "unknown" without a `DATABASE_URL`, which affects only `buildContainsFilter`, and the server never uses that.

## Supported Product Scenario Gate and candidates

| ID | Observation | Basis | Disposition | Scope | Response |
| --- | --- | --- | --- | --- | --- |
| CR-002 | `autobyteus-web/tests/e2e/electron-launch-profile-probe.mjs` (`pnpm test:e2e:electron:isolation`) still asserts the removed behavior. `inspectBackendEnvironment` sets `ownDatabaseUrl = stdout.includes("DATABASE_URL=file:<serverData>/db/production.db")` (`:302`), and `:346` asserts it. After REQ-010 the desktop passes no `DATABASE_URL`, so the probe fails. | REQ-010, AC-003 ("the desktop's server environment holds no `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_DATA_DIR`"); Removal Plan ("tests of removed behavior, rewritten") | **Promote** | This ticket: **Local Fix** | Turn it into REQ-010's proof: assert that the backend child's environment holds none of `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR`, and that the server opened `<serverData>/db/production.db`, which it already locates. |
| CR-003 | **About 50 web probes still write a database location to the servers they start.** They put `DATABASE_URL`/`DB_TYPE` in the child env and/or the data folder's `.env`. Many name a file the server no longer opens (`probe.db`, `node.db`, `r5.db`, `token-statistics-e2e.db`, …), and several pre-migrate that file with `prisma migrate deploy` (`chat-draft-rows-live`, `chat-entry-live`, `cross-scope-agent-mentions-live`, `run-settings-live`, …). The server now ignores both and migrates its own `<data dir>/db/<APP_ENV>.db`, so they still run, but they pass a second, false source and do wasted work. | **AC-010**: "no test or launcher passes a database location to a server". The design's own rule: "Wrong: a launcher writing `DATABASE_URL=…` 'to be safe'. It is a second source that can drift; the server ignores it, and it is removed." The Change Scope's "75 spawns left alone" (F-04) dates from SR-001 and was about inheriting the environment, not about writing a location. | **Promote** | This ticket: **Local Fix**, mechanical | Remove the `DATABASE_URL`/`DB_TYPE` writes (env and `.env`) and the pre-migration of a file the server does not open. Where a probe reads or copies its database, it uses the derived `<data dir>/db/<APP_ENV>.db`, as you did in `delegated-launch-defaults-probe.mjs`. Proof: `git grep` shows no `DATABASE_URL`/`DB_TYPE` written by a web probe, plus API/E2E runs a representative set. If the Solution Designer reads the Change Scope as excluding probes, narrowing AC-010 is their call (a Requirement Gap), but the contract's own rule argues for removal. |
| CR-004 | Members only tests read, or nothing reads, in files this ticket edits (DESIGN.md rule 11; Principle 7). (a) `AppConfig.get`'s `key === "DATABASE_URL"` branch: no production caller reads `get("DATABASE_URL")` (`git grep`), the settings list no longer contains the key (`configData` lost it, and it is not a described setting), and only `app-config.test.ts:81,103` reads it. The branch predates this ticket, but this change made it test-only. (b) `materializeDevelopmentRuntime()`'s returned `databaseUrl` ("reported, never passed"): nothing reads it (`run-dev.mjs` reads `dataRoot`, `serverRoot`, `backendEnvironment`, `webRoot`, `frontendEnvironment`). | rule 11; P7 | **Promote** | This ticket: **Local Fix** | Remove both. The tests read `getOperationalDatabaseUrl()` and `databasePath`, or the file on disk. |
| C-5 | An inherited `APP_ENV` now picks the desktop's database file under the `inherit-caller` policy (the desktop used to pin `DATABASE_URL`). | DEC-008 ("`APP_ENV` … names the database file") | Reject | — | It needs the installed app started from a shell that exports a non-production `APP_ENV`: no supported workflow does that. Isolated launches drop `APP_ENV` (baseline), and the live app's agent shells carry `APP_ENV=production`. Noted for the Solution Designer only; no finding. |
| C-6 | Deviation 3: test setup replaces `AppConfigProvider.initialize`/`getConfig` | rule 11 | Reject (accepted) | — | Test code only; production `app-config-provider.ts` is unchanged (`git diff` empty). A config without a folder lands on `tests/.tmp/server-data`; a test that names a folder gets exactly that. AC-010 check: `autobyteus-server-ts/db` is absent (IMP-12/13; also after my runs). |
| C-7 | Deviation 4: `prisma-env.ts` sets no `APP_ENV` | DS-2 | Reject (accepted) | — | The shared folder's `.env` holds `APP_ENV=test`, and a process value would override every test's own `.env`. Same database, fewer side effects. |
| C-8 | Deviation 2: the desktop and the release gate drop inherited location names | REQ-010, AC-003 | Reject (accepted) | — | AC-003 demands it. The server ignores them anyway, and passing them on would only reach agent shells. |

## Structural checks (the new parts)

| Check | Result | Evidence |
| --- | --- | --- |
| One source of the state locations (DEC-008) | Pass | No production reader of `DATABASE_URL`/`DB_TYPE`/`AUTOBYTEUS_LOG_DIR`/`AUTOBYTEUS_MEMORY_DIR` as an input (`git grep` over `autobyteus-server-ts/src`; the remaining hits are the retired list, the explicit Prisma child, and autobyteus-ts reading the published memory output) |
| Writers removed (contract table) | Pass, except CR-003 | Desktop env and template, `prismaSqliteUrl.ts` removed, release gate, dev launcher (it still deletes the inherited names, `AUTOBYTEUS_TEMP_WORKSPACE_DIR` included), Docker entrypoint/compose/example, public launcher (bash, PowerShell), Android, starter self-check, standalone host, `.env.*` templates, helper (`databaseUrlOverride`, `resolveTestDatabaseLocation`, `testDatabaseRoot` removed; 46 callers) |
| Persisted data | Pass | The derived files equal today's (desktop and Docker `production.db`, dev `development.db`). `.env` lines are retired through the existing `discardRetiredSettings` (file and `configData`), and `set()` refuses them. AC-002 proves byte-identical other lines on a built server. |
| Rule 11 (production code only for tests) | Fail: CR-004(a) | Otherwise Pass: no production option was added; the test hook lives in `tests/setup` |
| Dead code | Fail: CR-004(b) | `tsc --noUnusedLocals --noUnusedParameters` on server `src/config` and the standalone host: nothing |
| Tests | Pass | AC-002 built-server e2e (red on base), AppConfig cases (retirement file-only, `APP_ENV` naming, memory output beats inherited), desktop env/template specs, dev launcher, harness; red-on-old in IMP-18 |
| Size | Pass | `app-config.ts` 499 → 478 |
| API/E2E readiness | Blocked by CR-002 / CR-003 | |

## Docs-Impact Verdict (delivery's sync)

These still describe the removed contract:
- `autobyteus-server-ts/docs/ARCHITECTURE.md:100`: "`DB_TYPE=sqlite` with optional `DATABASE_URL` override".
- `docs/modules/secret_management.md:20, 30, 62, 344`: "A running application uses `DATABASE_URL` as its only physical database…", "obtain and canonicalize `DATABASE_URL`".
- `docs/modules/codex_integration.md:741` is still accurate (a sanitized environment).

The README and the startup doc were updated in this change.

## Checks I Ran

- Under `env -i` with a resolved temp HOME:
  - server `tests/unit/config`, `tests/unit/setup`, `live-e2e-harness.test.ts` and `built-test-server-live-data.test.ts`: **10 files, 127 passed, 1 skipped**;
  - `node --test scripts/development/run-dev.test.mjs`: **4/4**;
  - afterwards `autobyteus-server-ts/db` was absent.
- `tsc --noUnusedLocals --noUnusedParameters` (server build config), filtered to the changed config files: nothing.
- Read `repository_prisma` 1.0.10's datasource selection, lazy binding and provider detection.
- `git grep` sweeps: location-setting readers and writers across server, web probes, scripts and test-support; assertions on the removed settings; `get(...)` callers; stale docs.
- I did not rerun the handoff's suites (IMP-11…20) or the AC-002 built-server test; their code is unchanged since.

## Scorecard (IR-003)

| # | Category | Score | Note |
| --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.5 | One source; Prisma bound explicitly before any repository use |
| 2 | Ownership | 9.4 | AppConfig derives; launchers only pass `--data-dir` |
| 3 | Interface | 9.3 | Public getters kept; only inputs changed |
| 4 | Separation / Placement | 9.3 | `app-config.ts` shrank to 478 |
| 5 | Data-Model Tightness | 9.0 | CR-004(a) leftover branch |
| 6 | Naming | 9.3 | |
| 7 | API/E2E Readiness | 8.4 | CR-002 breaks a durable probe; CR-003 |
| 8 | Runtime Correctness | 9.2 | AC-002 proves it on a built server |
| 9 | No Legacy / Dead Code | 8.8 | CR-003, CR-004 |

## Latest Authoritative Result (CRR-003)

- **Fail — Local Fix (CR-002, CR-003, CR-004)** → `/implementation_engineer`. Large / High.
- The core contract (DEC-008) is correct and well proven. All three findings are mechanical cleanups of things that still name or assert the old contract.
- After the fix: a targeted review, then API/E2E. Their list:
  - the web probes, including `test:e2e:electron:isolation` after CR-002;
  - the PowerShell launcher on the Windows runner (TESTING.md rule);
  - the Docker start;
  - the Linux isolated launch (DEC-007).

---

## Round 4 — Targeted Delta Review of CR-002…CR-004 (CRR-004)

- Commits a28445e787 (the fixes) and 8c96d0cbc9 (docs). Delta: `git diff 324059a9df a28445e787`, 54 files. Round 3's core review carries forward. The worktree's only tracked change is the Solution Designer's ticket document.

| Finding | Result | Evidence |
| --- | --- | --- |
| CR-002 | Resolved | `electron-launch-profile-probe.mjs`: `inspectBackendEnvironment` reports `locationSettings` for the five names, matched on whole `KEY=` tokens in `ps eww`, plus `ownDatabase = existsSync(<serverData>/db/production.db)`. The scenario asserts none of the five names is present and that the database exists. That makes it REQ-010's proof. The caller's `DATABASE_URL` sentinel is dropped; `DB_NAME` and the `APP_ENV` sentinels stay as caller variables that must be dropped. |
| CR-003 | Resolved | `git grep DATABASE_URL\|DB_TYPE` in `autobyteus-web/tests/e2e` leaves 4 lines, none a write to a server: `blocked-team-root-reason` drops an inherited value; electron and isolated-app list names whose absence they assert; `token-statistics-ui` gives `DATABASE_URL` only to its Prisma `migrate deploy` child, because it seeds before the server starts, and its file is now the derived `development.db`. 26 pre-migrations of files the server never opened are removed. `blocked-team-root-reason` pins `APP_ENV=production` for its copied `production.db`. `isolated-app-lifecycle` now asserts no location setting reaches the server, plus `--data-dir` and the database. **Deviation 5 accepted:** removing `AUTOBYTEUS_LOG_DIR`/`AUTOBYTEUS_MEMORY_DIR` entries that named the data folder's own folders is the same second source; the server no longer reads them. |
| CR-004 | Resolved | (a) `AppConfig.get` has no `DATABASE_URL` branch; the test reads `getOperationalDatabaseUrl()`, and `get` is the plain reader. (b) `materializeDevelopmentRuntime()` returns no `databaseUrl`, and the now-unused `pathToFileURL` import is gone. |

- Static safety of the 51 changed probes:
  - `oxlint` (Node, browser and ES2024 globals; `no-undef` denied): **0 undefined identifiers**. The only output is style warnings in unchanged lines.
  - My `git grep` for variables the base declared (`dbUrl`, `databasePath`, `databaseUrl`, `dbPath`, `db`, `database`): none is referenced without a declaration.
  - IMP-21: `node --check` passes on all 51.
- Ran, under env -i with a resolved temp HOME: server `tests/unit/config` **7 files, 100 passed / 1 skipped**; `run-dev.test.mjs` **4/4**.
- **Result: Pass.** CR-002, CR-003 and CR-004 are resolved; no open findings. Large / High.
- Scorecard update from CRR-003: API/E2E Readiness 8.4 → 9.2; Data-Model Tightness 9.0 → 9.4; No Legacy / Dead Code 8.8 → 9.4.
- Next: `/api_e2e_engineer`:
  - the web probes, at least `test:e2e:electron:isolation`, `test:e2e:isolated-app`, `token-statistics-ui`, `blocked-team-root-reason`, `delegated-launch-defaults` and a representative set of the 26 whose pre-migration was removed;
  - QR-002 server suites;
  - the PowerShell launcher on the Windows runner;
  - the Docker start;
  - the Linux isolated launch (DEC-007).
- Docs for delivery: `ARCHITECTURE.md:100` and `secret_management.md:20,30,62,344` (also recorded in the handoff).

---

# Round 5 — IR-005: launcher ownership and fake-docker isolation (SR-005…SR-007, ARCH-REV-008) (CRR-006)

## Meta

- Commits 294ded8254 (code, tests, TESTING.md, docs) and 2cffeaccb0 (docs). Code delta: `git diff f1f229d24d 294ded8254 -- scripts .github TESTING.md`, 19 files. Scope: **Full Review** of the new launcher ownership (REQ-013, REQ-014, AC-011, AC-012 (a)–(d)). Earlier rounds carry forward; none of their code changed. Large / High, confirmed.
- Basis: requirements REQ-013/014 (SR-005…007), design "SR-005 addition", ARCH-REV-008, the handoff (IR-005, deviations 6–9, IMP-24…27).

## Traced against the design

| Design point | Result | Evidence |
| --- | --- | --- |
| Account home from the OS record (REQ-008) | Pass | bash `account_home`: `id -un`, quoted; macOS `dscl . -read /Users/<u> NFSHomeDirectory`, else `getent passwd`; `HOME` only when the record gives nothing. PowerShell: `[Environment]::GetFolderPath('LocalApplicationData')`, not the environment variable. |
| State identity | Pass | `default` when `state_root -ef <account home>/.autobyteus/docker-server`. `main` runs `ensure_state_dir` then `init_state_identity` (`commands.sh:308-309`), so `-ef` compares existing directories and a first-run default user is `default`. Otherwise `s` plus 10 hex characters of SHA-256 of the canonical root (`pwd -P`). PowerShell compares canonical strings, lower-cased on Windows. |
| One ownership function per twin, used by every daemon lookup | Pass | `container_owned` / `Test-ContainerOwned`, with rules 1–3 as designed. Routed: `managed_node_names`, `managed_container_names` (via `owned_launcher_containers`), `resolve_destroy_target` (a foreign candidate fails with its own message), `node_known_for_apply`, `start_node` (`assert_container_owned`, `assert_volumes_owned`). The remaining raw lookups are deliberate: `container_for_node` serves only `node_name_available` (names are global), and `image_id_in_use` scans every container so that an image in use is never removed. `managed_container_image_ids` lists owned containers only. The INC-4 path (`upgrade --all`) acts only on owned nodes, so a foreign node's image stays in use and is kept. |
| Label, names, volume prefix, hash | Pass | `--label com.autobyteus.launcher.state=<identity>` on every create or recreate. `node_name_prefix` gives `autobyteus-server-<identity>` for non-default states (Deviation 6, as the design asks). `VOLUME_PREFIX` is recorded in node files, and files without it derive the prefix as before. `CONFIG_HASH_VERSION` v11 includes the state, so every node recreates once and gains its label (Known Risk, by design). |
| PowerShell twin | Pass | The same routes; `Assert-ContainerOwned` and `Assert-VolumesOwned` in `Start-Node`; destroy refuses a foreign labelled candidate. |
| REQ-013 helpers | Pass | Python `fake_docker_environment`: the fake first on PATH, an unreachable `DOCKER_HOST` socket, `DOCKER_CONTEXT` removed, a temp `DOCKER_CONFIG`; states `default` (fake `id` without a record, so the default root is the scratch home's), `temporary` and `scratch-home`. The Windows smoke sets the same in `Use-FreshState`, before every step (an unused npipe `DOCKER_HOST`). Every launcher test enters through the helper (`run_launcher(env, …)` takes only the helper's env). `test_public_docker_launcher_stop.py` sources one module with `docker` as a shell function, so it cannot reach a daemon. |
| AC-012 tests | Pass | `test_public_docker_launcher_state_ownership.py`: AC-011, AC-012 (a), (b), (c), (d), foreign volumes, and a foreign container with this state's node name. No production option exists for tests (the test seam is a fake `id` on PATH; rule 11). |
| TESTING.md | Pass | API/E2E's rule, adjusted to the final launcher (the default state still owns unlabelled nodes, so the "never `--all` on the real daemon" rule stays), plus the launcher rows. |

## Deviations 6–9

- **6** (identity in non-default node names): this is the design's naming rule, so it is not a deviation in effect. Accepted.
- **7** (volumes whose prefix is one of this state's own node names are accepted): it keeps a default user's `reset` working on its own volumes, which is today's behavior ("default users notice no change"). The protection REQ-014 is about still holds: a non-default state's prefix carries its identity, so it can never accept `autobyteus-server-<n>-*` volumes of the default state. Accepted.
- **8** (bash 3.2 `set -u` with an empty `image_ids` array): a correct fix on a path this change made reachable. Accepted.
- **9** (smoke step 4 Windows-only): it lets the smoke run in `pwsh` on macOS. Accepted.

## Candidates rejected

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-9 | `account_home` falls back to `HOME` on a Linux host without `getent`, where a scratch HOME would then be the default | Reject | The design's DEC-006 rule. The launcher's hosts (glibc Linux desktops and servers, macOS, Windows through PowerShell) have the record tool. A host without one has no other home to protect. |
| C-10 | Rule 1 (named in a node file) wins over a differing state label | Reject | The design's "any of", accepted by ARCH-REV-008. Two folders naming one container is today's two-folder case, and it ends at the next recreate. |

## Checks

- Read every changed launcher, test and smoke file. shellcheck on `state-ownership.sh`: clean. Size: `docker-runtime.sh` 429, `DockerRuntime.ps1` 423, `commands.sh` 372; new modules 143 and 102 (all under 500).
- Not rerun, per `reusing-test-results.md`: IMP-24 (launcher suites 71 passed, 1 skipped), IMP-25 (the real docker CLI cannot reach a daemon under the helper), IMP-26 (`pwsh` smoke on macOS) and IMP-27 (red on base). The code they exercise is unchanged since. Running launcher suites on this machine is also something to minimize after INC-4.

## Latest Authoritative Result (CRR-006)

- **Pass.** No findings, no follow-ups. Large / High.
- Next: `/api_e2e_engineer`:
  - the launcher suites on the fake docker;
  - AC-011 on this machine with the real CLI;
  - the Windows workflow (DEC-010, delivery's pull request run);
  - never the launcher against the real daemon (DEC-012, TESTING.md).
