# Delivery / Release / Deployment Report: autobyteus-986

## Release / Publication / Deployment Scope

Merge into `origin/personal`, a new AutoByteus beta, then application SDK 0.8.0 on npm. No stable release.

## Project Release Guide

- Release guide: `RELEASE.md` at the repository root, as on `origin/personal` `adfaad8ee9`
- Deviations from the guide and why: none so far
- Proposed guide fixes: none

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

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
- One wording difference found: API-18 reports every step of the fresh-clone build as `exit=0`; the log has one `sdk-verify-packed exit=1` (this Mac's Corepack), rerun with a directly installed pnpm at `exit=0`. The SDK dry run below checks the same on a real runner.
- More evidence requested: `None`
- User check needed: `No`
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Beta`, then the application SDK packages on npm
- Decided by: the user, 2026-12-28 (DEC-007, DEC-008 in `requirements-doc.md`)

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-986-phone-app-computers`: `Yes`, with the archive commit
- Archived ticket path: `tickets/done/autobyteus-986-phone-app-computers`

## Repository Finalization

- Ticket branch: `codex/autobyteus-986-phone-app-computers`
- Secret Gate and privacy before the first push: pass (32 commits). Identities are all `@localhost`. One finding judged harmless: 15 lines of `API-12-log-scan.log` carry this Mac's private LAN address, which 620 files on public `personal` already hold
- Finalization target: `origin`, `personal`
- Merge, push and the user's checkout: recorded in Finalization Record below

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`
- Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal` and cut a new beta; no data migration is involved. A published npm version is deprecated and replaced, never removed.
