# Design Review Report — autobyteus-834: the Shared File System extension

**Decision: Pass, ARCH-REV-010, round 10, 10 / 10.** SR-015, this difference only: on a Mac that refuses the folder, a connection ends with the unmount, a refused mount says so, and every connected row has its button. It fits the code, and evidence 19 shows it in the signed app. No findings; three small notes for the build.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved: SR-001, DEC-834-19; REQ-011, AC-022, AC-023, DEC-834-20 added in SR-005)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-015 at `8deaaa039e`; the parts it does not change keep their earlier verdict)
- Supplemental Task Artifacts Reviewed: `follow-ups.md`, `docs/design-cases.md` Case 64; from earlier rounds `ui-ux-spec.md` @ `0c0a91d7`, evidence 09 to 13, the prototypes; new: evidence 14, `probes/look-again/`, the file server's `DESIGN.md`; round 7: `api-e2e-test-review-report.md` (TR-001), evidence 15, `probes/mac-cache-options/`, the logs E09, E19 and E20; round 8: evidence 16, `probes/mac-cache-options/door-answers.patch`, Case 65; round 9: evidence 18, `probes/mac-refused/`, `release-deployment-report.md` (N1-A, N1-B); round 10: evidence 19, `probes/mac-signed-app/`, `code-review-report.md` (CR-012 to CR-014), Case 68
- Relevant Solution Revision IDs: SR-001 to SR-015 (SR-011, SR-012 and SR-014 were not sent for review; read only as context)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-010`
- Current Review Round: 10
- Trigger: SR-015, after CRR-010 (SR-013 did not hold in the signed app)
- Prior Review Round Reviewed: 9 (ARCH-REV-009, Pass, 10)
- Latest Authoritative Round: 10
- Current-State Evidence Basis: worktree at `0b243f0d3e`. Up to round 5 `origin/personal` was ahead by autobyteus-923 and a version number; neither touches a file of this design. It is now 47 commits ahead of the build's branch; I did not check them, because SR-008 concerns the file server and the extension only. Own check: `review-evidence/arch-rev-004/module-cycles.txt`. Round 6: file server at `7c37859`; server worktree at `7eb48ac1a2`, in implementation; own test `review-evidence/arch-rev-006/results.txt`. Round 7: worktree at `7535593b78`, file server at `d2b23db`, extensions at `28cffb6`; own test `review-evidence/arch-rev-007/results.txt`. Round 8: file server at `d2b23db` with the prototype; own tests `review-evidence/arch-rev-008/results.txt`. Round 9: file server at `dc633cd`, extensions at `445864b`, by reading; evidence 18 is the designer's, nothing run again. Round 10: extensions at `b56bb72`, by reading; evidence 19 is the designer's, nothing run again

Paths: `S:` = `autobyteus-server-ts/src/`, `E:` and `F:` as in the design spec.

## Routing Classification Review

- Task size: Large. Architectural risk: High. Unchanged and right.
- Independent Architecture Review required by the classification: `Yes`
- Correction required: none. The founder approved the design at SR-003 (2026-12-23). SR-005 adds only his own request of that day; his words are recorded with DEC-834-20. SR-006 and SR-007 change no behavior. SR-008 keeps what AC-009 already promised ("no text of another is lost") and names the case in it; no new approval is needed. SR-009 was approved, and the founder agreed to it, on the statement that no work is lost; for edits on a Mac that was not so (AR-014). SR-010 restores what was approved first, and he has been told. SR-013 adds one refusal to REQ-001; the Solution Designer decided it within the direction (DEC-834-25) and records that the founder was told. SR-015 keeps the intended behavior and names what macOS does to it (DEC-834-27); the founder was told.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`.
- Approved requirements understood: as before, and now: the chat says why an agent cannot work in a shared folder (REQ-011).
- Scope guardrail confirmed. The preserved behavior of workspaces outside a share holds now, and AC-023 tests it.
- Every blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code: C-24 to C-28 opened; they hold. All runtimes resolve a run's folder at `WorkspaceManager.getOrCreateRunWorkspace` (Claude, Codex, native, Antigravity, and the ACP ones through the same resolvers).

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Has Its Spines; Path Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, 002, 004 to 008 | New | Pass | Pass | Pass | Confirmed | — |
| UC-003 | New | Pass: REQ-004 and AC-009 hold again on a Mac | Pass | Pass | Confirmed | — |
| UC-009 | Removed | Pass | Pass | Pass | Confirmed | — |
| UC-010, 011 | Passing through | Pass | Pass | Pass | Confirmed | — |
| Preserved: workspaces outside a share | Passing through | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `ui-ux-spec.md` @ `0c0a91d7` | Pass | Pass | Pass | Pass | Pass | None. The sentences of REQ-011 use the existing error in the chat |
| `docs/design-cases.md` Cases 63 to 65 | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for this posture | Pass | Design, "Task Design Health Assessment" | — |
| Root cause explicit and evidence-backed | Pass | C-17; owners opened | — |
| Refactor decision explicit | Pass | Two extractions now | — |
| Decision supported by the design sections | Pass | `extension-manager.ts:202-226`; `peer-gateway.ts:133-351` | — |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader | Identity And Lifecycle | Flows Walked, Examples | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Extension contract 5 (`to`, `connection`, `joined`, `sharesChanged`) | Pass | Pass | Pass | Pass (evidence 13) | Pass | Pass |
| Page bridge | Pass | Pass | Pass | N/A | Pass | Pass |
| Channel messages and codes | Pass | Pass | Pass | Pass (the relay into the carrier: N-8, first build step) | Pass | Pass |
| `sharedFiles`, `files`, `localPath` | Pass | Pass | Pass | N/A | Pass | Pass |
| Ask and open, with the answer table | Pass | Pass | Pass | Pass | Pass | Pass |
| `system` in the "files" open and in the program's first line (new) | Pass: written by the connecting part, read by the program | Pass: lives as long as the stream; unknown is refused | Pass | Pass: neither answer works for both systems (`review-evidence/arch-rev-006/`) | Pass | Pass |
| `share.json`, `connections.json` | Pass | Pass | Pass | Pass | Pass | Pass |
| `known-shares.json` (new) | Pass | Pass (every change, every start, Remove; Off and Update do not change it) | Pass | N/A | Pass | Pass |
| The sentences of a refused start | Pass | Pass | Pass (every state has one) | N/A | Pass | Pass |
| Page actions, refusals, program commands | Pass | Pass | Pass | Pass | Pass | Pass |

The contract without a stream is complete for freezing: both sides get the same `connection`, there is no half-closed stream, and every way a stream can end is listed.

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient? | Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Existing records; the NFS tool's state | Not Affected | Pass | Pass | N/A | Pass | Two new files of the extension, one of core. A missing one is written again at the next start |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner, Call Order | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 to 004, 007 to 010 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005, DS-011, the carrier's life | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-006, DS-012 | Return-Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-013 An agent starts in a share | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass. Checked for a single agent and a Team member: the sentence reaches the chat, and a refused start can be tried again (`configured-agent-activation-planner.ts:149`) |
| DS-014 Agents come back | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass. By reading: the two existing owners ask each run's guards at its turn, and `pending()` keeps a waiting run in the record |

## Boundary Encapsulation Verdict

| Boundary | Entry Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `FileShares` over `KnownShares` | Pass | Pass | Pass | Pass | `WorkspaceManager` and `restart-resume` know no shares; each names the function it needs |
| `StreamCarrier`, `ctx.ownNodes`, `ExtensionCalls`, Shared location, Linux helper | Pass | Pass | Pass | Pass | As before |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A process outside the main thread | Pass | Pass | Pass | Pass | The three alternatives are answered in D-8 |
| Relay, signature, certificate, close on unpair | Pass | Pass | N/A | Pass | `registerOpenSocket` takes any object with `close` (`node-access-gate.ts:131`) |
| The other rows | Pass | Pass | Pass | Pass | As in round 1 |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem |
| --- | --- | --- | --- | --- |
| Which folders are shares | The extension's records, `KnownShares` | Separate | Pass | Different subjects, one writer each, one direction |
| When a run comes back | `RestartResumer`, `RunningRunRestorer`, `RunsBackAfterRestart` | Separate | Pass | The new one decides only when |
| Wait for a share | `FileShares.unavailable`, `RunsBackAfterRestart` | Separate | Pass | — |
| The other rows | — | — | Pass | — |

## Dependency Graph Verdict

Checked with the project's own `check:module-cycles` on a throwaway clone, with all planned imports of the server and the web app as stubs (`review-evidence/arch-rev-004/`, parts C and D). It was run in round 4 on exactly the placement that SR-007 now plans; the worktree is at the same commit, so it was not repeated.

The planned graph is explicit: `Pass`

| Common Dependency Break | Change Adds Or Extends It? | Evidence | Ownership Cause And The Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | Exit 0, no new two-way pair; the groups keep 79, 246 and 280 folders | — | Pass |
| `file-shares` in the cycle (AR-012) | No | It imports nothing outside its folder and is in no cyclic group | — | Pass |
| Edge against a spine | No | — | — | Pass |
| Lower module depends on a feature | No | — | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | — | — | Pass |
| Unused or missing edge | No | — | — | Pass |

Claims about imports: `Pass`

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `FileShares.availability / unavailable`, `useRunFolderCheck` | Pass | Pass | Pass (the path as given; the limit for the user's own links is stated) | Low | Pass |
| The other interfaces | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `RunsBackAfterRestart` decides something of its own.

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership Clear | Decision Sound | Right Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All rows of the design's table | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `SharedFolderRef`, `FileShare`, state words | Pass | Pass | Pass | Pass | |
| `SentFile`, `ReceivedFile` | Pass | Pass | Pass | Pass | Every reader is in group B. Other files name only `ReceivedFilesPlacement`, whose name stays |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundancy Removed | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `SentFile` | Pass | Pass | Pass | Pass | Pass | Exactly one kind |
| `FileShare.state` | Pass | Pass | Pass | Pass | Pass | |

Derived consumers listed: `Pass`. One word, one meaning: `Pass`

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Groups A, B, C, E | Pass | Pass | Pass | Pass | `stream-carrier/` is the node's side and the messages; `carrier-process/` is a program of its own, only started |
| `E:shared-file-system/server/index.mjs` | Pass | Pass | N/A | `Pass — deviation recorded, reason holds` | As in round 1 |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S:file-shares/`, `S:remote-collaboration/channel/`, `F:internal/*` | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| NFS tool, guide, texts, documents | Pass | Pass | Pass | Pass | A search for "nfs" found no further place that describes the tool |
| `ReceivedFiles.verify` | Pass | Pass | Pass | Pass | Becomes `accept` |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path? | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Node-to-node messages, contract version 5 | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1 to 8 | Pass | Pass | Pass | Pass. N-4, N-5 and N-8 come first, and a failure returns to the design |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape Explained | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Messages, refusals, skill entry, Linux step, mount options | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

**Pass.** Round 10, SR-015, on a Mac after "Don't Allow", walked through `server/index.mjs` and `ui/page.js`:

- *Disconnect, Dismiss.* The record and the row go right after the unmount. A refused removal of the folder is only logged, so the dead end of CR-012 is gone. The same helps when the shared location itself is missing.
- *First Connect, and macOS refuses the mount.* `mount` marks its error, `keep` releases the door, sets `notAllowedHere` and remembers the connection. That answers the page's Connect, and the loop goes on every 5 s. The row has Disconnect from then on. This is the same result as a mounted folder that is refused.
- *Allowed later.* The next try mounts, `look` says yes: "Connected".
- *Both ways to unmount fail.* The stream, the door and the mount are still there, so the row is "Not allowed by macOS" at once. The new loop opens a stream, which replaces the old one at the door, and asks again whether the folder is allowed. A later "allow" is seen, and a second Disconnect works.
- *Turn off, Update, Remove.* `stop` returns after 4.5 s, and the disk service, a process of its own, finishes. The next start clears what is left; its `clear` does not touch folders with a record.
- *Connect again at once under the same name.* `mount` uses the folder that stayed.
- *Linux.* No refused mount and no `denied`. Only one thing changes: a folder that cannot be removed no longer holds up Disconnect.

Round 9, SR-013, walked through `server/index.mjs` and `internal/folder`:

- *Don't Allow, then Disconnect.* `look` has set `denied`, so the folder goes before the stream. `drop` stops the connection's loop first, and nothing else ends the stream in between. The record and the empty folder go after it.
- *Don't Allow, then Turn off, Remove or quit.* The same `release`, about 0.2 s, inside the 4.5 s of `stop`.
- *Disconnect while macOS's question is still open.* `denied` is not set yet: the stream ends first, and the disk service may then need about 4 s. Still within AC-013's 5 s.
- *AutoByteus was killed while refused, and starts again.* `clear` uses the same `unmount`, about 9 s without a door. This ends the endless "unmounting failed" that delivery saw.
- *Both ways blocked.* The stream is still there and the folder mounted, so the row stays "not allowed" with its Disconnect.
- *Linux, and a Mac with access.* `denied` stays false: nothing changes.
- *A folder on a network drive.* `diskutil` is no longer asked about it, which was the cause of N1-B. The user's own folders on a Mac are found on `/`, which is local; ZFS on Linux stays allowed.

Round 8, on a Mac with the mount options of SR-010 and the door's 50 ms:

- *An agent edits a file that another computer changed a moment ago.* Evidence 16: 0 of 90 changes lost, 0 of 40 commits refused, and 1.5 times the time for many small files.
- *The Mac saves and reads back at once, while three other programs look at the file.* About 720 saves, small and 3 MB, with the planned rule: never a wrong text.
- *Another computer saves within the 50 ms.* The Mac reads the old text or a cut one (AR-016), and the right one at the next reads, 0.03 to 0.1 s later.
- *By reading:* lost and frozen stream, a call sent again on a new stream, two shares, two accounts, many files. The memory lives in one door and one share, the account is in the key, and a failed answer is not kept. No problem found.

Round 6, UC-003 with AC-009: a program on this computer looks for a file, another computer makes it, the program saves or appends. 13 kinds of save, append and open, inside a subfolder with relative names, end as in a local folder on Linux 6.8 and 7.0 and on macOS 26. Without the rule, 9 cases leave a mixed file on 6.8 and 4 on macOS. Earlier rounds: I repeated the rows of round 2 with the code: a restart on either computer with an agent in the share, a day without the storage, an ordinary folder during an Update, Turn off with a new agent and Turn on, and Remove. I also walked the founder's request for a single agent and for a Team member.

## Material Premise Validation

SR-013 and SR-015 rest on ordinary use: "Don't Allow" is macOS's highlighted button, and sharing a folder on a network drive is an ordinary try. MP-1 to MP-6 are answered by SR-004 and SR-005. AR-014 rested on ordinary use and one coincidence, both working on the same file within about 3 seconds. AR-015 needs several at once (an own save under way, another program looking, answers that overtake each other, a read within 50 ms) and was not seen in about 720 saves on a real mount, so it does not block. AR-016 needs another computer's save in the 50 ms between a look and a read: the coincidence DEC-834-21 already accepts. SR-008 rests on ordinary use: several agents in one folder, and one coincidence (the other computer makes the file between the look and the save), which on Linux 6.8 has no time limit. DS-013 and DS-014 rest on ordinary use (restart, a sleeping storage computer), so their machinery is justified.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

### Prior findings

| Finding | Status | Checked |
| --- | --- | --- |
| AR-001 to 003, 005 to 008 | Resolved in SR-004 | Unchanged by SR-005 |
| AR-004 Medium | Resolved | Off is not an end; an agent started meanwhile gets the shared entry; `sharesChanged` at every start |
| AR-009 High | Resolved | `shareOf` reads core's own list; an ordinary folder never asks the extension |
| AR-010 High | Resolved | DS-013 and DS-014; the wait is per share, other agents do not wait |
| AR-011 Low | Resolved | Access function at the first acquire |
| AR-012 Medium | Resolved in SR-006 | `KnownShares` writes its file itself; the check finds `file-shares` in no cyclic group |
| CR-007 (source review, wording of the rule on creates) | Resolved in SR-008 | Design and the file server's `DESIGN.md` say the same, and it fits the code at `7c37859` |
| AR-013 Medium | Resolved in SR-007 | `channel/carrier-process/carrier-process.ts`; same path in the Ownership Map, Dependency Rules, file mapping and Folder Boundary Check; no row lets a file import it |
| AR-014 High | Resolved in SR-010 | Files are asked again at each open. Evidence 16: 0 of 90 edits lost, 0 of 40 commits refused, storage away and frozen right; costs stated. The three texts are right |
| AR-015 Low | Resolved | The design has the corrected rule and its reason |
| AR-016 Low | Resolved | AC-009, DEC-834-21 and the tradeoff say it as it is |

| N1-A, CR-012 to CR-014 (delivery, source review) | Resolved in the design, SR-015 | Evidence 19, rows 1 to 12, in the signed app |

**My own part:** I passed SR-013 by reading and took the test app's one step for the whole action. I walked the unmount, but not whether macOS also refuses the removal after it.

### New findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 10 | — |

Overall: **10 / 10**. Pass bar: 9.5 in every category.

## Classification

`Pass`

## Recommended Recipient

`/implementation_engineer`, with a notice to `/solution_designer`

## Residual Risks

- N-1, N-4, N-5, N-6, N-8 and N-9 stay as the design plans them. DS-014 is by reading; AC-012 proves it.
- Accepted limit: an agent on a connected computer keeps a dead folder after Off, Update or Disconnect there, until it is stopped and written to again. Off warns before; Update does not. SR-006 names it where Update is described.
- **Round 10, notes for the build, no findings (each rare, each one line of code):**
  - Take a connection up again only if it has a record that has not ended *and* is still the one in `live`. An unmount can take 15 s; if the user turns the extension off meanwhile, `stop` has emptied `live`, and no new loop may start.
  - `remember` now also runs in the `catch` of `keep`. An error there must not leave the loop, else the user's Connect never gets its answer.
  - If the old loop is still waiting for a stream when the connection is taken up again, its late `release` hits the new one. It repairs itself with the next try.
- Not run in the signed app, as the design says: Remove, and both ways to unmount failing.
- **Round 9, notes for the build, no findings:**
  - `networkDrive` also needs its entry in `FOLDER_REFUSALS` (`ui/page.js`), else the page says "It didn't work" as before. The list of refusals in the file server's `README.md` gets the network drive.
  - "Cannot hold it up" is true for the new check only: `Check` follows the path's links first and can wait there for a drive that does not answer. Rare; as today.
  - Rare: Windows drives inside WSL count as `9p`, a network drive.
- Not tested, as the design says: macOS's question for a real external disk.
- SR-010 was tested in one VM with 1 ms each way. A real network, a real USB disk and the node's own calls remain for the list "To repeat after the build".
- **S-1 (taken in SR-008), tested:** let the mark also name the file (its number, as tested; with its birth time, as in the handle, a reused number cannot pass either), not only the opening and the name. Today's words let one case through: within 10 s after such a save, the other computer deletes the file and makes it again, this computer has looked in between, and it saves again. The text is then mixed on Linux 6.8 and macOS. With the file in the mark the case is right on all three systems, and all other cases stay right. No finding, because it needs the same race twice within 10 s.
- For the implementation: decide "there and not empty" where the create itself finds the file (`Share.Create`), not by a lookup before it, as the prototype does; a file made between the two would be missed. The answer per system belongs to `nfs`.
- Two saves that overlap in time behave as on a local disk: the later write wins, and texts of different length can mix. AC-009 should be tested with saves that follow each other.
- Two computers with their own caches were not part of my test or of evidence 14; API/E2E covers them.
- Accepted limit: a terminal is not checked at its start.
- The wait per lost share while the node itself calls (5 s, about 12 s when frozen): FU-834-02.
- For the implementation and delivery: part D of `review-evidence/arch-rev-004/module-cycles.txt` lists the edges the check will still show for "review". They stay inside the existing group and need their line in the record.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10 / 10. No category below 10
- Scope of round 10: SR-015 only. The verdicts of the earlier rounds stay for the rest of the design.
