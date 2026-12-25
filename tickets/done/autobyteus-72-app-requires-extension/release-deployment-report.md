# Delivery / Release / Deployment Report: autobyteus-72

State: complete. Merged into `origin/personal`; AutoByteus 1.5.21-beta.9 and application SDK 0.7.0
released. Task size Medium, architectural risk High, reviewed route.

## Release / Publication / Deployment Scope

1. Finalize into `origin/personal`.
2. AutoByteus beta (no stable).
3. Application SDK packages 0.7.0 on npm.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` f0dc55a149
- Deviations from the guide and why: `None`

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` 1ef51a4a18
- Latest tracked remote base reference checked: `origin/personal` f0dc55a149
- Base advanced since bootstrap or previous refresh: `Yes` (22 commits: the Docker launcher with
  Tailscale off, and ticket records)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (nothing uncommitted)
- Integration method: `Merge` (fade176b4e)
- Integration result: `Completed`, no conflicts
- Rerun plan for the integrated base commits:
  - own: 94 files outside `tickets/`; incoming: 19; both:
    `autobyteus-server-ts/docs/design/node_access_model.md` (both edits kept). The changes meet in no
    code, so only the cheap gates ran, on fade176b4e.
  - `pnpm -C autobyteus-web typecheck` PASS (production errors 0; test-file errors 84 in 34 files,
    the baseline); `pnpm -C autobyteus-server-ts typecheck` PASS (0; 760 in 261 files, the baseline);
    `check:contract-dist` PASS; `check_licensing.py` and `check_repository_artifact_hygiene.py` PASS;
    `check:test-catalog` PASS (3767 files, 67 groups); `check_secrets.sh origin/personal..HEAD` PASS
    (17 commits). `codegen:check` not needed: no GraphQL operation or generated file changed.
  - `check:module-cycles` PASS (strict; target and base f0dc55a149, candidate fade176b4e; 0 new
    reciprocal pairs). Its 3 membership findings are the three dispositioned in
    `implementation-handoff.md` (IMP-09) and `code-review-report.md` (CAND-005).
  - The results of API-REV-001 stand on their commits: the incoming changes touch nothing they drive.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: API-REV-001 (final confidence 96%, every category at least 95%), the files below
  opened at delivery, and the rerun plan above

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-002 | `API-08-required-extensions-e2e.txt`, `IMP-01-sdk-packages.txt`, `API-14-packaged-desktop.txt` | A wrong list is refused by the field's name and nothing is imported; SDK and devkit tests 0 fail; applications with the key install from folders | `Proven` |
| AC-003 | `API-14-03-page-not-installed.png`, `API-10-a-page-not-installed-zh.png`, `ui/configuration-page-mock.png` | The notice as pictured, one line per missing extension, in English and Chinese | `Proven` |
| AC-004 | `API-14-packaged-desktop.txt`, `API-14-17-second-node-page.png` | Turned off, needs a newer AutoByteus (link to updates), not available (no link), and "on Second Node" in that node's window | `Proven` |
| AC-005 | `API-14-packaged-desktop.txt` (API-14-07) | After Check again the notice is gone and the typed text is kept | `Proven` |
| AC-006 | `API-14-04-settings-card.png`, `API-14-packaged-desktop.txt` | The link opens Settings with Computer Engine's card and its Install button in view | `Proven` |
| AC-007 | `API-14-packaged-desktop.txt` | `enter enabled true` with the extension missing | `Proven` |
| AC-008 | `API-11-MSP-72-1-notice.png`, `API-11-phone-cases.txt` | The phone names the computer and has no link | `Proven` |
| AC-009 | `API-08-required-extensions-e2e.txt`, `API-12-observations.json`, `IMP-14-standalone.txt` | The page reads the same list; states from the real Computer Engine; standalone answers `notAvailable` | `Proven` |
| AC-010 | `API-15-older-node.txt`, `API-10-result.json` | On an older node (404): no notice, no alert, Enter works; the failed-read cases pass with no browser error | `Proven` |
| AC-011 | `docs/custom-application-development.md`, "Required extensions" | Declaration, what the user sees, the page call and its states | `Proven` |
| QR-001, QR-002 | `IMP-04-server-tests.txt` (first run's three causes fixed, rerun 136 of 136), `API-08-required-extensions-e2e.txt` | One catalog read, only for an unknown id; a page reads only its own declared extensions | `Proven` |

- More evidence requested: `None`
- User check needed: `No`
- Residual, not run: a real phone or iPad; macOS, Windows and Linux arm64 packages

## Release Decision

- Decision: `Beta`, then the application SDK publish. No stable.
- Decided by: the ticket's done condition from the Solution Designer (`handoff.md`), and the user's
  rule of 2026-12-24 that every finished ticket is released.
- SDK version 0.7.0: a new minor, as 0.5.0 and 0.6.0 were for features. No contract version changed.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-72-app-requires-extension/`

## Version / Tag / Release Commit

| What | Commit | Tag |
| --- | --- | --- |
| Merge of the ticket into `personal` | 43c92403d7 | |
| AutoByteus 1.5.21-beta.9 (version only; no new migration) | 04cb1ac4c7 | `v1.5.21-beta.9` |
| Application SDK 0.7.0, needs AutoByteus 1.5.21-beta.9 | 936aa960a4, merged as b3cce7c033 | `application-sdk-v0.7.0` |

## Checks Before Tagging (on 43c92403d7)

- Licensing, artifact hygiene, `check_secrets.sh v1.5.21-beta.8..HEAD`, release trust, server
  prebuild and build: PASS.
- Extensions catalog: key equal, `voice-input` listed. Applications listing: key equal, a built node
  verifies it (2 entries).
- Grok plan: within the rule before and after; on-demand use unchanged.
- Release smoke: PASS 15 of 15 (claude `haiku`, codex `gpt-5.6-luna`, grok `grok-4.7` on 2.0.25;
  Grok 1.x 1.0.116 and 2.x 2.0.25). Signed-in Grok 2.x turn: PASS.
  Summary: `evidence/delivery/DEL-01-release-smoke.txt`.

## Repository Finalization

- Bootstrap context source: `handoff.md`, `investigation-notes.md`
- Ticket branch: `codex/autobyteus-72-app-requires-extension`
- Ticket branch commit result: `Completed` (8453e9b562)
- Ticket branch push result: `Completed` (also for the SDK dry run)
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No`
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Merge clearance: none needed; the Project Task Manager is told afterwards (`handoff.md`), and was
- Target branch update result: `Completed`
- Merge into target result: `Completed` (43c92403d7, b3cce7c033)
- Push target branch result: `Completed`
- User's checkout of the target branch (`/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-workspace`):
  `Updated` from 6a569d8bd7 to b3cce7c033, then to the commit of this record. Its untracked folders
  are as they were.
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- Method reference / command: `scripts/desktop-release.sh beta --branch finalize/... --no-push`, then
  the push of `personal` and the tag; `pnpm application-sdk:version 0.7.0`, then the merge and the
  `application-sdk-v0.7.0` tag
- Pipelines triggered and their results:

| Pipeline | Run | Result |
| --- | --- | --- |
| Server Docker Release | 51779866879 | Success |
| Android APK Release | 51779866882 | Success |
| Desktop Release | 51779866883 | Success (second attempt) |
| iOS App Store Connect Release | 51779866862 | Success (second attempt) |
| Application SDK Release, dry runs | 51777033798, 51780005104 | `verify` success, publish skipped |
| Application SDK Release, tag | 51789328218 | `verify` and `publish` success |
| Application SDK Release, `personal` | 51789325422 | `verify` success |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Desktop 51779866883, macOS Intel x64 | `Platform` | "The job was not acquired by Runner of type hosted even after multiple attempts"; no step ran | Failed job rerun 12:17Z | Success |
| iOS 51779866862, attempt 1, implementation checks | Unclear in the log, `Platform` after the rerun | `AddedNodeUITests.testOffersTheComputerConnectsOnTapAndOffersItAboveSavedNodes`, `XCTAssertTrue failed` at lines 29 to 31; iOS sources and workflow unchanged since beta.8, which passed | One rerun 12:26Z | The same checks passed on the same commit (FU-008) |

- Published artifacts checked against what the release should produce:
  - `v1.5.21-beta.9` is a pre-release with 30 assets. Every `latest*.yml` (12:45Z) is newer than the
    six server files (11:56Z).
  - Docker `autobyteus/autobyteus-server:1.5.21-beta.9` and `:beta` are one digest (amd64 and arm64);
    `:latest` did not move.
  - npm: the four `@autobyteus/application-*` packages are `latest` 0.7.0; each `dist.integrity`
    equals the sha512 of the tarball `verify` uploaded; from the tagged commit
    `pnpm application-sdk:verify-packed --registry` passed.
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Used`. Beta.9 also releases autobyteus-953, whose "What you need to
  do" section (update the Docker launcher on a computer with Tailscale) was put above the generated
  notes.
- Blocker (if applicable): none

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `autobyteus-worktrees/autobyteus-72-app-requires-extension`
- Worktree cleanup result: `Completed` (this record was committed from a temporary worktree of
  `origin/personal`)
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (`codex/` and `finalize/` branches)
- Remote branch cleanup result: `Completed` (both ticket branches, contained in `personal`)
- Delivery's temporary folders: removed. A 17 MB folder `autobyteus_org/scratch-72` with build logs of
  an earlier stage is left: no report claims it and it is not delivery's.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `release-notes.md`
- Archived release notes artifact used for release/publication: the beta's notes are generated; no
  user action of this ticket
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- No persisted data changes. Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal` and cut a new beta. A published SDK version is deprecated and fixed by
a new one, never unpublished.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after this record is pushed
- Terminal message/reference: `Delivery Completed` to `/solution_designer`
