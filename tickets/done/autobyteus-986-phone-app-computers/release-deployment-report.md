# Delivery / Release / Deployment Report: autobyteus-986

## Release / Publication / Deployment Scope

Merge into `origin/personal`, a new AutoByteus beta, then application SDK 0.8.0 on npm. No stable release. All done.

## Project Release Guide

- Release guide: `RELEASE.md` at the repository root, as on `origin/personal` `adfaad8ee9`
- Deviations from the guide and why:
  - The beta was tagged with two Grok rows of the release smoke check failed. The user waived them (below).
  - The verify run started by hand on `personal` before the SDK tag had one failed test. The verify run that the push of the same commit had started passed, and the tag run repeats verify (passed). See the job table and FU-008.
- Proposed guide fix, not made and not yet asked: under "Application SDK packages (npm)", Dry run, say that pushing the merge already starts a `verify` run when it touches the workflow's paths, so `gh workflow run` is needed only when it did not.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `5de16f128b`
- Latest tracked remote base reference checked: `origin/personal` `adfaad8ee9`
- Base advanced since bootstrap or previous refresh: `Yes`. `bf4348985f` was merged during API/E2E round 3 (`e373138023`), before its round's runs; `adfaad8ee9` came after
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the candidate was committed at `e771f20f21`)
- Integration method: `Merge`
- Integration result: `Completed`, `5d51f9bb55`, no conflict
- Rerun plan for the integrated base commits: merged `adfaad8ee9`; validated before it `e7bd801a5d` (product code `c31068982a`). The one new commit adds a row to `tickets/done/autobyteus-987-test-group-upkeep/follow-ups.md`: none of the four groups has anything to run. All recorded results stand.
- Cheap checks run by delivery on the integrated branch: `check_licensing.py` pass, `check_repository_artifact_hygiene.py` pass, `check:test-catalog` 3758 files in 80 groups OK
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-003, Pass, 95%), its cases and evidence files; `api-e2e-test-review-report.md` (CRR-006); `code-review-report.md` (CRR-005)

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-007 | API-05 `API-05-live-suite-run2.log`, API-07 `API-07-r3-ios-lifecycle.log` | `Tests 11 passed (11)`; the removed computer, node restart and removed phone tests passed | `Proven` |
| AC-002, AC-008, AC-013 | API-06 `API-06-r3-ios-keyboard-lifecycle.log`, API-08 `API-08-r3-android-results.log`, API-15 `API-15-r3-ios-lost-tap.log` | iOS tests passed; Android taps arrive once with the keyboard open, rounds 0 to 6 press the button; the page's picture is live again after a lock; `opened=true after 1 tap(s)` six times | `Proven` |
| AC-003, AC-004, AC-005 | API-04, IMP-23 `IMP-23-msp986-all-cases.log`, API-19 | `MSP-986-1` to `-11` Pass | `Proven` |
| AC-006 | API-11 `API-11-live-refusals.log` | no credential 401; other routes 403; other computers 4404; `API-11 Pass` | `Proven` |
| AC-009 | API-10 `API-10-r3-desktop-results.log`, MSP-986-9 | `API-10 failures 0` | `Proven` |
| AC-010 | API-12 `API-12-log-scan.log` | no page pass or typed text in node, simulator and desktop logs; 15 Android system-log lines carry the pass (older than this ticket, FU-006) | `Proven` |
| AC-011 | API-09 | over `https` with added delay | `Proven` |
| AC-012 | API-14, MSP-986-8 and -10 | the Computers view in both apps | `Proven` |

- Also seen: all 127 committed pictures are test screens (the sign-in pictures use a made-up address).
- One wording difference found: API-18 reports every step of the fresh-clone build as `exit=0`; the log has one `sdk-verify-packed exit=1` (this Mac's Corepack), rerun with a directly installed pnpm at `exit=0`. The SDK runs below check the same on a real runner.
- More evidence requested: `None`
- User check needed: `No`
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Beta`, then the application SDK packages on npm
- Decided by: the user, 2026-12-28 (DEC-007, DEC-008 in `requirements-doc.md`)

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Added by the SDK release step: the 0.8.0 row and paragraph in `docs/custom-application-development.md`

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-986-phone-app-computers`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-986-phone-app-computers`

## Version / Tag / Release Commit

| Release | Commit | Tag | Published |
| --- | --- | --- | --- |
| AutoByteus `1.5.22-beta.3` (pre-release) | `e8c32305cb` | `v1.5.22-beta.3` | 2026-12-28, 17:24 UTC |
| Application SDK `0.8.0`, needs AutoByteus `1.5.22-beta.3` or later | `51ecff65e1` (version commit `c22e6c38c1`) | `application-sdk-v0.8.0` | 2026-12-28, about 17:40 UTC |

## Repository Finalization

- Ticket branch: `codex/autobyteus-986-phone-app-computers`
- Ticket branch commit result: `Completed`, tip `65b4db15c2`
- Ticket branch push result: `Completed`
- Secret Gate and privacy before the first push: pass (32 commits). Identities are all `@localhost`. One finding judged harmless: 15 lines of `API-12-log-scan.log` carry this Mac's private LAN address, which 620 files on public `personal` already hold
- Finalization target: `origin`, `personal`
- Target advanced after verification / acceptance: `No`
- Merge into target result: `Completed`, `5c8a0a353e` (`--no-ff`, tree equal to the ticket tip)
- Push target branch result: `Completed`, then `e8c32305cb` (release) and `51ecff65e1` (SDK merge)
- User's checkout (`autobyteus-workspace-superrepo`): updated by fast-forward to `51ecff65e1`; his 58 uncommitted entries untouched, no collision. Fast-forwarded once more after the commit of these records
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide` (`scripts/desktop-release.sh beta`; SDK tag `application-sdk-v0.8.0`)

### Checks before the beta tag (on `5c8a0a353e`)

- `check_licensing.py`, `check_repository_artifact_hygiene.py`, secret gate `v1.5.22-beta.2..HEAD`, extensions catalog and applications listing: pass.
- `release_smoke.py`: **FAIL**, on two Grok rows only: "new run + restore" and "different same-named skill" (2.0.25), both xAI `Rate limited` / `resource_exhausted`. Passed: Claude (3 rows), Codex (3), Grok team member, Grok 1.x and 2.x with a local model, Antigravity (2), AutoByteus (2).
- Signed-in Grok check: pass. Grok usage within the limit, on-demand use unchanged.
- **User's waiver, verbatim: "Waive for grok by the way".** It covers Grok, for this release only. A rerun already started was stopped. The release notes list it under Known gaps.

### Pipelines

| Workflow | Run | Result |
| --- | --- | --- |
| Android APK Release | 52320494560 | success |
| Server Docker Release | 52320494613 | success |
| iOS App Store Connect Release (TestFlight) | 52320494530 | success on attempt 2 |
| Desktop Release | 52320494591 | success on attempt 7 |
| Application SDK verify, release branch | 52320608098 | success |
| Application SDK verify, `personal` push | 52347437400 | success |
| Application SDK verify, `personal` by hand | 52347438477 | failure (below) |
| Application SDK release, tag (verify and publish) | 52349094785 | success |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| 52320494591 attempts 1-3, macOS ARM64; attempts 1-6, macOS Intel x64 | `Platform` | cancelled with 0 steps; "The job was not acquired by Runner of type hosted even after multiple attempts" | rerun of failed jobs (the user asked for the Intel one to be retriggered; then automatic reruns) | ARM64 passed on attempt 4, Intel on attempt 7 |
| 52320494530 attempt 1, Archive And Upload To App Store Connect | `Platform` | the same, 0 steps | rerun | passed on attempt 2 |
| 52347438477, Verify the four packages | `Ours`, intermittent test, older than this ticket | devkit test "Ctrl-C: SIGINT to the process group closes the host once and leaves no process": exit `signal: 'SIGINT'` instead of code 0 | none needed to release: the same commit passed in 52347437400 and in the tag run; recorded as FU-008 | open follow-up |

### Published artifacts checked

- Beta: pre-release with 30 assets, the same set of names as `v1.5.22-beta.2`; server package signatures and digests, APK digest, updater manifests (newer than the server files) and Windows Linux archive parts check out. Docker `:beta` is the new image (amd64, arm64). GitHub "Latest" and Docker `:latest` are still 1.5.21.
- SDK: `@autobyteus/application-sdk-contracts`, `application-frontend-sdk`, `application-backend-sdk`, `application-devkit` are `0.8.0` and `latest` on npm; each `dist.integrity` equals the sha512 of the tag run's tarball; `verify-packed --registry` from the tagged commit passed.
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Used` (published on `v1.5.22-beta.3`)

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `autobyteus-worktrees/autobyteus-986-phone-app-computers`
- Worktree cleanup result: `Completed`
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (`codex/…`, two `finalize/…`, `release/application-sdk-0.8.0`, all merged)
- Remote branch cleanup result: `Completed` (`codex/autobyteus-986-phone-app-computers`, `release/application-sdk-0.8.0`; `ls-remote` shows neither)
- Also removed: the delivery's two release-smoke temporary folders; its scratch folder is removed last
- Left in place: `/tmp/a986-impl` (27 MB), the Implementation Engineer's

## Release Notes Summary

- Release notes artifact created before verification: `release-notes.md`
- Added at release time: the line about updating from before 1.5.14, and the Grok known gap
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`
- Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal` and cut a new beta; no data migration is involved. A published npm version is deprecated and replaced, never removed.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Release complete: `Yes`
- Safe cleanup complete: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package: sent to the Solution Designer after the commit of these records
