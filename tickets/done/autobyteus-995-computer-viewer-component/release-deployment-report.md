# Delivery / Release / Deployment Report: autobyteus-995

## Release / Publication / Deployment Scope

Merge into `origin/personal`, a new AutoByteus beta, then the application SDK on npm. No stable release. All done.

## Project Release Guide

- Release guide: `RELEASE.md` at the repository root, as on `origin/personal` `cd65def067`
- Deviations from the guide and why: the beta was tagged with the three Codex rows of the release smoke check failed. The user waived them (below).
- Proposed guide fix, not made and not yet asked (also proposed in autobyteus-986): under "Application SDK packages (npm)", Dry run, say that pushing the merge already starts a `verify` run when it touches the workflow's paths.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `cd65def067`
- Latest tracked remote base reference checked: `origin/personal` `cd65def067`
- Base advanced since bootstrap or previous refresh: `No`
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Not needed`
- Integration method: `Already current`
- Integration result: `Completed`
- Rerun plan for the integrated base commits: `Not needed — already current`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Commit IDs Changed At Delivery

FU-001 named two private applications and this repository is public. Before anything was pushed, that one row was reworded in the commit that added it; the commits after it were rebuilt with the same authors, dates and messages. `git diff` between the old and new heads lists `follow-ups.md` only. Earlier reports cite the old IDs:

| Cited in earlier reports | On the branch now |
| --- | --- |
| `96756a27e9` | `b2124c1f90` |
| `9f39d203fe` | `67eb33dc03` |
| `86b79c181f` | `b98b74594a` |
| `3cefa401fd` | `9ab734131e` |
| `e047fd4cc9` | `7e0790db6a` |
| `4c948653a4` | `e2df53d9dd` |

The product commits (`3736f57a6c` to `ee8048cb1a`) are unchanged. All 41 pictures in the ticket folder were also looked at: test screens only. Separately, and not changed by this ticket: 73 files of earlier tickets already on public `personal` name one of those applications.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-001, Pass, 95%), its cases and evidence files; `api-e2e-test-review-report.md` (CRR-002); `code-review-report.md` (CRR-001)

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-002, AC-003, AC-004, AC-008 | API-09 probe results (Chromium, WebKit), API-10 `API-10-13-14-desktop-journeys.txt` | `Result: Pass, 16/16 cases` in both; on a real computer: View only reaches nothing, typed text and Escape arrive in control, Give back stops it, maximized and restored | `Proven` |
| AC-002 (clipboard) | API-11 `API-11-clipboard-desktop.txt` | `clipboard-read` `denied` in the application frame | `Proven` |
| AC-005, AC-006 | API-15 `API-15-android-journeys.txt`, API-17 | the `MARK ok` lines: the phone's viewer opens in control from Take over and in view from Maximize and a tap; the page says View only after leaving | `Proven` |
| AC-007 | API-10/13/14 journeys, API-15 | "This computer was removed" without Try again; "Too many screens are open. Close one first." with Try again | `Proven` (one phone path reads "can't be shown", accepted by the design, FU-005) |
| AC-009 | the pictures against `evidence/prototype/desktop.png` | the same bar, texts, buttons and frame | `Proven` |
| AC-010 | API-07 `API-07-public-type-surface.txt` | `removed public entries or names: 0`, `differing: 0` | `Proven` |
| AC-011 | API-05, API-16 | Computer Desk has no controls or messages of its own; the guide shows the viewer first | `Proven` |

- More evidence requested: `None`
- User check needed: `No`
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Beta`, then the application SDK packages on npm
- Decided by: the user, 2026-12-28 (DEC-002 in `requirements-doc.md`)
- Release smoke waiver, the user's words at delivery, 2026-12-28: "so I don't have for codex usage now waive for codex and grok if both has no limits". Read as: Codex is waived for this release (no usage left); Grok is waived only if it has no limit. Grok's limit was checked and it has headroom, so Grok is tested.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-995-computer-viewer-component`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-995-computer-viewer-component`

## Version / Tag / Release Commit

| Release | Commit | Tag | Published (2026-12-28) |
| --- | --- | --- | --- |
| AutoByteus `1.5.22-beta.4` (pre-release) | `f494a373d5` | `v1.5.22-beta.4` | by 22:40 UTC |
| Application SDK `0.9.0`, needs AutoByteus `1.5.22-beta.4` or later | `464b25364b` (version commit `cf8f48539d`) | `application-sdk-v0.9.0` | by 22:57 UTC |

## Repository Finalization

- Ticket branch: `codex/autobyteus-995-computer-viewer-component`
- Ticket branch commit result: `Completed`, tip `c4a10867fd`
- Ticket branch push result: `Completed`, after the secret gate and the privacy check (11 commits, identities all `@localhost`)
- Finalization target: `origin`, `personal`
- Target advanced after verification: `No`
- Merge into target result: `Completed`, `f9fb90fca0` (`--no-ff`, tree equal to the ticket tip)
- Push target branch result: `Completed`, then `f494a373d5` (beta release commit) and `464b25364b` (SDK merge)
- User's checkout (`autobyteus-workspace-superrepo`): updated by fast-forward to `464b25364b`; his 58 uncommitted entries untouched, no collision. Fast-forwarded once more after the commit of these records
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide` (`scripts/desktop-release.sh beta`; SDK tag `application-sdk-v0.9.0`)

### Checks before the beta tag (on `f9fb90fca0`)

- `check_licensing.py`, `check_repository_artifact_hygiene.py`, secret gate `v1.5.22-beta.3..HEAD`: pass.
- Extensions catalog and applications listing: the built-in keys equal the repositories', the assets are present, a built node verifies the released listing.
- `release_smoke.py`: **FAIL**, on the three Codex rows only, each "You've hit your usage limit". Passed: Claude (3 rows), Grok 2.0.30 (3), Grok 1.x and 2.x with a local model, Antigravity (2), AutoByteus (2).
- Signed-in Grok check: pass (1 test; turn completed, totals equal). Grok usage within the limit, on-demand use unchanged.
- **User's waiver, verbatim: "so I don't have for codex usage now waive for codex and grok if both has no limits".** Codex is waived for this release. Grok had usage left, was tested and passed, so nothing of Grok is waived.

### Pipelines

| Workflow | Run | Result |
| --- | --- | --- |
| Server Docker Release | 52384760648 | success |
| Android APK Release | 52384760612 | success |
| iOS App Store Connect Release (TestFlight) | 52384760552 | success |
| Desktop Release | 52384760555 | success on attempt 3 |
| Application SDK verify, ticket branch | 52382018601 | success |
| Application SDK verify, release branch | 52384912956 | success |
| Application SDK verify, `personal` push | 52401188077 | success |
| Application SDK release, tag (verify and publish) | 52402186680 | success |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| 52384760555 attempt 1, macOS ARM64 and Intel x64; attempt 2, Intel x64 | `Platform` | cancelled with 0 steps, no hosted runner picked them up | automatic rerun of failed jobs | ARM64 passed on attempt 2, Intel on attempt 3 |

### Published artifacts checked

- Beta: pre-release with 30 assets, the same set of names as `v1.5.22-beta.3`; server package signatures and digests, APK digest, updater manifests (newer than the server files) and Windows Linux archive parts check out. Docker `:beta` is the new image (amd64, arm64). GitHub "Latest" and Docker `:latest` are still 1.5.21.
- SDK: the four packages are `0.9.0` and `latest` on npm; each `dist.integrity` equals the sha512 of the tag run's tarball; `verify-packed --registry` from the tagged commit passed. That check does not load the new entry, so it was checked by hand: a clean npm install of the frontend SDK imports `./computer-viewer` and `mountComputerViewer` is a function.
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Used` (published on `v1.5.22-beta.4`)

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `autobyteus-worktrees/autobyteus-995-computer-viewer-component`
- Worktree cleanup result: `Completed`
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (`codex/…`, two `finalize/…`, `release/application-sdk-0.9.0`, all merged; the local backup ref of the reworded commits too)
- Remote branch cleanup result: `Completed` (`ls-remote` shows neither branch)
- Also removed: the delivery's release-smoke temporary folder; its scratch folder is removed last
- Left in place, other roles': `/tmp/a995-impl`, `/tmp/a995-proto`, `/tmp/a995-hard.txt`, `/tmp/a995-run.txt`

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
