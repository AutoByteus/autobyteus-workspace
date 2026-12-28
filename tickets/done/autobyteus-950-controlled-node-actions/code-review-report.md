# Code Review Report — autobyteus-950

Paths: `D` = this ticket folder, `W` = `autobyteus-web`, `S` = `autobyteus-server-ts`, `U` = the approved UI spec
(`autobyteus-web-design/tickets/done/controlled-paired-nodes-950/ui-ux-spec.md`).

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `D/requirements-doc.md` (with DEC-007)
- Investigation Notes Reviewed As Context: `D/investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `D/solution-revision-record.md`
- Design Spec Reviewed As Context: `D/design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `U`; three of its pictures compared (VIS-02 with `IMP-68-a`; `IMP-68-c` and `-n` against U's text)
- Relevant Solution Revision IDs: SR-002, SR-004
- Design Review Report Reviewed As Context: `D/design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `D/architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002 (AR-001 to AR-003, Low)
- Implementation Handoff Reviewed As Context: `D/implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `D/implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002, IR-003
- Code Review Revision Record: `D/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review` (round 1 was the `Full Review`)
- Review Scope Evidence (round >1): `git diff 3fdc190de9 190c94563e` outside `tickets/` is one new store action and its call, five comments, two passages of `W/docs/settings.md` and the two specs of those stores. No spine, interface shape or import changed. Everything else is carried from CRR-001
- Trigger: `/implementation_engineer`, IR-003 (`9349ea771f`, `be2cd9294d`, `60bd785259`) answers CRR-001
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Failure-origin fields: `N/A`

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. A new owner-only mutation that changes what may be admitted to extensions, on two nodes; a rebuilt page.

## Review Scope

- Changed implementation and behavior reviewed: `19397e0ec8..b465174ae8` (record correction), `447dbf5e41..ab07820624` (page, stores, texts, tests, probes, documents), `c862383ffd` (one text per language, one assertion), and in round 2 `3fdc190de9..190c94563e` (the fixes of CRR-001).
- Files / areas reviewed: every changed source file of S and W, both languages' texts, every changed test and probe, `GLOSSARY.md`, `docs/design-cases.md`, `S/docs/modules/remote_collaboration.md`, `W/docs/settings.md`; the base `NodeRow.vue` and `nodeChangeDialogStore.ts` for lost behavior; `managedComputersStore` and `useControlledComputerNodes` as readers.
- Explicit exclusions: `generated/graphql.ts` (checked by `codegen:check`, IMP-66); the Found lists' own texts (out of the ticket's scope).

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. What the app may do goes by control; a controlled node's pair is `own` on both sides; the page has U's form.
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: round 2, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: None. DEC-007 settled the one text on which U and autobyteus-944 differed.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Behavior |
| --- | --- | --- | --- |
| UC-001 to 003 | Confirmed | `nodeListStore.ask` reads the other node's peers with owner access, then hands both records to `connector.markOwn`; each side that says `teammate` is written by itself (`remoteCollaborationStore.markOwn`; `nodeCollaborationApi.markPeerOwn` -> `markPeerNodeOwn` -> `PeerDirectory.markOwn`, serialized, `relation` only) | - |
| UC-004 | Confirmed | Open and Remove go by the entry (`controlled`), never by the record; a failed reading gives no `remote`, so nothing is written, and the next reading tries again | - |
| UC-005, 012 | Confirmed | `NodeUnpairQuestion` -> `dialog.unpair` -> `disconnect` plan; `done` -> `list.pairingEnded`, any other end -> `askAgain`; a reading under way is asked again and its token voided. `changeOf` hides the notes meanwhile | - |
| UC-006 | Confirmed | `isOwnUserNode` is unchanged and reads the corrected record; both ways in IMP-60 | - |
| UC-007 | Confirmed | A row without an entry never reaches `markOwn`; `nodeOwnerOf` gives U's three answers | - |
| UC-008 | Confirmed | The question before a pair over the local network, Pair, Pair again and the plan are unchanged; the text is autobyteus-944's | - |
| UC-009, 010 | Confirmed | `useAddWithAccessCode`: check, probe, `hold`, entry, exchange, on refusal remove the entry, `release` in `finally`; the calling form announces the move. `usedAddress` never gives an address the code does not name | - |
| UC-011, 015, 016 | Confirmed | Columns set once in `NodeList.vue` by the card's width; texts equal U's in both languages | - |
| UC-013 | Confirmed | `canUnpairHere` reads the network phases; the server removes a record made before node keys and sends nothing | - |
| UC-014 | Confirmed | `madeHere` needs this computer's window; `status` starts as `loading` and leaves it for good at the first answer or failure, so Remove appears once and does not flicker | - |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001 to 003, 009, 010 | User | The owner of two computers | Control the second one, which is paired already | Add node, or Control on the row | Normal | Table above | Row moves, records say `own` | The user's report | `Supported Normal Scenario` | Use |
| S-2 | UC-005, 012, 013 | User | The owner | End a pairing | Unpair on the row | Normal | Table above | "Not paired", or the row leaves | AC-005, 013, 015 | `Supported Normal Scenario` | Use |
| S-3 | Design contract | Contract | Later maintainers | The list store holds, and decides about, what is said of a moved row | Design spec, Ownership Map (`nodeListStore`); AR-003 item 4 | Normal | `dialog.unpair` -> list store | One owner of the state | `D/design-spec.md:122`, `D/design-review-report.md:171` | `Supported Normal Scenario` | Use |
| S-4 | Core Principle 17, REQ-002 | Contract | Later maintainers | Comments and documents say what the code does now | The changed files | Normal | - | No false statement | `GLOSSARY.md:43-54` | `Supported Normal Scenario` | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | `dialog.unpair` deletes the list store's `movedFromPaired[key]` itself | S-3 | Every Unpair runs it | A second writer of the list store's state, against AR-003's resolution; the record says the opposite | `W/stores/nodeChangeDialogStore.ts:120` | `Promote` | This ticket | CR-001, resolved in round 2 |
| C-2 | Three comments still give the old meaning of a paired node | S-4 | - | A reader learns the guess that REQ-002 removed | `NodeList.vue:4`, `PairByAddressPanel.vue:2`, `peer-node.ts:1` | `Promote` | This ticket | CR-002, resolved in round 2 |
| C-3 | `docs/settings.md` disagrees with the code in two places | S-4 | - | A wrong text and a wrong rule for when rows are asked | `W/docs/settings.md:418`, `:654` | `Promote` | This ticket | CR-003, resolved in round 2 |
| C-4 | Unpair stays for the moment in which Pair again asks this node about its local network (`checkingAllow` is not in `canUnpairHere`) | UC-013 | He would have to click Pair again and Unpair within one local request (milliseconds) | The row then does what he clicked last | `NodeRow.vue`, `useNodeRowState.ts` | `Reject` | - | Not a thing he does; nothing is lost |
| C-5 | While Remove runs, the row behind the modal dialog still says "Paired Unpair" | UC-012 | The dialog covers the page and takes the clicks | No note about the pairing is drawn, as DS-005 asks; the row then goes | `NodeRowPairing.vue` | `Reject` | - | Meets the design; no wrong statement |
| C-6 | He leaves the page while a code is exchanged: `showMoved` after `close()` | UC-009 | He must leave within the about 1 s of the exchange | Coming back, the row is brought into view; `open()` then drops the line | `nodeListStore.ts:205-214` | `Reject` | - | Rare and harmless; as the design walk says, right either way |
| C-7 | An exchange that throws (not refuses) leaves the entry | UC-009 | The desktop's own IPC must fail | The entry shows as "Needs connecting", and the form says the failure | `useAddWithAccessCode.ts` | `Reject` | - | As before this ticket; the row tells the truth |
| C-8 (round 2, raised by the implementer) | `NodeRow` sets `list.arrivedKey` to null itself | S-3 | Every move runs it | The row is the one that takes the arrival: DS-008 puts "cleared" right after the row's scroll and focus, and the list store's own comment says "its row clears it" | `NodeRow.vue:264`, `nodeListStore.ts:72-73`, `D/design-spec.md` DS-008 | `Reject` | - | Not CR-001's shape: there the reviewed design named another writer and the record said otherwise. Here the owner states who clears it, and it does |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Use-case table; IMP-50, 60, 63; the negative control IMP-67 fails as it must | None |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | Row table, texts (en, zh-CN), order of actions and widths compared with U; `IMP-68-a` equals VIS-02 | None |
| Data contract followed | 2 | Pass | `markPeerNodeOwn(nodeId)` answers the peer; nothing written for `own` or a record without a relation | None |
| Persisted-data transition decision followed | 2 | Pass | `Directly Usable`; no migration, no dual read | None |
| Reusable owned structures | 2 | Pass | `NodeCodeForm`, `NodeRowNote`, `useNodeRowState` each used by their real users | None |
| Shared-structure tightness | 2 | Pass | `NodeOwner` and `NodeRowChange` are small closed sets | None |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-008 run through the chosen owners in order | None |
| Off-spine concern clarity | 3 | Pass | The correction runs beside the row, which does not wait | None |
| Task design health assessment preserved | 4 | Pass | `NodeRow` split as designed; no deviation | None |
| Ownership boundary preservation | 4 | Pass | `nodeListStore.endMoved(key)` (`nodeListStore.ts:210`), called by `dialog.unpair` (`nodeChangeDialogStore.ts:120`); no other store writes `movedFromPaired` | None |
| Existing capability reuse | 4 | Pass | `flash()` replaces the second timer; `accessCodeAddressFor` reused | None |
| Repeated coordination ownership | 4 | Pass | One `dialog.unpair`; `changeOf` is the one answer to "is a change running" | None |
| No unjustified duplication | 4 | Pass | One column set for both lists | None |
| Empty indirection | 4 | Pass | None found | None |
| Authoritative Boundary Rule | 4 | Pass | As above | None |
| Dependency graph | 5 | Pass | `check:module-cycles` at HEAD: `new reciprocal folder pairs: 0`. The one new store edge, `nodeChangeDialogStore` -> `remoteCollaborationStore`, is in the Dependency Rules; no store imports a component | None |
| Visible dependencies | 5 | Pass | `here.markPeerOwn` and `there().markPeerOwn` are wired as the other steps are | None |
| Interface clarity | 6 | Pass | `addNode` lost `collaborate` and `confirm`; `unpair(key)` has one subject | None |
| Separation of concerns | 7 | Pass | Size audit below | None |
| File placement | 7 | Pass | Parts in `components/settings/nodes`, state in `composables`, `stores` | None |
| Flat vs over-split | 7 | Pass | Each part is one part of the row; 13 to 112 lines | None |
| Naming | 8 | Pass | "Controlled node" is now in the glossary; names follow it | None |
| Patch-on-patch complexity | 9 | Pass | The row was rebuilt, not patched | None |
| Test scenarios and assertions | 11 | Pass | One case per row A1 to A8, B1 to B3; both orders of UC-001, 002; QR-001 through a signed peer request | None |
| Fixtures and structure | 11 | Pass | Shared row, record and view builders | None |
| No stale tests | 11 | Pass | The offer toggle's spec and the old paths' cases are gone | None |
| Tests changed outside the picked groups | 11 | Pass | None | None |
| Folder and name of each added test | 11 | Pass | `NodeTakeControl.spec.ts` and the integration test sit in `remote-collaboration` | None |
| Catalog entries and check | 11 | Pass | `check:test-catalog`: OK, 3768 files in 67 groups (run on HEAD) | None |
| API/E2E readiness | 11 | Pass | The handoff names what was not run | None |

Round 2 relies on IMP-75 (236/236), IMP-76 (8/8) and IMP-77 (at baseline), which ran after the fix; only a comment came after them. I ran the secret scan again on HEAD (pass).

Checks I ran in round 1 on `d7fead706b`: `check:module-cycles`, `check:test-catalog`, `scripts/check_secrets.sh origin/personal..HEAD` (pass), a merge with `origin/personal` `5e77d09f71` (nothing to merge), a search for unused names in the changed web files (none), a comparison of the two languages' keys and placeholders (equal), and a search for real addresses and accounts (only made-up ones). The other results are the handoff's.

## Source File Size And Structure Audit

Non-empty lines at `5e77d09f71` and at HEAD.

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| W `components/settings/nodes/NodeRow.vue` | 439 | 302 | Pass | Over; the designed split | Pass | Pass | - | None |
| W `NodeRowPairing.vue`, `NodeRowName.vue`, `NodeCodeForm.vue`, `NodeTakeControl.vue`, `NodeUnpairQuestion.vue`, `NodeRowNote.vue` (new) | 0 | 112, 105, 82, 79, 26, 13 | Pass | Pass | Pass | Pass | - | None |
| W `NodeList.vue` | 95 | 143 | Pass | Pass | Pass | Pass | - | None |
| W `NodeAccessNotice.vue`, `NodeAutoUpdate.vue`, `NodeServerUpdate.vue` | 113, 80, 151 | 93, 76, 148 | Pass | Pass | Pass | Pass | - | None |
| W `NodeChangeDialog.vue`, `AddNodePanel.vue`, `NodeConnectionDetails.vue`, `PrivateNetworkCard.vue` | 162, 182, 175, 457 | 172, 187, 176, 457 | Pass | Pass | Pass | Pass | - | None |
| W `stores/nodeListStore.ts` | 273 | 307 | Pass | Pass | Pass | Pass | - | None |
| W `stores/nodeChangeDialogStore.ts` | 110 | 145 | Pass | Pass | Pass | Pass | - | None |
| W `stores/privateNetworkNodesStore.ts`, `nodeRowStatus.ts`, `remoteCollaborationStore.ts`, `nodeAutoUpdateStore.ts` | 367, 161, 89, 46 | 369, 174, 93, 54 | Pass | Pass | Pass | Pass | - | None |
| W `composables/useNodeRowState.ts` (new), `useAddWithAccessCode.ts` | 0, 74 | 72, 82 | Pass | Pass | Pass | Pass | - | None |
| W `services/nodeCollaboration/nodeCollaborationConnector.ts`, `nodeCollaborationApi.ts`, `windowNodeCollaborationConnector.ts` | 248, 81, 36 | 267, 84, 37 | Pass | Pass | Pass | Pass | - | None |
| S `remote-collaboration/settings/peer-directory.ts`, `api/graphql/types/remote-collaboration-settings.ts` | 225, 219 | 240, 224 | Pass | Pass | Pass | Pass | - | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | None |
| No legacy old-behavior retention in changed scope | Pass | None |
| Dead code removed in the touched files and modules | Pass | The design's Removal list is done: `RemoteCollaborationOfferToggle`, `unpairDirect`, `agentsOff`, the `connect` and `disconnect` dialogs, `addNode`'s `collaborate`/`confirm` and their texts have no hit left. `dialog.offTitle` is used by `NodeUnpairQuestion` |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the page, the glossary and the pairing record's meaning changed; the documents are updated in the change.
- Files or areas likely affected: done in the change. "When nodes are asked" now matches every caller of `ask`, `askAll` and `askAgain`.

## Additional Material Premise Validation

- Upstream design-review material-premise decisions: unchanged; none reclassified.
- New premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | - |
| 2 | `Data Contract And Data-Model Tightness` | 10 | - |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | - |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | - |
| 5 | `Dependency Graph And Direction` | 10 | - |
| 6 | `API / Interface / Query / Command Clarity` | 10 | - |
| 7 | `Separation Of Concerns And File Placement` | 10 | - |
| 8 | `Naming Quality And Local Readability` | 10 | - |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | - |
| 10 | `Cleanup Completeness` | 10 | - |
| 11 | `Tests And API/E2E Readiness` | 10 | - |

Overall: 10 / 10. Pass bar: `9.2` in every category. Categories 4 and 10 were scored again in round 2; the others are carried from CRR-001.

## Findings

None open. CR-001, CR-002 and CR-003 are resolved; how each was verified is in `code-review-revision-record.md`, CRR-002.

## Follow-ups

- Follow-ups this review added: None. FU-001, FU-003 and FU-004 are rightly outside this ticket; FU-002 is done by it.

## Classification

- `N/A` (Pass)

## Recommended Recipient

- `/api_e2e_engineer`; then a short note to `/implementation_engineer`.

## Residual Risks

- No packaged app, second machine or real computer made With AutoByteus was run (AC-001, 002, 010, 014 on the real thing): API/E2E.
- `nodes-docker-address-probe.mjs` is updated and was not run, because Docker was not running.
- `test:conversation-order` fails the same 8 cases on the base (IMP-73, FU-004).
- Before any push: the author address of this branch's commits, mine included, carries this computer's local host name, as recent commits on `origin/personal` do. QR-002 keeps computer names out of the repository; the user's decision on it is pending (FU-001 of the autobyteus-944 beta release). For delivery.

## Latest Authoritative Result

- Review Decision: **Pass**
- Review Entry Point: `Implementation Review`, round 2, `CRR-002`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 / 10; no category below 10
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: every use case behaves as approved in the code, and the list store is the one that ends a moved row's line.
