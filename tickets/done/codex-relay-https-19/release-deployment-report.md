# Delivery / Release / Deployment Report: autobyteus-19 (codex-relay-https-19)

Current delivery revision: `DR-002`. DR-001 was `Blocked` (Local Fix, fixed by IR-002).

## Release / Publication / Deployment Scope

- Package `codex-relay-https-19`, Task autobyteus-19. `task_size` `Medium`, `architectural_risk` `High`, route `Reviewed`. Reviews passed: ARCH-REV-001, CRR-001, CRR-002, CRR-003, CRR-004. API/E2E passed: API-REV-001 and API-REV-002.
- Finalization target: `origin/personal`. No release, per the Task (investigation-notes.md bootstrap).

## Project Release Guide

- Release guide: `RELEASE.md` as on `origin/personal` @ `218a3f119c`, read in the ticket worktree after integration. Round 2's base changed only the SDK minimum-version note, not finalization.
- Deviations from the guide and why:
  - The ticket branch is `feature/codex-relay-https-19`, not `codex/<ticket-name>`, because it was bootstrapped that way. The guide's `finalize/<ticket-name>` flow is used with this name.
  - gitleaks is not installed on this machine. For the Secret Gate, I downloaded the official gitleaks v8.30.1 `linux_x64` tarball and its checksums file into a fresh temp folder, verified SHA-256 `551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb`, and put the binary on `PATH` for this delivery only. It is removed at cleanup.
- Proposed guide fixes: `None`

## Handoff Summary

- Handoff summary artifact: `tickets/done/codex-relay-https-19/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `tickets/done/codex-relay-https-19/delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

### Round 1 (DR-001)

- Bootstrap base: `origin/personal` @ `5dd41fbd33`. Base checked: `8e1609ec00`, 191 commits ahead.
- Checkpoint commit `3f31c4c3be`, then merge `bc23191b1a` (`--no-ff`, no textual conflict).
- Rerun plan:
  - Merged commit `bc23191b1a`. Validated before it: `7b65045185` (code `ccc09d2282`).
  - Sets: own = 95 files (20 outside `tickets/`); incoming = 2110 files; both = `autobyteus-server-ts/docs/modules/codex_integration.md`, which merged cleanly with the two sides in different sections.
  - Incoming layer changes:
    - `pnpm-lock.yaml`;
    - `autobyteus-server-ts/tests/setup/*`;
    - `test-support/live-e2e/test-runtime-bootstrap.*` (autobyteus-623: the test database is always `<runtimeRoot>/db/test.db`, `databaseUrlOverride` was removed, and `removeOwnedTestRuntime(runtimeRoot)` takes one argument);
    - `src/config/app-config.ts` (`DATABASE_URL`, `DB_TYPE` and `AUTOBYTEUS_LOG_DIR` were retired).

| Step | What reran | Command | Result | Evidence |
| --- | --- | --- | --- | --- |
| 1 Cheap gates | server typecheck | `pnpm -C autobyteus-server-ts typecheck` | **FAIL**: 2 new errors in the ticket's gated suite (`databaseUrlOverride` TS2353, `removeOwnedTestRuntime` TS2554). Production errors: 0 | `evidence/DEL-01-server-typecheck-merged.log` |
| 1 | web typecheck | `pnpm -C autobyteus-web typecheck` | Pass (85/35 = baseline) | `evidence/DEL-02-web-typecheck-merged.log` |
| 1 | contract dist | `pnpm check:contract-dist` | Pass | `evidence/DEL-03-contract-dist-merged.log` |
| 2 Both | `codex_integration.md` | merged text read | Coherent | — |
| 3 / 5 | own unit specs (3 files) | `vitest run tests/unit/credential-proxy/{provider-relays,relay-login-token-reader,relayed-launch-shapes}.test.ts` | Pass, 33 | `evidence/DEL-04-own-unit-merged.log` |
| 3 / 5 | own integration | `vitest run tests/integration/credential-proxy/provider-relay-peer.integration.test.ts` | Pass, 13 | `evidence/DEL-05-own-integration-merged.log` |
| 3 | own gated suite | — | Did not compile. Routed as a Local Fix (DR-001) | — |
| 4 | incoming `server-settings-graphql.e2e` | `vitest run tests/e2e/server-settings/server-settings-graphql.e2e.test.ts` | Pass, 12 | `evidence/DEL-06-incoming-server-settings-e2e-merged.log` |
| 4 | incoming `integrations-graphql.e2e` | `vitest run tests/e2e/credential-proxy/integrations-graphql.e2e.test.ts` | Pass, 5 | `evidence/DEL-07-incoming-integrations-graphql-e2e-merged.log` |

- Fix and reruns after DR-001:
  - IR-002 `1435d16b90`: a three-line fix to the suite. CRR-003 Pass.
  - Server typecheck: 965/296, equal to the baseline (IMP-09, `evidence/IMP-09-server-typecheck-dr001.log`).
  - API-13: 73/73 (IMP-10, `evidence/IMP-10-architecture-tests-dr001.log`).
  - Gated suite r5 on the merged state (API-REV-002): `Tests 5 passed (5)`, exit 0 (`evidence/API-08-12-live-r5.log`).
  - CRR-004 Pass.

### Round 2 (DR-002)

- Base checked: `origin/personal` @ `218a3f119c`, 28 commits ahead of `8e1609ec00`.
- Checkpoint commit `2583d90ad1` (the reviewer's CRR-003/CRR-004 records), then merge `29de9ea206` (`--no-ff`, no conflict).
- Rerun plan:
  - Merged commit `29de9ea206`. Validated before it: `176d78a384` (`1435d16b90` plus ticket documents).
  - Sets: incoming = 103 files, of which 12 are outside `tickets/`:
    - two Windows workflows;
    - `RELEASE.md` and `TESTING.md`;
    - devkit `minimum-autobyteus-version.ts` and devkit tests;
    - two `docs/` pages;
    - `scripts/desktop-package/check-release-trust.mjs` and its test.
  - None of them touches server, web, `autobyteus-ts` or contract source, the lockfile, test setup, `test-support/`, or a list both sides add to. both = none.

| Step | What reran | Command | Result | Evidence |
| --- | --- | --- | --- | --- |
| 1 Cheap gates | server typecheck | `pnpm -C autobyteus-server-ts typecheck` | Pass (production 0; tests 965/296 = baseline) | `evidence/DEL-08-server-typecheck-merged-r2.log` |
| 1 | web typecheck | `pnpm -C autobyteus-web typecheck` | Pass (production 0; 85/35 = baseline) | `evidence/DEL-09-web-typecheck-merged-r2.log` |
| 1 | contract dist | — | Not needed: no contract package changed on either side in round 2 | — |
| 2–6 | — | — | Nothing reached: no overlap, no layer change, no shared list | — |

- What stands: every other result, at its recorded commit (IMP-01..10, API-02..13, r5).
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` at `218a3f119c`. It is checked again before the push (Repository Finalization).

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on:
  - the execution report's Acceptance-Criteria Proof and Cases (API-REV-002);
  - final confidence 95.3%, no category below 90%;
  - the r5 run on the merged state;
  - the rerun plans above;
  - CRR-001 for source and documents.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-008, AC-009 | API-08: `evidence/API-08-12-live-r5/CRD-01.json` (and r4) | `SIGNED_OUT` → `SIGNED_IN`; `RELAY19-DOCKER-OK`; `"tokenHits": []`; `"accessTokenIsLogin": false`; `supports_websockets=false`; `"addedKeyOrCertificateFiles": []` | Proven |
| AC-002 | API-09: `API-08-12-live-r5/CRD-02.json` | `compactionStatuses` `["compacting","compacted"]`, `"recalledShellOutput": true` | Proven |
| AC-003 | API-10: `API-08-12-live-r5/CRD-03.json`; API-03 (expired) | "not signed in to Codex", `RELAY19-BACK`, `RELAY_LOGIN_TOKENS_OFF` | Proven |
| AC-004 | API-08/CRD-06: `API-08-12-live-r5/CRD-06.json` | `"unchanged": true, "stillSymlink": true, "relayedCallsSeen": 35` | Proven |
| AC-005 | API-02 (Codex API-key launch), API-12: `API-08-12-live-r5/CRD-05.json` | `RELAY_KEY_NOT_SET` and Claude `RELAY_LOGIN_TOKEN_NOT_SET` routing | Codex part Proven; live Claude/Gemini answers `Accepted Risk (DEC-007)`, closed by FU-002 |
| AC-006, AC-007, AC-010 | API-02, API-04 | unit and catalog parity; AC-007 non-critical | Proven |

- More evidence requested: DR-001 asked for the gated-suite rerun on the merged state. It was done in r5 (API-REV-002).
- User check needed: `No`. Every criterion is reachable by API/E2E. DEC-006 (a) used the user's Codex login with consent.
- Re-verification after later re-integration: round 2's base reached no code the evidence exercises. Both typechecks pass.

## Release Decision

- Decision: `No release`
- Decided by: the Task ("no release", investigation-notes.md) and the RELEASE.md default.

## Docs Sync Result

- Docs sync artifact: `tickets/done/codex-relay-https-19/docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated:
  - `autobyteus-server-ts/docs/modules/credential_proxy.md`: the gated suite was added to Tests.
  - The change itself already updated `credential_proxy.md`, `codex_integration.md`, `GLOSSARY.md` and the setting descriptions.

## Ticket State Transition

- Ticket moved to `tickets/done/codex-relay-https-19`: `Yes`

## Version / Tag / Release Commit

- None (no release).

## Repository Finalization

The results are in "Finalization Results" below, written by the record commit after the push.

- Bootstrap context source: `investigation-notes.md` (Bootstrap)
- Ticket branch: `feature/codex-relay-https-19`
- Finalization target: `origin` / `personal`
- Method: RELEASE.md "Finalization Target":
  1. Secret Gate on `origin/personal..feature/codex-relay-https-19`;
  2. push the ticket branch;
  3. `git checkout -b finalize/codex-relay-https-19 origin/personal`;
  4. `git merge --no-ff feature/codex-relay-https-19`;
  5. Secret Gate on the merged state;
  6. fetch and check that `origin/personal` has not moved;
  7. `git push origin HEAD:personal`.
- Before the commit: `python3 scripts/check_repository_artifact_hygiene.py` and `python3 scripts/check_licensing.py` (file names and paths on every OS).

## Release / Publication / Deployment

- Applicable: `No` (no release). Release notes are `Not required`.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`. The relayed node creates `codex-relay-home` at the first login-token launch.
- Delivery action required: `None`

## Rollback Criteria

- If relayed Codex misbehaves after the change ships: take `codex_app_server` out of `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` on the relayed node and restart it. Codex then uses the relay node's API key as before. A code rollback is a revert of the merge commit on `personal`.

## Finalization Results

- Third base check before the merge: `origin/personal` had moved to `a339d871b1`. It added 4 commits, which change only autobyteus-45's `tickets/` documents. They reach nothing this change or its evidence covers, so nothing reran.
- Secret Gate on the ticket range: `scripts/check_secrets.sh origin/personal..feature/codex-relay-https-19`: 17 commits, `PASS`, exit 0.
- Ticket branch commit and push: `74226ab21b` pushed to `origin/feature/codex-relay-https-19`.
- Hygiene and licensing before the commit:
  - `check_repository_artifact_hygiene.py` exit 0 (the longest path is 200 characters and belongs to another ticket);
  - `check_licensing.py`: "Licensing is consistent."
- Target branch update and merge: `finalize/codex-relay-https-19` from `origin/personal` @ `a339d871b1`, `git merge --no-ff feature/codex-relay-https-19` → `2f44d2c224`, no conflict.
- Secret Gate on the merged state: `scripts/check_secrets.sh`: 18 commits, `PASS`, exit 0.
- Push of the target branch: fetched again, `origin/personal` was still `a339d871b1`. `git push origin HEAD:personal`: `a339d871b1..2f44d2c224`.
- User's checkout `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-workspace`: on `personal`, with no local commits. Updated from `8aae2b78e5` to `2f44d2c224` (`git merge --ff-only --no-overwrite-ignore origin/personal`). Its uncommitted and untracked files were left untouched. The fast-forward after this record commit is in the Solution Designer receipt.
- Repository finalization status: `Completed`
- Release/publication/deployment: `Not required` (no release)
- Post-finalization cleanup, after this record commit:
  - remove the worktree `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/codex-relay-https-19` and prune;
  - delete the local branches `feature/codex-relay-https-19` and `finalize/codex-relay-https-19`;
  - remote ticket branch: `Not required`. It is kept as the pushed record.
  - The results are in the receipt.
