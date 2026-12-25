# Investigation Notes: autobyteus-950

- Workspace: worktree above this folder, branch `codex/autobyteus-950-controlled-node-actions`, base and target `origin/personal` `19397e0ec8`
- S = `autobyteus-server-ts/src`, W = `autobyteus-web`

## Findings

| ID | Finding | How Established |
| --- | --- | --- |
| F-1 | `relation` is written once, by the way the pair was made: `own` for a pair with a grant (one click), `teammate` for a request that the other owner accepts, on both nodes (S `remote-collaboration/pairing/peer-pairing.ts` `pair`, `accept`, `receivePairAccepted`). Nothing changes it when the app gains control later. Unpair and Pair makes a new record with a grant, so `own` | Code. The user confirmed on 2026-12-25 that Unpair, then Pair on the row, brought the button back |
| F-2 | W `NodeRow.vue`: `ownerActions = !teammate && (embedded or has an entry)`. A `teammate` record therefore hides Open, Remove and the server cell, shows "Teammate · peer only", and words Unpair as "It leaves your list" | Reproduced: a temporary component test mounted the row with an entry and a `teammate` record, and with an `own` record. `teammate`: no Open, no Remove, no server cell, both wrong texts. `own`: all right. Test removed |
| F-3 | A node controlled first can become `teammate` as well: the other computer's Pair sends a request, and Accept here saves `teammate`. Pair by address refuses a controlled row only by its listed addresses | Code: `PrivateNetworkCard.vue` `accept`, `PairByAddressPanel.vue` `submit`. Not run |
| F-4 | The relation also decides access: `isOwnUserNode` (S `remote-collaboration/domain/peer-node.ts`) guards extension calls and files in shared folders, in both directions | Code: `peer-extension-client.ts`, `extension-channel-receiver.ts`, `received-files.ts`, `peer-client.ts`; NAS-99, NAS-100. It is read on each call; nothing caches it |
| F-5 | Age: **an older bug, not one of the new local-network pairing.** The rule came with commit `079f5a4cdc` (2026-11-30) and first shipped in v1.5.15. The row of v1.5.20 (before autobyteus-944) gives the same result in the test of F-2. autobyteus-944 only makes it easier to reach: a node found on both networks can now be paired by request from its local row | `git tag --contains`; the F-2 test run on the v1.5.20 row |
| F-6 | The Nodes page already reads both sides of each row: when a row is asked (page open, after Add, Connect, Accept, a request that was accepted, Check again), W `nodeListStore.ask` reads the other node's peers with the app's owner access | Code: `ask`, `useAddWithAccessCode.add`, `NodeAccessNotice.connect`, `PrivateNetworkCard.accept`, `privateNetworkNodesStore.followWaiting` |
| F-7 | All readers of `relation` in the web are in `NodeRow.vue`; in the server they are `isOwnUserNode` and the settings API | Search over both packages |
| F-8 | Unpair of a pair made before node keys: the server removes the record and tells nobody (S `peer-pairing.ts` `unpair`) | Code |
| F-9 | A computer made here With AutoByteus is added again by the app when its entry is missing and it runs; not while it is stopped. The Nodes page learns of the computers only through a row whose record says `computer` (`NodeRow.vue`, `managedComputers.observe`), so a computer that is not paired is not recognized | Run: a temporary test called `managedComputersStore.refresh` with a running and with a stopped computer without an entry: added once, not added. Test removed. The second half: code |
| F-10 | After Unpair the row says for about 0.8 s that the other node has paired, because it still draws from the answer before it | Measured by the Product designer in the reference; the code path is the same in W `nodeRowStatus.ts` `lineOf` |
| F-11 | `useAddWithAccessCode.add` has five callers: Add node, three Found lists, and `useControlledComputerNodes` in the background. The Found lists leave out paired nodes | Code, search |

## Other Leads Checked

- Why the row had the rule: CR-T6-006 (autobyteus-661) stopped the page from guessing `teammate` for a node that is not in this app's list. That stays; the opposite case, a listed node with a `teammate` record, was not considered.
- Pairing again automatically instead of correcting the record: it needs the other node to connect back, can ask to allow the local network, and can move the pair to another address. Not used.

## Unknowns And Risks

- R-1: a node that cannot be read stays `teammate` in its own record until the next reading. Its row is right meanwhile.

- R-2: "the other node answers but refuses the Unpair" has not been run by anyone. The design ends in a new reading; AC-013 asks for the test against a built server.

## Supplements

| Supplement | Owner | Scope | Status |
| --- | --- | --- | --- |
| UI/UX specification `controlled-paired-nodes-950` (path in the requirements) | Product Team | REQ-006 to 013 | Approved at `0545fc43`, integrated as `504f8957` |
| `product-design-request.md`, `product-design-review.md` | Solution Designer | The request, my reviews, the user's approval rule | Final |

The user's screenshot is attached to the Task and stays out of the repository.
