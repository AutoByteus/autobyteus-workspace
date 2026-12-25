# Delivery / Release / Deployment Report — autobyteus-834, Shared File System

## Result

**Completed (DR-002).** All four steps of REQ-012 are done. Shared File System 1.0.0 is in the public extension list;
a node on the AutoByteus beta installs it with the published file server and shares folders (AC-024).

| Step of REQ-012 | State |
| --- | --- |
| 1. AutoByteus beta | Done in round 1: `v1.5.21-beta.4`; `beta.5` replaced its failed iOS upload |
| 2. macOS questions with the signed beta | Done. Round 1 found two failures (N1-A, N1-B) and held steps 3 and 4; both are fixed (IR-007) and the check passes (API-REV-004, signed `beta.5`, protection on) |
| 3. File server `v0.3.0`, repository rename | Done: the repository is `AutoByteus/autobyteus-file-server`; `v0.3.0` published |
| 4. Extension package, catalog entry, catalog, public install | Done: `shared-file-system-v1.0.0`, catalog released, installed from the public list on two test nodes |

## Release / Publication / Deployment Scope

AutoByteus beta, file server program, extension package and catalog (REQ-012, AC-024, DEC-834-24). Not covered by the
founder's yes, and not done: a stable AutoByteus release, and anything on his own computers.

## Project Release Guide

- Guides: AutoByteus `RELEASE.md` (`56c2cb48ea`), file server `RELEASE.md` (`5ccb9c8`), extensions `RELEASE.md`
  (`4c58c8b`).
- Deviations and additions, round 2:
  1. Added before anything was listed: a rehearsal of the exact package on two test nodes with a list signed with a
     throwaway key and the published `v0.3.0`, and a check of the last stable server against that list. The published
     signed program had never run, and a published tag cannot be moved.
  2. Where the ticket branch already held its target, the `--no-ff` merge commit was made with `git commit-tree`
     (same two parents, the ticket's tree), checked before the push.
- Round 1's three deviations (fresh-start build run by delivery; the "What you need to do" section added to the
  `beta.4` notes although its iOS workflow had failed; step 2 run with an unsigned program and a test list) stand as
  recorded in DR-001.
- Proposed guide fixes: `None`.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Delivery Integration Refresh (round 2)

- Bootstrap base reference: `origin/personal` (AutoByteus), `main` (file server, extensions)
- Latest tracked remote base checked: `origin/personal` `4ecc58c695`; file server `main` and extensions `main` already
  held in their ticket branches
- Base advanced since the previous refresh: `Yes`
- Integration method: `Merge` into the ticket branch: `f022518cb3`, then `4ecc58c695` (another run's `1.5.21-beta.6`
  version bump, which arrived before the push)
- Conflict: one, documents only. Both sides added a Case 68 to `docs/design-cases.md`; both are kept, this ticket's is
  Case 69
- Rerun plan: the ticket's only change outside `tickets/` since the released code is documents, and the new base commits
  reach none of its code. Run: the case numbers in `docs/design-cases.md` are unique (no duplicate). Passed
- Delivery edits started only after the integrated state was current: `Yes`

## Verification

- Evidence judged: `Sufficient`.
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-004, Round 4: Pass, 95.6 %; the published signed
  `1.5.21-beta.5` on a protected macOS virtual machine, Linux machines with the released server package, the extension
  packed from `fc0bbf5`), source review CRR-011, test-code review `Not Applicable` (CRR-012), and my release checks.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (REQ-001, network drives) | `evidence/api-e2e/R3-E44-mac-network-drives.log`, `R3-E45-linux-network-drives.log`, `R3-E44-*.png` | A folder on a network drive is refused in plain words, English and Chinese; an ordinary disk image folder is shared | Proven |
| AC-013 (refused Mac) | `R4-E35-disconnect-while-refused.log` and `R4-E35-02-after-disconnect.png`; `R4-E36`, `R4-E36b`, `R4-E37`, `R4-E38`, `R4-E39`, `R4-E41` logs | Disconnect, Turn off, Remove, quit, kill and Stop sharing all end the connection; the page offers "Connect" again or the row goes. Unmount 0.1 to 10.7 s | Proven, with DEC-834-26, 27 |
| AC-014 | `R4-E35b-03-connect-again.png`, `R4-E39-02-after-start.png`, `R4-E47c-page-after-allow.png` | "Not allowed by macOS" with Disconnect; allowing later reaches "Connected" | Proven |
| AC-002 to AC-012, AC-015 to AC-023 | The report's Acceptance-Criteria Proof | As the report states; round 1 opened the critical ones | Proven |
| AC-024 | `evidence/DEL-R2-00-release-steps.txt`, `DEL-R2-01` to `04` | Installed from the public list on two test nodes; both directions connected, read and written | Proven |

- Citation note: the report's row E35 names a log line `records: []` that no log holds (a script error stands there).
  I judged the case from the page state instead, as the code reviewer asked: the page after Disconnect shows "Connect".
- More evidence requested: `None`
- User check needed: `No`
- Accepted limits: DEC-834-21 (an edit begun less than 0.05 s after another computer's save can remove it and leave a
  NUL byte), DEC-834-23 / FU-834-12 (many small files are slower on a connected Mac), DEC-834-25 (a folder on a network
  drive is refused; macOS's question for a real external disk is untested), DEC-834-26 and 27 (on a Mac that refuses
  access an end can take about 5 s, or about 15 s when another program does not answer macOS's disk service; the empty
  locked folder can stay).
- Not proven, none blocking: both ways to unmount failing (stand-ins only); an Update while macOS refuses; a real NAS;
  an Intel Mac and x86 Linux were not run again in the last round or by delivery.

## Release Decision

- Decision: `Beta` (AutoByteus), then the file server and extension releases
- Decided by: the founder, DEC-834-24 (2026-12-24), for all four steps of REQ-012

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/file_shares.md`,
  `autobyteus-server-ts/docs/design/node_access_model.md`, `autobyteus-web/docs/chat.md`,
  `autobyteus-web/docs/settings.md`, extensions `README.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Path: `tickets/done/autobyteus-834-shared-file-system/`

## Version / Tag / Release Commit

- AutoByteus: `1.5.21-beta.4`, release commit `090d049444`, tag `v1.5.21-beta.4` (round 1)
- File server: `v0.3.0` at `add541d`
- Extension: `shared-file-system-v1.0.0` at `19b833c`; catalog released from `e971730`

## Repository Finalization

- Ticket branch: `codex/autobyteus-834-shared-file-system` in all three repositories
- Privacy check before every push: passed (diffs, 48 new pictures viewed, gitleaks)
- Merge into target and push result: `Completed`
  - AutoByteus `origin/personal`: round 1 `58d0740f99`; round 2 `427c1c59b9`, then this records commit
  - File server `main`: `add541d`
  - Extensions `main`: `19b833c` (package), `e971730` (catalog entry)
- The founder's checkouts (`git merge --ff-only`):
  - `/Users/normy/autobyteus_org/autobyteus-extensions`: updated to `e971730` (clean)
  - `/Users/normy/autobyteus_org/autobyteus-nfs`: updated to `add541d` (untracked `task-plans/` kept). Its remote still
    names the old repository address, which GitHub redirects; delivery did not change it
  - `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`: updated after the push of this report, to the commit
    named in the terminal message
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- AutoByteus `beta.4`: pipelines and artifacts as recorded in DR-001 (desktop, Android, Docker succeeded; the iOS run
  failed on the platform and `beta.5` replaced it).

### Step 3, file server

| What | Run | Result |
| --- | --- | --- |
| `main` CI on `add541d` | `51682277887` | success, attempt 2 |
| Release, `version=0.3.0`, `publish=true` | `51685364405` | success, attempt 3 |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| CI `51682277887` a1, Test (macos-15) | Platform | "The job was not acquired by Runner of type hosted even after multiple attempts"; arm64 capacity notice | Rerun failed job | Success |
| Release `51685364405` a1, Test (macos-15) | Platform | Same | Rerun failed jobs | Success |
| Release `51685364405` a2, Build darwin-arm64 | Platform | Same | Rerun failed jobs | Success |

Published artifacts checked: four archives and `SHA256SUMS`, all checksums OK; both Mac programs pass
`codesign --check-notarization`. `v0.2.1` still downloads through the old and the new repository name.

### Step 4, extension and catalog

- Pins filled from the published `SHA256SUMS` (`b7f97b9`); `npm test` 175 of 175.
- Package run `51690647472`: success. Archive `4a7cd05c…`, equal to its `.sha256`; its five files equal the tagged
  ones.
- Catalog: one entry added, nothing else; release run `51690885726`: success. The public list equals `main` and its
  signature verifies with the repository's key and the app's built-in key.
- Older apps: the last stable server (v1.5.20) lists the entry as needing a newer AutoByteus, refuses to install it,
  and shows the other extensions as before.
- AC-024: with no override on either node, the signed `beta.5` Mac and a Linux node installed from the public list and
  shared a throwaway folder each way (`evidence/DEL-R2-00-release-steps.txt`).
- GitHub shows the "Latest" badge on the new package release, although the workflow publishes with `--latest=false`:
  it badges the newest release when none is flagged. The app reads the fixed `catalog` release, so nothing depends on it.
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Used` for `beta.4`. `release-notes.md` now also holds the two limits found later, for
  the next AutoByteus release that lists the feature.
- Blocker: `None`

## Post-Finalization Cleanup

- File server and extensions: ticket worktrees, local branches, delivery's finalize worktree and branch, and the merged
  remote ticket branches removed (tips `3842a84`, `71889e6`).
- AutoByteus: ticket worktree, local branch and remote branch are removed right after the push of this report, since the
  report is written there; the terminal message states the result.
- Delivery's test virtual machines (`dlv834-mac`, `dlv834-linux`), relay and tunnel: removed; the scratch folder goes
  with the AutoByteus cleanup. Other roles' machines (`linux-c`, `linux-d`, `mac-c`) untouched; `linux-d` is the
  implementer's to delete.

## Escalation / Reroute

`Not applicable.`

## Release Notes Summary

- Release notes artifact: `release-notes.md`
- Release notes status: `Updated`

## Deployment Steps

None. Nodes read the list when Extensions is opened; users choose Install.

## Environment Or Persisted-Data Transition Notes

- Delivery action required: `None`
- Both sides of a pairing need the new AutoByteus for attached files between them (release notes).

## Seen, Not Part Of This Ticket

- A Mac also asks "Allow “AutoByteus” to find devices on local networks?" when it first reaches a node on the local
  network. It is macOS's question for any such connection, not one of the extension's; not looked into.

## Verification Checks — round 1 (N-1), kept

Round 1's check of the signed `beta.5` found: N1-A, after "Don't Allow" Disconnect failed and the connection stayed
stuck; N1-B, a folder on a network volume could not be shared and the page did not say why. Pictures and log lines:
`evidence/DEL-N1-01` to `08`. Both are fixed in IR-007 and checked in API/E2E rounds 3 and 4.

## Rollback Criteria

The extension list can drop the entry by releasing a previous list (needs approval; installed copies stay). A defective
package or program is fixed with a new version; published tags are not moved.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete: `Yes`
- Applicable safe cleanup complete: `Yes`, with the AutoByteus worktree and branches removed after this push
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after the cleanup
