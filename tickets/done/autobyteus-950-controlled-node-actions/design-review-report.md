# Design Review Report

## Review Round Meta

- Upstream documents (this folder): `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, `solution-handoff.md`, `follow-ups.md`
- Supplemental task artifacts: the UI/UX specification (U), `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/controlled-paired-nodes-950/ui-ux-spec.md` (integrated `504f8957`), and `product-design-review.md`
- Relevant solution revisions: SR-004 (SR-003 paused the work for the UI design)
- Architecture review revision record: `architecture-review-revision-record.md`; current `ARCH-REV-002`
- Current review round: 2. Trigger: SR-004, the approved UI design taken into requirements and design. Prior round: ARCH-REV-001, Pass (SR-002)
- Latest authoritative round: 2
- Current-state evidence basis: code at `19397e0ec8`, read at the files cited (the worktree also holds the paused implementation of SR-002, read as such). The module-cycle check was run with the planned imports. No product test or build was run.

Paths: S = `autobyteus-server-ts/src`, W = `autobyteus-web`, N = `W/components/settings/nodes`.

## Routing Classification Review

- Task size `Large`, architectural risk `High`: justified (25 web files, a page rebuilt, an owner mutation that admits extension calls).
- Independent review required: `Yes`. User approval of the design: `Not required`; the visible design was approved by the way the user chose (requirements, Approval).

## Use Cases And Behavior Basis

- Overall basis status: `Confirmed`.
- Intended behavior understood: a node this app controls has Open and Remove and is the user's own, in whatever order it was paired and added. The page shows each fact once and says nothing that is no longer true.
- Scope guardrail: confirmed. Pairing itself, its network, the Found lists and when a row is asked stay.
- Missing use cases: none.
- Statements about existing code, opened and confirmed: F-2, F-6, F-8 (`peer-pairing.ts` `unpair`: a peer without a key is removed, nobody is told), F-9 second half (`NodeRow.vue` observes only for `peer.computer`), F-10 (`lineOf`, `notRegisteredHereInfo`), F-11 (five callers of `add`). F-9 first half was run by the Solution Designer; the code agrees (`managedComputersStore.refresh` calls `controlled.follow`).

| UC ID | Status | Alignment With Intent | Trigger And Evidence | Spine / Outcome Coherence | Review Status |
| --- | --- | --- | --- | --- | --- |
| UC-001 to 004 | Changed | Pass | Pass, as in ARCH-REV-001 | Pass (DS-001, 002, 004) | Confirmed |
| UC-005, 012 | Changed | Pass; AR-001 in AC-005 | Pass | Pass (DS-005); AR-002 | Confirmed |
| UC-006, 007 | Changed | Pass | Pass | Pass (DS-003, 002) | Confirmed |
| UC-008 | Preserved | Pass | Pass: the question before a pair over the local network stays | Pass; AR-003 | Confirmed |
| UC-009, 010 | New | Pass | Pass | Pass (DS-004, 008) | Confirmed |
| UC-011, 015, 016 | Changed | Pass | Pass | Pass (DS-002) | Confirmed |
| UC-013 | Changed | Pass | Pass | Pass (DS-005) | Confirmed |
| UC-014 | Changed | Pass | Pass | Pass (DS-006) | Confirmed |

## Supplemental Artifact Coherence Verdict

| Artifact | Linked, Purpose And Status Clear | Agrees With The Core Documents | Verdict |
| --- | --- | --- | --- |
| UI/UX specification U | Pass | Pass. Two differences, both recorded in the requirements: the word "computer" in another node's window (VIS-44), and Remove there (DEC-005) | Pass |
| `product-design-review.md` | Pass | Pass | Pass |

## Task Design Health Assessment Verdict

| Area | Result | Evidence |
| --- | --- | --- |
| Present, classified with evidence | Pass | As in round 1; new: `NodeRow.vue` (462 lines) holds look, facts and Unpair's sequence |
| Refactor decision explicit and supported | Pass | The split comes with the new look; facts, sequences and places each get one owner |

## Data Contract Verdict

Unchanged since ARCH-REV-001: `markPeerNodeOwn` and `peers.json` `relation`, both `Pass`. The rest of SR-004 stores and exchanges nothing new: `held`, `arrivedKey`, `movedFromPaired`, `networkRead` and `saveFailed` live in the window only.

## Persisted-Data Transition Verdict

`Directly Usable`, as in ARCH-REV-001.

## Spine Inventory Verdict

| Spine | Readable, Narrative Clear | Governing Owner | Call Order | Attached | Verdict |
| --- | --- | --- | --- | --- | --- |
| DS-001, DS-003 | Pass | Pass | Pass. New condition holds: a held node's row has no entry, so nothing is corrected before the code is accepted | N/A | Pass |
| DS-002 | Pass | Pass | Pass | DS-007 | Pass |
| DS-004 | Pass | Pass: `add` to its result, the calling form for the announcement | Pass: hold, entry, connect, on refusal remove the entry, release, then ask | DS-008 | Pass |
| DS-005 | AR-002 | Pass | Pass | N/A | Pass with AR-002 |
| DS-006 to 008 | Pass | Pass | Pass | Named | Pass |

## Boundary Encapsulation Verdict

`Pass`. The row reads facts from one composable and starts changes only through `nodeChangeDialogStore`. The peer store is no longer called by a component. Finding a row by `document.querySelector` is forbidden, with the right replacement named.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. Control reuses `useAddWithAccessCode`, `accessCodeAddressFor`, `needsJoinFor`, `NodeJoinFirstNotice`; the background path stays the same function without the announcement.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? |
| --- | --- | --- | --- |
| Row facts | `NodeRow` today; three components tomorrow | `useNodeRowState`, which holds and starts nothing | Pass. `rowViewOf` keeps the state of the reading; the composable joins it with control, access, computers and network. No fact is decided twice |
| "A change is running" | `NodeRow.unpairing`, `dialog.pairing`, `dialog.plan` | `dialog.changeOf` | Pass |
| Which sides Unpair changes | `NodeRow.unpair`, `dialog.unpairDirect` | `dialog.unpair` | Pass |
| When an old answer is void | `nodeListStore` tokens and facts | `pairingEnded` there | Pass: the dialog store says that the pairing ended, the list decides what is still true |
| Whether a move was the user's | `add` or its caller | The caller | Pass: `add` cannot know it |
| A computer made here | `kept`, the record's `computer` | Separate | Pass |
| May the app control the node, the highlight, the code field | As listed | One owner each | Pass |

## Dependency Graph Verdict

- Checked with `scripts/module-cycles/check.mjs --base` on a throwaway copy of `19397e0ec8` with every planned import added (the new composable with eight stores, seven new or changed imports between components, `nodeChangeDialogStore` -> `remoteCollaborationStore`, `NodeList` -> `managedComputersStore`): no new reciprocal folder pair at depths 1 to 3, exit 0.
- `remoteCollaborationStore` imports no store, so the new store edge closes no cycle. No store imports `useNodeRowState`.
- The planned graph is explicit: `Pass`. Common dependency breaks added or extended: none.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `hold`, `release`, `showMoved` (`nodeListStore`) | A node being taken under control | Pass | Node ID | Low | Pass |
| `pairingEnded`, `changeOf`, `unpair` | A row | Pass | Row key | Low | Pass |
| `ownerOf`, `mayTakeControl` | A peer | Pass, pure | - | Low | Pass |
| `add` result with `cameFromPaired` | One add | Pass: a fact, not an instruction | Node ID | Low | Pass |

Empty indirection: none added.

## Subsystem, Shared Structure, File And Placement Verdicts

`Pass` with AR-003. Each new file is one part of a row, used where U shows it. `NodeCodeForm` serves two real users.

## Removal And Legacy Verdict

`Pass`. Checked by search: only `NodeRow` uses the offer toggle; `addNode` has one caller and it passes `false`; only `remove` and `finish` are requested from the dialog; `ComputerRow` calls `openNode` after `readyForWindow` made sure of the entry; `hasOpen` has one reader outside the store. The old tests of these paths go with them (`nodeChangeDialogStore.spec.ts`, `nodeListStore.spec.ts`, `RemoteCollaborationOfferToggle.spec.ts`).

## Change Safety, Examples, Design Walk

Walked again against the code:

| Walk | Result |
| --- | --- |
| Control, refused code | Entry added while held; the row stays in Paired nodes; the entry goes, then the hold. The record is untouched |
| Control, good code | The row's component is new in the other list. `NodeTakeControl` is gone by then; it calls the store, so the announcement still arrives |
| Page left while the code is exchanged | `close()` clears the hold; the add ends by itself, right either way |
| Unpair on a controlled node, reading complete | No peer here, this node gone from the other's peers, nothing left to check: "Not paired Pair", no line |
| Unpair, node off or needs connecting | `removeThere` fails, so the row is asked again and says what it finds. See AR-001 |
| Unpair while a reading runs | The new token voids the old answer |
| Unpair on a node that is not controlled | The peer store drops the peer, the row goes; `pairingEnded` has nothing to do |
| Pair done | `askAgain`, as today; until the answer the row shows "Paired" and the turning ring. See AR-002 |
| A correction still on its way when he unpairs | `replace` only changes a peer that is still listed, so it cannot bring the row back |
| A computer made here, not paired, in this computer's window | `refresh()` on open recognizes it by `kept`. Its list is a read of the node's own records, no Docker call |
| The computers cannot be read | `status` is `error`, Remove appears as today |
| Open on a computer that just started | `readyForWindow` waits for the background add that is under way |

## Material Premise Validation

No finding rests on an assumed scenario.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

All three are Low: the structure is right, the text can mislead. Implementation follows the resolution given; no revision round is needed.

### AR-001 (Low): AC-005 promises more than can happen when the node does not answer

- Protects: AC-005, AC-013 (UC-005, UC-012).
- AC-005 names a node that needs connecting and one that does not answer, and then says for all cases that both records are gone and the row shows "Not paired Pair" at once. A node that is off keeps its record. On a node that needs connecting there is no Pair (U: "Connect it before you pair it again"). AC-013 and DS-005 say it correctly: the row is asked again.
- Resolution: for these two cases, test AC-005 only for U's two lines, for this node's record being gone, and for the row staying. The rest is AC-013.

### AR-002 (Low): the path of DS-005 reads as if `pairingEnded` followed every change

- Protects: REQ-010, AC-013.
- The spine's line covers Pair, Unpair and Remove and says "done: `pairingEnded`, else `askAgain`". The text below limits `pairingEnded` to Unpair, but its list of "any other end" (a failed step, no steps, an error) does not name a Pair that succeeded. Calling `pairingEnded` there would take this node out of the other's peers, and the row would say that the other node is not paired.
- Resolution: `pairingEnded` only after an Unpair whose plan is done. After Pair, Pair again and "finish": `askAgain`, as `finishRun` does today. After a Remove that is done: nothing.

### AR-003 (Low): four things today's `NodeRow` holds or starts have no place in the Ownership Map

- Protects: UC-008, UC-013, UC-014, AC-010.
- `NodeRow` "holds `unpairAsk`, `controlOpen`, starts the 3 s timer, does not own sequences", and `useNodeRowState` holds and starts nothing. Not placed:
  1. Pair again on a node that is not controlled: `checkingAllow`, `askLocal`, `network.requestPair`, and the prompt under the row
  2. `managedComputers.observe()` for a computer's row. It must also start for a row recognized by `kept` after it was mounted, not only for `peer.computer` at setup
  3. `canUnpairHere` must read this pairing's phase too (`network.phases`: reaching, waiting), not only `changeOf`
  4. Who clears `movedFromPaired` at Unpair, so that the green line does not come back when he pairs again
- Resolution, the smallest that fits the map: 1 and 2 stay in `NodeRow`, which keeps the prompt under the row; `NodeRowPairing` only asks for it by an event. 3 in `useNodeRowState`. 4 in `nodeListStore`, called when Unpair starts.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-001 |
| 2 | Data Contract And Persisted Data | 10 | - |
| 3 | Data-Flow Spines | 9.5 | AR-002 |
| 4 | Boundary Encapsulation | 10 | - |
| 5 | Ownership Overlap And Reuse | 10 | - |
| 6 | Dependency Graph | 10 | - |
| 7 | Interface Boundaries | 10 | - |
| 8 | Shared Structures | 10 | - |
| 9 | Owner-To-File Mapping | 9.5 | AR-003 |
| 10 | Removal And Legacy | 10 | - |
| 11 | Design Walk | 10 | - |

Overall: 9.9 / 10. Pass bar: 9.5 in every category.

## Classification

N/A (Pass)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- Suggestion, not a finding: Add node with a code and no typed name lists the entry under the address. While the node is paired, the row shows the pair's name; after Unpair it would show the address. Since `AddNodePanel` already looks up the paired row for its hint, it can pass that name as `expectName`, as Control does. FU-001 (a typed name) stays a follow-up.
- R-2: "the other node answers but refuses the Unpair" has been run by nobody. AC-013 asks for the test against a built server.
- DEC-003, a colleague's node controlled by a code: as named in ARCH-REV-001; the user is informed.
- `origin/personal` is 104 commits ahead. In the Nodes components, the stores and the server's remote collaboration nothing changed there (2026-12-25).

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-002, SR-004)
- Material-Premise Gate: `Pass`
- Score: 9.9; categories 1 (AR-001), 3 (AR-002) and 9 (AR-003) at 9.5, all others 10
- Notes: checked by reading and by the cycle check. Nothing of SR-004 is built or run yet.
