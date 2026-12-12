# Delivery / Release / Deployment Report — autobyteus-781 iOS release fix (DR-002)

## Release / Publication / Deployment Scope

Finalize the verified iOS smoke fix (SR-017) into `origin/personal` as part of ticket autobyteus-781. **No tag, no release, no deployment**: the PM decided (2026-12-12) that a second beta is a new release needing the founder's word; DEC-019 covered `v1.5.16-beta.5` only. No node or app of the founder's is updated.

- `task_size` Small, `architectural_risk` Low, route `Direct Low-Risk`.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, the `origin/personal` `89fd40aa70` copy (merged into the ticket branch at `5e4b69376c`)
- Deviations from the guide and why: None (finalization flow followed; the tagging and rollout parts do not apply because nothing is tagged)
- Proposed guide fixes, and whether the user agreed: see Proposed Guide Fixes (proposed only; the founder's file was not changed)

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002` (continues ticket autobyteus-781's `DR-001`)
- Notes: written before the merge; this report's Repository Finalization and Final Status are the authority for the merge and push state.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `7a2d6fab58` (`v1.5.16-beta.5`)
- Latest tracked remote base checked: `origin/personal` `89fd40aa70`, after fetch
- Base advanced since the reviewed and validated state: `Yes` — 48 commits: autobyteus-770 T-1 (Computer Engine instead of Docker Desktop: server `computers`, `extensions`, an app-data migration, the settings/extensions screen and localization, tests and records) and ticket 781's own beta.5 records commit `89fd40aa70`
- Checkpoint commit: not needed (the branch was committed at `f15db82cf5`, worktree clean)
- Integration method: `git merge --no-ff origin/personal` into `codex/autobyteus-781-ios-smoke-fix`
- Integration result: `5e4b69376c`, no conflicts. The fix's own files (`autobyteus-ios/scripts/ios-simulator-smoke.sh`, `autobyteus-ios/README.md`, its ticket folder) overlap nothing the base changed.
- Rerun plan after the merge (what the two sides meet at; everything else stands):

| Group | Command | Result |
| --- | --- | --- |
| The script parses under the macOS bash | `/bin/bash -n autobyteus-ios/scripts/ios-simulator-smoke.sh` | exit 0 |
| The class derivation on the merged tree | the script's `sed` over `autobyteus-ios/AutoByteusMobileUITests/*.swift` | `ApplicationsRealNodeUITests`, `NativeMediaRealNodeUITests`, `NativeVideoRealNodeUITests` |
| The release contract check the job runs | `python3 autobyteus-ios/scripts/ios-release-contract-check.py` | `iOS release contract checks passed.`, exit 0 |
| No class name in the script | `grep -c -E '[A-Za-z0-9_]+RealNodeUITests' autobyteus-ios/scripts/ios-simulator-smoke.sh` | 0 |

  Log: `evidence/delivery/RR-1-ios-static-checks.log`. Not rerun, and why: API/E2E's simulator runs API-S0..API-S2 stand (the base touched no iOS file, no test file and no workflow); the iOS job's demo web build step builds `autobyteus-web`, which the base changed on 770's side only, so the two sides do not meet there; it runs with the next tag's iOS job.
- Post-integration verification result: `Pass`

## Verification

Verified from the evidence (`handoff-summary.md` › Verification): `Sufficient`. No user check (release tooling only; nothing the user can look at).

| AC | Critical | Proof opened | Judgement |
| --- | --- | --- | --- |
| AC-S1 (smoke exits 0 on the fix, no skipped test, no `ApplicationsRealNodeUITests` case) | Yes | `API-S1-fix-release-steps-and-smoke.txt`: 9 passed, `Smoke UI tests: executed and passed without skips`, 0 skipped lines | Proven (the failing tag's twin: `API-S0-tag-smoke-reproduced.txt`) |
| AC-S2 (a new `…RealNodeUITests` class is left out with no script edit; no class name in the script) | Yes | `API-S2-throwaway-real-node-class-left-out.txt` (class compiled into the target and left out, exit 0), RR-1 (0 class names in the script) | Proven |
| AC-S3 (DemoIPad and NativeMediaPlayer still excluded; exit-2 and exit-3 checks unchanged) | Yes | `API-S1` (five `-skip-testing` arguments), the diff of the script (the two checks untouched) | Proven |
| AC-S4 (header comment and README state the convention) | No | the diff of the script header and `autobyteus-ios/README.md` | Proven |

- API/E2E final confidence 96%, every category 95% or more, target met.
- Residual risks (not `DEC-*` rows): the runner's own run (Xcode 27.2, then the TestFlight upload) happens on the next tag; the demo web build step is not rerun on the integrated state.

## Release Decision

- Decision: `None` (finalize only; a release is available)
- Decided by: the PM, 2026-12-12: "NO tag now. A second beta is a new release and needs the founder's word; DEC-019 covered beta.5 only." The PM asks the founder.
- When the founder says yes, the next beta carries this fix, autobyteus-770 T-1 and its new app-data migration (`remove-docker-desktop-computers`, one-way), and whatever else is merged by then: the migration-order gate, "no way back" notes and an upgrade test are that release's own steps (the PM tells delivery then).

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `docs/ios_mobile_access.md`, `autobyteus-web/docs/applications.md` (`autobyteus-ios/README.md` and the script header were updated by implementation)
- No-impact rationale (if applicable): N/A

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes` (in the final commit of the ticket branch)
- Archived ticket path: `tickets/done/autobyteus-781-ios-smoke-fix/`

## Version / Tag / Release Commit

- Not applicable: no version bump, no tag and no release commit. `v1.5.16-beta.5` is unchanged (tag object `f22d817f17`, commit `7a2d6fab58`).

## Repository Finalization

- Ticket branch `codex/autobyteus-781-ios-smoke-fix`: last commit `c07d987132` (docs sync, handoff summary, delivery report, archive move to `tickets/done/`), pushed to `refs/heads/codex/autobyteus-781-ios-smoke-fix` (new remote branch).
- Finalization target: `personal` (RELEASE.md). Finalize worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/finalize-autobyteus-781`, branch `finalize/autobyteus-781-ios-smoke-fix` created off `origin/personal` `5e0b99b8a3` (one more autobyteus-770 records commit since the integration refresh: ticket files only, no source, so no rerun); `git merge --no-ff` of the ticket tip gave `41cfee8c5f`; pushed `5e0b99b8a3..41cfee8c5f` to `personal` (re-fetched just before: unchanged).
- Checks before the push (on the merge): Secret Gate `scripts/check_secrets.sh origin/personal..HEAD` PASS (8 commits); `python3 scripts/check_repository_artifact_hygiene.py` exit 0; `python3 scripts/check_licensing.py` `Licensing is consistent.` (9571 files). The merge's own diff against `origin/personal` outside `tickets/`: `autobyteus-ios/scripts/ios-simulator-smoke.sh`, `autobyteus-ios/README.md`, `autobyteus-web/docs/applications.md`, `docs/ios_mobile_access.md`.
- Records commit after the merge (this report's Final Status): see below.

## Release / Publication / Deployment

Not required (no tag, by the PM's decision). Windows start check, Docker, desktop, Android: nothing changes. No node or app of the founder's was touched.

## Post-Finalization Cleanup

- Finalize worktree `finalize-autobyteus-781` and its branches (`finalize/autobyteus-781-ios-smoke-fix`, `finalize/autobyteus-781-applications-on-phone`): removed after the records commit is pushed.
- Ticket worktrees `autobyteus-781-ios-smoke-fix` (branch `codex/autobyteus-781-ios-smoke-fix`) and `autobyteus-781-applications-on-phone` (branch `codex/autobyteus-781-applications-on-phone`): removed with their local branches after the merge (both merged into `personal`). Their remote branches stay as the record.
- API/E2E's worktrees (`autobyteus-781-api-e2e`, branch `codex/autobyteus-781-api-e2e`; `autobyteus-781-ios-smoke`, branch `codex/autobyteus-781-ios-smoke-fix-api-e2e`) are theirs: their commits are in the merged branches; left in place.
- Scratch `/tmp/del781` removed.

## Release Notes Summary

- Release notes artifact: none. The change is release tooling; it changes nothing a user sees. The TestFlight build of the Applications feature is described by the next beta's notes (the phone apps need no update for the node's side; the iOS build is simply the first one carrying the feature).
- Release notes status: `Not required`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: none
- Delivery action required: `None`
- Result and evidence: no data, no migration, no environment variable.

## Rollback Criteria

Revert the merge on `personal`: the script returns to the literal list (and the smoke fails again on `ApplicationsRealNodeUITests` at the next tag). Nothing is deployed from this change.

## Proposed Guide Fixes

The project rule files are the founder's; nothing was changed. Same proposals as the beta.5 report of ticket 781 (`tickets/done/autobyteus-781-applications-on-phone/release-deployment-report.md` › Proposed Guide Fixes), item 2 in particular:

- **`TESTING.md` (iOS part):** a UI test class that skips without its gate must be run once through `autobyteus-ios/scripts/ios-simulator-smoke.sh`, the script the release workflow runs, before review: its own `-only-testing` command does not show that the smoke exits 2 on a skipped test. With this fix the smoke leaves out every class ending in `RealNodeUITests`, so the sentence can state that rule and that a gated class not named that way fails the smoke.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`
- Repository finalization complete: `Yes` (merge `41cfee8c5f` on `origin/personal`; the records commit follows and is pushed to `personal`)
- Applicable release/deployment/rollout complete or not required: `Not required` (no tag, by the PM's decision; the next beta needs the founder's word)
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes` (one terminal message for ticket 781, with this round and `DR-001`; the PM told delivery not to hold it for a tag)
- Terminal package sent to the Solution Designer: sent after this commit (the message names the commit)
- Terminal message/reference: `delivery-revision-record.md` of ticket 781 (`tickets/done/autobyteus-781-applications-on-phone/`), DR-002
- User's own checkout: fast-forwarded to the records commit after its push (the hash is in the message to the Solution Designer and the PM); never stashed, reset or committed there.
