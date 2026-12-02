# Investigation Notes — autobyteus-623 (test, probe and isolated-launch data safety)

## Investigation Meta

- Package: `autobyteus-623-test-data-isolation`; Task autobyteus-623 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), assigned by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) on the founder's word (2026-12-02: "any follow ups or what to do next: you delegate to the corresponding agents").
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation`, branch `codex/autobyteus-623-test-data-isolation`, base `origin/personal` @ `fb5ee68322` (fetched 2026-12-02). Finalization target: `personal`. No release.
- Authorities read: `requirements-engineering.md` (requirements phase gate). Architecture gate files: see design-spec.md.
- Safety rule followed during investigation: nothing under `~/.autobyteus`, no keychain, no `.env` of the founder was read. Every fact below comes from this repository's source, its tickets and the delivery records.

## Initial Request And Clarifications

- The Task (description + 4 comments) is the direction: (1) server E2E setup strips or refuses inherited variables that reach user data or hold secrets; (2) a guard that refuses a server whose database path, data root or memory root is under `~/.autobyteus`, with a test using synthesized paths; (3) the isolated desktop launch: no inherited shell environment in the Electron main, `--use-mock-keychain` or equivalent, `CLAUDE_CONFIG_DIR` in the server baseline, with a test; (4) name the rest of the family, fix the small ones, list the rest. TESTING.md is not edited (wording goes through autobyteus-691).

## Incidents (evidence)

| ID | Source | What happened |
| --- | --- | --- |
| INC-1 | `tickets/done/follow-ups-615-619/follow-ups.md` FU-003 | Server E2E (vitest, `tests/e2e`) inherited `AUTOBYTEUS_AGENT_PACKAGE_ROOTS` / `AUTOBYTEUS_DEFINITION_SOURCE_PATHS` and read 25 real team definitions from the founder's agents repositories. |
| INC-2 | `tickets/done/one-model-routing-switch/api-e2e-execution-coverage-report.md` API-04; 675 record FU-002 | A built `dist/app.js` started by hand with `--data-dir <temp copy>` inherited the shell's `DATABASE_URL` (the live `~/.autobyteus/server-data/db/production.db`); Prisma `migrate deploy` reached it and stopped at "database is locked". |
| INC-3 | 661 record `follow-ups.md` FU-661-10, FU-661-12 | Isolated desktop launches pass the whole shell environment to the Electron main; with a scratch HOME the main thread opened a macOS keychain dialog; the local build shares the "autobyteus Safe Storage" entry name with the installed app; `CLAUDE_CONFIG_DIR` is not in the server baseline. |

## Relevant Codebase And Technical Facts

| ID | Fact | Source |
| --- | --- | --- |
| F-01 | The server prefers `process.env.DATABASE_URL` over the database inside `--data-dir`: `initSqlitePath` uses `this.get("DATABASE_URL")` when set, and `get()` reads `process.env` first. So `--data-dir X` plus an inherited `DATABASE_URL` opens the inherited database (INC-2's mechanism). | `autobyteus-server-ts/src/config/app-config.ts:189-215, 480-485` |
| F-02 | The desktop app gives its embedded server `DATABASE_URL`, `AUTOBYTEUS_DATA_DIR` and `AUTOBYTEUS_SERVER_HOST` for its own data root; the server's agent runtimes and tool shells inherit that environment. That is why every agent shell of the live app carries the live paths. | `autobyteus-web/electron/server/serverRuntimeEnv.ts:119-151`; spreads of `process.env` in `autobyteus-integration-shell-environment.ts`, `codex-app-server-launch-config.ts`, `grok-build-launch-profile.ts`, `application-worker-supervisor.ts`, `sandbox-docker.ts`, autobyteus-ts terminal sources |
| F-03 | The vitest setup strips the environment to an allowlist only for `tests/unit`, `tests/integration`, `tests/app-data-migrations`; for every folder it deletes `*_API_KEY` and `CLAUDE_CODE_OAUTH_TOKEN` and captures `AUTOBYTEUS_TEST_VAULT`. `tests/e2e` keeps everything else. `prisma-env.ts` then sets `DATABASE_URL` to the test database for the in-process code. | `autobyteus-server-ts/tests/setup/test-environment-isolation.ts`, `prisma-env.ts`, `vitest.config.ts` |
| F-04 | 19 server E2E files spawn a built server with `...process.env` in its environment (they inherit whatever F-03 left): e.g. `remote-delegation-two-server`, `memory-sync-*`, `app-data-migrations/*-startup`, `helpers/private-network-test-network.ts`. 75 other spawns of a server (web probes and other e2e) build an explicit environment. Heuristic audit: spawn calls near `dist/app.js` / `appEntry` / `serverEntry` with `...process.env` / `env: process.env` within the call. | audit script (this session); listed in the SR-001 entry |
| F-05 | `startBuiltTestServer` already builds an allowlisted child environment and refuses a database outside `autobyteus-server-ts/db` (`TEST_DATABASE_PATH_UNSAFE`), but its `runtimeRoot` and `options.environment` are not checked against the user's data. | `test-support/live-e2e/test-runtime-bootstrap.mjs:105-131, 236-345` |
| F-06 | The isolated desktop launcher passes the whole `sourceEnv` (default `process.env`) to the Electron main (`buildIsolatedLaunchEnvironment`); the Electron args carry no keychain switch. The embedded server of an e2e profile already gets only `ISOLATED_SERVER_BASELINE_ENV_NAMES` (which has `CODEX_HOME` and `XDG_*`, not `CLAUDE_CONFIG_DIR`). | `autobyteus-web/scripts/electron-launch/launchEnvironment.mjs:15-31`; `scripts/isolated-app/instanceProcess.mjs:14-21`, `instanceLifecycle.mjs:225-234`; `electron/server/serverRuntimeEnv.ts:21-66` |
| F-07 | The e2e launch profile refuses a data root that overlaps protected production paths, but those paths come from `os.homedir()` / `HOME` (`main.ts:18-26` `getCanonicalBaseDataPath()` + `app.getPath(...)`; `electronE2ELaunchPreparation.mjs:43-60` `sourceEnv.HOME`). Under a scratch HOME (the isolation the teams now use) the real `~/.autobyteus` and the real app folders are not protected. | `autobyteus-web/electron/main.ts`, `electron/appDataPaths.ts`, `scripts/electron-e2e/electronE2ELaunchPreparation.mjs` |
| F-08 | macOS: Electron `safeStorage` uses the login keychain item "<app name> Safe Storage"; a local build has the installed app's name, so a test build reads or creates the same item (INC-3). Chromium's `--use-mock-keychain` replaces it with an in-memory key (verified in 661 phase C round 2: no keychain call in the unified log, credential file encrypted with the mock key). Linux: Chromium's equivalent is `--password-store=basic` (no libsecret / kwallet). Windows: DPAPI is per user and per data folder; an isolated user-data folder does not share the real app's key. | 661 `poc-report.md` round 2; Chromium switches |
| F-09 | No test, probe or script runs `tailscale serve`; only a unit spec builds the command text (`autobyteus-web/utils/phoneAccess/__tests__/tailscaleServeCommand.spec.ts`). The live node port 29695 appears only as fixture text in unit tests. | grep (this session) |
| F-10 | Variables an agent shell of the live app carries (seen in 661's Electron process environment, names only): `DATABASE_URL`, `AUTOBYTEUS_DATA_DIR`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_SERVER_HOST`, `AUTOBYTEUS_AGENT_PACKAGE_ROOTS`, `AUTOBYTEUS_DEFINITION_SOURCE_PATHS`, `AUTOBYTEUS_SKILLS_PATHS`, `AUTOBYTEUS_BROWSER_BRIDGE_TOKEN` / `_BASE_URL` (drives his real browser), `AUTOBYTEUS_LLM_SERVER_HOSTS`, `AUTOBYTEUS_VNC_*`, `AUTOBYTEUS_MODEL_ROUTER_*`, `AUTOBYTEUS_COMPACTION_*`, `ENABLE_*`, many `*_API_KEY`. | 661 phase C safety check (solution-revision-record of 661, 2026-12-01) |
| F-11 | E2E files read only these inherited `AUTOBYTEUS_*` inputs as their own knobs: `AUTOBYTEUS_TEST_*` (`TEST_VAULT`, `TEST_SERVER_URL`, `TEST_RUNTIME_ROOT`, `TEST_DATABASE_URL`), `AUTOBYTEUS_E2E_*` (`E2E_MODEL`, `E2E_CLOCK_START`), `AUTOBYTEUS_LIVE_E2E_*`; the other `AUTOBYTEUS_*` reads are set-and-restore by the test itself. | grep of `process.env.AUTOBYTEUS_*` in `tests/e2e`, web probes, test-support |

## Persisted Data And State Facts

- No product data shape changes. The guard reads paths only. The founder's own app keeps its data root `~/.autobyteus/server-data` with the database inside it (F-02), so a guard keyed on "data reached under `~/.autobyteus` while the server's own data directory is elsewhere" never refuses the real app.

## Assumptions, Unknowns, And Risks

- R-1: a server-side refusal changes production startup in one unsupported configuration (data directory outside `~/.autobyteus`, database or memory root inside it). No launcher in this repository produces it (desktop: both inside; Docker: neither; tests/probes: neither).
- R-2: stripping more variables in `tests/e2e` could remove a knob an e2e file relies on; F-11 lists the knobs to keep.
- R-3: the real account home must come from the account database (`os.userInfo().homedir`), not `HOME`, or a scratch HOME hides the real data (F-07).

## Same-Family Findings Outside This Ticket's Fix

- FAM-1 (F-02): every agent runtime and tool shell of the live server inherits the server's own operational variables (live database, data and memory roots, node URL, browser-bridge token). This is the root of INC-1/INC-2 and also a product bug for any user: a user's own project using `DATABASE_URL` in an agent shell gets AutoByteus's database. It touches 8+ spawn owners in the server and autobyteus-ts: a follow-up, not a small fix.

## Supplemental Artifact Inventory

None yet.

## Incident INC-4 (2026-12-02, 10:58 CET): 623's own API/E2E recreated the founder's live Docker nodes

- What: an API/E2E docker check (`/tmp/623-api/docker-check.sh`, log `/tmp/623-api/logs/docker-check.log`) ran this commit's public launcher with `upgrade --all` and the test image `api623/autobyteus-server:a28445e787` against the real Docker daemon. The launcher recreated `autobyteus-server-0/1/2` on that image, with other host ports and the test state's shared folder (`/tmp/623-api/docker/shared/shared`), and removed their previous image sha256:8c29c938. Named data volumes were reused. Step 1 (create a throwaway node) had failed, so no test node existed.
- Cause (same family as INC-2: two sources of truth): `managed_node_names` (`scripts/public/docker/autobyteus-docker.d/bash/docker-runtime.sh:67-85`, PowerShell twin alike) is the union of its state folder's nodes and every launcher-labelled container on the daemon. The test isolated the state folder (`AUTOBYTEUS_DOCKER_STATE_DIR`) but not the daemon.
- Response: API/E2E stopped all Docker use; evidence copied to `evidence/api-e2e/docker-incident/`; the PM restores the nodes with the real state. A launcher fix and the fake-docker rule are proposed to the founder (SR-005, pending).
