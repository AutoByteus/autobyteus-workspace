# Design Review Report: AutoByteus VPN (autobyteus-945)

**Result: Fail (Design Impact), 9.8 / 10.** The decision for Windows is right and complete for Start: every way to start asks the program, and the program refuses. One gap is left in Phone Setup: in WSL's usual network mode the design takes the tabs away, but does not say who then selects the VPN. "Show QR code" can then do nothing (AR-017, Medium). One rule closes it. AR-018 (Low) is wording.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (approved)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `data-contract.md`, `product-design-review.md`, `follow-ups.md`, `evidence/01` to `05`, `probes/hub-probe/contract.go`, the Product Team's `ui-ux-spec.md` (`autobyteus-web-design/tickets/done/autobyteus-vpn-945/`)
- Relevant Solution Revision IDs: `SR-012`, `SR-011`, `SR-010`, `SR-009`, `SR-007`, `SR-006`, `SR-005`, `SR-004`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: `5`
- Trigger: `SR-012`, the answer to API/E2E's question about Windows
- Prior Review Round Reviewed: `4` (`ARCH-REV-004`)
- Latest Authoritative Round: `5`
- Current-State Evidence Basis: worktree at `79824ba852`, where the node, the package, the web app and the program are built. Read in this round: `node-network-service.ts`, `private-network-composition.ts`, `headless-vpn-start.ts`, `private-network-phones.ts`, `docker/wsl/layer/autobyteus-wsl-start`; the web app's `PhonesPanel.vue`, `VpnPhoneSetup.vue`, `WslNetworkSetupCard.vue`, `phoneAccessStore.ts`, `phoneConnectionWays.ts`, `ownNetworkAddress.ts`, `privateNetworkNodesStore.ts`; the program's `vpnprogram/{actions,roles}.go`; the package's `server/index.mjs` and `ui/page.js`. The unchanged parts keep the basis of rounds 1 to 4. No product test, probe, VM or Windows computer was run by this review.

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
| Does any other way to start or show the VPN miss `canStart`? | No. The page's Start and the cloud command's `vpn-start` both end in the program's `start`. The server part reports `host()` right before it, so a page drawn before the first report is refused too. `vpn-start` runs only in the launcher's container, where `inWindowsApp` is never true; a code it does not know is told as a plain failure. After Leave the page is `new` again and follows the same rule |
| Is the source of the fact right? | Yes. The start script sets `AUTOBYTEUS_WSL_NETWORKING` in both modes (`autobyteus-wsl-start:221`); `NodeNetworkService` is its only reader and gives `null` in a container. In `nat` the script also binds the node to 127.0.0.1, so nothing reaches it from outside |
| Does a phone on the VPN reach a joined Windows computer? | Yes, by the code. The program hands the connection to the node through the caller's socket, not through Windows' network. The node's VPN address is read from its role, not from the network report that `nat` empties, and it is ready without a probe |
| Does anything else take the WSL card's place for granted? | Yes, one thing: the card replaces the tabs, and the tabs are what selects the way that a code is made for. AR-017 |
| The Nodes page in `nat` | Fine. The WSL lines there are about the local network only; a VPN address never asks for it (`needsLocalAllow`) |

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
| UC-005 | New | Pass | Pass | Fail: on a joined Windows computer in `nat` | Confirmed | AR-017 |
| UC-006 | New | Pass | Pass | Pass | Confirmed | None |
| UC-007 | New | Pass | Pass | Pass | Confirmed | None |
| UC-008 | New | Pass | Pass | Pass | Confirmed | None |
| UC-011 | New | Pass | Pass | Pass | Confirmed | None |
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
| Which way a phone's code is made for | `phoneAccessStore.selectedWay`, set by `load()` and by a tab | One owner | Fail | without tabs nobody sets it to `vpn` (AR-017) |
| Visible by default | `NodeVisibility`; the switch and the routed removal call `resetShared()` | One owner | Pass | |
| A paired phone's VPN device | the pairing exchange | One owner | Pass | |
| Way to connect `vpn` | `GLOSSARY.md` | one meaning, reworded | Pass | |

## Dependency Graph Verdict

Module graph: carried from ARCH-REV-001 (`scripts/module-cycles/check.mjs`, diagnostic `--base`, type-only imports included, 945 at `23c8cce933` merged with 834 at `f4e92880db`): SR-006, SR-009 and SR-012 add no import (`host()` gains a field; `PhonesPanel.vue` already imports both parts). The built branch passed the project's own check in the code review: "new reciprocal folder pairs: 0" (CRR-004). The graph with the socket's own declared method was tried there: exit 0, no new reciprocal folder pair, no note.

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
| All planned files | Pass | Pass | Pass | Pass (AR-018, Low) | two documents are missing in the mapping |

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

`Fail` for one path (AR-017). Walked in this round, against the built code:

| Path | Result |
| --- | --- |
| Windows app, both network modes, VPN not set up: page, Start asked for anyway, after Leave, before the first report | Pass |
| Join from Windows: right code, silent server, new code | Pass: outgoing connections only, the same page |
| Phone Setup on a joined Windows computer, `mirrored` | Pass: the tabs are as elsewhere, the VPN is ready without a probe and opens first |
| The same in `nat`, VPN connected before the panel opens | Pass: the VPN is the only ready way, so `load()` selects it |
| The same in `nat`, VPN's program comes up after the panel opened, or while the WSL card reloads the panel | Fail: AR-017 |
| `nat`, extension on but not joined, or not installed | Pass: "not on the VPN yet" with a link above the card; the card alone |
| A Docker node on the Windows computer | Accepted limit: it can't see where it runs. AR-018 asks to write it where it is found |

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
- Review consequence: AR-017

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

AR-001 to AR-016 are resolved; see the revision record. Two are open.

### AR-017 — Without tabs nobody selects the VPN, so "Show QR code" can do nothing
- Type: `Design Impact`, `Within Approved Scope`
- Severity and category: `Medium`, 11 Design Walk
- Protects: REQ-017 and AC-014 ("Phone Setup offers the code for a phone that is on the VPN"); UC-005
- Problem: `VpnPhoneSetup` makes its code for the way that is selected in the store. Elsewhere a tab selects it, and the block is on screen only then. In `nat` the design puts the block above the WSL card, without tabs, and does not say who selects the VPN. If the VPN was not ready when the panel loaded, `tailscale` stays selected. Once the VPN is up, the button appears, but pressing it does nothing and shows no message.
- Evidence: `design-spec.md`, "Phone Setup on a Windows computer"; `autobyteus-web/stores/phoneAccessStore.ts`, `load()` (last line sets `selectedWay`), `checkAgain()` (leaves it), `showCode()` (`if (!address) return`); `PhonesPanel.vue`, `onMounted` (selects `vpn` once, only when ready or asked for); `VpnPhoneSetup.vue`, `recover()`, `showAppCode()`; MP-008
- Ownership cause: the choice of the way belongs to the panel. In this layout it has no tab that expresses the choice, so the panel must make it itself.
- Required update, in "Phone Setup on a Windows computer":
  1. While the block stands without tabs, the panel selects `vpn` after every load: when the panel opens and after the card's reload, whether or not the VPN is ready yet. `phoneAccessStore` and `VpnPhoneSetup` keep their rules.
  2. The block carries the VPN's name as its heading there. Today its name comes from the tab (`role="tabpanel"`, `aria-labelledby="phone-tab-vpn"`), which does not exist in this layout; without it the owner sees steps for an unnamed thing above the card.
  3. Two cases for the Design Walk and the tests, in `nat`: the VPN becomes ready after the panel opened, then "Show QR code"; the same after the card's reload.
- Proportionate because: one rule and one heading in a file this change touches anyway
- Recommended recipient: `/solution_designer`

### AR-018 — Wording and two documents
- Type: `Design Impact`, `Within Approved Scope`
- Severity and category: `Low`, 9 Owner-To-File Mapping
- Protects: REQ-017, REQ-012
- Problem and required update:
  1. The limit "a node in Docker on a Windows computer still shows Start" stands only in `investigation-notes.md`. Add it to DEC-012 or D-13. Say there too what holds for the launcher's PowerShell `vpn` on a Windows computer.
  2. The row "The owner's guide" in `design-spec.md` lists the guide's contents without Windows. Add it.
  3. `autobyteus-web/docs/remote_access.md:148` says that in `nat` the panel shows the WSL card "instead of codes". Add the file to the mapping.
  4. "above the WSL card, also in `nat`": the card exists only in `nat`. Say: in `nat` above the card; in `mirrored` the tabs, as elsewhere.
  5. C5 `host()`: "null in a container or when there is none" now follows `inWindowsApp` and reads as if it were about it. It is about `localNetwork`.
- Proportionate because: words only
- Recommended recipient: `/solution_designer`, together with AR-017

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | None |
| 2 | `Data Contract And Persisted Data` | 10 | None |
| 3 | `Data-Flow Spines` | 10 | None |
| 4 | `Boundary Encapsulation` | 10 (carried from ARCH-REV-003) | None |
| 5 | `Ownership Overlap And Reuse` | 10 (the gap found here is scored under 11) | None |
| 6 | `Dependency Graph` | 10 | None |
| 7 | `Interface Boundaries` | 10 | None |
| 8 | `Shared Structures` | 10 (carried from ARCH-REV-001) | None |
| 9 | `Owner-To-File Mapping` | 9.5 | AR-018 |
| 10 | `Removal And Legacy` | 10 (carried from ARCH-REV-001) | None |
| 11 | `Design Walk` | 8 | AR-017 |

Overall: 9.8 / 10. Pass bar: 9.5 in every category.

## Classification

`Design Impact`, within the approved scope. No decision by the user is needed.

## Recommended Recipient

`/solution_designer`

## Residual Risks

Not findings; for implementation and validation to keep in mind.

- **No real Windows computer** has run any of this. Joining, the desktop's way to the VPN through WSL and a phone's way in are read from the code only. The evidence decision in SR-012 accepts that until the beta.
- **What can already be built:** point 1 of SR-012 (`inWindowsApp`, `canStart`, `CANNOT_START`, the page's sentence) has no open finding.
- **A server that is silent while Phone Setup is open:** the block does not ask again by itself then, on every system, because the list of phones still answers. Older than this change and seen while walking it; the owner opens the panel again.
- **Phone apps and the VPN's address on an iPhone:** still open, with its way out designed (SR-008).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.8 / 10; category 9: 9.5 (AR-018); category 11: 8 (AR-017)
- Notes: next is the Solution Designer: one rule for Phone Setup in `nat`, and the wording of AR-018.
