# Delivery / Release / Deployment Report: autobyteus-996

## Release / Publication / Deployment Scope

Merge into `origin/personal`, a new AutoByteus beta, then the application SDK on npm. No stable release.

## Project Release Guide

- Release guide: `RELEASE.md` at the repository root, as on `origin/personal` `1b88350f44`
- Deviations from the guide and why: none
- Proposed guide fix, not made (also proposed in autobyteus-986 and 995): under "Application SDK packages (npm)", Dry run, say that pushing the merge already starts a `verify` run when it touches the workflow's paths.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `aae0b37b50`
- Latest tracked remote base reference checked: `origin/personal` `1b88350f44`
- Base advanced since bootstrap or previous refresh: `Yes` (autobyteus-998, delegated agents' status)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the branch was committed and clean, head `ecfb1a20dc`)
- Integration method: `Merge`
- Integration result: `Completed`, `512b30c7e1`; `GLOSSARY.md` merged by itself, no conflict
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

### Rerun plan (on `512b30c7e1`; validated before it: `ecfb1a20dc`, product code `08f12bb57a`)

| Group | What | Result |
| --- | --- | --- |
| 1. Cheap whole-tree checks | licensing, artifact hygiene, `check:test-catalog`, `check:module-cycles` against `origin/personal` `1b88350f44`, secret gate `origin/personal..HEAD`, server and web typecheck | all pass; no new reciprocal folder pair; production type errors 0, test-file errors at baseline (server 712, web 84). No GraphQL or contract change, so `codegen:check` and `check:contract-dist` not needed |
| 2. Tests of files resolved by hand | none | nothing to run |
| 3. The ticket's tests whose code the base changed | the base changed `build-studio-server.ts` only to wire `DelegatedAgentStatus`, which the ticket's tests don't reach | nothing to run |
| 4. Incoming tests of code this ticket changed | the base's new tests are about delegated agents | nothing to run |

The recorded results of implementation and API/E2E stand.

## Commit IDs Changed At Delivery

Two lines of `evidence/API-16-android-access-ends.log` held this computer's name, and this repository is public. The privacy gate stopped the first push, so nothing had left the machine. The name was replaced in the commit that added the file; the commits after it were rebuilt with the same authors, dates and messages. `git diff` between the old and new heads lists that log only. Earlier reports cite the old IDs:

| Cited in earlier reports | On the branch now |
| --- | --- |
| `92279be0ba` | `745ff2824a` |
| `ecfb1a20dc` | `dbadc1534e` |
| `512b30c7e1` | `ad4ca40dfd` |

The product commits (`aec0f19ceb` to `08f12bb57a`) are unchanged.

This removes little: the same name is already in about 2,600 files of earlier tickets on public `personal`, mostly the `hostname` field of saved server logs. Recorded as FU-006; history was not touched.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-001, Pass, 96%), its cases and evidence files; `code-review-report.md` (CRR-001, CRR-002); `implementation-handoff.md` (IMP-01 to IMP-14)

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-002 | API-10, API-11 on a real built node, real computers, the Android app on an emulator | the list shows run A's two temporary computers and the kept one, not run B's; a sign-in typed and pressed from the phone reaches the page; no stream is left after going back | `Proven` |
| AC-003 | API-10, API-12, API-15 (phone), API-06 (desktop) | the card reads Open (accessible name "Open computer"; 打开 in Chinese) and opens that computer | `Proven` |
| AC-004 | API-12, API-13 | Stopped, Starting…, Running, still signed in; with four running, "Stop one first." | `Proven` |
| AC-005 | IMP-01, IMP-02 server tests, `phone-computers-access.e2e`, API-05 | the listed owner actions are refused to a phone | `Proven` |
| AC-006 | API-16 | Phone Access off and phone removal close the stream at once; the next request is refused | `Proven` |
| AC-007 | API-17 | the application's page: "This computer was removed", no Try again | `Proven` |
| AC-008 | API-02 to API-04, API-06 | desktop tab and applications on the phone behave as before | `Proven` |

- More evidence requested: `None`
- User check needed: `No`. A physical phone and an iPhone are only the user's to check; the change is web code both apps show, with no native code
- Re-verification after later re-integration: `Not needed`
- Privacy: no private application name in the ticket folder or in any commit of the branch; all 25 pictures looked at, test screens only

## Release Decision

- Decision: `Beta`, then the application SDK packages on npm as a patch (`0.9.1`)
- Decided by: the user, 2026-12-29 (DEC-003 in `requirements-doc.md`), confirmed the same day: "we need to do releases in these tickets" (SR-006, relayed by the Solution Designer). The patch number follows `design-spec.md`
- Order: the beta first; the SDK needs that beta as its minimum version. No stable release, and no separate release of the phone apps
- Release notes artifact: `release-notes.md`

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-996-phone-agent-computers`: `Yes`, before the ticket branch's last commit
- Archived ticket path: `tickets/done/autobyteus-996-phone-agent-computers`

## Version / Tag / Release Commit

| Release | Commit | Tag | Published (2026-12-29) |
| --- | --- | --- | --- |
| AutoByteus `1.5.22-beta.5` (pre-release) | `f547dadce7` | `v1.5.22-beta.5` | complete at 10:48 UTC |
| Application SDK `0.9.1`, needs AutoByteus `1.5.22-beta.5` or later | `2b3c5294be` (version commit `09fd3c9390`) | `application-sdk-v0.9.1` | by 11:06 UTC |

## Repository Finalization

- Ticket branch: `codex/autobyteus-996-phone-agent-computers`
- Ticket branch commit result: `Completed`, tip `56de2710b4`
- Ticket branch push result: `Completed`, after the secret gate and the privacy check
- Finalization target: `origin`, `personal`
- Target advanced after verification: `No`
- Merge into target result: `Completed`, `2592caa9e1` (`--no-ff`, tree equal to the ticket tip)
- Push target branch result: `Completed`, then `f547dadce7` (beta release commit) and `2b3c5294be` (SDK merge)
- User's checkout (`autobyteus-workspace-superrepo`): updated by fast-forward to `2b3c5294be`; his 58 uncommitted entries untouched, no collision. Fast-forwarded once more after the commit of these records
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide` (`scripts/desktop-release.sh beta`; SDK tag `application-sdk-v0.9.1`)
- This beta ships two tickets: this one and autobyteus-998 (merged since `v1.5.22-beta.4`). The notes carry both

### Checks before the beta tag (on `2592caa9e1`)

- `check_licensing.py`, `check_repository_artifact_hygiene.py`, secret gate `v1.5.22-beta.4..HEAD` (25 commits): pass.
- Extensions catalog and applications listing: the built-in keys equal the repositories', the assets are present, `voice-input` is listed, a built node verifies the released listing (`status: verified`, 2 entries).
- `release_smoke.py`: **PASS**, all 15 rows. Claude (3), Codex (3), Grok 2.0.31 (3), Grok 1.0.122 and 2.0.31 with a local model, Antigravity (2), AutoByteus (2). Models: `haiku`, `gpt-5.6-luna`, `grok-4.7`. No waiver.
- Signed-in Grok 2.0.31 check: pass (1 test; instruction marker present, one `list_available_agents`, turn completed, totals equal). Plan usage within the limit, on-demand use not increased.

### Pipelines

| Workflow | Run | Result |
| --- | --- | --- |
| Server Docker Release | 52488902179 | success |
| Android APK Release | 52488902234 | success |
| iOS App Store Connect Release (TestFlight) | 52488902429 | success |
| Desktop Release | 52488902349 | success on attempt 4 |
| Application SDK verify, ticket branch | 52486221525 | success |
| Application SDK verify, `personal` push of the ticket merge | 52486968841 | success |
| Application SDK verify, release branch | 52489059781 | success |
| Application SDK verify, `personal` push of the SDK merge | 52504487028 | success |
| Application SDK release, tag (verify and publish) | 52505100187 | success |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| 52488902349 attempts 1 and 2, macOS ARM64 and Intel x64; attempt 3, macOS ARM64 | `Platform` | "The job was not acquired by Runner of type hosted even after multiple attempts"; "Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times." | automatic rerun of the failed jobs | Intel passed on attempt 3, ARM64 on attempt 4 |

The dropped Mac builds delayed the beta: tagged about 09:14 UTC, complete at 10:48 UTC.

### Published artifacts checked

- Beta: pre-release with 30 assets, the same set of names as `v1.5.22-beta.4`; server package signatures and digests, APK digest, updater manifests (newer than the server files) and Windows Linux archive parts check out. Docker `:beta` is the new image (amd64, arm64). GitHub "Latest" and Docker `:latest` are still 1.5.21.
- Beta notes: published from `release-notes.md` together with autobyteus-998's fix and known gap.
- SDK: the four packages are `0.9.1` and `latest` on npm; each `dist.integrity` equals the sha512 of the tag run's tarball; `verify-packed --registry` from the tagged commit passed; a clean npm install of the frontend SDK holds the fix.
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Used`

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `autobyteus-worktrees/autobyteus-996-phone-agent-computers`
- Worktree cleanup result: `Completed`
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (`codex/…`, two `finalize/…`, `release/application-sdk-0.9.1`, all merged)
- Remote branch cleanup result: `Completed` (`ls-remote` shows neither pushed branch)
- Also removed: the delivery's release-smoke temporary folder; its scratch folder is removed last

## Release Notes Summary

- Release notes artifact created before finalization: `release-notes.md`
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
