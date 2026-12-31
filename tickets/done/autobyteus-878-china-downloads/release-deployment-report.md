# Delivery / Release / Deployment Report: autobyteus-878

## Release / Publication / Deployment Scope

Install the download mirror on the user's server and prove it there; merge into `personal` and the website's `main`;
release the website (normal release), then an app beta (DEC-009). No stable app release.

## Project Release Guide

- Guide: `RELEASE.md` on this branch (with this ticket's "Download mirror"), base `origin/personal` `28b6700cb9`;
  website `RELEASE.md` at `origin/main`
- Deviations: the mirror's script part was installed and the first copy started before the web part (DEC-006); the
  timer was enabled with the first copy instead of after it (guide corrected); `--non-interactive` and
  `--no-random-sleep-on-renew` added to the two certbot commands, as they ran without a terminal; the merge and the
  releases do not wait for the first copy to finish (the user, 2026-12-30)
- Proposed guide fixes not applied: None

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`, status `Updated`
- Delivery revision record: `delivery-revision-record.md`, current `DR-003`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `e34ade4fb5`
- Latest tracked remote base checked: `28b6700cb9` (1.5.22-beta.10)
- Base advanced: `Yes`; merged twice, `2726336911` (`a7739d0fc1`) and `6e8a8c0d67` (`28b6700cb9`), no conflict
- Local checkpoint commit: `Not needed` (the branch was committed)
- Website branch: level with `origin/main`, nothing to integrate
- Delivery edits started only after the integrated state was current: `Yes`

Rerun plan:

| Merge | Came in | Rerun | Result |
| --- | --- | --- | --- |
| `2726336911` | autobyteus-1037, autobyteus-927 records; three documents changed on both sides | Cheap gates and both typechecks; no test reads the shared documents or joins the two changes | All pass on `4e047d962e` |
| `6e8a8c0d67` | only `autobyteus-web/package.json` (version) | Cheap gates and both typechecks | All pass |

Everything else stands on its recorded commit. After the address change (`c660b66e87`) the Code Reviewer and API/E2E
validated again (CRR-003, API-REV-002).

Gates on the outgoing commits: secret gate pass; website `gitleaks` pass; no server address, private service name or
private path in any outgoing commit of either repository. The one address in them is the public DNS address of
autobyteus.com, in the Windows run's network record. Privacy check: passes for text and file names; flags the
identity of `606c58ffe4` and `11b3663f9b` (the Mac's login and computer name). Both were on GitHub before delivery, and
most commits on `personal` carry the same identity, so rewriting them would hide nothing. Left as they are.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: API/E2E report (95.3%, round 2) and its evidence files; `DEL-01`, `DEL-02` for the real server

| Criteria | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 to AC-003 | `CHN-02-*`, `CHN-03-*`, `WEB-01` | China: redirect to the mirror, same SHA-256; elsewhere and when the mirror is missing, off or removed: GitHub; website tests 345 and 151 pass | `Proven` |
| AC-004 script, AC-005, AC-006, AC-014 | `IMP-05`, `CHN-02-new-release.log` | Script tests pass; new release published, oldest removed | `Proven` |
| AC-004 real server | `DEL-02` | All 27 files of v1.5.19 to v1.5.21: SHA-256, size and name equal to GitHub's; all answer over HTTPS; one 144 MB file also downloaded whole | `Proven` |
| AC-007 to AC-010, AC-013 | `WIN-02-installed-app.log`, `WIN-01` | 8 of 8 checks on Windows, 119 of 119 tests | `Proven` |
| AC-013, sleep | `WIN-01` (jumping clock) | Not run on a PC | `Accepted Risk (DEC-007)` |
| AC-011 | `DEL-02` | 0.68 MB/s with the first copy also running; SHA-256 equal; the user accepts the speed | `Proven` |
| AC-012 | `DEL-02` | Every other service, port and site answers as before; only `www` and the guide's files differ | `Proven` |
| AC-015 | `IMP-14`, `DEL-02` | Test renewal succeeds, nginx reloads | `Proven` |
| AC-016 to AC-018 | `WIN-02-network-record.log`, `CHN-02-app-*.log`, `SCAN-01`, `SCAN-02` | No mirror request outside China; asks again after a switch; no mirror address in the shipped files | `Proven` |
| `HEAD` from the website's host | `DEL-02` | Ten of ten, 0.75 to 1.8 s | `Proven` |

- More evidence requested: None
- User check needed: `No`

## Release Decision

- Decision: website release `v1.0.56` and an app beta; no stable app release
- Decided by: the user (DEC-009: "for this ticket we need two release right? ... this ticket needs to be released"),
  and 2026-12-30: "Release immediately"

## Docs Sync Result

- Artifact: `docs-sync-report.md`; result `Updated`

## Ticket State Transition

- Moved to `tickets/done/`: `Yes`, with the commit that is merged

## Version / Tag / Release Commit

Recorded in "Final State" after the releases.

## Repository Finalization

- Ticket branch: `codex/autobyteus-878-china-downloads`; website `codex/china-downloads`
- Targets: `origin/personal`; website `origin/main`
- Status: recorded in "Final State"

## Release / Publication / Deployment

- Server: installed with `RELEASE.md` "Install the mirror" (`DEL-01`, `DEL-02`); `https://www.niuzhirui.tech` serves the
  files (all 27 checked, `DEL-02`)
- Website and app beta: recorded in "Final State"

## Post-Finalization Cleanup

Recorded in "Final State".

## Escalation / Reroute

- None. No check has failed.

## Release Notes Summary

- `release-notes.md` (app); website: `CHANGELOG.md` `[1.0.56]` and its ticket `release-notes.md`
- The beta's notes also say, by hand, that its Linux system comes from GitHub everywhere

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable`; delivery action `None`

## Rollback Criteria

- Mirror: any harm to the server's other services: undo with `RELEASE.md`, "Remove the mirror". Website and app use
  GitHub without a mirror.
- Website: the previous image is held on the host; container rollback by the website's `RELEASE.md`.
- App beta: fix forward with the next beta.

## Final State

State 2026-12-30 19:20 UTC. Both releases are out and all 27 mirror files are checked (`DEL-02`); the server's other
services are as right after the install.

**Merged.** `personal`: `5760ed3e30` (merge of the ticket); autobyteus-1016 landed after it (`00600a4839`). Secret gate
pass on the outgoing commits.

**Website `v1.0.56`** (merge `0e1b731`, record `c3ccc29` on `main`). Full browser layer on the tagged commit: 283 of
283. Deploy run `52790248861` success; the host runs `web:v1.0.56`, healthy, previous image held. Live: pages,
redirects and the signed listing as before, `/rest/download-mirror` answers `{"url":null}` here, and fresh `en-US` and
`zh-CN` browsers make no mirror or download request. Evidence: the website ticket's `evidence/delivery/`.

**App beta `v1.5.22-beta.11`** (release commit `67b12d0f18`), with autobyteus-1016. Pre-tag checks and runs: `DEL-03`.

| Run | Result |
| --- | --- |
| Desktop `52795824888` | success, attempt 2 (the Intel Mac job got no hosted runner the first time) |
| Android `52795824872` | success |
| Server Docker `52795824829` | success |
| iOS `52795824785` | failed, attempt 2: six UI tests in the simulator; no TestFlight build |

So the beta is complete except iOS. Nothing under iOS differs from beta.10. The user accepts it: "if it's not updated I
would say that we're done with the release". 30 assets; update files uploaded after the server packages; `:beta` matches
the version's image; `:latest` and the latest stable release (`v1.5.21`) are unchanged.

**Rollback.** Beta: fix forward with the next one. Website: the held image, by the website's `RELEASE.md`. Mirror:
`RELEASE.md`, "Remove the mirror".

**Not proven.**

- Speed from a home connection in mainland China (ASM-001).
- The mirror path inside the packaged app: betas are not on the mirror, so it runs first with a stable release.
- A PC that sleeps during a download (DEC-007).
- FU-878-03, a real Windows PC (the beta can be used), is due before the next stable release.

**Finalization and cleanup: `Completed`** (2026-12-30).

- The user's checkouts: workspace `personal` fast-forwarded to `3bc68b1279`, then to the commit holding this record;
  website `main` at `c3ccc29`. 13 uncommitted edits to other tickets' records in the workspace checkout are left as they
  were; untracked folders in the website checkout too.
- Removed: the ticket branch (here and on GitHub), the delivery branches, the website's ticket branch, both worktrees,
  this delivery's temporary folders on the Mac and on the mirror server.
- Kept on purpose: the mirror server's copy of the old site file (for undo) and the website's previous image.
