# Delivery / Release / Deployment Report: autobyteus-996

## Release / Publication / Deployment Scope

Merge into `origin/personal`, a new AutoByteus beta, then the application SDK on npm. No stable release.

## Project Release Guide

- Release guide: `RELEASE.md` at the repository root, as on `origin/personal` `1b88350f44`
- Deviations from the guide and why: none so far

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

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

Not yet: recorded after publication.

## Repository Finalization

- Ticket branch: `codex/autobyteus-996-phone-agent-computers`
- Finalization target: `origin`, `personal`
- Repository finalization status: `In progress`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide` (`scripts/desktop-release.sh beta`; SDK tag `application-sdk-v0.9.1`)
- Release/publication/deployment result: `In progress`

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `autobyteus-worktrees/autobyteus-996-phone-agent-computers`
- Status: `In progress`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`
- Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal` and cut a new beta; no data migration is involved. A published npm version is deprecated and replaced, never removed.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `No`
- Release complete: `No`
- Safe cleanup complete: `No`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `No`
