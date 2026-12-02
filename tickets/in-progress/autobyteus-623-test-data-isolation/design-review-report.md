# Design Review Report — autobyteus-623: no test, probe or isolated launch reaches the founder's live data

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation/tickets/in-progress/autobyteus-623-test-data-isolation/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `…/investigation-notes.md`
- Upstream Solution Revision Record: `…/solution-revision-record.md`
- Reviewed Design Spec: `…/design-spec.md` (SR-001)
- Supplemental Task Artifacts Reviewed: `handoff.md`, `follow-ups.md` (FU-623-01)
- Relevant Solution Revision IDs: SR-001…SR-004
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: 5
- Trigger: Solution Designer message 2026-12-02: SR-003, the founder's scope change (the data folder is the single source of a server's state locations), now Large / High
- Prior Review Round Reviewed: 4 (ARCH-REV-004, Fail)
- Latest Authoritative Round: 5
- Current-State Evidence Basis: worktree at `origin/personal` @ `fb5ee68322`, 0 commits behind on 2026-12-02. Every file below was read in the worktree. Nothing under `~/.autobyteus`, no keychain and no `.env` of the founder was read.

## Routing Classification Review

- Task size `Medium` (about ten files across five owners, each inside its owner). Architectural risk `High` (a production startup refusal in `AppConfig`; Electron e2e startup switches).
- Independent review required: `Yes`. Correction: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`.
- Approved requirements: UC-001…004, REQ-001…009, AC-001…009, DEC-001…005.
- Preserved Behavior Boundary: the founder's app, Docker nodes and every existing test and probe with consistent roots start and pass as before (also QR-002).
- Statements about existing code, opened at their lines:
  - **`AppConfig`** (`app-config.ts`):
    - `get()` reads `process.env` first (`:484`); `initSqlitePath` prefers `DATABASE_URL` (`:189-195`).
    - `initialize` order: `.env` → base URL → SQLite path → memory path → `configureLogger` (`:67-115`).
    - The memory default is `<dataDir>/memory`, and an inherited `AUTOBYTEUS_MEMORY_DIR` wins (`:226-232`).
    - `getLogsDir` and `getTempWorkspaceDir` honor `AUTOBYTEUS_LOG_DIR` / `AUTOBYTEUS_TEMP_WORKSPACE_DIR` and create them (`:319-350`).
  - **Startup order:** `app.ts` initializes the config before anything else (`:59-79`). `migrate deploy` uses the config's URL (`startup/migrations.ts:250`), so a guard inside `initialize()` runs before any database is opened.
  - **Docker:** the server runs as `root` (`supervisor-autobyteus-server.conf:9`), with data in `/home/autobyteus/data`. The account home is `/root`, so the guard never applies to Docker.
  - **No other writable root** is read straight from `process.env` in server or autobyteus-ts `src`. The only other path variable is `AUTOBYTEUS_LOG_FILE` (`autobyteus-ts/src/utils/logger.ts:102`), which nothing sets.
  - **vitest:** `globalSetup` (`prisma-global-setup.ts`) migrates a fixed test database (`tests/.tmp/autobyteus-server-test.db`), never an inherited URL. The `setupFiles` order is isolation → prisma-env → launch credential.
  - **Launch builder:** `buildIsolatedLaunchEnvironment` spreads `sourceEnv` (`launchEnvironment.mjs:15-31`). Its callers are `instanceLifecycle.mjs:226` and `electronE2ELaunchPreparation.mjs:132`. The Electron main reads only `AUTOBYTEUS_RESTART_INODE`, `AUTOBYTEUS_LAUNCH_READY_FD`, `VITE_DEV_SERVER_URL`, `APPIMAGE`, `SHELL` and `PATH` from its environment, so a baseline-only main keeps working.
  - **Baselines:** the isolated server baseline has `CODEX_HOME` but not `CLAUDE_CONFIG_DIR` (`serverRuntimeEnv.ts:21-66`). The e2e launcher's protected paths derive from `HOME` (`electronE2ELaunchPreparation.mjs:43-60`).
  - **Contradicted:** F-11 ("E2E files read only these inherited `AUTOBYTEUS_*` inputs …") was audited in `tests/e2e`, web probes and test-support only. The design applies the class strip to "every other folder (e2e and the rest)", and `tests/real-release` reads `AUTOBYTEUS_VOICE_INPUT_REAL_E2E` (AR-001).

| Behavior ID | Design Alignment | Trigger / Evidence | Target Path / Spine | Status | Required Action |
| --- | --- | --- | --- | --- | --- |
| BEH-001 | Pass | Fail (F-11 scope) | Fail | Needs Correction | AR-001 |
| BEH-002 | Pass | Pass | Pass | Confirmed | — |
| BEH-003 | Pass | Pass | Pass | Confirmed | — |
| BEH-004 | Pass | Pass | Pass (with the stated fallback for `use-mock-keychain`) | Confirmed | — |
| BEH-005 | Pass | Pass | Pass | Confirmed | — |
| BEH-006 | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| follow-ups.md (FU-623-01) | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present | Pass | design-spec | — |
| Root cause evidence-backed | Pass | Missing Invariant in each existing owner (F-01…F-08) | — |
| Refactor decision explicit | Pass | No refactor | — |
| Reflected in the design | Pass | One rule per owner | — |

## Data Contract Verdict

N/A: no stored or exchanged shape changes; the change reads paths and adds error texts.

## Spine Inventory Verdict

| Spine | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner, Call Order | Off-Spine Off | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-1 server startup | Primary | Pass | Pass | N/A | Pass | Pass (guard after the SQLite and memory paths, before the logger and any root `mkdir`) | Pass | Pass |
| DS-2 test file load | Primary | Pass | Pass | N/A | Pass | Fail: the strip's folder scope reaches `tests/real-release` | Pass | Fail (AR-001) |
| DS-3 built test server | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-4 isolated desktop | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict |
| --- | --- | --- | --- | --- |
| `AppConfig` + `live-data-folder-guard.ts` | Pass | Pass | Pass | Pass |
| `test-environment-isolation.ts` | Pass | Pass | Pass | Pass |
| `startBuiltTestServer` | Pass | Pass | Pass | Pass |
| `buildIsolatedLaunchEnvironment` / e2e launch profile | Pass | Pass | Pass | Pass |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner | Allowed | Forbidden | Coherent | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| server guard | Pass | Pass | Pass | Pass | Node `os`/`fs`/`path` only |
| launch script ↔ baseline list | Pass | Pass | Pass | Pass | One owner of the list; no second copy |

Principle 16: `Pass`. The account home is passed in to the guard functions. `os.userInfo()` is read at each package's owner, and tests stub it there. No production override exists (rule 11).

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `checkLiveDataFolder({ dataDir, roots, accountHome })` | Pass | Pass | Pass | Low | Pass |
| `assertOutsideAccountDataFolder(paths, { accountHome })` | Pass | Pass | Pass | Low | Pass |
| `applyE2ESecretStoreIsolation(app.commandLine, platform)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| path containment / symlink projection | Pass | Pass | N/A | Pass | Each package's existing `isWithin` and `projectCanonicalPathWithoutMutation` |

## Subsystem / Capability-Area Allocation Verdict

`Pass`: each rule sits in its existing owner.

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| "account's AutoByteus folder" rule in server, test-support and web | Pass | N/A | Pass | Pass, deviation recorded and the reason holds | A shared package would add a cross-package build dependency (DESIGN.md rule 12) for a short path rule; the same test cases are used in each package |

## Shared Structure Tightness Verdict

N/A. Vocabulary: `Pass` (design-only words; the error text says "the AutoByteus app's own data folder").

## File Responsibility Mapping Verdict / Placement Verdict

`Pass`: the Change Scope table maps each file to its owner. The new `src/config/live-data-folder-guard.ts` sits beside `AppConfig`.

## Removal / Decommission Completeness Verdict

`Pass`: the `...sourceEnv` spread is removed, with no option keeping it.

## Legacy / Backward-Compatibility Verdict

`Pass`: no opt-out of the server check, and no flag that keeps the inherited Electron main environment.

## Persisted-Data Transition Verdict

N/A (`Not Affected`).

## Change / Refactor Safety Verdict

`Pass`: guard → vitest strip → helper → launch → docs, each red on `fb5ee68322` first.

## Example Adequacy Verdict

`Pass`: refused and allowed examples (desktop, Docker, test) and the wrong shape (refusing every path under `~/.autobyteus`).

## Material Premise Validation

### MP-001 — an opt-in test outside `tests/e2e` loses its gate to the class strip

- Basis: User and Operational. `pnpm test:voice-input-real-release` (`autobyteus-server-ts/package.json:31`) runs `tests/real-release/voice-input-extension.real-release.test.ts`. That file is enabled only by `AUTOBYTEUS_VOICE_INPUT_REAL_E2E === "1"` (`:26`, `describe.skipIf(!enabled)` `:44`). Its header (`:9`) points the node at a development catalog with `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` / `_PUBLIC_KEY`, which `src/extensions/catalog/extension-catalog-source.ts:34` reads.
- Forward path: under DS-2 the strip applies to every folder other than unit, integration and migrations, so `tests/real-release` too. The gate and the catalog overrides are `AUTOBYTEUS_*` outside the kept knobs, so they are deleted before the file imports anything.
- Consequence: the real-release test (autobyteus-516 AC-002) is skipped and reports a passing run, with no error.
- Reachability: `Reachable`.
- Consequence for the review: AR-001.

## Unresolved Approved-Behavior Or Current-State Gaps

None beyond AR-001.

## Round 3 (ARCH-REV-003, 2026-12-02): SR-003

### Basis

- The founder approved the change of scope (DEC-008): the data folder becomes the single source of a server's database, memory and log locations, and this replaces DEC-001's guard. The ARCH-REV-002 rulings for REQ-001 and REQ-003…009 stand.
- Classification `Large` / `High` is confirmed: the server's configuration contract, the desktop launch, the data folder's `.env`, and the server test infrastructure all change.
- Worktree at `origin/personal` @ `fb5ee68322` (0 behind). The branch has the implementation commits so far; the guard commit `b79ce6a949` is to be dropped.

### Verified (keep)

- The production database is bound explicitly everywhere:
  - `server-runtime.ts:136`, `initializePrisma({ datasourceUrl })`, before any app-data migration runs;
  - `start-standalone-application-host.ts:152`;
  - `secret-management/provisioning/writable-vault-target.ts:35`, which takes an explicit `--database-url` target;
  - the migrate child gets `DATABASE_URL` set explicitly (`startup/migrations.ts:210-214`).
- `repository_prisma` (1.0.10) falls back to `process.env.DATABASE_URL` / `DATABASE_URL_TEST` only for an unbound (lazy-bound) client or provider detection (`getDatabaseUrl`, `dist/index.js:221-228`). The server does not use `buildContainsFilter`. With every entry binding explicitly, leaving a process `DATABASE_URL` unread and untouched is sound, and it stays `repository_prisma`'s own input in tests.
- Docker nodes set neither `DATABASE_URL`, `AUTOBYTEUS_MEMORY_DIR` nor `AUTOBYTEUS_LOG_DIR`. Their database is the derived `<dataDir>/db/production.db`, so their data is Directly Usable. The desktop template writes the derived path (`AppDataService.ts:193-204`).
- The rule-11 statement holds: no production option exists for tests. The in-process tests use one shared data folder plus a copy helper.

### AR-002 — Design Impact — Medium — the settings contract and its launcher inventory miss the development runtime and other writers

- Protects:
  - REQ-002 / AC-002 / AC-003 (every server derives its locations from its data folder);
  - REQ-010;
  - the Persisted Data decision ("Directly Usable", Principle 5: evidence must cover every supported writer);
  - the Preserved Behavior Boundary (every server with consistent roots starts as before).
- Scope: Within Approved Scope. Changes approved behavior: no beyond SR-003.
- Problem: the design lists the desktop, Docker's self-check and the standalone host as writers of the retired settings. The repository has more:
  1. **`pnpm dev`** (`package.json:9` → `scripts/development/run-dev.mjs:263` `--data-dir <workspace>/.autobyteus/development/server-data`):
     - `development-runtime.mjs:14-15,265-279,248-261` keeps the database at `<dataDir>/db/development.db` with `APP_ENV=development`. It sets `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR`, `AUTOBYTEUS_MEMORY_DIR` and `AUTOBYTEUS_TEMP_WORKSPACE_DIR` in the child environment, and writes them into the runtime `.env` on every start.
     - Its tracked template `.env.development` must contain `DATABASE_URL=file:./db/development.db` and `DB_TYPE` (`:166-174`, `DEV_ENV_TEMPLATE_SCHEMA_INVALID`).
     - Under DS-1 the derived name is `<test|production>.db`, so every development node opens a fresh `production.db`, and its existing `development.db` is no longer used. The launcher also rewrites lines the server then deletes on every start.
     - DEC-009's evidence "`AUTOBYTEUS_LOG_DIR` is set by nothing but a unit test" is not correct (this launcher sets it, and `test-runtime-bootstrap.mjs:326` names it).
  2. **The release gate `autobyteus-web/scripts/verify-packaged-server-startup.mjs:113-142`** (run by `release-desktop.yml:481,597`) "mirrors production" by passing `DATABASE_URL`, `DB_TYPE` and `AUTOBYTEUS_DATA_DIR` and writing them into `.env`. After REQ-010 it no longer mirrors the desktop's launch.
  3. **Other writers of `DB_TYPE`:**
     - `docker/entrypoint.sh:23`, `docker/docker-compose.yml:17`, `docker/.env.example:9`;
     - the public Docker launcher (`scripts/public/docker/autobyteus-docker.d/bash/container-config.sh:62`, `powershell/ContainerConfig.ps1:74`);
     - `scripts/android-run-server-termux.sh:176`;
     - `autobyteus-server-ts/.env.example`, `.env.development`, `.env.test`, `README.md:56`;
     - docs `ARCHITECTURE.md:100`, `startup_initialization_and_lazy_services.md:30`, `autobyteus-web/docs/electron_packaging.md:1226`.
- Required update:
  - Make the Data Contract section the **settings contract**: for each retired input (`DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR`) and for the published output `AUTOBYTEUS_MEMORY_DIR`, list every writer (launchers, templates, scripts) and reader, with the decision for each.
  - Decide the development database. Options include: derive `development.db` for `APP_ENV=development`; or keep `production.db` and say what happens to existing `development.db` files (developer-local data: rename once, or discard, stated).
  - Change the dev launcher, its template schema and the release gate to the new contract.
  - List the remaining writers and docs in the removal plan.
  - If `AUTOBYTEUS_TEMP_WORKSPACE_DIR` stays an input while the other state locations become derived, say why (the dev launcher sets it; the dropped guard used to cover it).
- Proportionate: the contract table and a handful of scripts; one decision about the dev database.
- Recipient: Solution Designer.

### AR-003 — Design Impact — Medium — SR-003 is added beside the old guard design; the body still describes the dropped guard

- Protects: every in-scope REQ/AC built from this spec (the implementer reads the body); the Data Contract principle (Principle 17).
- Problem: the documents still describe the guard as current:
  - design-spec.md:
    - `:22-23`: the risk rationale and escalation trigger talk about a "production startup refusal" and ASM-001;
    - `:53`: `LiveDataFolderGuard.check` on the BEH-002 path;
    - `:61`: root cause "Missing Invariant". SR-003's cause is two sources for one fact, with the inherited one winning.
    - `:74`: Data Contract "N/A", although the server's settings inputs and the stored `.env` change (AR-002);
    - `:97`: "`prisma-env.ts` then sets the test `DATABASE_URL` as today", against DS-1c;
    - `:105`, `:124`, `:130`, `:140`, `:144-146`, `:150`, `:154`, `:162`, `:175-177`: guard owner, interface, reuse deviation, examples, rejection log, sequence, tradeoff and tests.
  - requirements-doc.md:
    - SCN-002 says "Refused when a root is in the live folder" (`:105`);
    - QR-001 says "the refusal message";
    - ASM-001 still frames REQ-002 as a refusal.
- Required update: fold SR-003 into the body sections it changes and delete the guard text, so nothing contradicts DS-1/1b/1c. Align SCN-002, QR-001 and ASM-001.
- Proportionate: documentation edits.
- Recipient: Solution Designer.

## Round 4 (ARCH-REV-004, 2026-12-02): SR-004

**AR-002 is resolved.** The Data Contract section is now the settings contract. It has one row per name: `--data-dir`, the derived database, `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR`, `AUTOBYTEUS_MEMORY_DIR` (an output), `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_TEMP_WORKSPACE_DIR` and `APP_ENV`. Each row has every writer and reader, with a decision.

- The database file is named by `APP_ENV`: `development`, `test`, or otherwise `production`. So `pnpm dev` keeps its `development.db`.
- Every writer I listed in round 3 is in the contract and the change scope. REQ-012 covers the launchers.
- The Data Contract Validation walks the desktop, Docker, `pnpm dev`, the release gate, the built test server, in-process tests and the INC-2 hand run.
- `AUTOBYTEUS_TEMP_WORKSPACE_DIR` staying a setting is justified: it is where agents work, and the sandbox sets it deliberately (`sandbox-manager.ts:231`). The inherited paths are closed by REQ-001 and REQ-004.
- DEC-009's evidence is corrected. AC-010 has the explicit check "no test run creates or opens `<server>/db/*.db`".

**AR-003 is resolved in design-spec.md.** The body is rewritten without guard text. The only refusals left are the helper's (REQ-003) and the Electron profile's (REQ-007), which are intended. In the requirements, QR-001 and ASM-001 are rewritten.

**Two requirement lines are still stale (AR-003, narrowed):**

1. `requirements-doc.md:106`, **SCN-002**: its Outcome column is still "Refused when a root is in the live folder", and its Alternate column is "Consistent roots start". Under REQ-002 / AC-002 the server opens its own data folder's database; nothing is refused. This scenario is what API/E2E reads for SCN-002.
2. `requirements-doc.md:148`, **DEC-006**: "The server must still start in such containers". The server has no account-home check any more. DEC-006 now governs only the helper (REQ-003) and the Electron e2e profile (REQ-007/008), so it should name those.

Required update: rewrite the SCN-002 row to REQ-002's outcome ("The server opens `<data folder>/db/<name>.db`; inherited locations are ignored"), and reword DEC-006 to the helper and the e2e profile.

## Round 5 (ARCH-REV-005, 2026-12-02)

AR-003 is resolved:

- `requirements-doc.md:106` SCN-002 now states REQ-002's outcome. The server opens `<folder>/db/<name>.db` and writes memory and logs under the folder; ignored settings touch nothing; there is no refusal.
- `:148` DEC-006 now governs only the helper (REQ-003) and the e2e profile (REQ-007/008).
- BEH-002 is restored after the earlier mis-edit, with the `APP_ENV` naming.
- Every BEH, REQ, AC and SCN row is present once.
- The dev-launcher note is in the design's Guidance (`design-spec.md:200`).
- The target is unchanged (0 commits behind).

## Review Decision

`Pass`.

## Findings

None open. AR-001 (ARCH-REV-002), AR-002 (ARCH-REV-004) and AR-003 (ARCH-REV-005) are resolved.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary). `/solution_designer` gets the informational notice.

## Residual Risks

- `resetForTests` (79 calls) must land on `tests/.tmp/server-data`. AC-010 checks that no test run creates or opens `<server>/db/*.db`.
- The volume of mechanical test-infrastructure work: about 50 built-server callers, plus the in-process tests with their own data folder.
- `use-mock-keychain` with `appendSwitch` must be proved on this Mac; there is a stated fallback.
- FU-623-01 (agent shells inherit the live server's settings, including the published `AUTOBYTEUS_MEMORY_DIR`) is open with the founder.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Notes: Large / High confirmed. DEC-008, the data folder as the single source, is a ruling.
