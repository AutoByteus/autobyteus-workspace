# Implementation Handoff — autobyteus-707

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Small / Low, direct route (no architecture review, no code review); `get_handoff_rules` → `/api_e2e_engineer`.
- Requirements doc: `…/autobyteus-707-gated-suites-database/requirements-doc.md` (SR-001…SR-003).
- Investigation notes: `…/investigation-notes.md`.
- Solution revision record: `…/solution-revision-record.md`.
- Design spec: `…/design-spec.md`.
- Supplemental task artifacts: 219's evidence for FU-219-02 (`autobyteus-219-agent-process-environment/…/evidence/implementation/base-gated-mcp.log`, `gated-chunk-ac.log`).
- Design review report: `N/A — not applicable`. Architecture review revision record: `N/A — not applicable`.
- Triggering rework report: N/A.

## Current Implementation Summary

- Branch `codex/autobyteus-707-gated-suites-database`, commit `2bfc876973`, base `f63dbee98d`.
- Implementation cycle: `Initial`.
- Implementation revision record: `…/implementation-revision-record.md`. Current implementation revision ID: `IR-001`.
- Related solution revision IDs: SR-001, SR-002, SR-003. Architecture review, code review, API/E2E, delivery: N/A.
- Triggering finding IDs: N/A.

## Routing Classification (Mandatory)

- Task size: `Small`. Architecture risk: `Low`.
- Design classification: `design-spec.md` line 12.
- Classification: `Confirmed`. One behavior-preserving extraction in `app-config.ts` (same path for every `APP_ENV`, unit-tested), and test code only. No contract, persistence, security or startup change.
- Selected route: `Direct API/E2E`.
- Lightweight implementation self-review completed: `Yes`.
  - Checked the diff for unused imports.
  - Gave a comment to the folder-creating `getDbDir()` call.
  - Corrected my own wrong first reading of `DATABASE_URL` in two suites (below).
- New design impact or escalation trigger: `None`. No product defect found (REQ-005).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| REQ-001 | One naming rule for a server's database, used by AppConfig and the tests | `src/config/server-database-location.ts` `serverDatabasePath(dataDir, appEnv)`; `AppConfig.getSqlitePath` calls it. 21 test files use it instead of `path.join(…, "db", "<env>.db")`: the context-file fixture, `prisma-test-config`, 13 app-data-migrations e2e, message-sender ×2, org-container-package, project-mutation-node-locality, codex-native-multi-agent-disabled, server-settings-graphql | Same paths as before for `development`, `test`, `production` and anything else (unit test, 5 cases). `data-folder-state-locations.e2e` keeps its literal names on purpose: it is 623's independent check of the rule. |
| REQ-002 | The two context-file suites use REQ-001 and pass under their gate | `tests/e2e/helpers/context-file-process-fixture.ts`: `CONTEXT_FILE_FIXTURE_APP_ENV = "test"`, written to the fixture's `.env`, and `contextFileFixtureDatabasePath(dataDir)`; both suites read that | `startup-recovery`: base 4/4 fail ("no such table"), branch 4/4 pass. `storage-runtime`: the 623 part is fixed; two older cases still fail and also fail before 623 (FU-707-01). |
| REQ-003 | Audit classes (a)–(f); run each under its gate; fix test-side | The audit below; fixes in 4 vault suites and `token-meter-tps-live` | Run: IMP-03…IMP-09. Not run: the list below. |
| REQ-003 (FU-219-02) | MCP suites: caused by 623 → fix | `mcp-http-auth-agent-tool-call`, `mcp-runtime-tool-matrix`; the same gap in `agy-skill-definition-changes-transport` and `github-credential-proxy-runtime-shells` | Caused by 623: pass on pre-623 `b624aea78f` (3 tests), fail on 707's base. Fixed: the same 3 pass. |
| REQ-004 | Are other 623 regressions hiding behind gates? | — | See "Answer to REQ-004". |
| REQ-005 | A product defect stops the work | — | None found. Every failure was test-side, older than 623, or an expired credential. |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`.

### The audit (classes from the requirements doc)

| Class | What was checked | Finding | Action |
| --- | --- | --- | --- |
| (a) the database file name by `APP_ENV` | Every test that names `<env>.db`; the web probes `electron-launch-profile`, `isolated-app-lifecycle`, `blocked-team-root-reason`, `token-statistics-ui` | `context-file-startup-recovery` read `production.db` while its server opened `test.db` (proven red). `team-run-v1-production-upgrade:1629` and `blocked-team-root-reason-probe` agree: kept `production.db`, `APP_ENV=production`. The four probes already carry 623's rule. | Fixed (REQ-002); others correct. |
| (b) `DATABASE_URL` as a server input | 34 mentions under `tests/e2e`, `autobyteus-web`, `test-support` | `DATABASE_URL` in `project-mutation-node-locality` and `codex-native-multi-agent-disabled` is Prisma's input for their own `migrate deploy`, not the server's. I first removed it as dead, which broke node-locality (`P1012 Environment variable not found: DATABASE_URL`), then restored it with a comment. `token-usage-ledger-provider-semantics` writes dead `.env` lines. The rest are in-process Prisma inputs set by `prisma-env`, or 623's own checks that the value is ignored. | Restored and commented; FU-707-03 for the dead lines. |
| (c) `AUTOBYTEUS_MEMORY_DIR` / `AUTOBYTEUS_LOG_DIR` | `memory-sync-api` and the probes | `memory-sync-api` sets and restores them for its in-process `AppConfig`. The probes assert that they do *not* reach the server. | Correct. |
| (d) `databaseUrlOverride`, a database outside the runtime root | `startBuiltTestServer` users; every suite that opens the vault with `getOperationalDatabaseLocation()` | No `databaseUrlOverride` is left (typecheck: 0 mentions). Four gated suites open the vault at their data folder's own, never-migrated database (FU-219-02 and two hidden by the GitHub gate). `token-meter-tps-live`'s instructions name `<server>/db/test.db`. | 4 suites fixed with `useMigratedTestDatabase` (623's helper, as in the ungated `github-private-repository-graphql`); the instruction now names `<runtimeRoot>/db/test.db`. |
| (e) the e2e strip of `AUTOBYTEUS_*` | Every `process.env.AUTOBYTEUS_* / ENABLE_* / APP_ENV / DB_TYPE / DATABASE_URL` read in `tests/{e2e,real-release,release,architecture,agent-work-journal}` (`evidence/implementation/class-e-reads.txt`) | Every gate is in `TEST_KNOBS`: `AUTOBYTEUS_LIVE_E2E_PREFLIGHT_ONLY`, `AUTOBYTEUS_VOICE_INPUT_REAL_E2E`, `AUTOBYTEUS_TEST_*`. The package-roots reads (×4) read values the test's own in-process setting updates write. The rest are save/restore. | Correct. |
| (f) the isolated launcher's baseline environment | Every probe that launches an isolated app or the e2e Electron app | None sets a value meant for the app in its own environment. `isolated-app-lifecycle` sets caller values on purpose and asserts they don't arrive. Server-starting probes use `extraEnv`. | Correct. |

### Answer to REQ-004

Yes. Three 623 regressions were hiding behind gates, all test-side, all fixed here:

1. **`context-file-startup-recovery`** (`RUN_CONTEXT_FILE_PROCESS_E2E`): it read the wrong database file (class a). `context-file-storage-runtime` had the same shape.
2. **The vault suites:** the two MCP suites (`RUN_AGY_FAILURE_E2E`, FU-219-02), plus `agy-skill-definition-changes-transport` API-05c and `github-credential-proxy-runtime-shells` (behind `RUN_GITHUB_PROXY_E2E`). Since 623, the vault opens the server's own database; these suites never gave it a migrated one. Proven for the MCP suites (pre-623 pass → 623 fail → fixed pass). For the GitHub suites, the fix gets past the vault, and GitHub then rejects the expired test token (FU-707-02).
3. **`token-meter-tps-live`'s run instructions** (`RUN_TOKEN_TPS_LIVE_E2E`): they named the wrong database for the key import.

Not 623's:
- `context-file-storage-runtime` cases (1) and (2) (FU-707-01, older);
- episodic-catalog EC-05/06 (Task autobyteus-703, older; not touched here).

The rest of 219's 95 scripted gated files, and the 8 other gated suites run here (IMP-07, IMP-08), pass.

## Key Files Or Areas

- `autobyteus-server-ts/src/config/server-database-location.ts` (new) and `src/config/app-config.ts`.
- `tests/unit/config/server-database-location.test.ts` (new).
- `tests/e2e/helpers/context-file-process-fixture.ts`, `tests/e2e/runtime/context-file-{startup-recovery,storage-runtime}.e2e.test.ts`.
- `tests/e2e/runtime/mcp-http-auth-agent-tool-call.e2e.test.ts`, `mcp-runtime-tool-matrix.e2e.test.ts`, `agy-skill-definition-changes-transport.e2e.test.ts`, `tests/e2e/credential-proxy/github-credential-proxy-runtime-shells.e2e.test.ts`. Each one initializes its config, binds a migrated copy at the config's own database before starting the in-process server, and binds Prisma back in `afterAll`.
- `tests/e2e/runtime/token-meter-tps-live.e2e.test.ts` (doc comment).
- `tests/setup/prisma-test-config.ts` and 18 more e2e files: the mechanical rename (REQ-001).

## Important Assumptions

- `useMigratedTestDatabase` (623) is the intended way for an in-process server to get a vault-capable database of its own. The ungated suites 623 fixed use it.

## Known Risks

- The two GitHub suites' token cases are proven only up to GitHub's answer (FU-707-02).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: test-side fix plus one pure extraction. Root cause: tests encoded 623's naming rule and vault location separately from the server.
- Refactor decision: the extraction (REQ-001) as designed. Implementation matched: `Yes`. Design Impact: `N/A`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. Legacy behavior retained: `No`.
- Dead code in touched files removed: `Yes`; the rule now lives in one place.
- Dead code found elsewhere: FU-707-03.
- Shared structures tight: `Yes`. Design guidance reapplied: `Yes`. Deviations: `None`.
- Size guardrails: `Yes` (`app-config.ts` −1 line; the new file has 11 lines).

## Persisted Data Transition Check

`Not Affected`: the same database paths as before.

## Environment Or Dependency Notes

- Every run used `env -i` with PATH, a temp HOME, TMPDIR and LANG, plus the gate variables. No server touched `~/.autobyteus`.
- The GitHub run read `test.github.token` from `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`, as TESTING.md allows. No log holds a token-shaped string.
- The pre-623 comparisons ran in a temporary worktree of `b624aea78f`, removed afterwards.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | `2bfc876973` content (a later comment-only edit) | macOS, Node | all | REQ-001 | Pass | `typecheck.log` | `production errors: 0; test-file errors: 969 in 298 files (baseline 969 in 298 files)` |
| IMP-02 | `vitest run tests/unit/config` (in IMP-05's run) | same | env -i | `serverDatabasePath`, `AppConfig` | REQ-001 | Pass | `changed-e2e.log` | `server-database-location.test.ts (5 tests)`, `app-config.test.ts (45 tests)` |
| IMP-03 | `RUN_CONTEXT_FILE_PROCESS_E2E=1 vitest run tests/e2e/runtime/context-file-{startup-recovery,storage-runtime}.e2e.test.ts` on base `f63dbee98d`, on the branch and on pre-623 `b624aea78f` | base; branch; `b624aea78f` | env -i | context-file fixture | REQ-002 | Pass (startup-recovery); storage-runtime: 2 older failures | `context-file-base.log`, `context-file-green.log`, `context-file-pre623.log` | base `Tests  6 failed \| 4 passed (10)`; branch and pre-623 alike `Tests  2 failed \| 8 passed (10)` (the same two storage-runtime cases) |
| IMP-04 | `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<abs>/tests/fixtures/agy-failure-cli.mjs vitest run` the two MCP suites, before the fix and on `b624aea78f` | before the fix; `b624aea78f` | env -i | MCP suites | FU-219-02 | before the fix Fail; pre-623 Pass | `mcp-branch.log`, `mcp-pre623.log` | `Error configuring MCP server 'matrix_http': SecretVaultError: SECRET_VAULT_UNAVAILABLE`; pre-623 `Tests  3 passed \| 11 skipped (14)` |
| IMP-05 | The same gate: the four vault suites after the fix | `2bfc876973` content | env -i | vault suites | REQ-003, FU-219-02 | Pass | `vault-suites-fixed.log` | `Test Files  3 passed \| 1 skipped (4)`, `Tests  5 passed \| 25 skipped (30)` (MCP: the same 3 as pre-623; agy-skill API-05a/b) |
| IMP-06 | Plus `RUN_GROK_SCRIPTED_E2E=1 RUN_GITHUB_PROXY_E2E=1 AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault ANTIGRAVITY_CLI_COMMAND=<abs>/tests/fixtures/agy-shell-env-probe-cli.mjs`: agy-skill and credential-proxy | same | env -i, live GitHub | the GitHub token cases | REQ-003 | Fail: environment (FU-707-02) | `github-proxy-fixed.log` | `TOKEN_REJECTED: The service rejected the token.` in all 8 token cases; no `SECRET_VAULT_UNAVAILABLE` |
| IMP-07 | `RUN_AGY_FAILURE_E2E=1 …agy-failure-cli.mjs vitest run tests/unit/config` + the 18 changed or listed e2e files (message-sender ×2, org-container-package, the 12 changed app-data-migrations files except conversion-cost, team-run-v1-production-upgrade, project-mutation-node-locality, server-settings-graphql), then node-locality again after restoring its `DATABASE_URL` | same | env -i | REQ-001 rename, class (a) | REQ-001, REQ-003 | Pass | `changed-e2e.log`, `node-locality-rerun.log` | `Tests  1 failed \| 166 passed \| 3 skipped (170)`, the 1 being node-locality with the removed line; rerun `Tests  1 passed (1)` |
| IMP-08 | `RUN_RESTART_REMINDER_E2E=1 RUN_RUNNING_RUNS_E2E=1 RUN_USAGE_LIMIT_SWITCH_E2E=1 RUN_USAGE_LIMIT_PEER_E2E=1 RUN_PEER_BACKGROUND_STATUS_E2E=1 RUN_READ_FILE_E2E=1 RUN_LARGE_CONTEXT_FILE_E2E=1 vitest run` the 7 built-server suites outside 219's run | same | env -i | built servers' own databases | REQ-003 | Pass | `built-server-gated.log` | `Test Files  7 passed (7)`, `Tests  40 passed \| 7 skipped (47)` |
| IMP-09 | `RUN_DEEPSEEK_HARNESS_SCRIPTED_E2E=1 DEEPSEEK_HARNESS_COMMAND=$(command -v dsh) vitest run tests/e2e/runtime/deepseek-harness-scripted-provider.e2e.test.ts` | same | env -i, local scripted upstream | the server vault in the shared test database | REQ-003 | Pass | `dsh-scripted.log` | `Tests  6 passed (6)` |
| IMP-10 | The class (e) and (f) greps | same | — | — | REQ-003 | Done | `class-e-reads.txt`, `gated-not-run.txt` | the tables above |

| IMP-11 | FU-219-02 bisect at the SD's request: `evidence/implementation/fu-219-02-bisect/mcp-run.sh` (one fixed `env -i` command: temp HOME, no test vault, `RUN_AGY_FAILURE_E2E=1`, the AGY fixture), the two MCP suites on each commit after `pnpm install --frozen-lockfile` and `prepare:source` | `b624aea78f` (IMP-04), `9a77fba5bc`, `5a59c9a09d`, `1b7be45124` | env -i | the MCP suites' in-process vault | FU-219-02 | Decided: `1b7be45124` (623 SR-004) | `fu-219-02-bisect/mcp-{9a77,5a59c9a09d,1b7be45124}.log` | `5a59c9a09d` (its parent): `Tests  3 passed \| 11 skipped (14)`; `1b7be45124` and `9a77fba5bc`: `Tests  14 skipped (14)`, `SecretVaultError: SECRET_VAULT_UNAVAILABLE` |
| IMP-12 | At the branch head after delivery's base refresh: `pnpm install`, `pnpm -C autobyteus-server-ts build`, then the same command over the two MCP suites and the five ungated built-server MCP suites (`tests/e2e/tool-management/mcp-{secrets-in-vault,http-auth-remote-server,bulk-import,http-error-status,http-redirect-and-transport}`) | `dda6791137` | env -i | the fix; a built server's own vault with MCP secrets | FU-219-02, product question | Pass | `fu-219-02-bisect/head-mcp.log` | `Test Files  7 passed (7)`, `Tests  16 passed \| 11 skipped (27)`; no `SECRET_VAULT_UNAVAILABLE` |

- **FU-219-02 mechanism (IMP-11, code reading):**
  - Since `1b7be45124`, the vault opens `getOperationalDatabaseLocation()`, which is the data folder's `<dataDir>/db/test.db`. Before it, the location was the shared test database from `DATABASE_URL`.
  - The MCP suites' data folder is a fresh temp folder. `getSqlitePath` creates its `db` folder but no file, and Prisma stays bound to the shared database.
  - `SecretVaultBootstrap.initializeOrVerify` first `lstat`s the location (`validateVaultDatabaseIdentity`, `autobyteus-ts/src/secrets/vault/verify-established-vault.ts:33`). It fails, and the bootstrap turns that into `UNAVAILABLE` health. It does not throw.
  - So `initialize()` *does* set a service (the run logs `Secret vault: application database`), and that service refuses each call with `SECRET_VAULT_UNAVAILABLE` (`secret-management-service.ts:170-178`). `requireService()` is not the thrower.
  - 707's fix gives the location a migrated copy, with Prisma bound to it.
- **Product question (IMP-12):** a built server on its own runtime root, with test data, configures MCP servers with secrets in its own vault and calls them. A real node's vault opens its own migrated database. The gap was only in in-process test hosts.
- Reused, not rerun: 219's run of the 95 scripted gated files on base `81e5c8139f` (post-623). It found only episodic-catalog (703) and the MCP suites (fixed here).
- Base merged this round: `No`.
- Not run, and why:
  - `codex-native-multi-agent-disabled`: live, signed-in Codex (`RUN_CODEX_NATIVE_POLICY_LIVE`). The change is the rename only.
  - `token-meter-tps-live`: live DeepSeek through a built test server. The change is a doc comment only.
  - `message-sender-upgrade`: needs a released build's `dist/app.js` (`MESSAGE_SENDER_UPGRADE_BASE_APP`). Rename only. Both builds open `<root>/db/test.db`, and no `DATABASE_URL` is passed.
  - `agent-org-units-conversion-cost`: writes about 1.6 GB. Rename only, and the resolved path is the same.
  - The web probes (`electron-launch-profile`, `isolated-app-lifecycle`, `blocked-team-root-reason`, `token-statistics-ui`): they need a desktop Electron build or a kept root and a Nuxt stack. Statically they already follow 623.
  - The GitHub token cases: FU-707-02.
  - Live-provider gates (`RUN_CODEX_E2E`, `RUN_CLAUDE_E2E`, `RUN_GROK_E2E`, `RUN_LMSTUDIO_E2E`, `RUN_DEEPSEEK_E2E`, `RUN_AGY_E2E`, …): live accounts or paid inference. The audit found none of them in classes (a)–(f) beyond what is listed.
  - Docker gates (`RUN_PRISMA_ENGINE_DOCKER_E2E`, `RUN_RUNNING_RUNS_DOCKER_E2E`, `RUN_GITHUB_PRIVATE_REPOSITORY_DOCKER_E2E`): no Docker against the real daemon.

## Frontend Rendered-Result Check

`Not Applicable`: no rendered UI change.

## Downstream Coverage Hints / Suggested Scenarios

- Renew the token (FU-707-02), then run the two GitHub suites as IMP-06.
- `message-sender-upgrade` with a released build, if one is at hand.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E decides on the not-run list above. The deterministic suites are covered by IMP-03…IMP-09.
