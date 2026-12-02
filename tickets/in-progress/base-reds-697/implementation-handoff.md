# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct route (Medium / Low): no architecture review; the next stage is `/api_e2e_engineer`.
- Requirements doc: `tickets/in-progress/base-reds-697/requirements-doc.md` (SR-001, approved).
- Investigation notes: `tickets/in-progress/base-reds-697/investigation-notes.md`.
- Solution revision record: `tickets/in-progress/base-reds-697/solution-revision-record.md` (SR-001, SR-002).
- Design spec (required on every route): `tickets/in-progress/base-reds-697/design-spec.md`.
- Supplemental task artifacts: `source-623-follow-ups.md` (the items' origin, FU-623-03…07).
- Design review report: `N/A — not applicable`.
- Architecture review revision record: `N/A — not applicable`.
- Triggering rework report, revision record, or evidence, when applicable: SR-002 (I-1 decided: option (a)).

## Current Implementation Summary

Every red was a test's, not the product's. No product source changed.

- **I-1, BTR-01 (`blocked-team-root-reason-probe.mjs`).**
  - The probe was never green: 461's round 10 ended Unclear, and it is red at `d5d4fc7c81` (461's merge), at `cb5e1c80f3` and at `9a77fba5bc`.
  - At every point the backend answered the same: the connect answers the admission's code and text, then closes with 4004, and the listing leaves the refused root out.
  - SR-002 decided option (a). The probe now asserts 461's decided behavior (CRR-039, O-10a "Reject (base's behavior)"):
    - the connect's code, its text and close 4004;
    - neither `listWorkspaceRunHistory` nor the page's run list offers the refused root;
    - the page shows no schema error.
- **I-2, ARP-11 (`agent-runtimes-settings-probe.mjs`) and I-3, MRP-01/02/04/05/06 (`model-routing-settings-probe.mjs`).**
  - A real DeepSeek Harness `dsh` on this computer's PATH (`~/.local/bin/dsh`, installed 2026-11-19) added a sixth runtime row. The probes pin every other runtime's command, but not dsh's; DeepSeek Harness came with autobyteus-387, `8136e251c2`, 2026-11-06. The MRP probe's DeepSeek key signs that row in.
  - Both probes now pin `DEEPSEEK_HARNESS_COMMAND` to a not-installed path.
  - ARP-11 read Codex's account while it still showed "Checking…" (the networked dsh update check slowed the page). Its wait now also covers the Codex account it reads next (Rule 12).
  - Neither the page nor the product changed: an isolation gap in the probes.
- **I-4 (`message-sender-upgrade.e2e.test.ts`).** The gate reads `MESSAGE_SENDER_UPGRADE_BASE_APP` first and resolves it only when it is set. `realpathSync("")` answered the cwd, which opened the gate for every whole E2E run.
  - The resolution is now a helper, `builtFileSetting` (`tests/e2e/helpers/released-build-gate.ts`), with a unit spec. The spec failed with the head's logic.
  - The released-build run is recorded as not run because of the load, with its command (IMP-I4-02).
- **I-5, LRL-001 (`large-runs-load-less-cases.mjs`).**
  - The run history's sync opens every active Team run with its coordinator (`reconcileDiscoveredActiveRuns`, `stores/runHistoryLoadActions.ts`, since `4fb78f8646`). In 623's whole run, earlier cases had left four Team runs active, and their requests were counted as LRL-001's.
  - The case now counts only its own Team's requests (by `teamRunId`/`rootRunId`) at open, for another member, and back. It keeps the other Teams' requests in `othersAtOpen`.
  - Every assertion about its own Team is unchanged.
- **I-6.** TESTING.md's Docker sentence (REQ-003), rewrapped to its neighbours' width, in its own commit `99ba1dd86f`.
- **I-7.** The launcher test asserts that no `docker run` of the bash launcher carries `DB_TYPE` or `DATABASE_URL` (`-e X`, `--env X`, `--env=X`, `-eX`), in its three `docker run` tests. The Windows smoke asserts the same after step 5a and after the 5d upgrade.

Revision references:

- Implementation cycle: `Initial`
- Implementation revision record: `tickets/in-progress/base-reds-697/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-001, SR-002
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: N/A

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section / evidence reference: `design-spec.md`, Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: test code and one TESTING.md sentence; no product fix was needed (I-1's product option was declined in SR-002).
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None` (I-1's Design Impact was answered by SR-002)

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| REQ-001 / AC-001 (I-1) | BTR-01 green, with its cause | `autobyteus-web/tests/e2e/blocked-team-root-reason-probe.mjs` | Never green; asserts O-10a's decided behavior (SR-002). IMP-I1-01, IMP-I1-02 |
| REQ-001 / AC-001 (I-2) | ARP-11 green, with its cause | `autobyteus-web/tests/e2e/agent-runtimes-settings-probe.mjs` | Isolation gap (dsh) and a wait. IMP-I2 |
| REQ-001 / AC-001 (I-3) | MRP-01/02/04/05/06 green, with their cause | `autobyteus-web/tests/e2e/model-routing-settings-probe.mjs` | Isolation gap (dsh); `rowsShown() === 5` kept. IMP-I3 |
| REQ-001 / AC-001 (I-5) | LRL-001 green in the whole run | `autobyteus-web/tests/e2e/large-runs-load-less-cases.mjs` | Own Team's requests only. IMP-I5-02…04 |
| REQ-002 / AC-002 (I-4) | Unset → skipped; set → runs | `message-sender-upgrade.e2e.test.ts`, `tests/e2e/helpers/released-build-gate.ts`, its spec | Skips when unset; the gate is spec-tested; the released run is not run here (load), with its command. IMP-I4-01, IMP-I4-02 |
| REQ-003 / AC-003 (I-6) | The sentence only | `TESTING.md` (`99ba1dd86f`) | `git show 99ba1dd86f --stat`: 1 file, the bullet only |
| REQ-004 / AC-004 (I-7) | Fails with `-e DB_TYPE=sqlite`; passes on the head | `scripts/tests/test_public_docker_launcher_shared_workspace.py`, `scripts/tests/windows/launcher-access-code-smoke.ps1` | IMP-I7-01 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-web/tests/e2e/blocked-team-root-reason-probe.mjs`: the header cites O-10a and the never-green commits. Assertions: the connect's text and close 4004; the listing and the page do not offer the root.
- `autobyteus-web/tests/e2e/agent-runtimes-settings-probe.mjs`: the `DEEPSEEK_HARNESS_COMMAND` pin; `remoteDesktopRowsRead` waits for Codex's account too.
- `autobyteus-web/tests/e2e/model-routing-settings-probe.mjs`: the `DEEPSEEK_HARNESS_COMMAND` pin.
- `autobyteus-web/tests/e2e/large-runs-load-less-cases.mjs`: LRL-001's `ownTeam`/`others` filters and `othersAtOpen`.
- `autobyteus-server-ts/tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts`: the gate, through `builtFileSetting`.
- `autobyteus-server-ts/tests/e2e/helpers/released-build-gate.ts` (new) and `autobyteus-server-ts/tests/unit/e2e-helpers/released-build-gate.test.ts` (new).
- `scripts/tests/test_public_docker_launcher_shared_workspace.py`: `DATABASE_ENV_NAMES`, `database_env_in`, `assert_no_database_env`.
- `scripts/tests/windows/launcher-access-code-smoke.ps1`: `Test-NoDatabaseEnv` and its two Checks.
- `TESTING.md` (`99ba1dd86f`).

## Important Assumptions

- BTR's kept root comes from the current server test (`team-run-v1-production-upgrade.e2e.test.ts -t "keeps the server healthy"`); the probe copies it and never changes it.
- An active Team run's open by the run-history sync is product behavior (`reconcileDiscoveredActiveRuns`, since `4fb78f8646`), not a leak. LRL-001 is about its own Team.

## Known Risks

- The Windows smoke ran here with portable `pwsh` 7.7.0 (IMP-I7-02). Its step 4 (`Get-NetIPConfiguration`) runs only on Windows, so the workflow still runs it there.
- LRL-001's whole-run condition (other Teams active at its open) depends on what earlier cases leave active. IMP-I5-03/04 force it.
- DLP-006, SIR-002 and G5-001 fail in the probe's whole run, as in 623's: these are urgent follow-ups FU-001…003, sent to the Solution Designer.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: test fixes; one documentation edit.
- Reviewed root-cause classification: each red traced to its commit and cause (Current Implementation Summary).
- Reviewed refactor decision: `No Refactor Needed`.
- Implementation matched the reviewed assessment: `Yes`.
- If challenged, routed as `Design Impact`: `Yes` (I-1, answered by SR-002).
- Evidence / notes: the IMP-I* files.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (BTR's open-and-read-the-reason part is gone with its assertion)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`. Only test files changed; none was taken over 500 lines by this change.
- Notes: none.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`.

## Environment Or Dependency Notes

- Every server, probe and test ran under `env -i` with an allowlist (PATH, a fresh HOME, TMPDIR, USER, LANG, and the Playwright paths for browser probes), never under `~/.autobyteus`.
- No Docker command against the real daemon: I-7 ran with the test's fake Docker only.
- `pwsh`: a portable 7.7.0 in `/tmp/697-pwsh`, its SHA-256 equal to the release's published digest; removed at the end.

## Checks Run

The checks ran on the tree that is this round's commit (base `9a77fba5bc`, plus `99ba1dd86f` and this round's changes). Edits after a check were to comments only: the follow-up IDs in comments, BTR's header wrap, and LRL-001's comment on the mechanism. Each probe ran under `env -i` with an allowlist; the load at each heavy run is in its log.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-I1-01 | Bisect points: each commit's own build, kept root and probe (`/tmp/697-bisect/run-point.sh`) | `d5d4fc7c81`, `cb5e1c80f3`, `9a77fba5bc` | macOS, headless Chrome | `blocked-team-root-reason-probe.mjs` (old assertions) | AC-001 (I-1 cause) | Fail at all three (never green) | `evidence/implementation/IMP-I1-01-blocked-team-root.log` | "the run list does not offer the blocked root" at each point; the connect `closeCode 4004` with `TOKEN_USAGE_EXISTING_RUN_RESTORE_MIGRATION_REQUIRED` |
| IMP-I1-02 | `node autobyteus-web/tests/e2e/blocked-team-root-reason-probe.mjs --kept <dir> --output-dir <dir>` (kept root from `team-run-v1-production-upgrade.e2e.test.ts -t "keeps the server healthy"`) | this round's commit | macOS, headless Chrome, env -i, fresh HOME | BTR-01's new assertions | AC-001 (I-1), SR-002 | Pass | `evidence/implementation/IMP-I1-02-blocked-team-root-green.log`, `evidence/implementation/IMP-I1-02-BTR-01-run-list.png` | `Blocked team root reason probe: Pass`; `listedOffersRoot: False ; workspaceRowsShown: 1 ; rowOffered: False` |
| IMP-I2 | `node tests/e2e/agent-runtimes-settings-probe.mjs --skip-server-build --output-dir=<dir>/out` (head, pinned, pinned + wait) | `99ba1dd86f` + the probe's change | macOS, headless Chrome, env -i (HOME: the user's; each node's data root is the probe's own temp folder) | `agent-runtimes-settings-probe.mjs` | AC-001 (I-2) | head: ARP-11 Fail; fixed: 11/11 Pass | `evidence/implementation/IMP-I2-arp/summary.log`, `evidence/implementation/IMP-I2-arp/head-red-ARP-11-failure.png` | `Pass ARP-11`; `Result: Pass` in the last section |
| IMP-I3 | `node tests/e2e/model-routing-settings-probe.mjs --skip-server-build --output-dir=<dir>/out` (head, pinned) | `99ba1dd86f` + the probe's change | as IMP-I2 | `model-routing-settings-probe.mjs` | AC-001 (I-3) | head: 5 Fail; fixed: 7/7 Pass | `evidence/implementation/IMP-I3-mrp/summary.log`, `evidence/implementation/IMP-I3-mrp/head-red-MRP-01-failure.png`, `evidence/implementation/IMP-I3-mrp/pinned-MRP-01b-opened-1440.png` | "MRP-01's node report: codex_app_server, claude_agent_sdk, antigravity_cli, grok_build, autobyteus" |
| IMP-I4-01 | `vitest run tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts` with the setting unset, empty, nonexistent (head gate and the fix) | `99ba1dd86f` + the fix | macOS, env -i | the upgrade E2E's gate | AC-002 | head: "Test Files 1 failed" with the variable unset; fix: skipped | `evidence/implementation/IMP-I4-01-upgrade-gate.log` | `Test Files  1 skipped (1)` for each setting |
| IMP-I4-02 | `vitest run tests/unit/e2e-helpers/released-build-gate.test.ts` (red with the head's logic, green), the upgrade E2E's gate with the helper, narrow `tsc` of the three files | this round's commit | macOS, env -i | `tests/e2e/helpers/released-build-gate.ts`, the upgrade E2E | AC-002 (spec-tested; the released run is recorded as not run, with its command) | red 1 failed, then 3 passed; file skipped ×3; tsc 0 errors | `evidence/implementation/IMP-I4-02-gate-spec.log` | `× is closed when the setting is unset…` (red); `Tests  3 passed (3)` |
| IMP-I5-02 | `node autobyteus-web/tests/e2e/delegated-launch-defaults-probe.mjs --output-dir <dir>` (the whole probe) | this round's commit | macOS, headless Chrome, env -i, fresh HOME | the whole probe, LRL-001's count | AC-001 (I-5) | 29 Pass, 3 Fail (LRL-001 Pass; DLP-006, SIR-002, G5-001 as in 623's run: FU-001…003) | `evidence/implementation/IMP-I5-lrl/IMP-I5-02-full-run.log` | `LRL-001 Pass`; `othersAtOpen: {}` (the condition did not hold, see IMP-I5-03) |
| IMP-I5-03 | `… --cases LRL-001` with a never-committed variant that leaves another Team run active (red: the head's count; green: the fix) | this round's commit + the variant | as IMP-I5-02 | LRL-001's count | AC-001 (I-5) | red Fail, green Pass | `evidence/implementation/IMP-I5-lrl/IMP-I5-03-forced-condition.log` | red: `lrlx_lead_…: 2` counted at open; green: `othersAtOpen: {"GetTeamMemberRunProjection:lrlx_lead_…": 2, …}` and openOps 1/1/1 |
| IMP-I6 | `git show 99ba1dd86f` | `99ba1dd86f` | git | `TESTING.md` | AC-003 | Pass | the commit | `1 file changed, 4 insertions(+), 4 deletions(-)`, the one bullet |
| IMP-I7-01 | `python3 -m unittest … test_public_docker_launcher_shared_workspace` (3 tests; mutation `-e DB_TYPE=sqlite` in `container-config.sh`; the whole file) | this round's commit | macOS, env -i, the test's fake Docker | the bash launcher's `docker run` | AC-004 | Pass; mutation Fail | `evidence/implementation/IMP-I7-01-launcher-database-env.log` | `AssertionError: Lists differ: [] != ['DB_TYPE=sqlite']`; `Ran 42 tests … OK (skipped=2)` |
| IMP-I7-02 | `pwsh -NoProfile -File scripts/tests/windows/launcher-access-code-smoke.ps1` (portable pwsh 7.7.0; mutation in `ContainerConfig.ps1`) | this round's commit | macOS, env -i, the smoke's PowerShell fake docker | the PowerShell launcher's `docker run` | AC-004 | Pass; mutation Fail | `evidence/implementation/IMP-I7-02-windows-smoke-pwsh.log` | `PASS  no docker run of the launcher sets DB_TYPE or DATABASE_URL …`; mutation `2 check(s) failed` |

- Base merged this round: `No`

- Not run, and why:
  - I-4's run with a released build (v1.5.15-beta.4): the 1-minute load stayed above 20 all afternoon (other tickets' runs). The gate is spec-tested instead, as the design allows; IMP-I4-02 has the reason and the command for API/E2E.
  - The server's whole `pnpm typecheck`: heavy (about 2.7 GB RSS), and the load was high. A narrow `tsc` of the three changed server test files, under the tests project's settings, gave 0 errors.
  - Step 4 of the Windows smoke (`Get-NetIPConfiguration`): Windows only.
- Load rule: the heavy runs started at a 1-minute load above 20. The whole probe started at 21.4 (18.5 a minute before); the LRL-001 variants and BTR-01 ran at 45–65, as narrow checks of what the change touches. The I-1 bisect points (before this round's summary) ran at 42–69. One heavy run at a time throughout.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: no page or component changed. The probes' rendered evidence (screenshots) is in the IMP-I1/I2/I3 folders.

## Downstream Coverage Hints / Suggested Scenarios

- Rerun the four probes on this commit: BTR (with a kept root), ARP, MRP, and the whole `delegated-launch-defaults`.
- For I-4, the released base (v1.5.15-beta.4, the last release before 677's migration): IMP-I4-02's command.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- API/E2E's own validation of AC-001…AC-005 on this commit, including I-4's released-build run, which this round did not do.
- The Windows smoke on the Windows runner (the workflow), for step 4.
