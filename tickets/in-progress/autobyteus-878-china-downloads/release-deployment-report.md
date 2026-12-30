# Delivery / Release / Deployment Report: autobyteus-878

## Release / Publication / Deployment Scope

Merge into `personal` and the website's `main`; install the download mirror on the user's server and prove it there
before the merge (DEC-006). No tag, release or website deployment.

## Project Release Guide

- Guide: `RELEASE.md` on this branch (with this ticket's "Download mirror"), base `origin/personal` `a7739d0fc1`;
  website `RELEASE.md` at `origin/main`
- Deviations: the mirror's script part was installed and the first copy started before the DNS record exists (DEC-006);
  the timer was enabled with the first copy instead of after it (guide corrected)
- Proposed guide fixes not applied: None

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`, status `Updated`
- Delivery revision record: `delivery-revision-record.md`, current `DR-002`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `e34ade4fb5`
- Latest tracked remote base checked: `a7739d0fc1` (autobyteus-1037, autobyteus-927 records)
- Base advanced: `Yes`; integrated by merge `2726336911`, no conflict
- Local checkpoint commit: `Not needed` (the branch was committed)
- Website branch: level with `origin/main`, nothing to integrate
- Delivery edits started only after the integrated state was current: `Yes`

Rerun plan (merge `2726336911`; validated before it `11b3663f9b`, code equal to `40610b444f`):

| Group | What it holds | Rerun | Result on `4e047d962e` |
| --- | --- | --- | --- |
| Cheap gates | both typechecks, licensing, hygiene, test catalog, module cycles | All | All pass (web typecheck 100 s, server 60 s) |
| Changed on both sides | `GLOSSARY.md`, `RELEASE.md`, `electron_packaging.md` (documents; no test reads them) | None | - |
| This ticket's tests that exercise incoming files | none: `releaseFiles.ts`, `wslArchive.ts`, `windowsSetup.ts` import nothing that came in | None | - |
| Incoming tests that exercise this ticket's files | none: they drive `electron/server`, the setup component and server packaging | None | - |

Everything else stands on its recorded commit. Web codegen and contract `dist/` checks: neither side changed their input.

Gates on the outgoing commits: secret gate pass; website `gitleaks` pass; no server address, host name, private service
name or private path in any outgoing commit of either repository. Privacy check: passes for text and file names; flags
the identity of `606c58ffe4` and `11b3663f9b` (the Mac's login and computer name). Both were on GitHub before delivery,
and 12,058 of 17,726 commits on `personal` carry the same identity, so rewriting them would hide nothing. Left as they are.

## Verification

- Evidence judged: `Sufficient` for everything that does not need the real server; the real-server criteria are open
- Evidence relied on: API/E2E report (95.3%), its evidence files, the rerun plan above

| Criteria | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 to AC-003 | `CHN-01-browser.log`, `CHN-01-server-and-question.log`, `IMP-03` | China: redirect to the mirror, same SHA-256; elsewhere and when the mirror lacks the file: GitHub, no mirror name in the browser's log; website tests 345 and 151 passed | `Proven` (3 s against the real mirror: open) |
| AC-004 script, AC-005, AC-006, AC-014 | `IMP-05`, `CHN-01-new-release.log` | 28 tests pass on Python 3.9 and 3.12; new release published, oldest removed | `Proven` |
| AC-007 to AC-010, AC-013 | `WIN-02-installed-app.log`, `WIN-01` | 8 of 8 checks: 45 s outage unnoticed, stop after 121 s, same drive and byte after restart, damaged part refused and cut, checksums pass; 119 of 119 tests | `Proven` |
| AC-013, sleep | `WIN-01` (jumping clock) | Not run on a PC | `Accepted Risk (DEC-007)` |
| AC-016 to AC-018 | `WIN-02-network-record.log`, `CHN-01-app-*.log`, `SCAN-01` | Control lookups appear outside the window, none inside; no mirror request outside China; asks again after a switch; no mirror address in the shipped files | `Proven` |
| AC-004 real server, AC-011, AC-012, AC-015, `HEAD` time | `DEL-01` | Script part installed, comparison identical | `Not Proven` (open) |

- More evidence requested: None
- User check needed: `No`

## Release Decision

- Decision: `No release`
- Decided by: the requirements' scope ("A release of the app or the website. It needs the user's word.")

## Docs Sync Result

- Artifact: `docs-sync-report.md`; result `Updated`

## Ticket State Transition

- Moved to `tickets/done/`: `No` (waits for the server checks)

## Version / Tag / Release Commit

None.

## Repository Finalization

- Ticket branch: `codex/autobyteus-878-china-downloads`; website `codex/china-downloads`
- Targets: `origin/personal`; website `origin/main`
- Status: `Blocked`: DEC-006's checks are not complete, so nothing is pushed to a target

## Release / Publication / Deployment

- Applicable: `No` release. Server installation: part done (`evidence/DEL-01-server-script-install.log`)

## Post-Finalization Cleanup

Not started. `/tmp/dlv878` here and `/tmp/dlv878-mirror` on the server are removed at the end.

## Escalation / Reroute

- None. No check has failed.

## Release Notes Summary

- `release-notes.md` written (app); website `CHANGELOG.md` `[Unreleased]`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable`; delivery action `None`

## Rollback Criteria

Any difference in the before/after comparison: undo with `RELEASE.md`, "Remove the mirror", at once. Website and app
use GitHub without a mirror.

## Final Status

- Verification complete: `No`
- Repository finalization complete: `No`
- Terminal package eligible: `No`
- Unresolved blocker: the address change of DEC-008 (`www.niuzhirui.tech`) must come back through review and validation
