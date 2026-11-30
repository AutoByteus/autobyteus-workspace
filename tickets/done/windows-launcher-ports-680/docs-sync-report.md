# Docs Sync Report

## Scope

- Ticket: `windows-launcher-ports-680` (Project Task `autobyteus-680`, urgent)
- Trigger: API/E2E `API-REV-001` passed (direct low-risk route, `Small`/`Low`), 2026-11-30
- Bootstrap base reference: `origin/personal` `a6fbab07eb`
- Integrated base reference used for docs sync: `origin/personal` `a6fbab07eb` (fetched 2026-11-30, 0 commits ahead of the ticket branch)
- Post-integration verification reference: none needed (no base commit came in)

## Why Docs Were Updated

- Summary: the only product change is one line in the PowerShell launcher (`return ,$ports`). The change itself needs no doc. The ticket showed a fact that no project document states: **the public launcher scripts are served from the `personal` branch**, so finalizing a change to them on `personal` is its deployment. RELEASE.md's Deployment section says "This repository deploys no hosted service" and lists only the image, the packages and the desktop updater.
- Why this should live in long-lived project docs: every later change to `scripts/public/docker/` publishes the moment it is merged, with no tag and no release gate. The release owner needs to know that before finalizing such a change.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `RELEASE.md` (Deployment) | owns how a change is finalized and rolled out | **Updated by delivery** | one paragraph added: the launcher scripts are not part of a release; `autobyteus-docker install` downloads them from the `personal` raw URL (both `autobyteus-docker.ps1:8` and `autobyteus-docker.sh:5` default to it), so a merge publishes at once, and an installed launcher updates when its owner runs the install command again (the installer re-downloads every module over the copy: `Install-AutoByteusDockerLauncher`, `Save-AutoByteusDockerUrl`). Read from the code; the install command was not run. The 661 branch does not change RELEASE.md (checked), so the edit cannot conflict with it. |
| `TESTING.md` ("Docker launcher (offline)" row) | the ticket's reports record that `personal` has no Windows launcher test | **Needs follow-up** (FU-002) | the row says "bash/PowerShell launcher commands against a fake Docker", but on `personal` the PowerShell launcher is only parsed and checked as text. It is the API/E2E engineer's document, and 661 edits TESTING.md too (3 lines elsewhere), so the correction goes with 661's Windows workflow (FU-001, FU-002). Delivery did not edit it. |
| `DESIGN.md` | project design rules | No change | holds nothing on the launcher beyond a published-ports mention (line ~478), which the fix does not touch. |
| `autobyteus-server-ts/docker/README.md`, `README.md` (launcher install and `new-container`) | they describe the install one-liner and `new-container` | No change | they are right: `new-container` now works on Windows as they say; the install command is the same. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `RELEASE.md` | Addition (delivery) | a paragraph in "Deployment" (above) | merging a launcher change is its deployment |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The launcher is served from `personal` | a merge to `personal` that touches `scripts/public/docker/` reaches every install command at once; an installed copy updates only when the user reinstalls | `implementation-handoff.md` (REQ-005, "Who got it"), delivery's reading of the installer | `RELEASE.md` |
| A PowerShell function returns its items, not its collection | `return ,$collection` keeps the set; callers of the other collection-returning functions wrap them in `@(…)` | `implementation-handoff.md` (REQ-003 audit), the code comment at `Get-UsedPorts` | the code comment (it is where a PowerShell author looks); the testing rule is proposed in FU-002 |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `Get-UsedPorts` returning a bare `$ports` | `return ,$ports` | the code comment in `DockerRuntime.ps1` |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Not used: `RELEASE.md` changed.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verify from evidence, archive the ticket, finalize on `origin/personal`, update the founder's checkout, clean up.
- Notes: the base did not move, so nothing was integrated.
