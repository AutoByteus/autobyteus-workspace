# Release Report — autobyteus-1020: AutoByteus v1.5.22-beta.7 and Application SDK 0.10.0

## Release / Publication / Deployment Scope

- Request: `Release Requested` ([release-request.md](release-request.md)), from Ryan through the project task manager and the
  Solution Designer. Work already merged; no software change. `task_size`, `architectural_risk` and review route:
  `N/A — release request`.
- To do: the next AutoByteus beta after v1.5.22-beta.6; then the Application SDK 0.10.0, not waiting for a held-up beta.
- Limits kept: no stable release, no application released, Ryan's running AutoByteus not restarted or updated.
- Added by the Solution Designer during the work: carry the local commit `6377e29e6d` (two autobyteus-827 ticket
  documents) into `origin/personal`, then fast-forward Ryan's checkout only if every uncommitted and untracked file is
  kept.

## Project Release Guide

- Release guide: `RELEASE.md`, revision `31fc108e61` (2026-12-27).
- Deviations from the guide and why: `None`.
- Proposed guide fixes: `None`.

## Handoff Summary

- `N/A — release request` (no validated package): no handoff summary and no docs sync report.
- Delivery revision record: [delivery-revision-record.md](delivery-revision-record.md), `DR-001`.

## Initial Delivery Integration Refresh

- Bootstrap base: `origin/personal` `ae0a702392`; the beta was cut from that commit.
- Records branch: `codex/autobyteus-1020-beta-and-application-sdk`. After the releases `origin/personal` `9e637a8631`
  was merged into it (`f1ec1f0d70`, no conflict).
- Rerun plan for that merge: nothing. The branch adds only documents, so no test on it meets the other tickets' code.

## Verification

A release request has no change to prove; the release guide's checks are the verification. All ran on `ae0a702392`.

| Check | Result |
| --- | --- |
| Tickets since v1.5.22-beta.6 (`git log --merges --first-parent`) | only autobyteus-1002 (`f4e508abb8`) |
| Fresh install, server `prebuild` and `build` | pass |
| Licensing, repository hygiene | pass |
| Secret gate, `v1.5.22-beta.6..HEAD` | pass (26 commits) |
| Extensions catalog | built-in key matches the repository's; catalog and signature published; lists `voice-input` |
| Applications listing | key matches; `status: verified entries: 2` |
| Desktop signing readiness (`check-release-trust.mjs`) | exit 0 |
| Release smoke | **PASS**, exit 0, all 15 rows (Claude 3, Codex 3, Grok 3, Grok 1.0.122 and 2.0.31 real CLI with a local model, Antigravity 2, AutoByteus 2); models haiku, gpt-5.6-luna, grok-4.7; live 134 s, antigravity 19 s, autobyteus 8 s, grok-versions 422 s. No waiver |
| Separate signed-in Grok 2.0.31 turn | exit 0; 1 passed, 6 skipped; marker present, the tool call passed, totals and calls equal, turn completed |
| Plan headroom | checked before and after the live runs; no on-demand spend |
| Build-only release run | not needed: no workflow, packaging, lockfile or build-script file changed since v1.5.22-beta.6 |
| Not tested locally | signing and notarization (release runners only) |

## Release Decision

- Decision: `Beta` and the Application SDK packages.
- Decided by: Ryan, "ask it to do the release for beta and also application SDK" (release request).

## Docs Sync Result

- `N/A — release request`. The SDK release's own row and paragraph in `docs/custom-application-development.md` are
  part of its release commit.

## Version / Tag / Release Commit

### AutoByteus v1.5.22-beta.7

- Tags fetched right before cutting; `release_versions.py next-beta`: `1.5.22-beta.7`.
- Release commit `7c1708ef9f` (only `autobyteus-web/package.json`), annotated tag `v1.5.22-beta.7`; pushed
  `ae0a702392..7c1708ef9f` to `personal`, then the tag.

### Application SDK 0.10.0

- Version chosen by the Solution Designer (a new manifest field, and a type removed). `pnpm application-sdk:version
  0.10.0` gave minimum AutoByteus **1.5.22-beta.6**, as the request expected. Contract versions unchanged: manifest 5,
  frontend SDK 7, backend definition 7, bundle 1.
- Release commit `0f619e495c` on `release/application-sdk-0.10.0`; branch run 52563105616: verify passed, publish
  skipped. Merged `--no-ff` as `4e280e8809` (same tree), pushed to `personal`.
- Annotated tag `application-sdk-v0.10.0` on `4e280e8809`.

## Repository Finalization

- Carried commit: `6377e29e6d` merged into the records branch as `c10bb182ab` (`git merge --no-ff`); identity check and
  secret gate pass.
- Ticket moved to `tickets/done/autobyteus-1020-beta-and-application-sdk/`; records commit `6829781730`; secret gate and
  identity check pass; repository hygiene pass.
- Records branch pushed, then merged `--no-ff` into a finalize branch from `origin/personal` `9e637a8631` as
  `94bbc65b28` and pushed to `personal`. `6377e29e6d` and autobyteus-1002's "Sent" column are on it.
- User's checkout (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`, on `personal`): **updated** from
  `6377e29e6d` to `94bbc65b28` with `git merge --ff-only --no-overwrite-ignore origin/personal`. Before it: no local
  commit the remote lacked, and no modified, untracked or ignored file among the incoming paths. After it: the 12
  modified and 2626 untracked files have the same content (sha256 of each before and after). No stash, reset or clean.
  It is fast-forwarded once more to the commit holding this final record.
- Repository finalization status: `Completed`.

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: Project Release Guide (tag push for both).
- Pipelines:

| Release | Workflow (run) | Result |
| --- | --- | --- |
| Beta | Server Docker Release (52562852647) | success, attempt 1 |
| Beta | Android APK Release (52562852372) | success, attempt 1 |
| Beta | Desktop Release (52562852393) | success, attempt 5 |
| Beta | iOS App Store Connect Release (52562852486) | success, attempt 2 |
| SDK | release-application-sdk, tag (52564207887) | success: "Verify the four packages", "Publish to npm" |

### Failed jobs

| Failed Run And Job | Classification | Log Line That Shows The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Desktop 52562852393 attempt 1: Build macOS ARM64 (162635503276), Build macOS Intel x64 (162635503409) | `Platform` | "The job was not acquired by Runner of type hosted even after multiple attempts" (no step ran) | `gh run rerun --failed` | Intel passed on attempt 2; ARM64 not picked up again |
| Desktop 52562852393 attempts 2, 3, 4: Build macOS ARM64 (162645709361, 162666337110, 162676657064) | `Platform` | the same line, with GitHub's notice "Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times" (no step ran) | `gh run rerun --failed` after each | picked up on attempt 5 at 18:44; build, signing check and publish passed |
| iOS 52562852486 attempt 1: Build And Test iOS App (162636510389) | `Platform` | the same line (no step ran) | `gh run rerun --failed` | passed on attempt 2 |

### Published artifacts

- Beta [v1.5.22-beta.7](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.22-beta.7), complete at
  19:20; publication check PASS (exit 0):
  - pre-release, not a draft; 30 assets, all uploaded, the same set of names as beta.6;
  - every `latest*.yml` is newer than all six server package files;
  - both server packages: signature verifies against the repository's key, version 1.5.22-beta.7, level 4, archive
    digest and size match;
  - the APK's `.sha256` matches; macOS and Linux updater files name present files with matching sizes; the Windows
    updater file states no size, so the `.exe` was downloaded: its sha512 equals `latest.yml`'s;
  - Windows Linux archive: both parts' bytes and sha256 match and add up to the total;
  - Docker Hub `autobyteus/autobyteus-server`: `1.5.22-beta.7` and `:beta` are one image
    (`sha256:93a97e9c223a…`, amd64 and arm64); `:latest` is still 1.5.21; GitHub "Latest" is still v1.5.21;
  - iOS: the "Archive And Upload To App Store Connect" step passed. Processing in App Store Connect was not checked
    (it needs the Apple account).
- Application SDK 0.10.0, checked from the tagged commit:
  - npm serves 0.10.0 for all four packages (some minutes after the publish job, as the guide describes).
  - `pnpm application-sdk:verify-packed --registry`: exit 0, "the registry packages at 0.10.0 install, create a starter,
    typecheck, test, pack, validate and release".
  - `dist.integrity` equals the sha512 of the run's `application-sdk-tarballs` for all four packages.
  - Loaded by hand: `parseApplicationTranslations` is exported, accepts `zh-CN` and refuses `zh_CN`; contract versions
    5 / 7 / 7 / 1; no published type names `ApplicationLaunchIssueCause`; the devkit's minimum is `1.5.22-beta.6`.
- Application SDK notes (tag message and compatibility document): the `translations` field, the removed type
  `ApplicationLaunchIssueCause` with its `cause` field, and that `requireRunnable` checks only what is saved.

## Release Notes Summary

- Beta notes: [release-notes.md](release-notes.md). No ticket in this beta has its own "What you need to do" section;
  its lines are the computer-and-node warning kept from beta.6, the oldest-version line, the phone line and the SDK line.
- Status: `Updated`. Put on the release after all four workflows succeeded, above one "Full Changelog" line (the
  generated notes repeated it), and read back.

## What Is Not In This Beta Or This SDK

Merged into `personal` after the beta was cut (17:22), so in neither v1.5.22-beta.7 nor SDK 0.10.0:

- autobyteus-152 (dead-exports sweep, merged 17:26);
- autobyteus-1003 (application page language, merged 19:06). It changes the contracts and frontend SDK sources, so
  applications get it with a later SDK release, after an AutoByteus release that carries it.

## Environment Or Persisted-Data Transition Notes

- `None`: the release script recorded no new app-data migration.

## Deployment Steps

- `None` beyond publication. No node, computer or application was updated.

## Rollback Criteria

- Never move or delete `v1.5.22-beta.7` or `application-sdk-v0.10.0`. Beta: revert on `personal` and publish a newer
  version. SDK: `npm deprecate` the bad version and publish a new one.

## Post-Finalization Cleanup

- Remote branches `codex/autobyteus-1020-beta-and-application-sdk` and `release/application-sdk-0.10.0`: deleted after
  each tip was confirmed on `personal`; `git ls-remote` shows neither.
- Local branches `codex/autobyteus-1020-beta-and-application-sdk`, `release/application-sdk-0.10.0`,
  `finalize/application-sdk-0.10.0`: deleted.
- Ticket worktree, `finalize/autobyteus-1020` and the scratch folder `/tmp/dlv1020`: removed right after this record
  commit.
- The background watch, rerun and keep-awake tasks have all ended.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release complete: `Yes` (beta and Application SDK)
- Applicable safe cleanup complete: `Yes`, with the removals named above following this commit
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: right after this record commit
