# Implementation Revision Record — autobyteus-623

The current code and `implementation-handoff.md` are authoritative; this record locates each round's delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, ARCH-REV-002 (`design-review-report.md`): design ready | N/A | Initial Baseline | SR-001, SR-002, ARCH-REV-001, ARCH-REV-002 | Implemented; code review CRR-001 Fail (CR-001) |
| IR-002 | Code reviewer, CRR-001 (`code-review-report.md`) | CR-001 | Local Fix | CRR-001 | `XAUTHORITY` in the isolated baseline; code review CRR-002 Pass |
| IR-003 | Architecture reviewer, ARCH-REV-005 (revised scope SR-003/SR-004, the founder's DEC-008) | N/A | Design revision (requirements and design changed upstream) | SR-003, SR-004, ARCH-REV-003…005 | The data folder is the single source of the server's state locations; guard commit dropped; to code review |

## Revision Entries

### IR-001 — the four guards against the founder's live data

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md` (ARCH-REV-002, pass), 2026-12-02.
- Triggering finding IDs: N/A.
- Classification: Initial Baseline.
- Prior authoritative result: N/A.
- Current authoritative result: implemented on `codex/autobyteus-623-test-data-isolation` (base `fb5ee68322`), commit `78c968b28a`.
- Related solution revision IDs: SR-001, SR-002.
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: the initial implementation of design-spec DS-1…DS-4.
- Approved behavior or requirement IDs affected: BEH-001…006; REQ-001…009; AC-001…009.
- Implementation delta:
  - DS-1: the server refuses to start when a root is inside `<account home>/.autobyteus` while its data directory is outside (`liveDataFolderRefusal`, called by `AppConfig.initialize()` before the logger).
  - DS-2: the vitest setup removes the live-data variables outside the isolated folders and keeps `TEST_KNOBS`.
  - DS-3: `startBuiltTestServer` refuses `TEST_SERVER_LIVE_DATA_REFUSED` before anything is materialized or spawned.
  - DS-4: the isolated Electron main gets only the baseline (one list, `isolatedBaselineEnv.json`, now with `CLAUDE_CONFIG_DIR`); the e2e profile protects the account home's production folders and applies the secret-store switch before ready.
  - Docs: one paragraph each in the server's startup design doc and the web packaging doc.
- Changed files or areas: listed in the handoff's Key Files.
- Local validation and result: the handoff's Checks Run table (IMP-01…).
- Next recipient or routing: `/code_reviewer` (Medium / High).
- Remaining limitations or risks: the handoff's Known Risks.

### IR-002 — CR-001: the isolated baseline passes `XAUTHORITY`

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, CRR-001 (round 1, Fail).
- Triggering finding IDs: CR-001.
- Classification: Local Fix.
- Prior authoritative result: IR-001 (`78c968b28a`): the baseline list, which since IR-001 also decides the isolated Electron main's environment, passed `DISPLAY` but not its credential `XAUTHORITY`.
- Current authoritative result: `374783f33c`.
- Related solution / architecture-review revision IDs: SR-002 / ARCH-REV-002. Related code-review revision IDs: CRR-001. API/E2E, delivery: N/A.
- Why recorded: an X11 or XWayland window of an isolated app on Linux (scratch HOME, so no `~/.Xauthority`) could not open.
- Approved behavior or requirement IDs affected: BEH-004 (REQ-004, its Linux path), BEH-005.
- Implementation delta: `"XAUTHORITY"` added after `WAYLAND_DISPLAY` in `autobyteus-web/electron/server/isolatedBaselineEnv.json`; a case in `serverRuntimeEnv.spec.ts` (DISPLAY and XAUTHORITY reach the isolated server env) and in `launchEnvironment.node-test.mjs` (both reach the Electron main); `electron_packaging.md` names it beside the display buses.
- Changed files or areas: the four files above.
- Local validation and result:
  - Red: with the IR-001 list, `not ok 1` in `launchEnvironment.node-test.mjs` and the new `serverRuntimeEnv.spec.ts` case fails (`Tests 1 failed | 20 passed`).
  - Green: Electron `Test Files 21 passed`, `Tests 132 passed`; node scripts `# pass 68`, `# fail 0`.
  - Evidence: `evidence/implementation/cr-001-*.log`.
- Next recipient or routing: `/code_reviewer` (targeted), then API/E2E (QR-002 suites and the Linux isolated launch).
- Remaining limitations or risks: the Linux isolated launch itself (the window opens; `safeStorage.getSelectedStorageBackend()` is `basic_text`) is left to API/E2E on ryan-ai-linux; it needs a Linux build of the app.

- Source review: **Pass**, CRR-002, no open findings, for IR-002 (`code-review-report.md`). The reviewer forwarded to API/E2E; no duplicate forwarding.
- 2026-12-02, the founder's scope change (SR-003 pending; Solution Designer): the server guard (DS-1) is superseded and was moved into its own last commit so it can be dropped. Local history was rewritten; the final tree is identical. SHA mapping: `78c968b28a` → `ec52666872` (everything except DS-1) + `b79ce6a949` (DS-1 only: `live-data-folder-guard.ts`, the `app-config.ts` call, their tests, the startup doc paragraph); `bae1c2f342` → `ac4debce3d`; `374783f33c` → `85c55fe2de`; `1b6edfd31a` → `5a59c9a09d`. Backup of the old head: branch `backup/623-before-guard-split`.

### IR-003 — the data folder is the single source of a server's state locations (SR-004)

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md` (ARCH-REV-005, pass) on the founder's revised scope (DEC-008), 2026-12-02.
- Triggering finding IDs: N/A (requirements and design revised upstream).
- Classification: implementation of a revised design (task_size Large, architectural_risk High, from the design spec).
- Prior authoritative result: IR-002 (`5a59c9a09d` plus the guard commit `b79ce6a949`, now dropped as the design orders).
- Current authoritative result: `1b7be45124` (after `5a59c9a09d`).
- Related solution revision IDs: SR-003, SR-004. Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-004, ARCH-REV-005. Code-review, API/E2E, delivery: N/A.
- Why recorded: REQ-002 replaced (no guard: the server derives its database, memory and logs from its data folder), REQ-003 narrowed, REQ-010…012 added.
- Approved behavior or requirement IDs affected: BEH-002, BEH-003; REQ-002, 003, 010, 011, 012; AC-002, 003, 004, 010. REQ-001, 004…009 stand as reviewed in IR-001/IR-002.
- Implementation delta:
  - DS-1: `AppConfig` derives `<data dir>/db/<development|test|production>.db`, publishes `AUTOBYTEUS_MEMORY_DIR = <data dir>/memory` by assignment, logs are `<data dir>/logs`. It never reads `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR` or `AUTOBYTEUS_MEMORY_DIR` as inputs. `retiredLocationSettingNames` lines (`DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR`) leave the data folder's `.env` at startup, from the file only; `set()` refuses them. The standalone host no longer writes `DATABASE_URL`.
  - Launchers (REQ-010, 012) write no location: the desktop (`buildServerProcessEnv`, which also drops inherited location names; `AppDataService` template; `prismaSqliteUrl.ts` removed), the dev launcher (still deletes the inherited names it owned, incl. `AUTOBYTEUS_TEMP_WORKSPACE_DIR`), the release gate, Docker entrypoint, compose and example, the public launcher (bash, PowerShell), the Android script, the starter self-check, `.env.example`, `.env.development`, `.env.test`, the server README.
  - Test infrastructure (REQ-011, DS-2/DS-3): the shared test data folder `tests/.tmp/server-data` (global setup migrates its `db/test.db`; `prisma-env.ts` points `repository_prisma` at it and makes the config provider land on it when no folder is given, test code only); `tests/helpers/migrated-test-database.ts`; the built-test-server helper keeps the database at `<runtimeRoot>/db/test.db` (`testRuntimeDatabase`), drops `databaseUrlOverride`, `resolveTestDatabaseLocation`, `TEST_DATABASE_PATH_UNSAFE`, `testDatabaseRoot`, and refuses only a runtime root or a temp-workspace override inside the account folder; 46 helper callers and 35 built-server spawns updated; 16 startup tests read the database `APP_ENV=test` names; `current-database-import-lifecycle` and the new `startup/data-folder-state-locations.e2e.test.ts` prove the contract.
  - Docs: the server's startup design doc and the web packaging doc.
- Changed files or areas: handoff → Key Files.
- Local validation and result: handoff → Checks Run (IMP-11…IMP-20).
- Next recipient or routing: `/code_reviewer`.
- Remaining limitations or risks: handoff → Known Risks; FU-623-02, FU-623-03.

### IR-004 — CRR-003 Local Fixes (CR-002, CR-003, CR-004)

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` Round 3 (CRR-003, Fail: Local Fix), 2026-12-02.
- Triggering finding IDs: CR-002, CR-003, CR-004.
- Classification: Local Fix (task_size Large, architectural_risk High, unchanged).
- Prior authoritative result: IR-003 (`1b7be45124`, docs `324059a9df`).
- Current authoritative result: `a28445e787` (after `324059a9df`).
- Related solution revision IDs: SR-004. Related architecture-review revision IDs: ARCH-REV-005. Related code-review revision IDs: CRR-003. API/E2E, delivery: N/A.
- Why recorded: CRR-003's three Local Fixes.
- Approved behavior or requirement IDs affected: BEH-002; REQ-002, REQ-010, REQ-012; AC-003, AC-010.
- Implementation delta:
  - CR-002: `electron-launch-profile-probe.mjs` `inspectBackendEnvironment` reports which of `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` the backend child's environment holds and whether `<serverData>/db/production.db` exists; the scenario asserts none and that it does.
  - CR-003: the 51 web probes write no `DATABASE_URL`/`DB_TYPE` (child env, `.env`, key lists) and run no pre-migration of a file the server does not open (26 removed); variables, `mkdir`s and `pathToFileURL` imports left unused went with them. Probes that read, copy or seed their database use `<data dir>/db/<APP_ENV>.db` (`delegated-launch-defaults`, `token-statistics-ui` with Prisma's `DATABASE_URL` on its migrate child only, `blocked-team-root-reason` pinning `APP_ENV=production`, `application-configuration`, `response-blocks`' refusal). `isolated-app-lifecycle` asserts no location setting reaches the server, its `--data-dir` and the reported database on disk. The `AUTOBYTEUS_LOG_DIR`/`AUTOBYTEUS_MEMORY_DIR` entries naming the data folder's own folders were removed from 25 probes (handoff → Deviation 5).
  - CR-004: (a) `AppConfig.get` lost its `DATABASE_URL` branch; `app-config.test.ts` reads `getOperationalDatabaseUrl()`, and the inherited-value case now expects `get("DATABASE_URL")` to answer the environment's value. (b) `materializeDevelopmentRuntime()` no longer returns `databaseUrl` (and `pathToFileURL` left its imports).
- Changed files or areas: `autobyteus-server-ts/src/config/app-config.ts`, `tests/unit/config/app-config.test.ts`, `scripts/development/development-runtime.mjs`, 51 files in `autobyteus-web/tests/e2e/`.
- Local validation and result: handoff → Checks Run IMP-21 (probe syntax, `git grep`), IMP-22 (config, standalone host, run-dev, isolated-app), IMP-23 (server typecheck): all Pass. Evidence `evidence/implementation/ir-004-*.log`.
- Next recipient or routing: `/code_reviewer` (targeted re-review), then API/E2E with the probe runs CRR-003 names.
- Remaining limitations or risks: the probes were not run here (handoff → Known Risks).

- Source review: **Pass**, CRR-004, no open findings, for IR-004 (`code-review-report.md`; Deviation 5 accepted). The reviewer forwarded to API/E2E; no duplicate forwarding.

### IR-005 — the launcher manages only its own state directory's nodes; launcher tests cannot reach the real daemon (SR-005…SR-007)

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md` (ARCH-REV-008, pass) on SR-005…SR-007 after INC-4, 2026-12-02.
- Triggering finding IDs: N/A (REQ-013, REQ-014, AC-011, AC-012 added upstream; DEC-010…013).
- Classification: implementation of a revised design (task_size Large, architectural_risk High, unchanged).
- Prior authoritative result: IR-004 (`a28445e787`; CRR-004 Pass; API-REV-001 Pass on it, `f1f229d24d`).
- Current authoritative result: `294ded8254` (after `f1f229d24d`).
- Related solution revision IDs: SR-005, SR-006, SR-007. Related architecture-review revision IDs: ARCH-REV-006, 007, 008. Related code-review revision IDs: CRR-004 (prior). API/E2E: API-REV-001 (prior). Delivery: N/A.
- Why recorded: INC-4 (623's API/E2E recreated the founder's Docker nodes through the launcher's union of state files and every labelled container).
- Approved behavior or requirement IDs affected: REQ-013, REQ-014; AC-011, AC-012 (a)–(d); REQ-008 (account home from the OS record); DEC-010, DEC-012.
- Implementation delta:
  - Launcher (bash and PowerShell): new `state-ownership.sh` / `StateOwnership.ps1` with the account home, the state identity, the one ownership function and the name and volume rules; the daemon lookups, destroy, start, reset and the default node name go through it; the state label on every created or recreated container; `VOLUME_PREFIX` in node files; config hash `v11` with the identity. Handoff → Behavior Trace (REQ-014 row) and Deviations 6–9.
  - Tests: the fake-docker helper's isolation (REQ-013) and states (`default`, `temporary`, `scratch-home`); the fake docker's volumes and state label (bash and PowerShell); `test_public_docker_launcher_state_ownership.py` (AC-011, AC-012 (a)–(d), the volume and container refusals); the Windows smoke's identity names, isolation and AC-012 (a), (d).
  - TESTING.md: API/E2E's launcher rule moved into this branch, first sentence adjusted to the final launcher; the two launcher rows.
- Changed files or areas: handoff → Key Files (public launcher, launcher tests).
- Local validation and result: handoff → Checks Run IMP-24…IMP-27: launcher suites 71 tests pass; the real CLI finds no daemon with the helper's environment; the PowerShell smoke passes in `pwsh` 7.7 on macOS; red on the base launcher.
- Next recipient or routing: `/code_reviewer`, then API/E2E; delivery runs the Windows workflow before the merge (DEC-010).
- Remaining limitations or risks: handoff → Known Risks (Windows run outstanding; every node recreates once; an override user's `reset`; case (b) stats the real default root).

- Source review: **Pass**, CRR-006, no findings, for IR-005 (`code-review-report.md` Round 5; deviations 6–9 accepted). The reviewer forwarded to API/E2E; no duplicate forwarding.

### IR-006 — one stale expectation after delivery's base refresh

- Triggering role, report path, and round: `/delivery_engineer`, base refresh on head `0628e046ee` (merges `08b4e5c6c4`, `b09ef071e7`), 2026-12-02; Local Fix (test code).
- Triggering finding IDs: `tests/unit/setup/test-environment-isolation.test.ts` > "a unit file keeps only its allowlist, as before" (expected 7 names, received 8).
- Classification: Local Fix, test code only (task_size Large, architectural_risk High, unchanged).
- Prior authoritative result: IR-005 (`294ded8254`; CRR-006 Pass; API-REV-002 Pass).
- Current authoritative result: the IR-006 commit after `0628e046ee` (handoff → Commits).
- Related solution revision IDs: N/A. Architecture review: N/A. Code review: CRR-006 (prior). API/E2E: API-REV-002 (prior). Delivery: the base refresh.
- Why recorded: autobyteus-685 Round E2 (E2-6) added `AUTOBYTEUS_LIVE_STRICT` to the test setup's allowlist on purpose; 623's TEST_KNOBS already lists it, so a unit file now keeps it and only this ticket's expectation was stale.
- Approved behavior or requirement IDs affected: none changed (REQ-001, AC-001 as before).
- Implementation delta: the expected sorted list of that case gains `AUTOBYTEUS_LIVE_STRICT`, with a comment naming 685 E2-6. The file's other cases already expect it among the kept knobs. No product code.
- Changed files or areas: `autobyteus-server-ts/tests/unit/setup/test-environment-isolation.test.ts`.
- Local validation and result: handoff → IMP-28 (red on `0628e046ee`, then 8/8 with `tests/unit/test-setup`), IMP-29 (server typecheck at baseline).
- Next recipient or routing: `/code_reviewer` (proportionate test-code check, as delivery proposes); delivery continues.
- Remaining limitations or risks: none.
