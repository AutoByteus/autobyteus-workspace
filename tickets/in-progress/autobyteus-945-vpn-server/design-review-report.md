# Design Review Report: AutoByteus WireGuard VPN (autobyteus-945)

**Result: Fail (Design Impact), 9.7 / 10.** All nine findings of round 1 are resolved. Three Medium findings are open: three error cases that the new rules do not carry to the end (AR-010 to AR-012). Two Low ones are wording (AR-013, AR-014). Each needs a few sentences, not a new structure.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (approved)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `data-contract.md`, `product-design-review.md`, `follow-ups.md`, `evidence/01` to `05`, `probes/hub-probe/contract.go`, the Product Team's `ui-ux-spec.md` (`autobyteus-web-design/tickets/done/autobyteus-vpn-945/`)
- Relevant Solution Revision IDs: `SR-005`, `SR-004`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: `2`
- Trigger: `SR-005`, the answers to ARCH-REV-001
- Prior Review Round Reviewed: `1` (`ARCH-REV-001`)
- Latest Authoritative Round: `2`
- Current-State Evidence Basis: worktree at `a91a337f4d` (documents only since `23c8cce933`); autobyteus-834 at `b5fd55170b` (documents only since `f4e92880db`); `personal` at `13324d3376` (one version bump); `autobyteus-tailscale` at `c0ab487`; `autobyteus-extensions` at `16d283b`. No product test, probe or VM was run by this review.

Paths below are under `autobyteus-server-ts/src/` unless another package is named.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: new network program, new routes without a credential, extension contract version 6, five parts in three repositories
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The design needs no approval by the user before this review.

## The Points The Handoff Asked About

(Round 2: three points.)

| Point | Answer |
| --- | --- |
| A server without a public address, or with a wrong one, is `joined` | Right. The role's state says whether this node is on its own network, and the page's problem says what devices cannot do. The switch, the access code and Found all read it that way |
| Remove cuts only the access that came over this VPN | Sound. The node cannot know that a phone paired over Wi-Fi is the same phone, and the contract says where the rest is revoked |
| Removing the extension does not revoke phones; a computer keeps its key for the same server | Both sound. The first follows the approved dialog and equals Tailscale. The second keeps the row without a new rule on the server; after a removal there, the key is unknown and the computer is a new device |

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
| UC-001 | New | Pass | Pass | Fail: port taken on the server itself | Needs Correction | AR-011 |
| UC-002 | New | Pass | Pass | Pass | Confirmed | None |
| UC-003 | New | Pass | Pass | Pass | Confirmed | None |
| UC-004 | New | Pass | Pass | Pass | Confirmed | None |
| UC-005 | New | Pass | Pass | Pass | Confirmed | None |
| UC-006 | New | Pass | Pass | Pass | Confirmed | None |
| UC-007 | New | Pass | Pass | Pass | Confirmed | None |
| UC-008 | New | Pass | Pass | Fail: on another network with an entered address | Needs Correction | AR-010 |
| UC-011 | New | Pass | Pass | Pass | Confirmed | None |
| UC-009 | New | Pass | Pass | Fail: what the owner reads after a switch that went back | Needs Correction | AR-012 |
| UC-010 | Passing through | Pass | Pass | Pass | Confirmed | None |

The basis itself (approved behavior, current state) is confirmed for every row; the corrections are to the design.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `data-contract.md` | Pass | Pass | Pass, two short lists | Fail: `anotherNetwork` and D-9 | Pass | AR-010, AR-014 |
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
| C6 routes, `privateNetworkDevice` | Pass | Pass | Pass | Pass | Pass | Pass (AR-014, Low) |
| C7 control socket | Pass | Pass | Pass | Pass | Pass | Pass (AR-014, Low) |
| C8 page, server part, program | Pass | Pass | Pass | Pass | Pass | Pass. Compared with every card line, problem and text of the screens: each has its source |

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
| `PrivateNetworkRole` | Pass | Pass | Pass | Pass | the exception for `HeadlessVpnStart` is recorded and its reason holds; its list of actions is short (AR-013, Low) |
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
| Visible by default | `NodeVisibility`; the switch and the routed removal call `resetShared()` | One owner | Pass | |
| A paired phone's VPN device | the pairing exchange | One owner | Pass | |
| Way to connect `vpn` | `GLOSSARY.md` | one meaning, reworded | Pass | |

## Dependency Graph Verdict

Module graph: carried from ARCH-REV-001 (`scripts/module-cycles/check.mjs`, diagnostic `--base`, type-only imports included, 945 at `23c8cce933` merged with 834 at `f4e92880db`): no source changed since on either side. The graph with the socket's own declared method was tried there: exit 0, no new reciprocal folder pair, no note.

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
| All planned files | Pass | Pass | Pass | Pass | |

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

`Fail`. Walked again: every use case with its errors, against the screens' texts and the code. Three walks end without an answer: a laptop server whose address the owner entered (AR-010), the UDP port already used on the cloud server (AR-011), and the text after a switch that went back (AR-012).

Walked and holds: the usual code and the tap both link the phone; a phone on a member; a renewed code; a computer joining again; the switch from Tailscale and back; removing the extension while it is off; a server without a public address.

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
- Review consequence: AR-010

### `MP-005` — the UDP port is already used on the cloud server

- Related approved requirement or established contract: UC-001, errors: "Port in use: retry or choose another port"
- Relevant use case(s): UC-001
- Initiating basis kind: `Operational`
- Independent product-supported initiating trigger: the owner runs the cloud command on a server that already runs WireGuard, whose usual port is 51820
- Support evidence: the approved use case names the error
- Forward path: launcher `vpn` → `start_node` → `docker run -p 51820:51820/udp` → bind failure
- Lifecycle preconditions and material consequence: Docker refuses before the node runs. The program inside the container has the port to itself, so it can never answer `PORT_IN_USE` for this
- Reachability: `Reachable`
- Review consequence: AR-011

### `MP-006` — a switch back to this VPN goes back again

- Related approved requirement or established contract: UC-009; D-5
- Relevant use case(s): UC-009
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the owner of a joined laptop used Tailscale for a while and switches back while the server computer is off
- Support evidence: the design's own walk names it ("server silent")
- Forward path: `ProviderSwitch.run` → 60 s without `joined` → old provider on → `lastSwitch.reason` → `ownVpnStore.switchTo` → `ProviderSwitchDialog.vue:155`
- Lifecycle preconditions and material consequence: the dialog shows the reason text
- Reachability: `Reachable`
- Review consequence: AR-012

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

All are `Design Impact`, `Within Approved Scope`, change no approved behavior, and go to the Solution Designer. AR-001 to AR-009 are resolved; see the revision record.

### AR-010 — "On another network" cannot be decided for an entered address
- Severity and category: `Medium`, 11 Design Walk
- Protects: UC-008; UI spec, VIS-024
- Problem: `anotherNetwork` compares the public address with `home.publicAddress`. D-9 asks for the public address only while it is `found` or a name is kept up to date. With an address the owner entered, such as a name his router updates, nobody asks. Then the laptop server in the office shows "The VPN runs on this computer." in green, while no device can reach it.
- Evidence: `design-spec.md`, D-9; `data-contract.md`, C1 `home` and C8 "Conditions". Premise: `MP-004`
- Required update: make D-9 and the condition agree. For example, also ask at each saved address (it is needed there for `home` and for "equal to the found one") and while the local network's id differs from `home.networkId`. Say what an unknown public address means for the condition.
- Proportionate because: one more moment for a lookup that exists

### AR-011 — The port is taken on the cloud server itself
- Severity and category: `Medium`, 11 Design Walk
- Protects: UC-001 ("Port in use: retry or choose another port"), AC-012
- Problem: C7 answers `PORT_IN_USE` from the program. In the cloud command the program runs in a container, where the port is always free; it is Docker that fails to publish it. Today's `start_node` reads that as a problem with the node's own port: it has already removed the old container, tries five times with fresh node ports, and ends with "docker run failed". So the owner does not learn to choose another port, and a node that ran before is gone until the next successful command.
- Evidence: `scripts/public/docker/autobyteus-docker.d/bash/docker-runtime.sh`: `is_bind_failure`, the loop in `start_node`; `port_is_available` checks TCP only. Read, not run. Premise: `MP-005`
- Note: SR-004 had this gap too; round 1 missed it.
- Required update: name the launcher as the owner of this check, with its order: find out that the UDP port is free before the running container is touched; if it is not, change nothing and say to retry or use `--port`. A bind failure of the VPN port must not pick a new node port.
- Proportionate because: one check and one sentence in the script that publishes the port

### AR-012 — After a switch that went back, the owner is told to sign in
- Severity and category: `Medium`, 11 Design Walk
- Protects: UC-009, UC-008 ("a joined computer says it gets no answer")
- Problem: a VPN that is set up now gets the switch's rule of today, and with it today's text: "… did not connect within 60 s: open {name} on this node to sign in, then switch again." This VPN has no sign-in, and its page, off again by then, only says "Turn it on to use it." The real cause (the server does not answer, or the port is in use) and the next step are not named.
- Evidence: `private-network/provider-switch.ts`, `run`; `ProviderSwitchDialog.vue:155` shows it. Premise: `MP-006`
- Required update: decide the reason for an `ownerRun` target, by the condition the role had when the time was up, and the next step. When the laptop needs a new code, that step is: turn the other provider off, turn this one on, and join with the new code. A switch leaves him only 60 s for it.
- Proportionate because: one text choice at an existing line

### AR-013 — The list of actions `HeadlessVpnStart` may call is short
- Severity and category: `Low`, 4 Boundary Encapsulation
- Protects: UC-001
- Problem: the exception names `start` and `addComputer`. C7 also applies a port or address to a VPN that runs already, which needs `page` and `setAddress`.
- Evidence: `design-spec.md`, Boundaries; `data-contract.md`, C7, C8
- Required update: name all four, and that the present `domainUpdate` is passed along, because `null` would remove it.
- Proportionate because: wording only

### AR-014 — Two refusals are not passed on in the lists
- Severity and category: `Low`, 2 Data Contract And Persisted Data
- Protects: UC-001, UC-005
- Problem: `addPhone` can refuse with `noAddress`, but C6 has only 409 for "not the server". `start` can refuse with `PORT_INVALID` or `ADDRESS_INVALID`, for example after a typing error in `--address`, but C7 does not list them.
- Evidence: `data-contract.md`, C5 to C8
- Required update: add them to the two lists.
- Proportionate because: wording only

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | None |
| 2 | `Data Contract And Persisted Data` | 9.5 | AR-014 |
| 3 | `Data-Flow Spines` | 10 | None |
| 4 | `Boundary Encapsulation` | 9.5 | AR-013 |
| 5 | `Ownership Overlap And Reuse` | 10 | None |
| 6 | `Dependency Graph` | 10 | None |
| 7 | `Interface Boundaries` | 10 | None |
| 8 | `Shared Structures` | 10 (carried from ARCH-REV-001) | None |
| 9 | `Owner-To-File Mapping` | 10 | None |
| 10 | `Removal And Legacy` | 10 (carried from ARCH-REV-001) | None |
| 11 | `Design Walk` | 8 | AR-010, AR-011, AR-012 |

Overall: 9.7 / 10. Pass bar: 9.5 in every category.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

Not findings; for the design or implementation to keep in mind.

- **An older node image:** `vpn` may meet a node that answers `UNKNOWN_REQUEST`. The launcher should say to update the node, as it does for access codes.
- **Phone apps and the VPN's address:** whether both apps see it is the first check of step 2, with its way back to the Solution Designer. Good as planned.
- **834 may still change.** The recheck planned for step 3 is the right place.
- **C5 to C8 were read, not run.** The first tests of each part should come from their examples.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.7 / 10; category 2: 9.5 (AR-014); 4: 9.5 (AR-013); 11: 8 (AR-010, AR-011, AR-012)
- Notes: the structure is ready. What is left are three error cases.
