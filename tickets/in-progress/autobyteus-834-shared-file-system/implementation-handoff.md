# Implementation Handoff — autobyteus-834: the Shared File System extension

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large / High); Pass,
  ARCH-REV-010 (10 / 10, no findings, three notes for the build), design SR-015.
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` ("When macOS refuses the folder", DS-007)
- Supplemental task artifacts: the approved screens `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-file-system-834/ui-ux-spec.md` @ `0c0a91d7`; `probes/`, `evidence/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework reports: `api-e2e-execution-coverage-report.md` (API-REV-003, Fail) and `code-review-report.md`
  (CRR-010, CR-012 to CR-014), answered by SR-015; `evidence/19-refused-with-the-signed-app.txt`.

## Current Implementation Summary

The feature is built in three repositories. IR-001 to IR-005 passed source review and API/E2E, and delivery released
AutoByteus as a beta while it held the file server and the extension (DR-001). IR-006 built SR-013; with the signed app,
Disconnect still failed after "Don't Allow", because macOS also refuses the removal of the empty folder (API-REV-003).
**IR-007 builds SR-015, in the extension only:**

1. **A connection ends with the unmount** (CR-012): record and row go once the folder is unmounted. Removing the empty
   folder is then tried, and a refusal is only logged.
2. **If both ways to unmount fail**, the connection is taken up again and the action gives the error, so the row and its
   buttons stay.
3. **A mount that macOS refuses says "Not allowed by macOS"** (CR-013): the connection is remembered and tried every
   5 s until it works, with one log line when this begins.
4. **Page** (CR-013): "Disconnect" beside "Connecting…" for a connection, not during the user's own first Connect.
5. **Found by my joined run on a real Mac, there since IR-006, fixed:** an unmount judged its result by the folder's
   name. With `umount` refused, `stop` returns while the disk service is still at work. If the next start had mounted the
   name again by then, the old unmount said "unmounting failed" and its door program kept running. It now looks for its
   own mount, by what the Mac's mount list says it is mounted from (decision s). With that one line turned back, 6 of 8
   such turns failed and 6 door programs were left (`evidence/IMP-53-mac-vm-before-fix.log`).

**No AutoByteus code and no file server code changed.** IR-007 has not been source reviewed or run by API/E2E. Nothing
was released, published, pushed or renamed, and nothing was mounted or installed on this Mac or on the founder's machines.

| Repository | Worktree | Branch `codex/autobyteus-834-shared-file-system` | Head | Target at this handoff |
| --- | --- | --- | --- | --- |
| Extensions | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-834-shared-file-system` | same | `fc0bbf5` (**new**) | `origin/main` `b3ec7c6`, 0 behind |
| File server (today `autobyteus-nfs`) | `/Users/normy/autobyteus_org/autobyteus-nfs-worktrees/autobyteus-834-shared-file-system` | same | `3842a84` (unchanged) | `origin/main` `80d22c0`, 0 behind |
| AutoByteus (ticket documents only) | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system` | same | the commit of this handoff | `origin/personal` `5aba31aaea`, 85 behind, not merged: this round changes no AutoByteus code |

- Implementation cycle: Rework (design revision SR-015)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-007`
- Related solution revision IDs: `SR-015`
- Related architecture-review revision IDs: `ARCH-REV-010`
- Related code-review revision IDs: `CRR-008`, `CRR-009`, `CRR-010`
- Related API/E2E revision IDs: `API-REV-003`
- Related delivery revision IDs: `DR-001`
- Triggering finding IDs: `CR-012`, `CR-013` (code); `CR-014` was a limit of the design and needs no code; behind them
  `N1-A` (delivery)

### SR-015, built in IR-007

`E:` = extensions `shared-file-system/`.

| Part | What Changed | Where |
| --- | --- | --- |
| Disconnect, Dismiss | After `release`: forget the connection and its record, then try to remove the empty folder ("The empty folder stays: …" if refused) | `E:server/index.mjs` (`drop`) |
| Neither way unmounts | Taken up again (a new abort, the old stream ended, `keep`), only for a record that has not ended and is still the one in `live` | `E:server/index.mjs` (`drop`, `takeUp`) |
| The old loop, after a take up | A late answer of its opening releases nothing; a late error is not logged or applied | `E:server/index.mjs` (`attempt`, `keep`) |
| A refused mount | `mount_nfs` saying "Operation not permitted" marks the error; `keep` releases the door, says `notAllowedHere`, records the connection (an error there is logged and does not end the loop) and tries again every `lookAgainMs`. A new stream no longer clears the refusal; a mount that works does | `E:server/index.mjs` (`mount`, `attempt`, `keep`) |
| Its own mount | The mount list is read as folder → source on a Mac; an unmount is done when the source it saw is no longer at the folder | `E:server/index.mjs` (`mountPoints`, `unmount`) |
| Page | `Disconnect` beside the spinner for a row that is `used`, not during the user's own first Connect | `E:ui/page.js` (`shareRow`) |
| Document | What Remove leaves; what a refusing Mac does; the undo by hand | `README.md` |

The three notes of ARCH-REV-010 are in: take up only a live, unended connection; a failing `remember` does not leave the
loop; the old loop's late `release` no longer hits the new one.

### Decisions the design did not settle

| # | Decision |
| --- | --- |
| a | A stream opened for files answers `{ instance }`. |
| b | After `folderGone` the connected side unmounts and mounts again when the folder is back. |
| c | Records exist but the shared location is not ready (the helper or folder is gone): the one step is asked again. |
| d | `share` and `connect` answer once the step is shown; the work goes on behind the page. |
| e | The name of an ended share is given up when another share or connection wants it. |
| f | The extension's server part is one file, about 1,510 lines (that repository's convention, as the design says). |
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
| s | (IR-007) On a Mac an unmount is judged by the source of the mount it saw, not by the folder's name. |
| t | (IR-007) While the one administrator step is asked for a connection, its row has the step's own Cancel and no `Disconnect` beside it. By reading, not tried: after Cancel the row says "Connecting…" with `Disconnect`. |

Earlier rounds' findings (CR-001 to CR-011) are in `implementation-revision-record.md` and the review records.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: design spec, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the whole solution is Large / High. IR-007's difference is small (one repository, four files),
  and it decides how the user's mounted folders are taken away and kept. No new trigger.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

`S:` = `autobyteus-server-ts/src/`, `W:` = `autobyteus-web/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One folder shared, after one administrator step; never a network drive | `E:ui/page.js` → `W:services/extensions/extensionPageBridge.ts` → actions `checkFolder`, `share` in `E:server/index.mjs` → the file server's `internal/folder`, `internal/share`, `internal/nfs` | Unchanged by IR-007 |
| UC-002 | The other computer lists and connects | action `connect` → step → `door` → `ctx.ownNodes.open` → `S:remote-collaboration/channel/`, `inbound/extension-channel-receiver.ts` → mount | IR-007: a refused mount answers the Connect with "Not allowed by macOS" |
| UC-003 | Work in it; chosen in the chat's workspace menu | `S:file-shares/`, `W:stores/fileSharesStore.ts`, `components/chat/ChatSharedFolderOptions.vue`; `S:workspaces/run-folder-check.ts` | Unchanged by IR-007 |
| UC-004 | Something missing: pause, errors, named, comes back | states in `E:server/index.mjs`; `S:file-shares/share-unavailable-text.ts` | IR-007: a refused mount is `notAllowedHere`, stays so and goes on by itself; every connection row has a button that ends it (AC-014), except while the administrator step is shown (decision t) |
| UC-005 | Stop, Disconnect, Turn off, Remove, also after "Don't Allow" (AC-013) | actions `disconnect`/`dismiss` → `drop`; `stop(ctx)` → `release` → `location.unmount` | IR-007: each completes with the removal and the mount refused, on a real mount with the refusal stood in (IMP-53). **Not proven:** the signed app with macOS's protection on |
| UC-006 | Back after restart or crash, no password | `start(ctx)`; `S:restart-resume/runs-back-after-restart.ts` | IR-007: a folder left without a record is removed at the next start; a mount refused then is retried |
| UC-007 to 011 | References between own nodes; skills; the NFS tool retired; copies and other extensions | AutoByteus and the file server | Unchanged by IR-007 |

**AC-013 on a refused Mac, part by part:** Disconnect, Turn off and Dismiss: unit tests and IMP-53. **Remove:** the part
has no step of its own, AutoByteus calls the same `stop` and then deletes the data; covered only as far as Turn off is.
**Quit:** the same `stop`; not tried. **About 15 s with a program that does not answer the disk service:** not produced on
purpose.

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- IR-007: `E:server/index.mjs` (`mountPoints`, `unmount`, `mount`, `attempt`, `keep`, `takeUp`, `drop`), `E:ui/page.js`
  (`shareRow`), `tests/shared-file-system.test.mjs`, `README.md`.
- Earlier owners: `S:file-shares/`, `S:remote-collaboration/channel/`, `S:extensions/services/extension-calls.ts`,
  `S:workspaces/run-folder-check.ts`, `S:restart-resume/runs-back-after-restart.ts`; the file server's
  `internal/door/repeated.go`, `internal/folder/check.go`.

## Important Assumptions

- One account per computer runs AutoByteus with this extension (ASM-001).
- Releases follow the order in `RELEASE.md`; `PROGRAM_SHA256` in the part is a placeholder until the file server release
  exists, and an install refuses before downloading.
- macOS says "Operation not permitted" when it refuses `mount_nfs` (evidence 19, the signed app). With another wording a
  first Connect would say that it did not work, and a kept connection would show as unreachable and be tried again.

## Known Risks

- **Not proven: the signed app with the fix, with macOS's protection on.** In the test VM the protection is off, so what
  macOS refuses was stood in (`look` says "not allowed", `umount` refuses, the folder gets the immutable flag, and
  `mount_nfs` is replaced by a refusing stand-in). The mounts, the door, the disk service and the `rmdir` error are real.
- **About 5.2 s for Turn off, Update and Remove** on a refused Mac: AutoByteus ends the streams first (DEC-834-26, 27).
  `stop` returns at 4.5 s and the disk service finishes after (IMP-53, step 5: 5260 ms and 4515 ms).
- **If both ways fail at Turn off**, the folder stays mounted and that connection's door program runs until AutoByteus
  ends. So it was before IR-007; not seen with the real disk service.
- **The disk service can wait about 10 s** for a program that does not answer it (seen once in my runs, DEC-834-27).
- **The next start can ask the disk service for a mount the stop before it is still taking away.** One of the two calls
  then fails; no error was logged and one door was left each time (IMP-53, step 9, turns 2, 4, 6 and 8).
- **Remove leaves an empty, locked folder** for each share connected then, on every computer. So it was before;
  `README.md` now says it.
- **Own share under the same name within those minutes**, after the other computer stopped sharing it, says that it did
  not work; it works on a later try (accepted, DEC-834-27).
- **Not tried:** an SMB or FUSE drive, macOS's question for a real external disk (DEC-834-25).
- **Accepted limits (SR-008 to SR-010, AR-016), in the documents:** the last second of saves; two writers of one file,
  the last wins; a folder's list up to 3 s late; letter case on a Mac's disk; Linux 7.0 appends to a read-only file it
  has not looked at; a cut read within 50 ms of another computer's save.
- The open follow-ups, up to FU-834-13, are in `follow-ups.md`.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Feature, with one retirement; SR-015 is a second correction of one release failure
- Reviewed root-cause classification: No Design Issue Found
- Reviewed refactor decision: `Refactor Needed Now` (done in IR-001); none for SR-015
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: every unmount caller still goes through the one `unmount`; no AutoByteus edge changed.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None` beyond the design's one long extension file
- Changed source files within size guardrails: `Yes`, with the recorded exception: `E:server/index.mjs` was already over
  500 lines and grew by 43 non-empty lines, to 1,424 (decision f). `E:ui/page.js` is at 499 non-empty lines: the next
  change to it needs a split.
- Notes: IR-007 is +323 −39 in the extensions (+246 −12 of it tests).

## Persisted Data Transition Check

- Approved decision: `Not Affected` (new records only)
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Follows the approved decision without migration or fallback: `Yes`
- Direct-use evidence: N/A
- Migration: N/A
- Deviation: `None`

## Environment Or Dependency Notes

- No dependency changed.
- **The joined run:** `probes/build-sr015/{mac-vm.sh,join-mac.mjs}`, two built parts and the real program in one Mac VM;
  `join-mac.mjs` names what its folder needs. It can be reused for every unmount case. `mutate.py` beside them is IMP-54's
  breaking of each part in turn.
- **macOS's protection in a test VM:** how to turn it on is in `release-deployment-report.md` and evidence 18
  (`probes/mac-refused/` is the small app that gets refused).
- `mac-c` is stopped again, without what I made in it. `linux-d` is my clone from IR-001: delete it once validation is
  done.
- This computer sleeps on idle when on battery: run long checks under `caffeinate -i` and keep a VM's output in a file
  inside the VM.

## Test Impact Plan

The plan for IR-001 to IR-005 is in this file at `a2b36d98ca`. IR-007 changes no AutoByteus source or test and no file
server code, so no AutoByteus group and no Go test is affected.

| Test Path | Repository | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/shared-file-system.test.mjs`: nine new tests | Extensions | Add | AC-013, AC-014 | The design's cases, the three notes of ARCH-REV-010, and the old unmount beside a new mount |
| The same file: three tests of IR-006 (disk service, neither way, the killed node) | Extensions | Needs Update | AC-013 | The design changed what follows a refusal |
| The same file: the stand-ins | Extensions | Needs Update | AC-013 | The design's stricter macOS: after the disk service it refuses `rmdir` and the next mount; the streams end before `stop` |

- Selected to run: IMP-53 to IMP-55.

## Checks Run

Evidence files are in `evidence/`. These are IR-007's rows; IR-006's (IMP-48 to IMP-52) are in this file at `6d180d4b51`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-53 | the built part twice with the built program on a real Mac mount: allowed and refused Disconnect; a refused Connect; let through; Turn off and on; both ways failing; Dismiss; the next start; eight turns of Turn off then at once Turn on or Update | extensions `fc0bbf5`, file server `3842a84` | macOS 26.6 VM, protection off, refusals stood in | `E:server/index.mjs` | AC-013, AC-014 | Pass | `IMP-53-mac-vm-refused.log`; `IMP-53-mac-vm-before-fix.log` | 0 `FAIL`, `exit 0`, `left mounted by the run: 0`, `programs left: 0`; the second file is the same run with the one line of item 5 turned back |
| IMP-54 | from a clean clone: `npm test`; `node scripts/pack.mjs shared-file-system --expect-version 1.0.0`; fourteen parts of the change broken in turn | extensions `fc0bbf5` | macOS, Node 22 | `E:` and the other packages | AC-013, AC-014 | Pass (replaces IMP-49) | `IMP-54-extensions-tests-and-mutations.log` | `# pass 175`, `# fail 0`; the packed archive's line; fourteen `CAUGHT`, no `NOT CAUGHT` |
| IMP-55 | the real page with scripted answers, English and Chinese at 390 px | extensions `fc0bbf5` | a Chromium tab of the agent's browser tool | `E:ui/` | AC-014 | Pass | `IMP-55-page-refused-en.png`, `IMP-55-page-refused-zh-390.png` | `Disconnect` on the refused row and beside "Connecting…" of a used row, none for the own first Connect; the question under the row |

- `scripts/check_secrets.sh`: run on the commit of this handoff; `gitleaks` on `fc0bbf5`. Results are in the handoff
  message.
- Base merged this round: `No` new base (extensions and file server are 0 behind).
- Stands from earlier rounds: IMP-48 (file server, unchanged); IMP-41 to IMP-45 (AutoByteus, unchanged); IMP-46 and
  IMP-47 (door and NFS side, unchanged); IMP-50 and IMP-51 (the network drive, unchanged).
- Not run, and why:
  - The signed app: SR-015 gives it to API/E2E.
  - Built AutoByteus nodes with the new extension: the part's contract with AutoByteus did not change.
  - Linux unmounting on a real mount: the Linux path is unchanged; the unit tests run its stand-ins.

## Frontend Rendered-Result Check

- Affected surfaces / journeys: the extension's page, the rows under "Shared from other computers".
- Approved UI/UX references: `ui-ux-spec.md` @ `0c0a91d7`; no new text, one button in one more state (AC-014).
- Existing design system and adjacent surfaces reviewed: the same quiet `Disconnect` as on a connected row.
- Testing guideline surface: the real `ui/` files in a browser tab, with a small host page answering its messages.
- States inspected: "Not allowed by macOS" with `Disconnect`; "Connecting…" of a used row and of the own first Connect;
  the question box from a "Connecting…" row; English, and Chinese at 390 px.
- Issues found and corrected: none on the rendered page.
- Evidence and limits: IMP-55. Not rendered inside AutoByteus.

## Downstream Coverage Hints / Suggested Scenarios

- **SR-015, "To repeat after the build", with the signed app:** E35, E35b, E36, E36b, E37, E39, E41 with Dismiss.
- **Please also run Remove after "Don't Allow"** (the architecture review asks: not yet run in the signed app). Expected:
  it completes, the folder is unmounted, an empty locked folder may stay.
- Turn off, then at once Turn on, in the refused state: one connection, one door program, no "unmounting failed" in the
  log.
- Time the folder's disappearance, not only the action's answer.
- Allow in System Settings while a row says "Not allowed by macOS" after a refused mount: it connects by itself.

## API / E2E / Executable Coverage Investigation And Execution Still Required

The list above, with the signed app, after source review. After API/E2E, delivery goes on at step 3 of REQ-012.
