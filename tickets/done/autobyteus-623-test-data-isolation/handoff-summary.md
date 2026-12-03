# Handoff Summary

## Summary Meta

- Ticket: `autobyteus-623-test-data-isolation` (Project Task autobyteus-623): no test, probe or isolated launch reaches the founder's live data. Urgent data safety, after incidents INC-1 to INC-4 (a test server on the founder's live database; an isolated desktop and a keychain prompt; a launcher run that recreated his Docker nodes).
- Date: `2026-12-02`
- Classification: `task_size: Large`, `architectural_risk: High`; route: reviewed (architecture review ARCH-REV-001…008, final Pass on SR-007; source reviews CRR-001…006; test-code reviews CRR-005, CRR-007, CRR-008; API/E2E API-REV-001 and API-REV-002, Pass at 95%).
- Current Status: `Verified from evidence; finalized on personal; no release` (the record is in `release-deployment-report.md`).
- Branch: `codex/autobyteus-623-test-data-isolation`, base `origin/personal` `fb5ee68322` at bootstrap and `b624aea78f` at delivery (two clean merges by delivery: `08b4e5c6c4`, 39 commits of autobyteus-685; `b09ef071e7`, 8 commits of autobyteus-698). Validated head `b3f40a1447`.
- Delivery rounds: `DR-001` (delivered). See `delivery-revision-record.md`.

## Delivery Summary

- Delivered scope (details in `design-spec.md`, `docs-sync-report.md`):
  - **A server's data folder is the one source of its database, memory and logs** (DEC-008, the founder's). `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` and `AUTOBYTEUS_DATA_DIR` are no longer inputs; the server derives `<data folder>/db/<name>.db`, `memory` and `logs`; the retired lines leave the data folder's `.env` at startup. The desktop, `pnpm dev`, the release gate, the Docker entrypoint, compose and examples, the public launcher (bash and PowerShell), the Android script and 51 web probes pass no location.
  - **Tests cannot see live data.** The server test setup strips `DATABASE_URL`, `DB_TYPE`, `APP_ENV`, `ENABLE_*` and every non-knob `AUTOBYTEUS_*` in every test folder; `startBuiltTestServer` refuses a root inside the account's AutoByteus folder.
  - **The isolated desktop is isolated.** Its Electron main gets only a baseline environment; no OS secret store (mock keychain on macOS, basic password store on Linux); `CLAUDE_CONFIG_DIR` and `XAUTHORITY` in the baseline; protected paths come from the OS account record, not `HOME`.
  - **The public Docker launcher manages only its own state directory's nodes** (state label, node files, names by state id), and the launcher tests can never reach the real Docker daemon (a fake docker, an unreachable `DOCKER_HOST`).
- Docs synced by delivery: `ARCHITECTURE.md`, `secret_management.md`, `docker/README.md`; the rest were written with the code and checked.
- Release notes: `release-notes.md`, for the next release (Docker users: the launcher recreates each node once for its label; anyone who relocated the database with `DATABASE_URL` must move it into the data folder).

## Delivery's round

- **DR-001:** checkpointed the reviewers' documents; merged `origin/personal` twice (39 + 8 commits), both clean; ran the rerun plan (TESTING.md's "Rerun by impact": cheap gates, the files both sides changed, the ticket's own tests, the incoming tests on the ticket's files): everything passed except one stale expectation in the ticket's own isolation test (autobyteus-685 had added `AUTOBYTEUS_LIVE_STRICT` to the allowlist; the ticket's test did not expect it). Local Fix to implementation (IR-006, `2874c86f79`), code reviewer's test-code check (CRR-008 Pass), delivery's rerun green. Pushed the ticket branch and opened draft PR #3 only to run the Windows launcher workflow before the merge (DEC-010): run `46870077934` succeeded. Synced the docs and finalized.

## Verification Summary

- Verified from evidence by delivery. Every acceptance criterion (AC-001 to AC-012) is directly proven; the per-criterion table with the files opened is in `release-deployment-report.md`. Nothing needs the user's check; no evidence decision (`DEC-*`) accepted an unverified risk (DEC-007's Linux container check and DEC-010's Windows run both ran).
- Final confidence 95% (API-REV-002); the base's web probes: three pre-existing failures that fail identically on `fb5ee68322` (FU-623-04, urgent, already sent by the Solution Designer) and one order dependency (FU-623-05).
- Key evidence opened by delivery: `ac001-green.log` and its red on the base; `server-image-check.log` (the released image's `production.db`, inode 629401, opens unchanged under this branch's image without `DB_TYPE`); `electron-isolation.log` and its mutation (10 leaked keys with the base launcher environment); `linux-variants.out` (no keychain item with the switch, "Chromium Safe Storage" without it); `ir-005-red-on-base-launcher.log` (`FAILED (failures=4, errors=28)`); the Windows run's log (the state-ownership steps, all PASS).
- Integrated-state checks by delivery: see the rerun plan in `release-deployment-report.md`.

## Residual Risks For The User

- **The public launcher goes live from `personal` at the merge** (no tag, no release). It works with the published images (they default `DB_TYPE` to SQLite) and recreates each existing node once for its label, keeping its name and volumes. A launcher state folder that holds no node file for a node and is not the default folder no longer sees that node: by design.
- **A data folder whose `.env` named a database elsewhere** (not a setup any launcher makes) now opens its own data folder's database; the release notes say so.
- **Not run by delivery:** the packaged desktop on Windows and Linux, the live-provider suites (gated), and the whole e2e layer after the merge (about 90 e2e files were changed mechanically; API/E2E's runs and the polluted-shell set stand, delivery reran the ones that meet the incoming change).
- **No test asserts that the launchers pass no `DB_TYPE`** (FU-623-07).
- **Left on the founder's Docker daemon by the ticket's checks:** the buildx build cache of 623's builds; cleaned by delivery as the last step (see the report).

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send: FU-623-01 (agent runtimes and tool shells inherit the live server's variables; open with the founder), FU-623-02 (resolved on personal by autobyteus-685 Round E2), FU-623-03 (the message-sender upgrade test's gate opens when its variable is unset), **FU-623-04 (urgent, already sent)**, FU-623-05 (a probe's order dependency), FU-623-06 (TESTING.md wording, API/E2E's document) and FU-623-07 (a launcher assertion).
