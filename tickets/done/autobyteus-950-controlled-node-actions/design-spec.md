# Design Spec: autobyteus-950

## Solution And Approval Basis

- Solution revision: SR-004; requirements SR-004, `Approved` (see their Approval)
- User approval of the design: `Not required`. Design status: `Ready`
- Supplement: the UI/UX specification (U; path in the requirements), approved at design commit `0545fc43`, integrated as `504f8957`
- Evidence: `investigation-notes.md` (F-n)
- Authorities read (2026-12-25): `references/design-principles.md`, `DESIGN.md`. Conflicts: none

S = `autobyteus-server-ts/src`, W = `autobyteus-web`, N = `W/components/settings/nodes`.

Changed since SR-002, which passed ARCH-REV-001: DS-001 and DS-003 and their owners are the same. New: DS-002 in its final form, DS-004 to DS-008.

## Current-State Read

- `relation` records how a pair was made and is read as whose node it is. When the app gains control later, the record is no longer true. The row hides owner actions by it (F-2), and the server refuses extension calls by it (F-4).
- `NodeRow.vue` (462 lines) holds the look, the rename, the pairing rules, the owner rule and Unpair's sequence.
- `useAddWithAccessCode.add` lists the entry before the code is exchanged, because the desktop exchanges it by entry. So a paired row moves to Controlled nodes and back when the code is refused.
- After Unpair the row still draws from what the other node answered before it (F-10).

## Task Size And Architectural Risk

- `task_size=Large`: about 4 server and 25 web source files, one page rebuilt in look and structure.
- `architectural_risk=High`: a new owner mutation writes a fact that admits extension calls and shared files.
- Escalation trigger: any change to the pairing messages, stored fields, `isOwnUserNode`, or the desktop's node list and access IPC.

## Intended Change

1. Rows go by control (a desktop entry). A record that says `teammate` on a controlled node is corrected on both nodes.
2. The two lists look and read as U says.
3. Control on a paired row, a move that happens only once the code is accepted, and no note from an old answer.

## Change Scope

- In scope: UC-001 to 007, 009 to 016. Files: the mapping below.
- Derived consumers of `rows`: `views`, `NodeList`, `NodeChangeDialog` (through the plan), `NodeServerUpdate`, the Found lists' "already listed" filters. All keep their reading.
- Left alone: pairing messages and grants, `isOwnUserNode`, extensions, desktop (Electron) code, the Found lists and their Control forms, the layout of both add forms, This node, when a row is asked.
- Follow-ups: FU-001 to FU-003.

## Use Cases And Production Paths

| UC | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `useAddWithAccessCode.add`, or `NodeAccessNotice.connect`, -> `askAgain` -> `ask` | Same, and `ask` corrects the records | DS-004, DS-001 |
| UC-002 | Changed | Accept -> `askAll`; or `followWaiting` -> `askAll` | Same | DS-001 |
| UC-003 | Changed | Page `open` -> `askAll` | Same | DS-001 |
| UC-004, 007, 011, 015 | Changed | `NodeRow` by the record | Row facts by control | DS-002 |
| UC-005, 012 | Changed | `NodeRow.unpair` -> `dialog.unpairDirect` or the peer store -> `askAgain` | `dialog.unpair` -> connector or peer store -> `pairingEnded` or `askAgain` | DS-005 |
| UC-006 | Changed | `isOwnUserNode` refuses | Same rule on a true record | DS-003 |
| UC-008 | Preserved | As today | As today | DS-001, 005 |
| UC-009, 010 | New | None; Add node | Control form or Add node -> `add` | DS-004 |
| UC-013 | Changed | No button | `dialog.unpair` -> peer store -> server `unpair`, which already removes such a record (F-8) | DS-005 |
| UC-014 | Changed | The computers are read only when the record says `computer` | Read once when the page opens in this computer's window | DS-006 |
| UC-016 | Changed (text) | `PrivateNetworkCard`, `PairByAddressPanel` | Same, new texts | DS-002 |

## Task Design Health

- Posture: `Bug Fix` and approved UI change. Issue found: yes.
- Root cause: a stored fact with a later event that nobody applies to it; a UI rule that uses "whose" for "may I control" (`Missing Invariant`).
- Triggers that fire: Data contract (below); Ownership overlap (`NodeRow` works out four facts that its new parts need too: one owner, `useNodeRowState`); Responsibility overload (`NodeRow` split); Legacy cleanup and dead code (Removal).
- Refactor needed now: yes, the split of `NodeRow`, because its look is replaced anyway. Deviations: none.

## Data Contract

| Message | Boundary | Field | Meaning | Writer | Reader |
| --- | --- | --- | --- | --- | --- |
| GraphQL mutation `markPeerNodeOwn(nodeId: String!): PeerNodeGql!` | Window to a node, owner only | `nodeId` | This node's paired peer is a node of this node's owner | W `remoteCollaborationStore` (this node), `nodeCollaborationApi` (the other) | S resolver |
| | | answer | The peer as it is now | S | W |
| `peers.json` `relation` | Stored | `own` / `teammate` | Unchanged. One more writer inside `PeerDirectory` | `PeerDirectory` | as today |

- Invariants: only `relation` changes, never `addedAt`, name, address, key, machine, account, provider or `computer`. A peer that is `own` already, or a pair made before node keys (no `relation`, `paired: false`), is answered unchanged and nothing is written. An unknown `nodeId`: `PEER_NOT_FOUND`. There is no way back to `teammate` except pairing again.
- Example: `markPeerNodeOwn(nodeId: "srv_b…")` on A: `{"nodeId":"srv_b…","address":"http://192.0.2.10:29695","relation":"own",…}`.

Validation: UC-001 to 003 read `relation` of both sides (already in `PeerNodeFields`) and write `own` where it says `teammate`; UC-004 and 005 read only the entry; UC-006 reads the corrected record; UC-007 writes nothing; UC-009 to 016 use facts the window already has. All are served.

Persisted data: `Directly Usable`. No migration: a server cannot know which app controls which node. The page corrects old records when it reads the node.

## Spines

| ID | Scope | Path | Owner |
| --- | --- | --- | --- |
| DS-001 | Primary: correct the records | `page open, Add, Connect, Accept, paired, Check again -> nodeListStore.ask(row) -> the node's peers read with owner access -> connector.markOwn(row, here record, there record) -> here: remoteCollaborationStore.markOwn; there: nodeCollaborationApi.markPeerOwn -> resolver -> PeerDirectory.markOwn -> peers.json` | connector |
| DS-002 | Primary: a row | `stores -> useNodeRowState(row) -> NodeRow and its parts -> columns, actions, notes` | `useNodeRowState` for facts, `NodeRow` for their place |
| DS-003 | Primary: extensions | `extension or shared file call -> isOwnUserNode(record) -> admitted` | unchanged |
| DS-004 | Primary: take control | `Control form or Add node -> useAddWithAccessCode.add -> check code -> probe -> list.hold(nodeId) -> nodeStore.addRemoteNode -> access.connect -> list.release(nodeId) -> list.askAgain (DS-001) -> { ok, cameFromPaired } -> list.showMoved(nodeId) -> NodeRow: into view, focus, green line` | `useAddWithAccessCode` up to its result; the calling form for `showMoved` |
| DS-005 | Primary: Pair, Unpair, Remove | `row or dialog -> nodeChangeDialogStore (change running) -> connector.run, or for a node not controlled remoteCollaborationStore.unpair -> done: list.pairingEnded(key), else list.askAgain(key) -> change over -> row` | `nodeChangeDialogStore` |
| DS-006 | Primary: a computer made here | `page open in this computer's window -> managedComputersStore.refresh -> kept -> useNodeRowState.madeHere -> no Remove, "computer · Stopped"` | `managedComputersStore` |
| DS-007 | Bounded local, at `NodeRow` of DS-002 | `view.checking -> 3 s timer -> "Checking…"; cleared when the check ends or the row goes` | `NodeRow` |
| DS-008 | Return, at `showMoved` of DS-004 | `list.arrivedKey -> NodeRow of that key (just mounted) -> scroll, focus -> arrivedKey cleared` | `nodeListStore` |

**DS-001.** Reading the other node's peers succeeds only with owner access there, and the row has an entry. That is what "this app controls both" means today for one-click Pair. Each side is corrected by itself. A failure on one side is dropped: the row does not depend on it, and the next reading tries again. The correction does not delay the row. While DS-004 holds a node, its row has no entry, so nothing is corrected before the code is accepted.

**DS-004.** An entry must exist while the desktop exchanges the code. `rows` leaves out an entry whose node is held, so the row stays in Paired nodes, and a node that is new appears once it accepted the code. A refusal removes the entry, then releases. `release` runs in a `finally`. `held` is a list, as a row's form and Add node can run at the same time.
The address: `NodeTakeControl` passes the row's address only when the code names it (`accessCodeAddressFor`); otherwise none, so `add` uses the code's default one. A private address this computer cannot reach yet blocks the button with `NodeJoinFirstNotice`, as the other code fields do (`needsJoinFor`).
`cameFromPaired`: before the hold, the node had a row without an entry. Only `AddNodePanel` and `NodeTakeControl` call `showMoved`. `useControlledComputerNodes` uses the same `add` in the background and must not (DEC-006, AC-011). The Found lists leave out paired nodes, so nothing can move there.

**DS-005.** `changeOf(key)` answers `pairing`, `unpairing`, `removing` or null from the store's own lists and running plan. While it is not null, the row draws no note about the pairing.
After an Unpair whose plan is `done`, `pairingEnded(key)`:
- the last reading is complete: this node is taken out of the other node's peers in the row's facts, and `availability` becomes null. The row says "Not paired Pair" without a new check
- a reading is still under way, or there is none: `askAgain(key)`. Its new token makes the old answer void

Any other end (a step failed, no steps, an error): `askAgain(key)`. So a refused Unpair ends with the truth: this node's record is gone, the other's is not, and the row says that the other node has paired with this one.

**DS-006.** Today the list of computers is read only by a row whose record says `computer`, so a computer that is not paired is not recognized (F-9). `NodeList` calls `refresh()` once on open, only in this computer's own window. A row that is a computer observes the store while it is shown, as today. In that window no row shows Remove until the first answer (`status` is `loading`), so it never appears and goes away.

## Ownership Map

```text
PeerDirectory (S remote-collaboration/settings/peer-directory.ts; modified)
- Decides: what a peer record holds; the only writer of peers.json. After: markOwn(nodeId), serialized like rename.

node collaboration connector (W services/nodeCollaboration/nodeCollaborationConnector.ts; modified)
- Decides: what is changed on two nodes this app controls. After: markOwn({ nodeId, hereId, windowAddress }, { here, there }):
  calls each side whose record is paired and says 'teammate'; never throws.

remoteCollaborationStore (W stores; modified)
- Holds: this node's peers. After: markOwn(nodeId) replaces the peer with the answer, like rename.

nodeListStore (W stores; modified)
- Decides: which rows exist, when a row's node is read, what is still true of an answer.
- Holds, new: held (nodes being taken under control), arrivedKey, movedFromPaired (both this window's visit only; close() clears them).
- After: ask() hands both records to connector.markOwn for a row with an entry and a peer; rows() leaves out held entries;
  hold, release, showMoved, pairingEnded.
- Does not own: what is said about a move (NodeRow), whether an action was the user's (the calling form).

nodeRowStatus (W stores/nodeRowStatus.ts, pure; modified)
- Decides: a row's view from its facts. After also: ownerOf(peer, ownerAccount) -> you | account | unknown;
  mayTakeControl(owner, { ownerAccount, networkRead }): false only for another account while the own one is known or not read yet.

nodeChangeDialogStore (W stores; modified)
- Decides: the sequence of Pair, Unpair, Remove, for every kind of row. Holds: pairing, unpairing, plan.
- After: unpair(key) (controlled: both sides; else this node) replaces unpairDirect and NodeRow's own branch; changeOf(key).

privateNetworkNodesStore (W stores; modified)
- After: networkRead, true once the overview was read. ownerAccount as today.

nodeAutoUpdateStore (W stores; modified)
- After: saveFailed per entry, set and cleared by setEnabled. The switch and its note are now in two places of the row.

useNodeRowState (W composables; new)
- Decides: a row's facts for its parts, from the stores: controlled, needsConnecting, paired, legacy, owner, canTakeControl,
  canUnpairHere, computer, madeHere, provider, change, shownLine. Holds, starts, publishes: none.
- Used by: NodeRow, NodeRowName, NodeRowPairing.

NodeRow (N; modified)
- Decides: the place of the cells, the actions, which notes stand under the row, which of the question or the form is open.
- Holds: unpairAsk, controlOpen. Starts: the 3 s timer. Does not own: facts, sequences.

NodeRowName, NodeRowPairing, NodeUnpairQuestion, NodeRowNote, NodeCodeForm, NodeTakeControl (N; new): one part of a row each.
useAddWithAccessCode (W composables; modified): the sequence of adding by code. After: hold and release, cameFromPaired in its result.
```

## Reuse And Overlap Check

Searched: `teammate`, `relation`, `othersAccount`, `ownerActions`, `needs_connecting`, `flashKey`, `computer`, `accessCodeAddressFor`, in W and S.

| Item | Owners Found | Verdict |
| --- | --- | --- |
| Whose node a peer is | `PeerDirectory` record; `NodeRow` role | One owner, the record; `ownerOf` says it in the three words of U |
| May this app control the node | Entry (`NodeList`, `unpair`), `ownerActions` | One owner: the entry |
| Changing records on both nodes | Connector, dialog store | Connector. No plan and no dialog for markOwn: nothing to confirm |
| Making a record `own` | `savePairedPeer` through a pair; new `markOwn` | Separate: the first makes a pair and needs the other node to connect back; the second changes one fact |
| Which sides Unpair changes | `NodeRow.unpair`, `dialog.unpairDirect` | One owner: `dialog.unpair` |
| "A change is running" | `NodeRow.unpairing`, `dialog.pairing`, `dialog.plan` | One owner: `dialog.changeOf` |
| Checks of an access code | `useAddWithAccessCode`, `NodeAccessNotice` | Separate, as today: Add names an address, the notice sends to the entry's own (autobyteus-944 DEC-007). Both use `utils/accessCode` |
| The code field's look | `NodeAccessNotice`; the new Control form | One: `NodeCodeForm`. The Found lists keep theirs (out of scope) |
| Is it a computer made here | `managedComputersStore.kept`; the record's `computer` | Separate: `kept` is this computer's own list; `computer` is what a pairing record tells, also in other windows. Remove goes by the first, the word "computer" by either |
| The row's highlight | `flash()` in the store, a second timer in `add` | One: `add` calls `list.flash` |

Pass 2 found nothing new.

## Dependency Rules

- `NodeRow` and its parts -> `useNodeRowState` -> stores. Stores never import components or `useNodeRowState`.
- `nodeChangeDialogStore` -> `nodeListStore`, never back (as today). New: `nodeChangeDialogStore` -> `remoteCollaborationStore`.
- `useAddWithAccessCode` -> `nodeListStore` (as today).
- Connector -> stores only through `deps` (`here.markPeerOwn`, `there().markPeerOwn`), wired in `windowNodeCollaborationConnector.ts`.
- Forbidden: `document.querySelector` to find a row or a button (the reference does it); use the row's own refs and `arrivedKey`.

The mutation needs no permission entry: GraphQL operations are owner-only unless listed (NA-7).

## File Mapping

Server and connector, as in SR-002:

| Path | Change |
| --- | --- |
| S `remote-collaboration/settings/peer-directory.ts` | `markOwn` |
| S `api/graphql/types/remote-collaboration-settings.ts` | `markPeerNodeOwn` |
| W `graphql/mutations/remoteCollaborationMutations.ts`, `generated/graphql.ts`, `demo/graphql/unreachable-operations.json` | `MarkPeerNodeOwn` |
| W `services/nodeCollaboration/nodeCollaborationApi.ts`, `nodeCollaborationConnector.ts`, `windowNodeCollaborationConnector.ts` | `markPeerOwn`, `markOwn` and its dependency |

Stores and composables:

| Path | Change |
| --- | --- |
| W `stores/remoteCollaborationStore.ts`, `nodeListStore.ts`, `nodeRowStatus.ts`, `nodeChangeDialogStore.ts`, `privateNetworkNodesStore.ts`, `nodeAutoUpdateStore.ts` | As the Ownership Map |
| W `composables/useAddWithAccessCode.ts` | DS-004 |
| W `composables/useNodeRowState.ts` | Add |

Components:

| Path | Change |
| --- | --- |
| N `NodeList.vue` | Tables, headings, widths; the shared line and link styles; texts by window; `refresh()` of the computers |
| N `NodeRow.vue` | Cells, actions, notes, details; `position: relative`, `tabindex="-1"`, DS-007, DS-008 |
| N `NodeRowName.vue` | Add: dot, name, rename, "computer" and its state, address |
| N `NodeRowPairing.vue` | Add: the Pairing or Agents cell: paired, not paired, before the update, running; the agents button |
| N `NodeUnpairQuestion.vue` | Add: title, two lines, buttons, focus, Esc |
| N `NodeRowNote.vue`, `NodeCodeForm.vue`, `NodeTakeControl.vue` | Add, as in U |
| N `NodeAccessNotice.vue` | Uses `NodeCodeForm`; its checks stay |
| N `NodeServerUpdate.vue` | `cell` and `notice` in the new look; no longer holds `NodeAutoUpdate` |
| N `NodeAutoUpdate.vue` | `switch` and `note`, placed by `NodeRow`; success only on the visit it is new |
| N `NodeConnectionDetails.vue` | No box; "over {provider}" |
| N `NodeChangeDialog.vue` | Remove's two lines; the case "needs connecting" by the access state |
| N `AddNodePanel.vue` | The hint for a paired node's code; `showMoved` |
| N `PrivateNetworkCard.vue`, `PairByAddressPanel.vue`, `LocalAllowPrompt.vue` | Texts |
| W `localization/messages/{en,zh-CN}/privateNetworkNodes.ts`, `nodesPage.ts` | U's texts; the unused ones go |

Documents: `GLOSSARY.md` (Peer: `own` also when this app controls it; new: Controlled node); S `docs/modules/remote_collaboration.md` (relation, API list); W `docs/settings.md` (the two lists, Control, Unpair, Remove); `docs/design-cases.md` Case 71 (written; numbered 70 before the merge with autobyteus-69).

## Removal And Compatibility

| Removed | Why Nothing Needs It |
| --- | --- |
| `teammate`, `unpairText`, `unpair`, `privateMark.role` in `NodeRow.vue` | Replaced by control, the question's lines, `dialog.unpair`, `ownerOf` |
| `RemoteCollaborationOfferToggle.vue` and its spec | Only `NodeRow` uses it; the agents button replaces it |
| Line kind `agentsOff` and its text | "Not paired" says it |
| `openNode`'s branch for a row without an entry, `canOpen`'s second half, `hasOpen` outside the store | Open is only on rows with an entry; `ComputerRow` calls it after `readyForWindow` made sure of the entry |
| `connect` and `disconnect` as kinds of the change dialog, with their texts (`dialog.on*`, `off*` except `offTitle`, `confirmOn`, `confirmOff`) | Only `remove` and `finish` are requested. The connector keeps both kinds |
| `collaborate` and `confirm` of `addNode` | The one caller passes `false` |
| Texts `rowTeammate*`, `rowTag`, `unpairOwn`, `unpairTeammate*`, `requests.teammate*`, `dialog.removeLead`, `removePaired`, `removeNote` | Replaced by U's texts. `found.kindTeammate*` stay (Found lists) |

Search again before each removal. Rejected: a fallback for a node without the mutation (rule 9); a second relation value for "controlled"; the old row beside the new one.

## Alternatives And Tradeoffs

- Only the row, not the records: smaller, but shared folders stay refused between the user's own computers (F-4).
- Pair again automatically: needs the other node to connect back, may ask to allow a network, and may move the pair to another network than the user chose (autobyteus-944).
- Correct when the access code is accepted: misses UC-002 and UC-003.
- Exchange the code before the entry exists: no hold needed, but it changes the desktop's IPC and credential storage.
- Copy the reference's `NodeRow` (about 600 lines): quicker, but it mixes facts, sequences and look in one file.
- Cost: opening the page can write once per wrong record, and asks this computer's node once for its computers (a read of its own records).

## Risks

- R-1, R-2 in the investigation notes.
- autobyteus-952 changes the notes in the same rows. It has no code yet. U says which form its notes take.

## Design Walk

| Walk | Result |
| --- | --- |
| UC-001: Add, Control, Connect | Pass: each ends in `askAgain`; nothing is corrected before the code is accepted |
| UC-002, both directions | Pass: `askAll` after Accept and after an accepted request |
| UC-003; one side `own` already; one side fails | Pass: each side by itself |
| UC-004: off, revoked, never read | Pass: the row reads the entry only |
| UC-005, 012: answers, off, refuses; a reading under way; Unpair on the other side at the same time (`PEER_NOT_FOUND` counts as done) | Changed the design: `pairingEnded` asks again when a reading is under way |
| UC-006 | Pass |
| UC-007: the four rows of AC-007, before and after the network was read | Pass: `mayTakeControl` |
| UC-009: each refusal; two forms at once; a pair made before node keys (moves, no green line, "Paired before the update") | Changed the design: `held` is a list |
| UC-009 to 010 and a computer added in the background | Changed the design: the calling form announces the move, not `add` |
| UC-013 | Pass: the server removes a record without a key and tells nobody |
| UC-014: paired, not paired, stopped, other window | Changed the design: the page reads the computers once |
| UC-015 | Pass: `access.supported()` and `autoUpdates.supported()` |
| The window of a controlled node, row of this computer (`isEmbedded`) | Pass: it has an entry; no Remove |
| Correction runs while he unpairs | Pass: `PEER_NOT_FOUND`, dropped |
| A computer made for agents | Pass: its record is `own` and stays marked `computer`, so extensions stay refused |

## Guidance For Implementation

- The worktree holds the paused partial work of SR-002, not committed. Its server, connector and store parts for DS-001 fit this design. Its `NodeRow.vue` change is replaced.
- Bring in `origin/personal` first. On 2026-12-25 it was 104 commits ahead; in the touched area only `GLOSSARY.md` and `docs/settings.md` had changed.
- The reference (U) is the model for look and texts, not for structure. It lacks the choice of a code's address and the question before a one-click Pair over the local network (autobyteus-944): keep both. It calls the record's `computer` `sandbox`.
- First turn the reproduction into a test: an entry with a `teammate` record.
- Two built servers for AC-003, 006 and 013's refusal (`tests/integration/remote-collaboration/`, `extension-channel-two-server.e2e.test.ts`).
- Probes that read the old row need an update: `remote-nodes-page-probe.mjs`, `nodes-sections-layout-probe.mjs`, `node-vocabulary-probe.mjs`, `nodes-docker-address-probe.mjs`, `settings-refresh-desktop.mjs`.
- Test that a phone and a peer are refused `markPeerNodeOwn` (QR-001).
- Use example addresses only (192.0.2.x). Do not touch the user's nodes.
