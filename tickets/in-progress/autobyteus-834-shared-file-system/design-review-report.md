# Design Review Report — autobyteus-834: the Shared File System extension

**Decision: Pass, ARCH-REV-005, round 5, 10 / 10.** AR-013 is resolved, and no finding is open. The package is ready for implementation. The first build step proves the open premises N-4, N-5, N-8 and N-9; a failure there returns to the design.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved: SR-001, DEC-834-19; REQ-011, AC-022, AC-023, DEC-834-20 added in SR-005)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-007)
- Supplemental Task Artifacts Reviewed: `follow-ups.md`, `docs/design-cases.md` Case 64; from earlier rounds `ui-ux-spec.md` @ `0c0a91d7`, evidence 09 to 13, the prototypes
- Relevant Solution Revision IDs: SR-001 to SR-007
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: 5
- Trigger: SR-007, the correction after ARCH-REV-004
- Prior Review Round Reviewed: 4 (ARCH-REV-004, Fail, 9.8)
- Latest Authoritative Round: 5
- Current-State Evidence Basis: worktree at `0b243f0d3e`. `origin/personal` is ahead by autobyteus-923 and a version number; neither touches a file of this design. Own check: `review-evidence/arch-rev-004/module-cycles.txt`

Paths: `S:` = `autobyteus-server-ts/src/`, `E:` and `F:` as in the design spec.

## Routing Classification Review

- Task size: Large. Architectural risk: High. Unchanged and right.
- Independent Architecture Review required by the classification: `Yes`
- Correction required: none. The founder approved the design at SR-003 (2026-12-23). SR-005 adds only his own request of that day; his words are recorded with DEC-834-20. SR-006 and SR-007 change no behavior.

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
| UC-001 to 008 | New | Pass | Pass | Pass | Confirmed | — |
| UC-009 | Removed | Pass | Pass | Pass | Confirmed | — |
| UC-010, 011 | Passing through | Pass | Pass | Pass | Confirmed | — |
| Preserved: workspaces outside a share | Passing through | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `ui-ux-spec.md` @ `0c0a91d7` | Pass | Pass | Pass | Pass | Pass | None. The sentences of REQ-011 use the existing error in the chat |
| `docs/design-cases.md` Cases 63, 64 | Pass | Pass | Pass | Pass | Pass | None |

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

**Pass.** I repeated the rows of round 2 with the code: a restart on either computer with an agent in the share, a day without the storage, an ordinary folder during an Update, Turn off with a new agent and Turn on, and Remove. I also walked the founder's request for a single agent and for a Team member.

## Material Premise Validation

MP-1 to MP-6 are answered by SR-004 and SR-005. No finding is open. DS-013 and DS-014 rest on ordinary use (restart, a sleeping storage computer), so their machinery is justified.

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
| AR-013 Medium | Resolved in SR-007 | `channel/carrier-process/carrier-process.ts`; same path in the Ownership Map, Dependency Rules, file mapping and Folder Boundary Check; no row lets a file import it |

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

N/A: no finding is open.

## Recommended Recipient

`/implementation_engineer`; an informational notice to `/solution_designer`

## Residual Risks

- N-1, N-4, N-5, N-6, N-8 and N-9 stay as the design plans them. DS-014 is by reading; AC-012 proves it.
- Accepted limit: an agent on a connected computer keeps a dead folder after Off, Update or Disconnect there, until it is stopped and written to again. Off warns before; Update does not. SR-006 names it where Update is described.
- Accepted limit: a terminal is not checked at its start.
- The wait per lost share while the node itself calls (5 s, about 12 s when frozen): FU-834-02.
- For the implementation and delivery: part D of `review-evidence/arch-rev-004/module-cycles.txt` lists the edges the check will still show for "review". They stay inside the existing group and need their line in the record.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10 / 10. No category below 10.
- Notes: the Pass covers the design. It is no permission for anything on the founder's own machines, or for a release or catalog change; each needs his separate yes.
