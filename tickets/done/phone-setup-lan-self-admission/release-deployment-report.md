# Delivery / Release / Deployment Report — phone-setup-lan-self-admission

## Release / Publication / Deployment Scope

Finalize the verified ticket into `origin/personal`. No release, publication or deployment was requested; none is part of this delivery.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as on `origin/personal` @ `e46b225c78` (blob read in the ticket worktree; the ticket branch has no change to it)
- Deviations from the guide and why:
  - The guide names ticket branches `codex/<ticket-name>`; this ticket's branch, recorded by the bootstrap, is `task/phone-setup-lan-self-admission-20261205`. I used the recorded branch in every command of the guide's "Finalization Target" block; nothing else differed. Recorded as FU-005.
  - The guide's main-checkout path (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`) does not exist; `git worktree list` shows the user's checkout first, at `/Users/normy/autobyteus-org/autobyteus-workspace`. Already recorded in `runtime-switch-delegated-restore` FU-002 and two earlier tickets.
  - The guide's "Checks Before Tagging" (licensing, hygiene, secrets over the release range, release smoke) belong to a release. No release was made, so the smoke check and the signing/catalog checks did not run. The licensing and hygiene checks were run anyway before the final commit.
- Proposed guide fixes, and whether the user agreed: FU-005 (branch naming, with the stale checkout path); not sent by delivery, the Solution Designer sends follow-ups. The user has not been asked.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md` (this folder)
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: the ticket folder is `tickets/in-progress/phone-setup-lan-self-admission/` while the teammates wrote their documents; paths inside their documents name that folder and were true when written. It is `tickets/done/phone-setup-lan-self-admission/` from this delivery on.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `e46b225c78`
- Latest tracked remote base reference checked: `origin/personal` @ `e46b225c78` (`git fetch origin personal --tags`, 2026-12-05, at the start of delivery)
- Base advanced since bootstrap or previous refresh: `No`
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Not needed` (no integration to protect against; the delivery-owned edits came after)
- Integration method: `Already current` (`git merge-base --is-ancestor origin/personal HEAD` true; `HEAD..origin/personal` = 0 commits; `origin/personal..HEAD` = 4)
- Integration result: `Completed`
- Post-integration executable checks rerun: `No` for the refresh (nothing was integrated); one cheap confirmation ran on the finalize state, see "Repository Finalization"
- Post-integration verification result: `Passed`
- No-rerun rationale: the base had not moved, so the integrated state is the state that was reviewed and validated. Production code, tests and the design docs are unchanged since `4fd17ba4e0` (`git diff 4fd17ba4e0 HEAD -- . ':!tickets'` empty); API/E2E's whole server E2E, guards and desktop journey ran at `a66694222c`, which differs from the ticket head only in ticket documents. The guide's "delivery audits, it does not redo" applies.
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` (re-checked before the merge; see Repository Finalization)
- Blocker (if applicable): None

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report `api-e2e-execution-coverage-report.md` (API-REV-001, `Pass`, final confidence 97%, no category below 90%, target 95% met), its Acceptance-Criteria Proof table, the case files named there (opened, below), the implementation handoff's Checks Run, the production diff read line by line (`network-admission.ts` +7/−2, one method), and both reviews (CRR-001 `Pass` with no findings, CRR-002 `Not Applicable`). The integrated-state rerun is not needed (base unchanged).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (critical) | RE-1 `evidence/IMP-01-unit-cases-fail-on-base.log`; RE-2 `evidence/IMP-02-unit-node-access.log`; `network-admission.test.ts` NAS-62 in the diff | On the base `matches()`: "2 failed" (NAS-62 and its fail-closed extension), `expected false to be true`. With the fix: "Test Files 8 passed (8)", "Tests 46 passed (46)". NAS-62 asserts client = local = `192.168.2.10` admitted in IPv4, IPv4-mapped IPv6, and mixed forms, with the local network not allowed | Proven |
| AC-002 (critical) | RE-3 `evidence/IMP-05-runtime-self-connection.log` | Built node (not the installed app), throwaway data dir, no `allowed-local-networks.json`: `HTTP/1.1 200 OK` with `nodeId` at `127.0.0.1`, `192.168.2.92` (Wi-Fi) and `100.65.37.54` (Tailscale) | Proven |
| AC-003 (critical) | J-1 `evidence/J-1/J-1-result.json`, `J-1-phone-setup-local-network.png`, `J-1-isolated-desktop-phone-setup.md` | Isolated desktop built from the worktree, fresh data root, no `allowed-local-networks.json` before or after: `"statusText": "This computer is on a Wi-Fi or LAN network."`, `"buttonText": "Allow and show QR code"`, `"buttonDisabled": false`. The screenshot shows the green status line, the "Allow phones on this network?" box and the enabled blue button. The real Chromium renderer made the self-connection (ASM-001 closed) | Proven |
| AC-004 (critical) | RE-2; NAS-62 negative assertion in the diff | `from("192.168.2.40", "192.168.2.10")` (client ≠ local, same subnet, not allowed) → `false`; NAS-06/07/11 pass. In the code the new clause needs `client.normalized === local`, so another device cannot match it. Live second device: not available (see residual risks) | Proven (unit and code reading) |
| AC-005 (critical) | RE-2 | The whole `tests/unit/node-access/` folder (8 files, 46 tests) passes, NAS-05 included; whole server E2E (E2E-1): "Tests 637 passed" in the first run, the only 3 failing files named a missing build prerequisite and passed on the cause-found rerun ("Test Files 3 passed (3)"; none touches node-access) | Proven |
| AC-006 | `git diff e46b225c78 HEAD -- autobyteus-server-ts/docs docs` read by delivery | NA-3 names the rule and the spoofing argument; NAS-62 row covers the first Wi-Fi setup and the refused neighbor | Proven |

- More evidence requested (from whom, what, result): `None`
- User check needed: `No`. Nothing needed the user's accounts or devices; the user did not ask to check.
- User check reference, when needed: N/A
- Re-verification after later re-integration: `Not needed` (the target did not advance; see Repository Finalization)
- Accepted unverified risk with `DEC-*` ID: `None`; the Solution Designer's evidence decisions: none requested. Residual risks API/E2E and the reviewers carried (not decisions, not blockers): RSK-001 (the self-connection source address was measured on macOS only; elsewhere the rule would not match and behavior stays as today, no new exposure) and BEH-003's live second-device check (unit-proven; code path untouched by this change).

## Release Decision

- Decision: `No release`
- Decided by: the release guide's default ("No release. Finalize only. This is the default when the user does not ask for one"); the request, from `/project_task_manager`, asked to fix, validate and report, not to release. A release is available when the user asks: the fix is in `autobyteus-server-ts`, so the desktop app's embedded node and the Docker server image get it only with the next `v*` tag.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/design/node_access_model.md` (NA-3, NAS-62) and `docs/design-cases.md` (Case 40) by implementation and verified; `autobyteus-web/docs/remote_access.md` (one sentence) by delivery
- No-impact rationale (if applicable): N/A. `DESIGN.md`, `TESTING.md` and `RELEASE.md` need no edit for this behavior (reasons in the report).

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes` (`git mv`, before the final ticket commit)
- Archived ticket path: `tickets/done/phone-setup-lan-self-admission/`

## Version / Tag / Release Commit

None. No version bump, no tag, no release commit.

## Repository Finalization

- Bootstrap context source: `handoff.md` of the ticket (worktree, branch `task/phone-setup-lan-self-admission-20261205`, base and finalization target `origin/personal`) and `RELEASE.md` "Finalization Target"
- Ticket branch: `task/phone-setup-lan-self-admission-20261205`
- Ticket branch commit result: @@TICKET_COMMIT@@
- Ticket branch push result: `Not pushed`, as `RELEASE.md` prescribes (only `personal` is pushed; the Secret Gate ran on the range before the merge)
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: @@TARGET_ADVANCED@@
- Delivery-owned edits protected before re-integration: `Not needed` if the target did not advance (see above)
- Re-integration before final merge result: `Not needed` if the target did not advance (see above)
- Pre-merge gates: @@GATES@@
- Target branch update result: @@MERGE_STEPS@@
- Merge into target result: @@MERGE_COMMIT@@
- Push target branch result: @@PUSH_RESULT@@
- User's checkout of the target branch (path): @@USER_CHECKOUT@@
- Repository finalization status: @@FINAL_STATUS@@
- Blocker (if applicable): None

## Release / Publication / Deployment

- Applicable: `No`
- Method: N/A
- Method reference / command: N/A
- Pipelines triggered and their results: none; the push to `personal` triggers no release workflow (only a `v*` tag does)

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| None | — | — | — | — |

- Published artifacts checked against what the release should produce: N/A
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (written for the next stable release, not used)
- Blocker (if applicable): None

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-lan-self-admission-20261205`
- Worktree cleanup result: @@CLEANUP_WORKTREE@@
- Worktree prune result: @@CLEANUP_PRUNE@@
- Local ticket branch cleanup result: @@CLEANUP_BRANCH@@
- Remote branch cleanup result: `Not required` (the ticket branch was never pushed)
- Blocker (if applicable): None

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

Not used.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `release-notes.md` (one fix, user-facing; no internal IDs)
- Archived release notes artifact used for release/publication: none (no release)
- Release notes status: `Updated` (kept for the next stable release that includes this fix; nothing under "What you need to do")

## Deployment Steps

None. This repository deploys no hosted service (`RELEASE.md` "Deployment").

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (`design-spec.md`; `allowed-local-networks.json` is read exactly as before and never written by this change; API/E2E confirmed it was absent before and after J-1)
- Delivery action required: `None`
- Result and evidence: N/A

## Verification Checks

- Whole-tree checks before the final commit: `python3 scripts/check_repository_artifact_hygiene.py` and `python3 scripts/check_licensing.py` (names and paths of committed files, including the ticket's evidence, work on every operating system the project builds on): @@HYGIENE@@
- Secret Gate (`scripts/check_secrets.sh`): @@SECRETS@@

## Rollback Criteria

- Roll back (revert the merge on `personal`) if a reviewer or user finds a device that is not this computer being admitted over a not-yet-allowed network (a refusal turned into a 200 for a different client), or a regression of an existing admission scenario (NAS-05/06/07/11/14). The change is one condition in `NetworkAdmission.matches`; reverting it restores loopback-only admission and the old Phone Setup first-setup failure. No data or setting needs undoing. Nothing is released, so no installed app has the change until the next tag.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`
- Repository finalization complete: @@FINAL_DONE@@
- Applicable release/deployment/rollout complete or not required: `Yes` (not required: no release requested)
- Applicable safe cleanup complete or not required: @@CLEANUP_DONE@@
- Unresolved blocker: `None`
- Successful terminal package eligible for return: @@ELIGIBLE@@
- Terminal package sent to the Solution Designer: @@SENT@@
- Terminal message/reference: @@TERMINAL_REF@@
