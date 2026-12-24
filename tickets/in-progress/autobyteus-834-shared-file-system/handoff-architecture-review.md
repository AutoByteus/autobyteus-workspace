# Handoff to the architecture review — autobyteus-834

**Result:** Architecture Design Complete, revised. **Task size:** Large. **Architectural risk:** High (the whole solution; this difference is small). **Revision:** SR-013. **For:** a review of this difference, after ARCH-REV-008 (Pass).

AutoByteus is merged and in beta (v1.5.21-beta.4). The file server and the extension are not released: delivery stopped before them, because its check with the signed app found two failures (`release-deployment-report.md`, N1-A and N1-B).

**Changed (SR-013):**
- After "Don't Allow", macOS can block `umount`: `unmount` then uses macOS's disk service (`diskutil unmount force`); a refused connection is unmounted before its stream ends.
- A folder on a network drive is refused with its own sentence (`networkDrive`).
- "Files & Folders" as macOS writes it. macOS's question for an external disk stays untested (DEC-834-25).
- Read: SR-013; in the design "When macOS refuses the folder", "A folder on a network drive", DS-007; REQ-001, AC-013, DEC-834-25; note P-18; `evidence/18-unmount-when-macos-refuses.txt`.

**After a Pass, for the Implementation Engineer:** the extension (`/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-834-shared-file-system`) and the file server (`/Users/normy/autobyteus_org/autobyteus-nfs-worktrees/autobyteus-834-shared-file-system`), with the tests the design names. Both worktrees first take their `main` (delivery's merge). AutoByteus's code does not change. Then the source review, and API/E2E: what SR-013 names under "To repeat after the build". Delivery then goes on at step 3 of REQ-012, which the founder has approved.

## Earlier rounds

**SR-010 to SR-012:** a Mac asks again about each file, with the door's repeated answer (passed, ARCH-REV-008); the speed limit for a Mac; the release as part of the ticket.

**Changed in SR-009:** three measured limits after TR-001. The pulled disk (DEC-834-10) and the letter case (DEC-834-22) were accepted in round 7; the git limit was not, see SR-010.

**Changed in SR-008:** the rule for creates in the file server, and one field `system` in the opening of a stream.
- Read: in the design, contract part 4 (the row "Open"), part 6 (`share`) and the first two "File server rules"; AC-009; note P-14; `evidence/14-look-again-before-a-create.txt`; SR-008 in the revision record; the same rule in the file server's `DESIGN.md` (worktree `/Users/normy/autobyteus_org/autobyteus-nfs-worktrees/autobyteus-834-shared-file-system`, uncommitted).
- Why: a computer that looked for a file before another made it could save a mix of both texts. CRR-002 had accepted that as a limit no server can avoid; the evidence shows that it can.
- The build goes on. The Implementation Engineer needs this change before the package goes to API/E2E.

**Changed in SR-007:** AR-013 only: `carrier-process.ts` is planned in `channel/carrier-process/`. In the design: the Ownership Map, two rows and the line on the cycle check in the Dependency Rules, the file mapping, the Folder Boundary Check.

**Changed in SR-006:** AR-012 only, and the suggestions. In the design: the row of `file-shares/**` in the Dependency Rules, `KnownShares` in the Ownership Map, the end of the DS-014 narrative, the Folder Boundary Check, the known limits. In the revision record: SR-005 and SR-006 in the index. Nothing else.

**What changed in SR-005, finding by finding:** the table in `solution-revision-record.md`, SR-005. All four findings and the suggestion are accepted and corrected.

**New in SR-005:** D-7 changed, D-9; contract part 1 (`sharesChanged`, `ok` and `connected`) and part 4 ("What core stores"); spines DS-013 and DS-014, changes in DS-002, 008, 010, 012; `KnownShares`, `RunsBackAfterRestart`, the run folder check of `WorkspaceManager`; the binding of `FileShares`; the sentence table; eight rows of the walk; two known limits. Requirements: REQ-011, AC-022, AC-023, DEC-834-20, additions to AC-012 and 017. Notes C-24 to C-28, N-9; FU-834-03. `docs/design-cases.md`, Case 64.

**The founder's request (REQ-011):** he wants the chat to show a proper error when the storage computer is offline, tested with a real agent. It is the same start check as AR-010's.

## What was asked

The founder wants one computer (another Mac with a big disk, or a Linux machine with added disks) to share one folder he chooses, and his other nodes to use it as an ordinary folder at the same path, so agents on all of them work in the same files. Task: autobyteus-834, delegated by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`).

**Limits:** design first; one chosen folder, never a whole disk, never keys; never public; nothing on his own machines without his yes; no release or catalog change without his word.

## Package

| File | |
| --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/requirements-doc.md` | Approved, SR-013 |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/design-spec.md` | To review |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/investigation-notes.md` | Facts C-1 to C-28, results P-1 to P-18, unproven N-1 to N-9 |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/solution-revision-record.md` | |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/follow-ups.md` | FU-834-01 to 11; 09 is resolved by SR-009 and SR-010 |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/evidence/10*`, `11*`, `12*`, `13*` and `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/probes/` | Results and prototypes |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-file-system-834/ui-ux-spec.md` @ `0c0a91d7` | Approved screens (DEC-834-08) |

**Workspaces:** AutoByteus `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system`, branch `codex/autobyteus-834-shared-file-system`, base `0b243f0d3e`. File server `/Users/normy/autobyteus_org/autobyteus-nfs-worktrees/autobyteus-834-shared-file-system` at `d2b23db`. Extensions `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-834-shared-file-system` at `28cffb6`. **Finalization target:** `origin/personal`; for the other two their `main`.

## Open risks

N-1 (what macOS asks with the signed app; blocks the release, not this review). Only the founder can check: a real x86-64 computer, a real USB disk, his Tailscale account, a slow real network.
