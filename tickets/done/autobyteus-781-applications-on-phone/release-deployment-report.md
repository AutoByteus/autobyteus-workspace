# Delivery / Release / Deployment Report — autobyteus-781

## Release / Publication / Deployment Scope

Applications on the phone (Project Task autobyteus-781): finalize the verified ticket into `origin/personal`, then release it as a **beta** the founder asked for (DEC-019, `release-instructions.md`): Desktop Release (macOS ×2, Linux ×2, Windows), Android APK, iOS TestFlight upload, Server Docker image and signed server packages, watched to completion; then the Windows start check of the published installer; the PM's go before the tag; no node of the founder's is updated.

- `task_size` Large, `architectural_risk` High, route `Code Review`.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root (read on the ticket branch after the base merge `daeb843e32`, so it is the `origin/personal` `39125aaa9d` copy)
- Deviations from the guide and why: None so far (updated in Final Status if one happens)
- Proposed guide fixes, and whether the user agreed: see Final Status (none proposed at the time of this commit)

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: written before the merge; this report's Final Status is the authority for the finalization and release state.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `0444abdec0` (the beta.4 release commit)
- Latest tracked remote base reference checked: `origin/personal` `39125aaa9d` (fetched 2026-12-11 23:34)
- Base advanced since bootstrap or previous refresh: `Yes` (16 commits: autobyteus-790's Windows start fix `1232d78433` with its tests and records, the autobyteus-774 delivery records, the SDK 0.2.0 version commits)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed` (`f17e77aeb4`: the Solution Designer's uncommitted `requirements-doc.md`, `solution-revision-record.md` and `release-instructions.md`, unchanged; the API/E2E branch `a909bf252c` was already in the branch)
- Integration method: `Merge` (`git merge --no-ff origin/personal`, merge commit `daeb843e32`)
- Integration result: `Completed`, no conflicts
- Rerun plan for the integrated base commits (TESTING.md "Rerun by impact", [reusing-test-results.md](../../../.claude/skills/delivery-engineer/references/reusing-test-results.md)): the sets were computed by file: the ticket's own changes against `0444abdec0` outside `tickets/` (105 files: server node-access, page access, configuration, feed, web phone components, stores, tests, iOS test) and the incoming changes (11 files outside `tickets/`: the SDK packages' `package.json` versions, the devkit's `MINIMUM_AUTOBYTEUS_VERSION`, `server-process-shutdown.ts` with its unit and E2E tests, `agent_execution.md`, `docs/custom-application-development.md`). Overlap: none. Read for meaning: the incoming server change is the shutdown module's readiness IPC (no reference from the ticket's files; `grep` of the ticket's server sources and tests for `server-process-shutdown`: none); the rest are version records.

| Group (reusing-test-results.md) | Result | Command / reason | Evidence |
| --- | --- | --- | --- |
| 1. Shared foundation (lockfile, `autobyteus-ts`, contract packages, migrations, harness, build config) | Cheap gate only | The contract packages' `package.json` versions changed: `pnpm check:contract-dist` → `PASS: the tracked dist/ of 3 contract packages matches their source` (3.4 s). No lockfile, `autobyteus-ts`, migration or harness file came in | `evidence/delivery/RR-1-check-contract-dist.log` |
| 2. Typechecks of the changed packages | Pass | `pnpm -C autobyteus-server-ts typecheck`: `production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)`; `[typecheck] PASS` (48 s; the server holds both sides' code). The web is untouched by the incoming files: not rerun | `evidence/delivery/RR-2-server-typecheck.log` |
| 3. Where the two changes meet | None meet; the incoming change's own checks ran | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/shutdown --no-watch --maxWorkers=1`: 3 files, 32 tests passed (the base's own new unit file runs on the merged tree) | `evidence/delivery/RR-3-server-shutdown-unit.log` |
| 4. Whole suites | Stand | Reused: API-01 whole server E2E (703 passed), API-03 whole phone probe (142 Pass; MSP-781 r8 8/8), IMP-03/04/05 units, integration and web suite. Nothing the base brought reaches them (no shared file) | `api-e2e-execution-coverage-report.md`; `implementation-handoff.md` Checks Run |

- Machine load was 143 at the start (other work on this Mac); only the narrow reruns above ran, one at a time, no wait loop (the founder's rule).
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes` (docs sync, notes and this report were written after `daeb843e32`)
- Handoff state current with latest tracked remote base: `Yes` at that time; refreshed again before the push (see Repository Finalization)
- Blocker (if applicable): None

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (Cases, Acceptance-Criteria Proof, scorecard: final confidence 95%, every category at or above 95%, no category below 90%), `api-e2e-test-review-report.md` (CRR-003 Pass), `code-review-report.md` (CRR-002 Pass, 10/10), the integrated-state rerun plan above, and the evidence files below.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-10 `API-10-781-ios-applications-list.png`; API-11 run file; MSP-781-1 | iOS list: Lead Radar with the green "Running" chip, Phone Probe and Proofline without it; no install or update control; MSP-781-1 JSON rows and `?screen=applications` | Proven |
| AC-002 | API-10 `API-10-781-ios-proofline-live-run.png`; MSP-781-2 in `r8/msp781-r8-cases.json`; API-12 | Proofline's page rendered in the WKWebView under "← Applications" with the query "KRAS" and "Model service returned HTTP 401." (its backend's answer over the page socket); MSP-781-2: `first.pass true`, `origin "null"`, `frameRequestsWithAuthorization []`, the two page sockets under `pp.…`, ping `pong true`, echo `echo:hello-781`, `notifications 1` | Proven (the dossier content needs Proofline's provider key: see the risks below) |
| AC-003 | `MSP-781/msp781-7-removal-facts.json`; API-01 log (`application-owner-actions-and-link-trust` 5 tests) | `stillOpen []`; the feed, the package-definitions socket and both page sockets closed within 3 ms of the removal; the page saw code 4403 `REMOTE_ACCESS_DEVICE_REVOKED`; the old pass then 403 | Proven |
| AC-004 | `API-01-server-e2e-excerpt.log` lines 28, 52, 55, 59, 161-162 | `node-access-model` 23, `request-origin-and-phone-routes` 11, `application-owner-actions-and-link-trust` 5, `phone-access-running-routes` 3 tests passed; the run's totals `Tests  703 passed (933 skipped)` | Proven |
| AC-005 | API-01 (same files), R-01 | Owner routes and the signed list still refuse the phone credential | Proven |
| AC-006 | API-10, API-11 run files; MSP-781-2 | Proofline and Phone Probe stopped by the owner before the test, then running after the tap (node facts `running: ["Lead Radar","Proofline","Phone Probe"]`); MSP-781-2 states `Opening Phone Probe…`, `Starting Phone Probe…`, `open` | Proven |
| AC-007 | `API-10-ios-run.txt`; `API-11-android-run.txt`; MSP-781-6 | iOS: link hit `/781-link/lead?q=phone` 928 ms after the Open tap, Mobile Safari UA; Android: logcat `START … act=android.intent.action.VIEW … cmp=com.android.chrome` from the app's uid, Cancel starts nothing; bundle: sheet title "Open links.example.test:57914 in your browser?", Cancel focused, no hit after Cancel, `linkSettings 0` | Proven |
| AC-008 | API-10/API-11 (Reload page), MSP-781-2 | New page load (`iframe-launch-1 → 2`), still running, no stop/reload/ensure-ready/link-settings request, same `pid` | Proven |
| AC-009 | MSP-781-4 (`r8/msp781-r8-cases.json`) | `stopped.title "Phone Key was stopped"`, `text "Stopped from your computer."`, row `running false`, `newLoad true` | Proven |
| AC-010 | MSP-781-3 and the `MSP-781-3-configure.png` screenshot; MSP-781-1 | Screenshot: "Phone Model can't run yet", the missing-model reason, Runtime / Model / Folder / Greeting / API key "Not set" with a lock, Save; JSON: after Save `state open`, `readinessAfterSave RUNNABLE`; the key application's "Finish setting it up in AutoByteus on your computer." and Try again keeping `not_set_up` until the owner's key | Proven |
| AC-011 | MSP-781-3; API-01 (`application-owner-actions-and-link-trust`); R-02 | The phone's saved model `gemini-3.8-flash-low` and greeting read back by the owner; the secret write refused 403 `APPLICATION_SECRET_OWNER_ONLY` with nothing saved; keys show state only | Proven (exercised on the probe's model application: Proofline declares no agent slots) |

- More evidence requested (from whom, what, result): `None`
- User check needed: `No`. The founder's own phone and nodes are not needed to prove the change: API/E2E ran the real phone apps against an isolated real node.
- User check reference, when needed: N/A
- Re-verification after later re-integration: `Not needed` so far (updated in Repository Finalization if the base moves again)
- Residual risks (not `DEC-*` rows; stated in the execution report and accepted at its Pass): Proofline's real dossier and source links need a provider key and were not run; no Tailscale origin; simulators and an emulator, not real phones; the Android steps are not a repository test; MSP-781-7 / FU-781-06.

## Release Decision

- Decision: `Beta`
- Decided by: the founder, 2026-12-11 ("for this ticket, make sure we do releases … proper releases"), recorded as DEC-019 and in `release-instructions.md` (SR-015, SR-016): a beta `1.5.16-beta.N` (the next unused number read from git tags at tag time), a stable only if the founder asks at verification (he did not), watched to completion; the PM's go before the tag; the Windows check after it; no node update.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/features/remote_access.md`, `autobyteus-server-ts/docs/modules/application_backend_api_gateway.md`, `autobyteus-web/docs/applications.md`, `autobyteus-web/docs/remote_access.md`
- No-impact rationale (if applicable): N/A

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes` (in the final commit of the ticket branch)
- Archived ticket path: `tickets/done/autobyteus-781-applications-on-phone/`

## Version / Tag / Release Commit

Pending: filled in the record commit after the release (the release script writes the version bump and the `chore(release)` commit; the tag is the next unused `v1.5.16-beta.N`).

## Repository Finalization

Pending: filled in after the merge and push. Checks already run on the ticket branch before its commit:

- File names on every operating system (RELEASE.md, Checks Before Tagging): `python3 scripts/check_repository_artifact_hygiene.py` first failed on three of the ticket's own evidence files with a `:` in the name (`evidence/implementation/audit:localization-literals.log`, `guard:localization-boundary.log`, `guard:web-boundary.log`: a GitHub-hosted Windows checkout cannot create them). Renamed with `git mv` to `audit-localization-literals.log`, `guard-localization-boundary.log` and `guard-web-boundary.log`, and the one place that cites them (`implementation-handoff.md`, IMP-07) was changed to match; the check then exited 0 (116674 tracked files, longest path 200 characters, in another ticket's evidence).
- `python3 scripts/check_licensing.py`: `Licensing is consistent.` (9552 files).
- `scripts/check_secrets.sh origin/personal..HEAD`: `PASS (no secrets found)` (8 commits).

## Release / Publication / Deployment

Pending: filled in as the workflows finish.

## Post-Finalization Cleanup

Pending.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `tickets/in-progress/autobyteus-781-applications-on-phone/release-notes.md` (archived as `tickets/done/autobyteus-781-applications-on-phone/release-notes.md`)
- Archived release notes artifact used for release/publication: for a beta the generated notes are used (RELEASE.md, "Beta notes with a user action"); this ticket's `## What you need to do` section is put above them after all four workflows succeed. It says the phone shows applications once the node is updated and that the phone apps need no update (release-instructions point 5), and it does not describe autobyteus-782 (point 4).
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: none; the ticket stores no new record (design spec, "No stored record changes").
- Delivery action required: `None`
- Result and evidence: the page pass is derived per process; the running feed's `nodeInstanceId` is made at start; no migration and no `released-migration-order.json` change from the ticket.

## Rollback Criteria

Per RELEASE.md Rollback: revert the merge on `personal` and cut a new release; desktop updates never downgrade; `:beta` moves forward only. This ticket adds no data conversion. The phone's screens are served by the node itself, so a node on an older version simply serves its older phone screens, without the Applications button. Prior betas already carry the base's one-way `sandboxes-to-computers` conversion (notes of those betas).
