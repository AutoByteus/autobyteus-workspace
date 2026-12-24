# Delivery / Release / Deployment Report — autobyteus-834, Shared File System

## Result

**Blocked, partial release.** Steps 1 and 2 of REQ-012 are done. Steps 3 and 4 were not started: the check of step 2
found two failures that would be published with the file server program and the extension.

| Step of REQ-012 | State |
| --- | --- |
| 1. AutoByteus beta | Done: `v1.5.21-beta.4` (published; its iOS upload failed on the platform and `beta.5` replaced it) |
| 2. macOS questions with the signed beta | Done with `v1.5.21-beta.5`: the network question is as designed and a later "allow" works without a restart. The external-disk question could not be checked. Two failures found (N1-A, N1-B) |
| 3. File server `v0.3.0` and repository rename | **Not started.** Nothing tagged, released or renamed |
| 4. Extension package, catalog entry, catalog, public install | **Not started.** AC-024 is not proven |

The stop condition named for step 2 ("the questions differ from the extension page's sentences") was **not** met: the
network question matches. I held step 3 for N1-A and N1-B, because a published tag cannot be moved and the extension
list has no beta. Whether to release with them is not a delivery decision; if the answer is yes, steps 3 and 4 continue
from here with nothing to redo.

## Release / Publication / Deployment Scope

AutoByteus beta, file server program, extension package and catalog (REQ-012, AC-024, DEC-834-24). Not covered by the
founder's yes: a stable AutoByteus release, and anything on his own computers.

## Project Release Guide

- Guides: AutoByteus `RELEASE.md` (`56c2cb48ea`), file server `RELEASE.md` (`5ccb9c8`), extensions `RELEASE.md`
  (`4c58c8b`).
- Deviations from the guides and why:
  1. The fresh-start build (required by `TESTING.md` for build inputs) had not been run before delivery; delivery ran it
     on the integrated state, and it passed.
  2. The "What you need to do" section was added to the published `beta.4` notes although its iOS workflow had failed.
     The other three had succeeded. The 30 assets are unchanged.
  3. Step 2 used a file server program built locally and **unsigned**, and a test extension list signed with a throwaway
     key, both through the override settings: neither is released yet, and the signed test build had not finished.
- Proposed guide fixes: `None`.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` (AutoByteus), `main` (file server, extensions)
- Latest tracked remote base reference checked: `origin/personal` `cb88731622`
- Base advanced since bootstrap or previous refresh: `Yes`
- New base commits integrated into the ticket branch: `Yes` (another ticket's records only)
- Local checkpoint commit result: `Completed` (`8b65e004ad`, the reviewer's files)
- Integration method: `Merge` (`d22c1200ad`)
- Integration result: `Completed`
- Rerun plan for the integrated base commits: the new commits are records only, so no earlier result is reached and no
  group reruns. The fresh-start build above was run in addition.
- Post-integration verification result: `Passed`. Fresh clone: hygiene, licensing, install and production build passed;
  typecheck at its baseline (0 production errors, 85 test-file errors in 35 files).
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient` for finalization (AC-001 to AC-023). The release check then found two failures on paths
  those cases do not cover (below).
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-002, 94.6 %, below the 95 % target for
  FU-834-11), its Cases and Acceptance-Criteria Proof; test-code review and source review reports; the integrated-state
  build above.

| Acceptance-Criteria ID | Cases And Files Checked (`evidence/api-e2e/`) | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `R2-E01-share-connect.log`, `E01-05-office-shared.png` | A folder shared and used at the same path | Proven |
| AC-003, 004, 005 | `E14-security.log`, `R2-E31-node-access.log`, `R2-E29-mac-other-account.log` | Only the paired computers and the owner's account get in | Proven |
| AC-006 | `R2-E01-share-connect.log`, `R2-E01-mac-password-window.png`; step 2 below | One password window | Proven; the signed app's question is N-1 |
| AC-007, 008 | `E15-helper.log`, `R2-E03-mac-files-and-times.log` | Helper and file behaviour as required | Proven |
| AC-009 | `R2-E27-mac-edit-after-save.log`, `R2-E28-git-commit-after-another.log`, `R2-E20-three-computers.log`, `R2-E32-mac-agent-edit-and-commit.log` | Others' saves are seen | Proven; Accepted Risk (DEC-834-21) |
| AC-010, 011, 012 | `R2-E08-storage-away-mac.log`, `R2-E09-pulled-disk-mac.log`, `E05c-force-kill-restart.log` | Loss and return handled | Proven |
| AC-013 | `E07a-disconnect-off.log`, `R2-E31-unpair-open-share.log` | Disconnect and unpair end access | Proven with access allowed by macOS; **fails when macOS refuses it** (N1-A) |
| AC-016 | `E10-files-by-reference.log` | Files passed by reference | Proven |
| AC-022 | `E04-agents-storage-away.log`, `E04-02-claude-away.png`, `E04-03-second-agent-refused.png`, `R2-E30-*.png` | Agents get errors, not wrong writes | Proven |
| AC-002, 014, 015, 017 to 021, 023 | Rows of the report's proof table; files not opened by delivery | — | Proven by the report |
| AC-024 | Release steps | Step 1 done; steps 3 and 4 not started | **Not Proven** |

- More evidence requested: `None`
- User check needed: `No`
- Accepted limits: DEC-834-21 (an edit begun less than 0.05 s after another computer's save can remove it and can leave
  a NUL byte), DEC-834-23 / FU-834-12 (many small files are slower on a connected Mac).
- Not covered by any test: a real x86-64 computer, USB disk, Tailscale account, slow network or phone. The phone app has
  no Shared File System group.

## Release Decision

- Decision: `Beta` (AutoByteus), then the file server and extension releases
- Decided by: the founder, DEC-834-24 (2026-12-24), for all four steps of REQ-012

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/file_shares.md`,
  `autobyteus-server-ts/docs/design/node_access_model.md`, `autobyteus-web/docs/chat.md`,
  `autobyteus-web/docs/settings.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `No` — the release is not complete
- Path: `tickets/in-progress/autobyteus-834-shared-file-system/`

## Version / Tag / Release Commit

- AutoByteus: `1.5.21-beta.4`, release commit `090d049444`, tag `v1.5.21-beta.4` (pushed 15:15:43Z).
- File server, extensions: no tag.

## Repository Finalization

- Ticket branch: `codex/autobyteus-834-shared-file-system` in all three repositories
- Ticket branch commit and push result: `Completed` (AutoByteus `4e977c18ee`, extensions `445864b`, file server
  `dc633cd`)
- Privacy check before pushing: passed (diffs and 99 pictures; gitleaks findings in file server tests are made-up
  constants)
- Target advanced after verification: `No` before the merge
- Merge into target and push result: `Completed`
  - AutoByteus `origin/personal`: merge `58d0740f99`
  - Extensions `main`: merge `b3ec7c6`
  - File server `main`: `80d22c0`
- The founder's checkouts (`git merge --ff-only`, uncommitted files kept):
  - `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`: updated to `27117a8afd` (53 uncommitted files kept);
    updated once more after the push of this report, to the commit named in the terminal message
  - `/Users/normy/autobyteus_org/autobyteus-extensions`: updated to `b3ec7c6`
  - `/Users/normy/autobyteus_org/autobyteus-nfs`: updated to `80d22c0` (untracked `task-plans/` kept)
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- Checks before tagging on `58d0740f99`: all passed (signing readiness, secret gate, hygiene, licensing, frozen
  install, release smoke for claude, codex, grok, antigravity and autobyteus, signed-in Grok 2.x turn, extensions
  catalog check, applications listing check). Application SDK release run `51610423122` (verify only): success.
- Pipelines of `v1.5.21-beta.4`:

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop release | `51612732921` | success, attempt 1 |
| Android | `51612733025` | success, attempt 1 |
| Server Docker | `51612732879` | success, attempt 1 |
| iOS App Store Connect | `51612732920` | **failed, attempt 1; not rerun** |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| iOS `51612732920` attempt 1, "Build And Test iOS App" | Platform | "The job was not acquired by Runner of type hosted even after multiple attempts" (0 steps) | **Not rerun.** `v1.5.21-beta.5` (iOS run `51618791087`, attempt 4: success, build 428) holds the same native sources with a newer demo bundle. A rerun would upload build 427, older, after the newer one | Nothing uploaded by `beta.4`; replaced by `beta.5` |
| File server `main` CI `51612834647` attempt 1 | Platform | Runner not acquired | Failed job rerun | Success, attempt 2 |
| File server signed test build `51612868576` (`publish=false`), attempts 1 to 3, "Test (macos-15)" | Platform | Runner not acquired; Apple silicon capacity notice | Failed jobs rerun each time | Attempt 4: both tests and three of four builds passed; `darwin-arm64` waited for a runner and **I cancelled the run**, since step 3 stops. No signed program was checked |

- Published artifacts of `beta.4` checked: pre-release, 30 assets, update files correct, GitHub "Latest" still `v1.5.20`;
  Docker `1.5.21-beta.4` at `sha256:41f8028d9fd4`, `:latest` unchanged.
- File server: the repository is still `AutoByteus/autobyteus-nfs`; latest release still `v0.2.1`.
- Release/publication/deployment result: `Partial`
- Release notes handoff result: `Used` for `beta.4` (the "What you need to do" section)
- Blocker: N1-A and N1-B below.

## Post-Finalization Cleanup

- Ticket worktrees and branches in all three repositories: **kept**, since the ticket continues.
- Temporary finalize worktrees and local finalize branches made by delivery: removed.
- Test virtual machines `dlv834-n1` and `dlv834-n2`, the relay and the scratch folder: removed. API/E2E's machines
  (`linux-c`, `linux-d`, `mac-c`) untouched.

## Escalation / Reroute

- Classification: `Design Impact` (N1-A); N1-B is a defect in the file server program, or a missing requirement if a
  folder on a network volume is not meant to be shareable.
- Recommended recipient: `/solution_designer`
- Why final handoff could not complete: steps 3 and 4 wait for a decision or a fix.

## Release Notes Summary

- Release notes artifact: `release-notes.md`
- Release notes status: `Updated`

## Deployment Steps

None.

## Environment Or Persisted-Data Transition Notes

- Delivery action required: `None`

## Verification Checks — step 2 (N-1)

Test Mac: virtual machine, macOS 26.6.2, System Integrity Protection on (Gatekeeper off in the base image).
App: the published **`1.5.21-beta.5`**, signed and notarized. Second virtual machine as the storing computer. Log lines:
`evidence/DEL-N1-08-log-lines.txt`; pictures `evidence/DEL-N1-01..07`.

| Question | What happened |
| --- | --- |
| Install | Settings → Extensions lists Shared File System 1.0.0 from the test list; it installs and turns on |
| Network question (connecting computer) | **As designed:** "“AutoByteus” would like to access files on a network volume." (01). Asked at Connect, and at app start for a saved connection |
| External disk question | **Not checked.** A disk image is not treated as a removable volume (no question, no request; 07), and this VM tool cannot attach a USB disk. The page's external-disk sentences are unproven |
| Page after "Don't Allow" | The designed sentences (03). macOS labels the place "Files **&** Folders → AutoByteus → Network Volumes"; the page says "Files **and** Folders" |
| Later "allow", without restart (O-1) | **Works.** The page reached "Connected" by itself; the terminal read the file; a server process that had **already been refused** listed the files again, including one added meanwhile (04). The Files panel needed a window reload |
| What macOS says on "allow" | "“AutoByteus” will not have access to files on network file shares until it is quit." [Quit & Reopen] [Later] (02). "Later" was enough in this run; "Quit & Reopen" was not tried |

### N1-A — after "Don't Allow", Disconnect fails and the connection is stuck (REQ-009, AC-013)

- Steps: connect, choose "Don't Allow" (the highlighted button), press Disconnect.
- Seen (05): "Connecting…" with "It didn’t work. View log has the details.", no Disconnect button; the folder stays
  mounted and answers "Input/output error"; unchanged after more than a minute, **and after allowing it afterwards**.
- Log: `17:53:56.413 disconnect failed: unmounting failed`; kernel `umount(3096) deny(1) file-unmount
  /Volumes/autobyteus-files/netq`. macOS raises no question for an unmount.
- Where: `shared-file-system/server/index.mjs`, `unmount()` (`umount -f` run by the app). By the code, turning the
  extension off or removing it takes the same path; not tried.
- Way out found: allow it, quit AutoByteus from the menu, open it again. Quitting while still refused was not tried.
- Related (a state I produced by killing the app with a folder mounted and resetting the permission): the extension
  retried about once a second, "A connection failed: unmounting failed", with no question, until the folder was
  unmounted by hand. With the permission allowed, the same cleanup at start works.

### N1-B — a folder on a network volume cannot be shared, and the page does not say why

- Steps: choose a folder on a mounted NFS volume (not the whole volume, which is refused as designed) and press Share.
- Seen (06): "It didn’t work. View log has the details."
- Log: `share failed: autobyteus-file-server: diskutil did not describe a volume: exit status 1`
  (`diskutil info` exits 1, "Could not find disk", for a network volume).
- Where: file server `internal/folder/check.go` / `system_darwin.go`. REQ-001's refusals do not name network volumes, so
  either it should work or be refused in plain words. SMB was not tried.

Seen once and not looked into: at start the app logged that `kTCCServiceAppleEvents` requires an entitlement it lacks.

## Rollback Criteria

`beta.4` and `beta.5` are pre-releases; fix forward with the next beta. Nothing else was published.

## Final Status

- Verification complete: `Yes` for AC-001 to AC-023 (N1-A qualifies AC-013); AC-024 `No`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete: `No`
- Applicable safe cleanup complete: `Yes`
- Unresolved blocker: N1-A, N1-B (decision or fix before steps 3 and 4)
- Successful terminal package eligible for return: `No`
- Terminal package sent to the Solution Designer: `No` — a blocked result is returned instead
