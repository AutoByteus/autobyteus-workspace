# Design Review Report: AutoByteus VPN (autobyteus-945)

**Result: Fail (Design Impact), 9.8 / 10.** The sentence for the Mac's firewall and the server's name hold. `lastAnswered` heals a wrong name, but not a wrong name together with a new port: the old address is then tried at the old port only, and the computer stays cut off (AR-019, Medium, measured). One more try closes it.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (approved)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `data-contract.md`, `product-design-review.md`, `follow-ups.md`, `evidence/01` to `05`, `probes/hub-probe/contract.go`, the Product Team's `ui-ux-spec.md` (`autobyteus-web-design/tickets/done/autobyteus-vpn-945/`)
- Relevant Solution Revision IDs: `SR-014`, `SR-013`, `SR-012`, `SR-011`, `SR-010`, `SR-009`, `SR-007`, `SR-006`, `SR-005`, `SR-004`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-007`
- Current Review Round: `7`
- Trigger: `SR-014`, the answers to CRR-006 (failure origin of API/E2E round 1)
- Prior Review Round Reviewed: `6` (`ARCH-REV-006`)
- Latest Authoritative Round: `7`
- Current-State Evidence Basis: documents at `4030050484`. Read in this round: the program at `69d9606` (`member/{join,member}.go`, `server/{address,view,watch}.go`, `state/state.go`); the page's address form and port note (`ui/page.js`); the launcher's `vpn.sh` and `container-config.sh`; `computer-name.ts` and its readers; `evidence/API-24`, `API-32`, `code-review-report.md` (CRR-006). Run in this round: a probe of `lastAnswered` in a throwaway copy of the program, on 127.0.0.1 only (`evidence/ARCH-REV-007-probes.txt`). Not run: Docker (off on this Mac), a Mac with its firewall on, a real router. The unchanged parts keep the basis of the earlier rounds.

Paths below are under `autobyteus-server-ts/src/` unless another package is named.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: new network program, new routes without a credential, extension contract version 6, five parts in three repositories
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The design needs no approval by the user before this review.

## The Points The Handoff Asked About

| Point | Answer |
| --- | --- |
| `lastAnswered`: a wrong name, then corrected | Holds, measured: the computer comes back over the old address and takes the correction |
| A new name that works, or whose record comes later | Holds. The computer stays on the old address while that answers; after the next loss it tries the new name first |
| A new port with a right address | Holds, 0.5 s as before |
| A wrong name and a new port, in one Save or one after the other | **Does not hold: AR-019** |
| A restart in between | Holds for the server, measured. For the computer by the file: `lastAnswered` is saved |
| The return after a server restart (REQ-007, 30 s) | Holds. A lost session is taken up at the same address first. With three addresses one round takes about 9 to 12 s |
| Does it loop? | No. Over the old address the server tells the same new address again, which is no change for the computer |
| `--hostname`: does something in the container mind a stable name? | Nothing found. The only reader is `readComputerName`: the node's name for phones, members, the Nodes page and shared keys, which all want this name. Chromium's profile lock holds the host name, and the browser image clears it at each start. The option is added only with `VPN_PORT`, so no other container changes. Not run: Docker is off here |
| The firewall sentence | Holds. It stands exactly while the port is unproven, on the Mac itself only (a container there is Linux), and names what the dialog says |

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes
- Relevant existing behavior and evidence confirmed: yes, opened at the cited lines
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity, if any: none in the requirements
- Use cases missing from the design: none
- Statements about existing code the design relies on: true where opened (`provider-switch.ts` 60 s wait; relay constants; `privateNetworkNodesStore.ts:59,124,144`; `ProviderSwitchDialog.vue:107,122`; launcher publishes TCP only; both apps' `NodeConnectionFlow` opens a pairing link; `paired-device-store.ts` keeps unknown fields). The switch\'s reset of visibility is now stated too.

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass | Confirmed: narrowed by DEC-012 (Mac or Linux at home); the user is told and can reverse it | None |
| UC-003 | New | Pass | Pass | Pass | Confirmed | None |
| UC-004 | New | Pass | Pass | Pass | Confirmed | None |
| UC-005 | New | Pass | Pass | Pass | Confirmed | None |
| UC-006 | New | Pass | Pass | Pass | Confirmed | None |
| UC-007 | New | Pass | Pass | Pass | Confirmed | None |
| UC-008 | New | Pass | Pass | Pass | Confirmed | None |
| UC-011 | New | Pass | Pass | Fail: a wrong name together with a new port | Confirmed | AR-019 |
| UC-009 | New | Pass | Pass | Pass | Confirmed | None |
| UC-010 | Passing through | Pass | Pass | Pass | Confirmed | None |


## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `data-contract.md` | Pass | Pass | Pass | Pass | Pass | None |
| `ui-ux-spec.md` | Pass | Pass | Pass | Pass | Pass | None |
| `product-design-review.md`, `evidence/`, `probes/` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | `design-spec.md` | None |
| Root-cause classification is explicit and evidence-backed | Pass | Tailscale's ranges are constants in two languages, seen in the code | None |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | two places, now | None |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | removal plan | None |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C1 `network.json`, C2, C3 | Pass | Pass | Pass | Pass | Pass | Pass |
| C4 link messages | Pass | Pass | Pass | Pass | Pass | Pass |
| C5 extension contract | Pass | Pass | Pass | Pass | Pass | Pass |
| C6 routes, `privateNetworkDevice` | Pass | Pass | Pass | Pass | Pass | Pass |
| C7 control socket | Pass | Pass | Pass | Pass | Pass | Pass |
| C8 page, server part, program | Pass | Pass | Pass | Pass | Pass | Pass. `canStart` has one source (`host()`), one owner (the program) and one reader (the page). Compared with every card line, problem and text of the screens: each has its source |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `paired-devices.json` | Directly Usable | Pass | Pass | N/A | Pass | the store spreads unknown fields |
| Visibility setting | Not Affected | Pass | Pass | N/A | Pass | the new key is a new fact |
| `network.json` | Not Affected | Pass | Pass | N/A | Pass | new file |
| Launcher state | Not Affected | Pass | Pass | N/A | Pass | same pattern as `workspace_volume` |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-1, DS-2, DS-5 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-3, DS-4 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-6, DS-7, DS-8 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-9 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Program control lines | Pass | Pass | Pass | Pass | C8 |
| `PrivateNetworkRole` | Pass | Pass | Pass | Pass | the exception for `HeadlessVpnStart` is recorded and its reason holds: it does what the page does |
| `PrivateNetworkPhones` | Pass | Pass | Pass | Pass | |
| `Tunnel` | Pass | Pass | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Hand-over, relay, control, caller socket | Pass | Pass | N/A | Pass | |
| Run and restart the program | Pass | Pass | Pass | Pass | own copy: a package is one self-contained file by contract |
| Pairing a phone | Pass | Pass | N/A | Pass | no second way to issue a credential |
| Start without a window | Pass | Pass | Pass | Pass | |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Address range | relay, web store, program | One owner | Pass | |
| Phone's name | program device; paired-device record | Separate | Pass | renaming one later need not touch the other |
| "Phone was added" | node only | One owner | Pass | |
| Is this network set up | the program | One owner | Pass | |
| Provider id | package; `HeadlessVpnStart` | Separate | Pass | |
| When and on which network the public address is looked up | the server part's report; `AddressKeeper` decides what counts | One owner each; the second clock is gone | Pass | |
| Can this computer be the server | `NodeNetworkService` knows the fact; the program decides; the page says it | One owner each | Pass | |
| Which way a phone's code is made for | `phoneAccessStore.selectedWay`, set by `load()`, by a tab, and by the panel where it has no tabs | One owner | Pass | |
| Visible by default | `NodeVisibility`; the switch and the routed removal call `resetShared()` | One owner | Pass | |
| A paired phone's VPN device | the pairing exchange | One owner | Pass | |
| Way to connect `vpn` | `GLOSSARY.md` | one meaning, reworded | Pass | |

## Dependency Graph Verdict

Module graph: carried from ARCH-REV-001 (`scripts/module-cycles/check.mjs`, diagnostic `--base`, type-only imports included, 945 at `23c8cce933` merged with 834 at `f4e92880db`): SR-006, SR-009, SR-012, SR-013 and SR-014 add no import (`host()` gains a field; `PhonesPanel.vue` already imports both parts). The built branch passed the project's own check in the code review: "new reciprocal folder pairs: 0" (CRR-004). The graph with the socket's own declared method was tried there: exit 0, no new reciprocal folder pair, no note.

New in SR-005: `compositions/node-access-composition.ts` → `private-network/headless-vpn-start.ts`. `compositions` imports `private-network` today, and nothing in `private-network` imports `compositions` (searched at both commits). So no new pair. The new calls from the exchange route use the edge that was in the stubs. The check was not run again.

The planned graph is explicit: `Pass`.

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No | above | AR-007 resolved | Pass |
| An edge pointing back against a spine whose need none of Principle 11's cases resolves | No | | | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No | `node-access/*` → `private-network/*` is now forbidden | | Pass |
| A boundary bypass | No | | | Pass |
| A hidden dependency | No | `currentPrivateNetworkContext` as today | | Pass |
| An unused or a missing edge | No | | | Pass |

Existing pairs are kept, not extended; the project's check already tracks them, so no follow-up is added.

Claims about imports: `Pass`. `remote-access` does not import `private-network` in the merged code.

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| Program actions | Pass | Pass | Pass | Low | Pass |
| `addPhone`, `phones`, `namePhone` | Pass | Pass | Pass | Low | Pass |
| `PrivateNetworkPhones` | Pass | Pass | Pass | Low | Pass |
| `added-phone` routes | Pass | Pass | Pass | Low | Pass |
| `vpn-start` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. No added owner only forwards.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Program, package, node, web, phones, launcher | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Join code and WireGuard text | Pass | Pass | Pass | Pass | `codes` |
| Link messages | Pass | Pass | Pass | Pass | `link` |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Device record | Pass | Pass | Pass | Pass | Pass | "Old address" is derived from `knows`, not stored |
| Extension item and status | Pass | Pass | Pass | Pass | Pass | |

Derived consumers of a changed structure: `Pass`. Domain words keep one meaning: `Pass`.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All planned files | Pass | Pass | Pass | Pass | the guide and `remote_access.md` are listed for Windows |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `internal/vpn/*`, `private-network/*`, the apps' `AddedNodeFinder` | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tailscale constants in `internal/relay`; one-argument `isPrivateNetworkAddress` | Pass | Pass | Pass | Pass | |
| Dead code in touched files | Pass | N/A | N/A | Pass | searched exports and class members of 23 touched node and web files and the two Go files: only two reset helpers for tests are unused in product code |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Whole change | No | Pass | Pass | optional contract fields are how the extension contract grows |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Six steps, node after 834 | Pass | Pass | Pass | Pass. Step 1 now builds against C8 |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Saved state, role status | Yes | Pass | N/A | Pass | |
| The page's answer | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Fail` for one path (AR-019). Walked in this round, with a probe behind a home router:

| Path | Result |
| --- | --- |
| UC-011: wrong name; corrected; server restart in between | Pass |
| UC-011: wrong name and new port in one Save, then corrected | Fail: AR-019 |
| UC-011: wrong name, computer back over the old address, then a new port | Fail: AR-019 |
| UC-011: new port that is not open yet, then back to the old one while the computer is away | Pass: `lastAnswered` has the old port |
| UC-002, UC-004 on a Mac with its firewall on: Start, first join, "A device doesn't connect?" | Pass by the texts; the event itself is measured in API-24 |
| UC-001, UC-005 after `vpn`: a new node, an existing node, a new port, an update | Pass: each makes the container anew with the name |

The Windows paths, walked in rounds 5 and 6 against the built code:

| Path | Result |
| --- | --- |
| Windows app, both network modes, VPN not set up: page, Start asked for anyway, after Leave, before the first report | Pass |
| Join from Windows: right code, silent server, new code | Pass: outgoing connections only, the same page |
| Phone Setup on a joined Windows computer, `mirrored` | Pass: the tabs are as elsewhere, the VPN is ready without a probe and opens first |
| The same in `nat`, VPN connected before the panel opens | Pass: the VPN is the only ready way, so `load()` selects it |
| The same in `nat`, VPN's program comes up after the panel opened | Pass: the panel has selected `vpn`; `recover()` makes it ready, `showCode()` finds its address |
| The same after the card's reload | Pass: `load()` selects anew, the panel selects `vpn` again. When that load fails, the selection from before stays |
| The window of a Docker node on that computer, `nat`, joined | Pass: the same block above the card, by the same rule |
| `nat`, extension on but not joined, or not installed | Pass: "not on the VPN yet" with a link above the card; the card alone |
| A Docker node on the Windows computer | Accepted limit, written in D-13, DEC-012 and the guide: it can't see where it runs, and still offers Start |

The other walks are carried from ARCH-REV-004.

## Material Premise Validation (Only When Needed)

### `MP-004` — a server with an entered address moves to another network

- Related approved requirement or established contract: UC-008; UI spec, "This computer is on another network" (VIS-024)
- Relevant use case(s): UC-008, UC-003
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the owner enters a domain name that his router keeps up to date, and later takes the laptop along
- Support evidence: the page offers exactly this ("Not needed if your router does it."); `investigation-notes.md` records a home router that updates a name
- Forward path: `setAddress` → `addressSource: entered`, no `domainUpdate` → another network → `localHost` with another id → condition `anotherNetwork`
- Lifecycle preconditions and material consequence: the public address is not asked for, so the condition cannot be decided
- Reachability: `Reachable`
- Review consequence: AR-010, resolved in SR-006

### `MP-005` — the UDP port is already used on the cloud server

- Related approved requirement or established contract: UC-001, errors: "Port in use: retry or choose another port"
- Relevant use case(s): UC-001
- Initiating basis kind: `Operational`
- Independent product-supported initiating trigger: the owner runs the cloud command on a server that already runs WireGuard, whose usual port is 51820
- Support evidence: the approved use case names the error
- Forward path: launcher `vpn` → `start_node` → `docker run -p 51820:51820/udp` → bind failure
- Lifecycle preconditions and material consequence: Docker refuses before the node runs. The program inside the container has the port to itself, so it can never answer `PORT_IN_USE` for this
- Reachability: `Reachable`
- Review consequence: AR-011, resolved in SR-006

### `MP-006` — a switch back to this VPN goes back again

- Related approved requirement or established contract: UC-009; D-5
- Relevant use case(s): UC-009
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the owner of a joined laptop used Tailscale for a while and switches back while the server computer is off
- Support evidence: the design's own walk names it ("server silent")
- Forward path: `ProviderSwitch.run` → 60 s without `joined` → old provider on → `lastSwitch.reason` → `ownVpnStore.switchTo` → `ProviderSwitchDialog.vue:155`
- Lifecycle preconditions and material consequence: the dialog shows the reason text
- Reachability: `Reachable`
- Review consequence: AR-012, resolved in SR-006

### `MP-007` — a server laptop wakes on another network

- Related approved requirement or established contract: UC-008; C8 `anotherNetwork`
- Relevant use case(s): UC-008, UC-003
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the owner takes the laptop along and opens it
- Support evidence: MP-004; the code review's R3 and R3b reproduced the wrong result
- Forward path: wake → report → `localHost` → lookup → `address.Seen`
- Lifecycle preconditions and material consequence: the report may be older than the network the lookup went out on
- Reachability: `Reachable`
- Review consequence: the new rule is justified and proportionate; it replaces a clock and adds no field to the saved state

### `MP-008` — the VPN comes up after Phone Setup was opened, on Windows in `nat`

- Related approved requirement or established contract: REQ-017, AC-014; UC-005; the code review's CR-945-05 (High, resolved), which made this recovery approved behavior
- Relevant use case(s): UC-005
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the owner of a joined Windows computer opens Phone Setup while the VPN's program is still starting or being restarted, or presses "Restart WSL and AutoByteus" on the card in the same panel, which stops the node and then reloads the panel
- Support evidence: `VpnPhoneSetup.vue` `recover()` was built for exactly this state; `WslNetworkSetupCard.vue` `restart()` emits `reload`; `PhonesPanel.vue` answers with `store.load()`
- Forward path: `load()` with the VPN not ready: no way is ready, so `selectedWay` = `tailscale` → `recover()` → `checkAgain('vpn')`: the VPN is ready, `selectedWay` stays → the button "Show QR code" appears → `showAppCode()` → `showCode()` takes the address of `tailscale` → none → returns
- Lifecycle preconditions and material consequence: the press does nothing and says nothing. With tabs the block is on screen only when `vpn` is selected, so this can't happen there
- Reachability: `Reachable`
- Review consequence: AR-017, resolved in SR-013

### `MP-009` — a wrong name and a new port

- Related approved requirement or established contract: REQ-015 ("a wrong name does not cut it off"), REQ-014, AC-016; DEC-014
- Relevant use case(s): UC-011
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the owner opens Address → Change, which has the address field, the port field and one Save, and gives his new domain name and another port; the name has a typing mistake or its record is not there yet
- Support evidence: `ui/page.js` `addressForm` (address, port, `saveAddress`); REQ-014's own reason, a router that already uses the port; API-32 for the name
- Forward path: `setAddress` → `tell` {name, new port} over the old address → the computer saves both and confirms → the server moves to the new port → the computer tries name:new, local:new, old address:old port. The server is at old address:new port
- Lifecycle preconditions and material consequence: the computer is outside the server's local network. It stays cut off, also after the owner corrects the name, until it gets a new code or comes back into that network. One typing mistake is enough; nothing else has to coincide
- Reachability: `Reachable`; measured
- Review consequence: AR-019

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

AR-001 to AR-018 are resolved; see the revision record. One is open.

### AR-019 — The old address is tried at the old port only
- Type: `Design Impact`, `Within Approved Scope`
- Severity and category: `Medium`, 11 Design Walk
- Protects: REQ-015 and AC-016; REQ-014; UC-011
- Problem: `lastAnswered` keeps address and port as one pair. When the owner saves a new name and a new port, the server is reached at the old address and the **new** port. That combination is never tried. If the computer can't resolve the name, it is cut off for good, which is what the rule was made to prevent.
- Evidence: `data-contract.md` C1 ("The computer tries `address`, then `localAddress`, then `lastAnswered`"); `design-spec.md` D-15 and the Design Walk, which walks the wrong name and the new port only apart; `ui/page.js` `addressForm`; `evidence/ARCH-REV-007-probes.txt`: no answer within 60 s in three cases, back after 4.1 s with the added try; MP-009
- Ownership cause: none; the member owns the list of addresses to try. A rule is missing in it.
- Required update:
  1. C1, the order to try: `address`, `localAddress` and the last answered address at the present `port`; then `lastAnswered` with its own port, when that differs. The last one stays useful when a new port is taken back.
  2. C1, when it is written: at every answer over a public address, before the new address that this answer may bring is taken. An answer over the local address leaves it as it is.
  3. Design Walk and AC-016's test: a wrong name and a new port in one Save, corrected afterwards. **The test must drop packets from an address and port the computer has not sent to**, as a home router does. Without that, the server's own packets from the new port repair the connection and the test passes on loopback although the rule is missing. The probe file has such a socket (`natBind`).
- Proportionate because: one more address in a list, no new field
- Recommended recipient: `/solution_designer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | None |
| 2 | `Data Contract And Persisted Data` | 10 | None |
| 3 | `Data-Flow Spines` | 10 | None |
| 4 | `Boundary Encapsulation` | 10 (carried from ARCH-REV-003) | None |
| 5 | `Ownership Overlap And Reuse` | 10 | None |
| 6 | `Dependency Graph` | 10 | None |
| 7 | `Interface Boundaries` | 10 | None |
| 8 | `Shared Structures` | 10 (carried from ARCH-REV-001) | None |
| 9 | `Owner-To-File Mapping` | 10 | None |
| 10 | `Removal And Legacy` | 10 (carried from ARCH-REV-001) | None |
| 11 | `Design Walk` | 8 | AR-019 |

Overall: 9.8 / 10. Pass bar: 9.5 in every category.

## Classification

`Design Impact`, within the approved scope. No decision by the user is needed.

## Recommended Recipient

`/solution_designer`

## Residual Risks

Not findings; for implementation and validation to keep in mind.

- **What can already be built:** D-14 (the Mac's sentences) and D-16 (the server's name) have no open finding.
- **macOS may ask again after an update of the program.** The binary is unsigned and is replaced. By then the port is proven, so the note and its help are gone, and every device is cut off without a word on the page. Not known whether it happens; worth one try on the test Mac before the release: replace the program by another build and connect again. If it asks, the design needs a place for the sentence.
- **The server's name:** a suggestion. Some small Linux servers have no `hostname` command, and some are simply called `localhost`. The option left out gives the container ID again; `localhost` says nothing to the owner. In both cases the launcher's own node name would be stable and readable.
- **A laptop that has only ever connected inside the server's network** has no `lastAnswered` (some routers don't let it use the public address from inside). A wrong name then cuts it off when it leaves, until it is back home. It never had a public address that worked, so REQ-015 is not broken.
- **No real Windows computer** has run any of this. Joining, the desktop's way to the VPN through WSL and a phone's way in are read from the code only. The evidence decision in SR-012 accepts that until the beta.
- **A server that is silent while Phone Setup is open:** the block does not ask again by itself then, on every system, because the list of phones still answers. Older than this change and seen while walking it; the owner opens the panel again.
- **Phone apps and the VPN's address on an iPhone:** still open, with its way out designed (SR-008).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.8 / 10; category 11: 8 (AR-019)
- Notes: next is the Solution Designer: the order of addresses to try, and its test.
