# Delivery / Release / Deployment Report

## Release / Publication / Deployment Scope

autobyteus-910: finalize into `personal`, then one beta release (`v1.5.20-beta.10`). No stable release, no
deployment.

## Project Release Guide

- Release guide path and revision: `RELEASE.md`, last changed in `a8485b2853` (2026-12-20), read on the merged state.
- Deviations from the guide and why: none.
- Proposed guide fixes, and whether the user agreed: none for `RELEASE.md`. For `TESTING.md` Rule 9, see
  `docs-sync-report.md`; not agreed yet, not edited.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` at `2adb47d78c`
- Latest tracked remote base reference checked: `origin/personal` at `e19bc82c07` (fetched 2026-12-22)
- Base advanced since bootstrap or previous refresh: `Yes` (autobyteus-512, autobyteus-912)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the reviewed candidate `5cf0193aab` was committed)
- Integration method: `Merge` (`bc9c5d22d6`)
- Integration result: `Completed`, no conflicts. The one non-ticket file changed on both sides, `GLOSSARY.md`, merged
  by itself in different paragraphs.
- Rerun plan for the integrated base commits (on `bc9c5d22d6`):
  - Group 1, cheap whole-tree checks:
    - `pnpm -C autobyteus-server-ts typecheck`: production errors 0; test-file errors 773 in 265 files (the baseline).
    - `pnpm -C autobyteus-web typecheck`: production errors 0; test-file errors 85 in 35 files (the baseline).
    - `python3 scripts/check_licensing.py`: exit 0.
    - `python3 scripts/check_repository_artifact_hygiene.py`: exit 0.
    - `pnpm check:test-catalog`: 3694 test files in 65 groups, OK.
    - `pnpm check:module-cycles`: exit 0, no new reciprocal folder pair.
  - Group 2, files resolved by hand: none.
  - Group 3, ticket tests whose data the base changed: `team-stream-clients-wait-for-connected.test.ts` (the base
    added E2E files) passed; `app-font-size-fixed-px-audit.integration.test.ts` (the base changed two web
    components), 2 of 2 passed.
  - Group 4, incoming tests that exercise changed code: server `tests/architecture`,
    `computer-tool-contract.test.ts`, `agent-tool-loader.test.ts`, `platform-completeness.test.ts`. With the group 3
    server file: 19 files passed, 2 failed (104 tests passed, 1 failed, 5 skipped). The two failures are the recorded
    base ones: `node-access-boundaries.test.ts`, `[ 'NAS-86' ]` (FU-910-06), and `server-package-contents.test.ts`,
    `expected null to be +0` on a built server (FU-910-12).
  - Everything else stands.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's proof table and cases, its final confidence 93% (below the 95% default;
  no category under 90%), the implementation's checks (`IMP-19`: 25 files, 284 tests passed; `API-05`: 10 passed, 78
  skipped behind live gates), and the rerun plan above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (critical) | API-01, 02, 04, 14, 16: `MKC-01`, `02`, `04`, `05`, `07` | Real engine: files kept, `stillSignedIn` true after stop, after use by another run and after a node restart; `keptAfterStop` and `keptAfterRestart` true with the sign-in 202 ms and 0 ms before. With the fix switched off both are false | `Proven` |
| AC-002 (critical) | API-02: `MKC-02` | Stop by ID ok and listed stopped; again by ID and by name ok; the next command starts it | `Proven` |
| AC-003 (critical) | API-03: `MKC-03` | `COMPUTER_IN_USE` during a command, which ends with exit 0; the stop then succeeds; the user's Stop during a command cuts it (137) | `Proven` |
| AC-004 to AC-007 | R-01 (`IMP-19`), API-05, API-01 | 284 computer tests pass, with the refusal and limit cases | `Proven` |
| AC-008 | R-01, API-07, API-11 (`API-11-3-tab-stopped.png`) | After the agent's `stop_computer` the Computers tab shows the named computer "Stopped" with Start and no Temporary tag. Chinese texts were seen with stubbed data only | `Proven` |
| AC-009 | R-01, API-06 | Existing tests pass; a temporary computer behaves as before | `Proven` |
| AC-010, AC-012 | R-01 | The repaired files pass; the stream check passed again on the merged state | `Proven` |
| AC-011 | R-01, rerun plan | Red for NAS-86 alone, as approved | `Proven` (NAS-86 stays open, DEC-014) |
| AC-013 | R-01, `IMP-13-settings-sheet-default.png` and `-extra-large.png`, rerun plan | Default looks as before; at the largest App font size the menu's text is larger and the sheet scrolls, nothing truncated | `Proven` |

- More evidence requested: none
- User check needed: `No`
- Accepted unverified risk by an evidence decision: none requested or recorded.

## Release Decision

- Decision: `Beta`
- Decided by: Ryan, "Do you know that for this ticket we need a beta release?" (DEC-016, relayed by the Solution
  Designer). No stable release.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/computers.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-910-agent-kept-computers/`

## Version / Tag / Release Commit

Pending. Planned: `v1.5.20-beta.10`, by `scripts/desktop-release.sh beta`.

## Repository Finalization

- Bootstrap context source: `investigation-notes.md` and the code reviewer's handoff
- Ticket branch: `codex/autobyteus-910-agent-kept-computers`
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Repository finalization status: pending at the time of this entry; results are recorded below after the push.

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- Result: pending

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no change of shape; existing computers stay as they are.
- Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal` and cut a new beta. The change holds no app-data migration, so rolling back is
possible; a named computer an agent created stays in the user's list as one of his own.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: created before finalization
- Release notes status: `Updated`. A beta publishes generated notes (the guide); `release-notes.md` holds the
  user-facing text and the limits for the next stable release. No "What you need to do" section: nothing has to be done
  to keep anything working.
