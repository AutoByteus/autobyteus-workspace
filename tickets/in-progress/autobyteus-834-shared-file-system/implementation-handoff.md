# Implementation Handoff — autobyteus-834: the Shared File System extension

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large / High); Pass,
  ARCH-REV-009 (10 / 10, no findings), design SR-013.
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: the approved screens `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-file-system-834/ui-ux-spec.md` @ `0c0a91d7`; `probes/`, `evidence/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `design-review-report.md` (ARCH-REV-009). SR-013 answers the two failures delivery found with
  the signed beta, N1-A and N1-B (`release-deployment-report.md`, DR-001), and `evidence/18-unmount-when-macos-refuses.txt`.

## Current Implementation Summary

The feature is built in three repositories. IR-001 to IR-005 passed source review (CRR-006) and API/E2E (API-REV-002;
CRR-007 for the test it added). Delivery merged all three and released AutoByteus as a beta, and held the file server and the extension
(DR-001). **IR-006 builds SR-013** in those two:

1. **Disconnect, Turn off and Remove work after "Don't Allow"** (N1-A): when `umount -f` leaves the folder mounted,
   macOS's disk service takes it away, and a refused folder is unmounted while its stream is still there.
2. **A folder on a network drive is refused with its own sentence** (N1-B).
3. The page writes "Files & Folders" as macOS does (English).

**No AutoByteus code changed.** IR-006 has not been source reviewed or run by API/E2E. Nothing was released, published or
renamed, and nothing was mounted or installed on this Mac or on the founder's machines.

| Repository | Worktree | Branch `codex/autobyteus-834-shared-file-system` | Head | Target at this handoff |
| --- | --- | --- | --- | --- |
| AutoByteus (ticket documents only) | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system` | same | the commit of this handoff | `origin/personal`, 0 behind |
| Extensions | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-834-shared-file-system` | same | `b56bb72` | `origin/main` `b3ec7c6` (delivery's merge, taken first), 0 behind |
| File server (today `autobyteus-nfs`) | `/Users/normy/autobyteus_org/autobyteus-nfs-worktrees/autobyteus-834-shared-file-system` | same | `3842a84` | `origin/main` `80d22c0` (delivery's merge, taken first), 0 behind |

- Implementation cycle: Rework (design revision SR-013)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-006`
- Related solution revision IDs: `SR-013`
- Related architecture-review revision IDs: `ARCH-REV-009`
- Related code-review revision IDs: `CRR-006`, `CRR-007`
- Related API/E2E revision IDs: `API-REV-002`
- Related delivery revision IDs: `DR-001`
- Triggering finding IDs: `N1-A`, `N1-B` (delivery)

### SR-013, built in IR-006

`E:` = extensions `shared-file-system/`, `F:` = file server.

| Part | What Changed | Where |
| --- | --- | --- |
| Unmounting on a Mac | `/sbin/umount -f`; if the folder is still mounted, `/usr/sbin/diskutil unmount force <folder>`; an error only if it is mounted after both. One function, so Disconnect, Turn off, Remove, quit, a new mount and the clearing at start all get it | `E:server/index.mjs` (`unmount`) |
| The disk service is a host command | `diskutil`, beside `umount`, so tests replace it | `E:server/index.mjs` (`thisComputer`) |
| A refused connection | `release` unmounts before the stream ends; if both ways fail, stream, door and record stay, and the row keeps Disconnect. All other connections keep their order | `E:server/index.mjs` (`release`) |
| A look cut off by Disconnect (decision q) | It was read as "allowed", so a second press would have ended the stream first. It now changes nothing | `E:server/index.mjs` (`look`) |
| Network drive | `Check` refuses `networkDrive` with the path, from the mount list: a mount that is not local on a Mac; the design's eleven types on Linux. The path's links are followed; on a Mac letter case is ignored | `F:internal/folder/check.go` (`onNetworkDrive`) |
| Page | The sentence in English and Chinese, its entry in `FOLDER_REFUSALS`, "Files & Folders" | `E:ui/words.js`, `E:ui/page.js` |
| Documents | The refusal in both `README.md`; the disk service in the extensions `README.md` | |

The network check runs before "no disk at this place" as well as before "a whole disk" (decision r): the older check
reads a folder under `/mnt`, which would wait on a drive that does not answer.

### Decisions the design did not settle

| # | Decision |
| --- | --- |
| a | A stream opened for files answers `{ instance }`. |
| b | After `folderGone` the connected side unmounts and mounts again when the folder is back. |
| c | Records exist but the shared location is not ready (the helper or folder is gone): the one step is asked again. |
| d | `share` and `connect` answer once the step is shown; the work goes on behind the page. |
| e | The name of an ended share is given up when another share or connection wants it. |
| f | The extension's server part is one file, about 1,470 lines (that repository's convention, as the design says). |
| g | `scripts/lib/extension-package.mjs` in the extensions repository also changed (it must accept the new role). |
| h | The page gets `used` on a row, and `name` and `folder` with a failed Share. |
| i | The page is `words.js` (sentences) and `page.js`. |
| j | `ExtensionManager` got an `installedProvider` question; the skill registry and the received-files wire types got files of their own. |
| k | In another computer's window the menu names the own share's computer by its node name, not "This computer". |
| l | Menu lines for states the screens do not show: folder gone "Its folder isn’t there any more", ended "No longer shared", connecting and starting show the path. |
| m | The standalone application host passes `ownNodeId` to `FileShares` (one more import edge). |
| n | The own share is recorded and reported by its real folder, so the page's Folder field shows the real path. |
| o | Records and the program are flushed to the disk before they are renamed into place. |
| p | (IR-004) "The same create" is told by the file's birth time too: ext4 gives a deleted file's number to the next one at once. |
| q | (IR-006) A look that was cut off keeps what was last known about macOS's refusal. |
| r | (IR-006) The network drive is asked about first among the checks that read the mount list. |

Earlier rounds' findings (CR-001 to CR-010) and the defects the first joined run found are in
`implementation-revision-record.md` and the review records. CR-009 is resolved (`dc633cd`, API/E2E); CR-010 was fixed by
delivery's document update.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: design spec, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the whole solution is Large / High. IR-006's difference is small (two repositories: 6 source
  and test files, 2 `README.md`), and it decides how the user's mounted folders are taken away. No new trigger.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` (one measured limit is under Known Risks)

## Reviewed Behavior Implementation Trace

`S:` = `autobyteus-server-ts/src/`, `W:` = `autobyteus-web/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One folder shared, after one administrator step; never a network drive | `E:ui/page.js` → `W:services/extensions/extensionPageBridge.ts` → actions `checkFolder`, `share` in `E:server/index.mjs` → `F:internal/folder` (refusals), `internal/share`, `internal/nfs` | IR-006: both actions answer `networkDrive` for a folder on a mounted NFS drive, with the built program on a Mac (IMP-50); the check refuses it on Linux (IMP-51) |
| UC-002 | The other computer lists and connects | action `connect` → step → `door` → `ctx.ownNodes.open` → `S:remote-collaboration/channel/`, `inbound/extension-channel-receiver.ts` → mount | Unchanged by IR-006 |
| UC-003 | Work in it; chosen in the chat's workspace menu | `S:file-shares/`, `api/graphql/types/file-shares.ts` → `W:stores/fileSharesStore.ts`, `components/chat/ChatSharedFolderOptions.vue`; `S:workspaces/run-folder-check.ts` | Unchanged by IR-006 |
| UC-004 | Something missing: pause, errors, named, comes back; REQ-011 sentence | states in `E:server/index.mjs`; `S:file-shares/share-unavailable-text.ts`; `run-folder-check.ts` | IR-006: the refused state is no longer lost to a cut-off look |
| UC-005 | Stop, Disconnect, Turn off, Remove, also after "Don't Allow" (AC-013) | actions and `stop(ctx)` → `release` → `location.unmount` in `E:server/index.mjs`; `W:components/settings/extensions/ExtensionDialogs.vue` | IR-006: on a real mount, with the refusal stood in, the folder is gone 0.06 to 0.15 s after Disconnect or Turn off, and 1.3 s with the storing computer away (IMP-50). **Not proven:** the signed app with macOS's protection on |
| UC-006 | Back after restart or crash, no password | `start(ctx)`; `S:restart-resume/runs-back-after-restart.ts` | IR-006: the clearing at start uses the disk service too (unit test) |
| UC-007 | Files in a share go by reference between own nodes | `S:agent-collaboration/execution/remote/`, `remote-collaboration/inbound/received-files.ts` | Unchanged by IR-006 |
| UC-008 | Skills for agents on every computer of a shared workspace | `S:agent-execution/backends/shared/shared-workspace-skill-entry.ts` | Unchanged by IR-006 |
| UC-009 | NFS tool and guide retired | `W:` NodeManager; `F:` old packages removed | Unchanged by IR-006 |
| UC-010, 011 | Copies and other extensions unchanged | parsers and tunnel moved, `ExtensionCalls` | Unchanged by IR-006 |

API/E2E proved every acceptance criterion up to IR-005 (API-REV-002; AC-013 only with access allowed by macOS, as
delivery found).

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- IR-006: `E:server/index.mjs` (`unmount`, `release`, `look`), `E:ui/words.js`, `E:ui/page.js`,
  `tests/shared-file-system.test.mjs`; `F:internal/folder/check.go`, `check_test.go`; both `README.md`.
- Earlier owners: `S:file-shares/`, `S:remote-collaboration/channel/`, `S:extensions/services/extension-calls.ts`,
  `S:workspaces/run-folder-check.ts`, `S:restart-resume/runs-back-after-restart.ts`, `F:internal/door/repeated.go`.

## Important Assumptions

- One account per computer runs AutoByteus with this extension (ASM-001).
- Releases follow the order in `RELEASE.md`; `PROGRAM_SHA256` in the part is a placeholder until the file server release
  exists, and an install refuses before downloading.
- The mount list of each system names a mount by the plain path: a drive mounted under a Mac's home folder is listed at
  `/Users/…`, not at `/System/Volumes/Data/…` (seen on macOS 26.6, IMP-50).

## Known Risks

- **Not proven: the signed app with the fix, with macOS's protection on.** In the test VM the protection is off, so the
  refusal was stood in (`look` answers "not allowed", `umount` refuses). Evidence 18 showed `diskutil` working from a
  refused test app with the protection on; IMP-50 shows the built part calling it on a real mount.
- **Over 5 s when the stream ends first.** With `umount` refused on a connection the part does not know as refused,
  Disconnect took 5.2 to 5.5 s on a real mount (the disk service asks the file client, and the door holds the call 5 s).
  In one such trial run (not kept as evidence) Turn off returned at its 4.5 s limit with the folder still mounted. A
  connection known as refused does not do this (IMP-50). The part learns of a refusal from `look`, which has no time
  limit and, I assume, waits while macOS's question is open. So Disconnect or Turn off pressed during the question is the
  one way I see to reach it; whether macOS refuses `umount` then is not known (nothing of this was tried).
- **Refused and the storing computer away:** 1.3 s here; nothing keeps the stream then.
- **Not tried:** an SMB drive (the Mac rule is "not local", which SMB mounts are), sshfs or another FUSE drive (each type
  is in the unit test), and macOS's question for a real external disk (DEC-834-25).
- **Windows drives inside WSL** count as network drives (`9p`), as the design lists; `Check` still follows a path's links
  first and can wait there for a drive that does not answer (ARCH-REV-009's notes).
- **AR-016:** within the 50 ms after another computer's save, a Mac program that had only looked can read the new text cut
  off, with a NUL byte. Right at the next reads.
- **Accepted limits (SR-008 to SR-010), in the documents:** the last second of saves; two writers of one file, the last
  wins; a folder's list up to 3 s late; letter case on a Mac's disk; Linux 7.0 appends to a read-only file it has not
  looked at.
- The open follow-ups, up to FU-834-13 (delivery: the Files panel after a later "allow"), are in `follow-ups.md`.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Feature, with one retirement; SR-013 is a fix of two release failures
- Reviewed root-cause classification: No Design Issue Found
- Reviewed refactor decision: `Refactor Needed Now` (done in IR-001); none for SR-013
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: each unmount caller goes through the one `unmount`; no AutoByteus edge changed.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None` beyond the design's one long extension file
- Changed source files within size guardrails: `Yes`, with the recorded exception: `E:server/index.mjs` was already over
  500 lines and grew by 17 (decision f, accepted by the source review). `E:ui/page.js` is at 497 non-empty lines,
  `F:internal/folder/check.go` at 225.
- Notes: IR-006 is +133 −15 in the extensions (+99 of it tests) and +68 −3 in the file server.

## Persisted Data Transition Check

- Approved decision: `Not Affected` (new records only)
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Follows the approved decision without migration or fallback: `Yes`
- Direct-use evidence: N/A
- Migration: N/A
- Deviation: `None`

## Environment Or Dependency Notes

- No dependency changed in IR-006.
- **IR-006's VM checks:** `probes/build-sr013/{mac-vm.sh,join-mac.mjs,linux-vm.sh}`; each names what its folder needs.
  `join-mac.mjs` runs two instances of the built part in one Mac VM and can be reused for the unmount cases.
- **macOS's protection in a test VM:** how to turn it on is in `release-deployment-report.md` and evidence 18
  (`probes/mac-refused/` is the small app that gets refused).
- `mac-c`, `linux-c`, `linux-d` are stopped. In `mac-c` I removed what I made (the NFS export, its mounts, `~/sr013`).
  `linux-c` has no NFS server or client tools; for IMP-51 I used a clone of it and deleted the clone. `linux-d` is my
  clone from IR-001: delete it once validation is done.
- This computer sleeps on idle when on battery: run long checks under `caffeinate -i` and keep a VM's output in a file
  inside the VM.
- **Do not poll a VM with `tart exec` several times a second:** the guest then stops.

## Test Impact Plan

The plan for IR-001 to IR-005 (AutoByteus's groups, the search and the coverage rows) is in this file at `a2b36d98ca`.
IR-006 changes no AutoByteus source or test, so no AutoByteus group is affected.

| Test Path | Repository | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/shared-file-system.test.mjs`: three new tests | Extensions | Add | AC-013 | The design's cases: blocked `umount` then the disk service; the order for a refused and an allowed connection; both blocked |
| The same file: the killed-node test | Extensions | Needs Update | AC-013 | The design's case: `clear` with a blocked `umount` |
| The same file: stand-ins for `umount` and `diskutil`, a slow `look`, `afterEach` | Extensions | Needs Update | — | A failed test now reports; before, a folder nothing could take away kept the run alive |
| `internal/folder/check_test.go`: one new test | File server | Add | REQ-001, AC-001 | Every listed type, the drive itself, a link to it, ZFS, a Mac's case |

- Selected to run: IMP-48 to IMP-52. Both other suites ran whole.

## Checks Run

Evidence files are in `evidence/`. These are IR-006's rows; the rows of IR-005 (IMP-39 to IMP-47) are in this file at
`a2b36d98ca`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-48 | file server `gofmt`, `vet` and build for four platforms, `go test -race ./...`; the network rule broken five ways | file server `3842a84` | macOS, go 1.27.4 | `F:` | REQ-001 | Pass (replaces IMP-39) | `IMP-48-file-server-go.log` | `gofmt -l: []`; four `vet and build ok`; `ok` for six packages; five `exit 1, --- FAIL: TestAFolderOnANetworkDriveIsNotShared`; `0 changed files` |
| IMP-49 | from a clean clone: `npm test`, `node scripts/pack.mjs shared-file-system --expect-version 1.0.0`; the unmount rules broken five ways | extensions `b56bb72` | macOS, Node 22 | `E:` and the other packages | AC-001 to 007, 013 | Pass (replaces IMP-40) | `IMP-49-extensions-fresh-start.log` | `# pass 166`, `# fail 0`; the packed archive's line; each of five mutations `exit 1` |
| IMP-50 | the built part twice with the built program on a real Mac mount: N1-B without and with the change; the page's actions; Disconnect, Turn off, away, with the refusal stood in | file server `3842a84`, extensions `b56bb72` | macOS 26.6 VM, protection off | `F:internal/folder`; `E:` `unmount`, `release` | REQ-001, AC-013 | Pass for the designed paths; the last line shows the limit under Known Risks | `IMP-50-mac-vm.log` | `base: … diskutil did not describe a volume` beside `new: {"refused":{"code":"networkDrive"…`; `mount gone after 63 ms` … `148 ms`; `1282 ms` with the storing computer away; `5214 ms` for comparison; `left mounted by the run: 0` |
| IMP-51 | a folder on an NFS drive, without and with the change | file server `3842a84` | Linux 7.0 VM | `F:internal/folder` | REQ-001 | Pass | `IMP-51-linux-vm.log` | `base:` accepts with `"volume":"nfs4:00"`; `new:` refuses `networkDrive`; the local folder unchanged |
| IMP-52 | the real page with scripted answers, English and Chinese | extensions `b56bb72` | a Chromium tab of the agent's browser tool | `E:ui/` | REQ-001, AC-001 | Pass | `IMP-52-page-network-drive-{en,zh}.png` | the red sentence under Folder; "Files & Folders" in the English row |

- `scripts/check_secrets.sh`: PASS on AutoByteus at the commit of this handoff. `gitleaks` on the new extensions and file
  server commits: none.
- Base merged this round: `Yes`, extensions and file server: delivery's merges `b3ec7c6` and `80d22c0`, which added only
  the merge commit (both fast-forwards). Nothing to rerun for it.
- Stands from IR-005: IMP-41 to IMP-45 (AutoByteus, unchanged by SR-013); IMP-46 and IMP-47 (the door and the NFS side,
  unchanged by SR-013).
- Not run, and why:
  - The signed app with macOS's protection on: SR-013 gives it to API/E2E.
  - The built AutoByteus nodes joined with the new extension and program: the part's contract with AutoByteus did not
    change. IMP-50 joins the part and the program without AutoByteus.
  - Linux unmounting (unchanged code, unit tests only); x86-64; an SMB or FUSE drive.

## Frontend Rendered-Result Check

- Affected surfaces / journeys: the extension's page: the Folder field's refusal; the sentences that name the place in
  System Settings.
- Approved UI/UX references: `ui-ux-spec.md` @ `0c0a91d7`; the two new strings are the design's.
- Existing design system and adjacent surfaces reviewed: the field's other refusals (same place, same style).
- Testing guideline surface: the real `ui/` files in a browser tab, with a small host page answering its messages.
- States inspected: the refusal, English and Chinese; the "Not allowed by macOS" row with Disconnect.
- Issues found and corrected: none.
- Evidence and limits: IMP-52. Not rendered inside AutoByteus. The line "It didn’t work. View log has the details." under
  a failed Disconnect is the page's existing one and was not rendered this round.

## Downstream Coverage Hints / Suggested Scenarios

- **SR-013, "To repeat after the build":** Disconnect, Turn off and Remove after "Don't Allow", with the signed app and
  macOS's protection on; Disconnect on a Mac with access and on Linux once; a folder on a network drive on both systems.
- Time the folder's disappearance, not only the action's answer: the limit under Known Risks is about the stream ending
  first.
- Disconnect while macOS's question is still open.
- After "Don't Allow": quit AutoByteus, then start it again (the clearing at start may need the disk service).
- After "Don't Allow": allow it in System Settings, then Disconnect (the ordinary `umount` again).

## API / E2E / Executable Coverage Investigation And Execution Still Required

The SR-013 list above, with the signed app. N-1's external-disk question stays unchecked (DEC-834-25). After API/E2E,
delivery goes on at step 3 of REQ-012.
