# Handoff to the architecture review — autobyteus-834

**Result:** Architecture Design Complete, revised. **Task size:** Large. **Architectural risk:** High. **Revision:** SR-008. **For:** a review of one change during the build, after ARCH-REV-005 (Pass) and CRR-002.

The founder approved the design at SR-003 on 2026-12-23 (his words are in the design spec's approval basis). SR-004 changes no approved behavior; SR-005 adds one request of his own (REQ-011). A Pass follows the configured route to implementation.

**Changed since the Pass (SR-008):** the rule for creates in the file server, and one field `system` in the opening of a stream.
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
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/requirements-doc.md` | Approved, SR-001 with DEC-834-19; test cases added in SR-004; REQ-011 with its criteria in SR-005 |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/design-spec.md` | To review |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/investigation-notes.md` | Facts C-1 to C-28, results P-1 to P-13, unproven N-1 to N-9 |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/solution-revision-record.md` | |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/follow-ups.md` | FU-834-01 to 03 |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/evidence/10*`, `11*`, `12*`, `13*` and `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/probes/` | Results and prototypes |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-file-system-834/ui-ux-spec.md` @ `0c0a91d7` | Approved screens (DEC-834-08) |

**Workspace:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system`, branch `codex/autobyteus-834-shared-file-system` at `0b243f0d3e`; the ticket folder is untracked, `docs/design-cases.md` is changed; no product code changed. **Finalization target:** `origin/personal`. The extensions repository (`/Users/normy/autobyteus_org/autobyteus-extensions`, `main`) and the NFS project (`/Users/normy/autobyteus_org/autobyteus-nfs`, `main` @ `6fe01d6`) get their own worktrees when they change.

## Where a second pair of eyes helps most

1. **DS-014:** runs that wait for a share, their reminders and the running-run record. By reading only.
2. **Core's own list:** whether every moment it must change is named, and what a wrong or missing one does.
3. **The two known limits:** a run on a connected computer keeps the dead folder after Off, Update or Disconnect there; a terminal is not checked.

## Open risks

N-1 (macOS's question and a later "allow"); N-4, N-5, N-8, N-9 (first steps of the build); N-6 (one run of 38 s, unexplained).
