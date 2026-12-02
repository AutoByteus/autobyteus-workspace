# Requirements — autobyteus-707: gated suites read the database the server really opens (a regression of autobyteus-623)

## Document Status

- Status: `Approved`, by the Solution Designer within the Task's direction (test-side fix, an audit, no product behavior change). The user is informed in the Solution Designer's conversation.
- Solution revision: SR-001
- Package: `autobyteus-707-gated-suites-database`. Task autobyteus-707 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), requested by `/project_task_manager`, found by autobyteus-688 (FU-005).
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-707-gated-suites-database`, branch `codex/autobyteus-707-gated-suites-database`, base `origin/personal` @ `f63dbee98d`. Finalization `personal`; no release.
- Priority: never delays autobyteus-219 (PM).

## Problem

Since autobyteus-623 (SR-004, `1b7be45124`), a server's database is derived from its data folder and `APP_ENV`: `app-config.ts:201-205` gives `test.db` for `APP_ENV=test`, `development.db` for `development`, `production.db` otherwise. `DATABASE_URL`, `AUTOBYTEUS_MEMORY_DIR` and `AUTOBYTEUS_LOG_DIR` are no longer inputs. In tests outside `tests/e2e`'s allowlisted folders, inherited `AUTOBYTEUS_*` names (except the test knobs), `DATABASE_URL`, `DB_TYPE`, `APP_ENV` and `ENABLE_*` are stripped.

Gated suites that relied on the old behavior were not run in 623's validation. One is proven red: `tests/e2e/runtime/context-file-startup-recovery.e2e.test.ts` (gate `RUN_CONTEXT_FILE_PROCESS_E2E=1`) reads `<root>/db/production.db` (line 34) while its server runs with `APP_ENV=test`, and fails 4 of 4. With line 34 changed to `test.db` it passes 4 of 4 (attached `IMP-25-merge-personal-9a77fba5bc.log`, run 3).

## Requirements

| REQ | Requirement |
| --- | --- |
| REQ-001 | A test that reads or places a server's database file obtains its path from the server's own naming rule, not from a literal file name. The rule is extracted from `AppConfig.getSqlitePath` into one exported pure function (data folder + `APP_ENV` → database path); `AppConfig` and the tests both call it. That is a refactor without behavior change; nothing exists only for tests (DESIGN.md rule 11), since `AppConfig` uses it too. |
| REQ-002 | `context-file-startup-recovery` and `context-file-storage-runtime` (lines ~154, ~198) use REQ-001 and pass under their gate. |
| REQ-003 | The audit covers every gated, live or probe suite that reads or places a server's database, or that relied on a behavior 623 changed. Each is run under its gate (`env -i` allowlist, test data only, one heavy run at a time). Failures caused by 623 are fixed test-side. A suite that cannot run here is named with the reason. |
| REQ-004 | The report answers: is any other regression of 623's change hiding behind a gate? (a short list). |
| REQ-005 | A product defect found by the audit stops the work and returns to the Solution Designer (Task constraint). |

## The audit list (static, from the Solution Designer; implementation runs and extends it)

The classes of 623 change a gated suite could still assume:
- (a) the database file name by `APP_ENV`;
- (b) `DATABASE_URL` as a server input;
- (c) `AUTOBYTEUS_MEMORY_DIR` / `AUTOBYTEUS_LOG_DIR` as inputs;
- (d) `startBuiltTestServer`'s removed `databaseUrlOverride` / database outside the runtime root;
- (e) the e2e strip of inherited `AUTOBYTEUS_*` (a gate or input not in `TEST_KNOBS` silently skips or misconfigures);
- (f) the isolated launcher's baseline-only environment (extra variables only through `extraEnv`).

Candidates from a grep of `f63dbee98d`:
1. **Class (a), proven red:** `tests/e2e/runtime/context-file-startup-recovery.e2e.test.ts:34`; **same shape:** `tests/e2e/runtime/context-file-storage-runtime.e2e.test.ts` (2 `production.db`, no `APP_ENV` of its own: check what its server gets).
2. **Class (a), names `production.db`, to run:**
   - `tests/e2e/app-data-migrations/team-run-v1-production-upgrade.e2e.test.ts` (~1629);
   - `tests/e2e/startup/data-folder-state-locations.e2e.test.ts` (623's own);
   - web probes `electron-launch-profile-probe.mjs`, `isolated-app-lifecycle-probe.mjs`, `blocked-team-root-reason-probe.mjs`.
3. **Classes (b), (c), (d):** 34 files under `tests/e2e`, `autobyteus-web/tests/e2e` and `test-support` mention `DATABASE_URL`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` or `databaseUrlOverride`. Implementation classifies each (a value the test sets for in-process code is fine; a value meant to steer a spawned server is a candidate), e.g. the memory-sync e2e that set `AUTOBYTEUS_MEMORY_DIR` for a child.
4. **Class (e):** gates and inputs read as `process.env.AUTOBYTEUS_*` in e2e and real-release: `AUTOBYTEUS_AGENT_PACKAGE_ROOTS ??` (3; set-and-restore, check), `AUTOBYTEUS_VOICE_INPUT_REAL_E2E` and `AUTOBYTEUS_LIVE_E2E_PREFLIGHT_ONLY` (both kept by `TEST_KNOBS`).
5. **Class (f):** probes that pass variables to an isolated app through the caller's environment instead of `extraEnv`.
6. **Added 2026-12-02 from 219's urgent follow-ups (both red on base `81e5c8139f`):**
   - ~~FU-219-01~~ (episodic-catalog EC-05/EC-06): **removed from this audit.** It is older than 623: EC-06 also fails on `b624aea78f`, which does not contain 623's `1b7be45124` (`git merge-base --is-ancestor` says no). It belongs to Task autobyteus-703; do not report it as fixed here.
   - **FU-219-02:** `tests/e2e/runtime/mcp-http-auth-agent-tool-call.e2e.test.ts` and `mcp-runtime-tool-matrix.e2e.test.ts` (gated) fail in `beforeAll` with `SECRET_VAULT_UNAVAILABLE`. Suspect class (d)/(e): an in-process server's data folder without a migrated database or vault since 623.
   - Evidence: 219's `evidence/implementation/base-gated-episodic-collab-idle.log`, `base-gated-mcp.log`, `gated-chunk-aa.log`, `gated-chunk-ac.log`.
   - Decide per suite whether 623 caused it (if so, fix it here) or it is older (then report it as a follow-up).

## Constraints

Test code, plus REQ-001's pure extraction. DESIGN.md and TESTING.md as merged:
- one heavy run at a time, no wait loops;
- `env -i` with an allowlist;
- no Docker against the real daemon;
- test data only, never the founder's nodes or data;
- one result per round.

## Classification

Small / Low. Route: implementation directly (team rule for Small/Medium + Low), then API/E2E. No architecture review.
