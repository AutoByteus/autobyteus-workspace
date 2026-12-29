# Delivery / Release / Deployment Report: extension-environment (autobyteus-94)

`task_size` `Medium`, `architectural_risk` `High`, reviewed route.

## Release / Publication / Deployment Scope

Merge of both repositories, AutoByteus beta `v1.5.21-beta.15`, extension package `desktop-control-v2.0.1`, and the
public catalog entry for Desktop Control 2.0.1.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` of autobyteus-workspace and `RELEASE.md` of autobyteus-extensions, both
  as on the released commits.
- Deviations from the guide and why: the release smoke check and the signed-in Grok turn ran on the ticket tip
  (`f3eb01b1e1`), before the merge, not on the merged commit. Outside `tickets/` the merged commit `e90f07927a` has
  no file that differs from it, so they were not run a second time.
- Proposed guide fixes, and whether the user agreed: none; the catalog publication window is `follow-ups.md` FU-001.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: AutoByteus `origin/personal` `a7fef927d4`; extensions `origin/main` `ae4dba9`
- Latest tracked remote base reference checked: the same
- Base advanced since bootstrap or previous refresh: `No`
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Not needed`
- Integration method: `Already current`
- Integration result: `Completed`
- Rerun plan for the integrated base commits: `Not needed — already current`
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: execution report API-REV-001 (Pass, 95.7%), source review CRR-001 (Pass), test review CRR-002
  (Pass); AC-012 proven by delivery after the release.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | DESK-01, DESK-02, API-03, API-09 (`DESK-01-a/b`, `DESK-01-node-environment.log`, `IMP-08`) | Listed with Install on a real GNOME 50 Wayland desktop; installs 2.0.1 | `Proven` |
| AC-002 | DESK-04, WEB-01, API-05, API-03 | No Install on KDE and on X11; the card and the refusal name both desktops | `Proven` |
| AC-003 | API-03 (`IMP-08`) | Real GNOME Shell 46.0: not available, with that version in the sentence | `Proven` |
| AC-004 | API-09 (`API-08-09-10-server.log`) | No desktop variables: refused, "does not see a desktop here" | `Proven` |
| AC-005 | API-02 | Container keeps the reason `container` | `Proven` |
| AC-006 | API-02 | GNOME named but no GNOME Shell: not available | `Proven` |
| AC-007 | API-09 (EXT-01i), DESK-03 | Installed 2.0.1 stays in a real KDE session, Off and Remove work, no Update | `Proven` |
| AC-008 | API-04 (`IMP-09`) | Released beta.14 reader lists and installs as before | `Proven` |
| AC-009 | API-02, API-09 (EXT-01h) | Unknown requirement: "Needs a newer AutoByteus", other entries unaffected | `Proven` |
| AC-010 | API-02, API-07 | macOS and entries without `requires` as before | `Proven` |
| AC-011 | API-06 (`IMP-12`, 263/263) | Right form passes; wrong forms fail and name `requires` | `Proven` |
| AC-012 | Delivery: released `autobyteus/autobyteus-server:1.5.21-beta.15`, public catalog (`AC-012-published-nodes.json`) | See Verification Checks | `Proven` |
| AC-013 | WSL-01, API-05 | The built Windows archive's node refuses it; card rendered for both windows. The Windows app itself was not run | `Proven` |

- More evidence requested: `None`
- User check needed: `No`
- Re-verification after later re-integration: see Repository Finalization.

## Release Decision

- Decision: `Beta` (application), extension package 2.0.1 and catalog entry
- Decided by: the user (`DEC-009`), 2026-12-26: "we need to release a new beta for this [...] If the application also
  needs to release, then we also do that. Basically, we need to release in this ticket."

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/extensions.md`, one source comment in `extension-manager.ts`, a
  note in `TESTING.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/extension-environment/`

## Version / Tag / Release Commit

- `2026058bc4` "chore(release): bump workspace release version to 1.5.21-beta.15", tag `v1.5.21-beta.15`.
- Extensions: tag `desktop-control-v2.0.1` on `d2a256b`; catalog commit `5395d69`.

## Repository Finalization

- Bootstrap context source: the ticket's solution records and implementation handoff
- Ticket branch: `codex/autobyteus-94-extension-environment` (both repositories)
- Ticket branch commit result: AutoByteus `e1527b1b9a`; extensions `c22e863`
- Ticket branch push result: AutoByteus pushed at `f3eb01b1e1` for the build-only runs; extensions not pushed
- Finalization target remote: `origin`
- Finalization target branch: `personal` (AutoByteus), `main` (extensions)
- Target advanced after verification / acceptance: `Yes` (both, by autobyteus-935)
- Delivery-owned edits protected before re-integration: `Not needed` (committed)
- Re-integration before final merge result: `Completed`. AutoByteus `7c0988e4b0` adds only `tickets/**`: nothing
  reran. Extensions `86347b6` touches other packages: the repository's `npm test` reran on the merge, 264/264.
- Target branch update result: current before each merge
- Merge into target result: AutoByteus `e90f07927a`; extensions `d2a256b`, then catalog `5395d69`
- Push target branch result: pushed, both
- User's checkout of the target branch: `autobyteus-workspace` (`personal`) and `autobyteus-extensions` (`main`): `Updated to` the branch tip by fast-forward after this report was committed (no local commits, no file in the way; untracked folders untouched). The exact commits are in the terminal message
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- Method reference / command: the release script for the beta; the package tag and `release-catalog.yml` for the
  extension
- Pipelines triggered and their results:
  - Build-only on `f3eb01b1e1`: Desktop Release 51940382692 success (second attempt), Server Docker Release
    51940400073 success. The Windows archive passed its check.
  - Beta: Desktop 51947344664, Android 51947344740, Server Docker 51947344710 success; iOS 51947344742 failure twice (below)
  - Package: run 51954406837 success. Catalog: run 51954575724 success.

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| 51940382692 attempt 1, Build macOS Intel x64 (build-only) | `Platform` | "The job was not acquired by Runner of type hosted even after multiple attempts" (no step ran) | rerun of failed jobs | success |
| 51947344742 attempt 1, Build And Test iOS App | `Platform` (flaky test; no iOS file changed) | `AddedNodeFinderTests.swift:63: error: testTheLinkIsAskedForWithAJSONPost` | rerun of failed jobs, once | failed again, on another test |
| 51947344742 attempt 2, Build And Test iOS App | `Platform` (simulator; no iOS file changed) | `DemoUITests.swift:140: testFirstScreen : Failed to terminate org.autobyteus.mobile` (129 unit tests passed, the first test included) | not rerun again | the iOS TestFlight upload of beta.15 is missing |

- Published artifacts checked against what the release should produce: beta.15 has the same 30 assets as beta.14, is a
  prerelease, the update files are newer than the server packages, and the Linux x64 server manifest's signature
  verifies. The package's sha256 `0a2fd145a8c6971250e67273e1bb4e31578ab3b7a88fc85e97c0bf720efcf776` equals the locally
  packed one and its 7 files equal the tagged source. The public catalog equals `main`'s `catalog.json`, only the
  Desktop Control entry changed, and its signature verifies with the repository key and the beta's built-in key.
- Release/publication/deployment result: `Partial`: desktop, Android, server image and server packages, the extension package and the catalog are published and checked; the iOS TestFlight upload of beta.15 is missing. This change touches no iOS code (the user on autobyteus-69: a failed iOS job does not make such a release unsuccessful). Both iOS test failures are already filed (FU-003 of `extension-tools-and-skills`, FU-008 of `autobyteus-72`)
- Release notes handoff result: `Used` (the release generates its notes from the commits; no ticket in this beta has a
  `## What you need to do` section)

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `autobyteus-worktrees/autobyteus-94-extension-environment` and
  `…-extension-environment-extensions`
- Worktree cleanup result: `Completed` (both; only build output and generated test data besides the records)
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (ticket, finalize and catalog branches, each merged)
- Remote branch cleanup result: `Completed` (`codex/autobyteus-94-extension-environment` on AutoByteus, merged; none on extensions)
- Test leftovers: the six test containers, the test image built for AC-012 and the pulled beta.15 image are removed.
  The user's containers, images and node were not touched.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `Yes`
- Archived release notes artifact used for release/publication: `tickets/done/extension-environment/release-notes.md`
- Release notes status: `Updated`

## Deployment Steps

None beyond the publication above.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`
- Delivery action required: `None`

## Verification Checks

Before tagging: release smoke 15/15 (claude, codex, grok 2.0.25, real Grok CLI 1.0.116 and 2.0.25, antigravity,
autobyteus), the signed-in Grok turn passed, desktop signing trust check, built-in keys equal the repository keys,
server build, extension listing check `verified`, licensing, artifact hygiene and secret scans.

AC-012, on test-owned nodes of the released image with the public catalog:

| Node | Listed | Install or Update |
| --- | --- | --- |
| GNOME 50.1, Wayland, 2.0.0 installed from the old catalog | Update offered | updated to 2.0.1 |
| GNOME 50.1, Wayland | offers Install | installed 2.0.1 |
| GNOME 50.1, X11 | not available (desktop) | refused: "… This computer runs GNOME 50.1 with X11." |
| KDE, Wayland | not available (desktop) | refused: "… This computer runs KDE with Wayland." |
| no desktop | not available (desktop) | refused: "… AutoByteus does not see a desktop here." |
| container | not available (container) | refused: "… not in a container." |

The GNOME nodes are the released server in a GNOME 50 image, the others the released image with the session variables
set; all but the last had the container marker removed. A first run at 13:31Z, right after publication, is not
counted: the nodes still read an unverified pair (FU-001; `AC-012-first-run-during-propagation.json`).

## Rollback Criteria

If Desktop Control 2.0.1 is wrongly offered or refused: set its `catalog.json` entry back to 2.0.0 and rerun
`release-catalog.yml` (a node with 2.0.1 keeps it). If the beta is broken: fix forward with a newer beta; published
tags are never moved or deleted.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`, with the iOS TestFlight upload missing as stated above
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after this report is committed
- Terminal message/reference: the `Delivery Completed` message of this delivery
