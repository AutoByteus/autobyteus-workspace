# Design Review Report: AutoByteus WireGuard VPN (autobyteus-945)

**Result: Fail (Design Impact), 9.0 / 10.** Three High, five Medium and one Low finding. The structure is sound and stays as it is. What fails: one stored fact is not written on a supported path (AR-001), the contract between page, server part and program is missing (AR-002), and one existing line in the provider switch undoes "visible by default" (AR-003). The Mediums are rules that need an answer.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (approved)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `data-contract.md`, `product-design-review.md`, `follow-ups.md`, `evidence/01` to `05`, `probes/hub-probe/contract.go`, the Product Team's `ui-ux-spec.md` (`autobyteus-web-design/tickets/done/autobyteus-vpn-945/`)
- Relevant Solution Revision IDs: `SR-004`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: `1`
- Trigger: first review, requested by the Solution Designer
- Prior Review Round Reviewed: none
- Latest Authoritative Round: `1`
- Current-State Evidence Basis: worktree at `23c8cce933`; autobyteus-834 at `f4e92880db`, merged with it in a throwaway clone (only documents and tests conflicted); `autobyteus-tailscale` at `c0ab487`; `autobyteus-extensions` at `16d283b`. No product test, probe or VM was run by this review.

Paths below are under `autobyteus-server-ts/src/` unless another package is named.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: new network program, new routes without a credential, extension contract version 6, five parts in three repositories
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The design needs no approval by the user before this review.

## The Five Points The Handoff Asked About

| Point | Answer |
| --- | --- |
| Two routes without a credential | The caller's identity is enough. It comes from the WireGuard key, the node itself stamps the provider (`private-network/private-network-listener.ts`), and the answer is a single-use link, within 30 minutes, with Phone Access on, after the owner's tap. Two corrections around it: AR-001, AR-009 |
| Contract version 6 on the unmerged 834 branch | Sound. The fields are optional and nothing assumes more than that branch has. Two notes under Residual Risks |
| `ownerRun` drives three behaviors | One fact, three consequences: right. Two of the three are not carried through: visibility (AR-003) and the switch (AR-005) |
| Program in the Tailscale program's repository | Sound. The shared packages exist as described; the constants are where the design says (`internal/relay/relay.go`) |
| One-time ip range | Sound. WireGuard ties the source address to the key, and the server lets that range reach only port 8001 (`evidence/03`) |

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes
- Relevant existing behavior and evidence confirmed: yes, opened at the cited lines
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity, if any: none in the requirements
- Use cases missing from the design: none
- Statements about existing code the design relies on: true where opened (`provider-switch.ts` 60 s wait; relay constants; `privateNetworkNodesStore.ts:59,124,144`; `ProviderSwitchDialog.vue:107,122`; launcher publishes TCP only; both apps' `NodeConnectionFlow` opens a pairing link; `paired-device-store.ts` keeps unknown fields). One is incomplete: the switch also resets visibility (AR-003).

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Fail: no way to enter an address | Needs Correction | AR-002, AR-004 |
| UC-002 | New | Pass | Pass | Pass, inputs unshaped | Needs Correction | AR-002 |
| UC-003 | New | Pass | Pass | Pass, inputs unshaped | Needs Correction | AR-002 |
| UC-004 | New | Pass | Pass | Pass, except after a switch | Needs Correction | AR-002, AR-003 |
| UC-005 | New | Pass | Pass | Fail: second step not recognised; "a VPN is on" undecided | Needs Correction | AR-001, AR-006 |
| UC-006 | New | Pass | Pass | Pass | Confirmed | None |
| UC-007 | New | Pass | Pass | Fail for a phone paired by the second step | Needs Correction | AR-001 |
| UC-008, UC-011 | New | Pass | Pass | Pass | Confirmed | None |
| UC-009 | New | Pass | Pass | Fail: visibility; target that is already set up | Needs Correction | AR-003, AR-005 |
| UC-010 | Passing through | Pass | Pass | Pass | Confirmed | None |

The basis itself (approved behavior, current state) is confirmed for every row; the corrections are to the design.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `data-contract.md` | Pass | Pass | Fail | Fail: C6 and the design walk differ on a renewed code | Pass | AR-001, AR-002 |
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
| C4 link messages | Fail: elements of `machines[]` | Pass | Pass | Pass | Pass | Fail (AR-002) |
| C5 extension contract | Pass | Pass | Pass | Pass | Pass | Pass |
| C6 routes, `privateNetworkDevice` | Fail: not written on the second step | Pass | Fail | Pass | Pass | Fail (AR-001) |
| C7 control socket | Pass | Pass | Fail: no address | Pass | Pass | Fail (AR-004) |
| Page ↔ server part ↔ program | Fail: absent | Fail | Fail | N/A | Fail | Fail (AR-002) |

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
| DS-9 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass (its missing visibility step is counted once, in AR-003) |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Program control lines | Pass | Pass | Pass | Pass | what crosses them: AR-002 |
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
| Visible by default | `NodeVisibility` (planned); `private-network/provider-switch.ts`, step 5 | not listed | Fail | the switch writes "off" after the default said "on": AR-003 |
| Way to connect `vpn` | GLOSSARY.md; the added phone | not listed | Fail | one word, two networks: AR-008 |

## Dependency Graph Verdict

Module graph: the project's `scripts/module-cycles/check.mjs` on a clone of `23c8cce933` merged with `f4e92880db`, with empty stubs for the planned files and one import for each planned edge in the node. Diagnostic mode (`--base`), type-only imports included. Before: 62 / 108 / 128 reciprocal folder pairs in the server at depths 1 / 2 / 3. With the planned edges: the same numbers, no new pair, **exit 0**. Three notes to review, all from one edge: `node-access/services/local-control-socket.ts` → `private-network/headless-vpn-start.ts` (AR-007). With the correction AR-007 proposes: exit 0 and no note.

The planned graph is explicit: `Pass` (ends named by path; forbidden edges listed; the after-construction connection fails loudly before it is set).

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | Yes | `node-access` → `private-network` → `remote-access` → `node-access` | the socket needs one answer, not the owner's module: AR-007 | Fail |
| An edge pointing back against a spine whose need none of Principle 11's cases resolves | No | | | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | Yes | the same edge | the same move | Fail |
| A boundary bypass | No | | | Pass |
| A hidden dependency | No | `currentPrivateNetworkContext` as today | | Pass |
| An unused or a missing edge | No | | | Pass |

Existing pairs are kept, not extended; the project's check already tracks them, so no follow-up is added.

Claims about imports: `Pass`. `remote-access` does not import `private-network` in the merged code.

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| Program actions | Pass | Pass | Pass | Low | Pass (shapes: AR-002) |
| `addPhone`, `phones`, `namePhone` | Pass | Pass | Pass | Low | Pass |
| `PrivateNetworkPhones` | Pass | Pass | Pass | Low | Pass |
| `added-phone` routes | Pass | Pass | Pass | Low | Pass (wording: AR-009) |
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

Derived consumers of a changed structure: `Pass`. Domain words keep one meaning: `Fail` (AR-008, counted in category 5).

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
| Six steps, node after 834 | Pass | Pass | Pass | Pass. Step 1 builds the program before the package exists, so it needs AR-002's contract first |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Saved state, role status | Yes | Pass | N/A | Pass | |
| The page's answer | Yes | Fail | Pass | Fail | AR-002 |

## Design Walk Verdict

`Fail`. Rules without an answer: an address where there is no window (AR-004), a switch to a VPN that is already set up (AR-005), "a VPN is on" on the phone (AR-006). The walks of UC-005/UC-007 (AR-001) and UC-009 (AR-003) stop in the code.

## Material Premise Validation (Only When Needed)

### `MP-001` — a phone added to the VPN pairs with Phone Setup's usual code

- Related approved requirement or established contract: REQ-013 ("Phone Setup's scan is the second step"); UI spec, "Phone app asks for a code" (VIS-054)
- Relevant use case(s): UC-005, UC-007
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the phone app shows its scan screen, and the owner opens "AutoByteus asks for a code?"
- Support evidence: he opens AutoByteus later than 30 minutes after the code, or the app is an older version. Both are named in the approved documents
- Forward path: Phone Setup → `POST /remote-access/pairing-sessions` → scan → `POST /remote-access/pairing-exchanges` → `createDevice`
- Lifecycle preconditions and material consequence: the phone is on the VPN and its record has no `privateNetworkDevice`
- Reachability: `Reachable`
- Review consequence: AR-001

### `MP-002` — the public address is not found on a server without a window

- Related approved requirement: UC-001, errors: "no public address found: the owner enters it"
- Relevant use case(s): UC-001
- Initiating basis kind: `Operational`
- Independent trigger: the owner runs the cloud command
- Support evidence: the approved use case names it; a server whose provider blocks outgoing web requests to both address services
- Forward path: launcher `vpn` → `vpn-start` → `start` → `NO_ADDRESS`
- Lifecycle preconditions and material consequence: the command ends and there is no page to enter an address
- Reachability: `Reachable`
- Review consequence: AR-004

### `MP-003` — a switch to this VPN while it is already set up

- Related approved requirement: UC-009; UI spec, "To this provider, never set up"
- Relevant use case(s): UC-009
- Initiating basis kind: `User`
- Independent trigger: the owner switched to Tailscale and later switches back
- Support evidence: the switch dialog; `last-known.json` exists for this case
- Forward path: `ProviderSwitch.start` → old off → new on → program loads its saved state
- Lifecycle preconditions and material consequence: the port is taken or the server is silent; the design gives two rules for what follows
- Reachability: `Reachable`
- Review consequence: AR-005

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

All are `Design Impact`, `Within Approved Scope`, change no approved behavior, and go to the Solution Designer.

### AR-001 — A phone that pairs by the second step is not linked to its VPN device
- Severity and category: `High`, 2 Data Contract And Persisted Data
- Protects: REQ-013, UC-005, UC-007
- Problem: `privateNetworkDevice` comes only from a pairing session made by `added-phone`. A phone that scans Phone Setup's usual code gets a record without it. Then:
  - Remove on the VPN page promises "can no longer open this node", but `PrivateNetworkPhones.removed` finds no record. The phone's credential keeps working, for example over Wi-Fi.
  - Phone Setup stays at "Waiting for AutoByteus…", because `paired` is never reached.
  - A new code for this phone opens another 30 minutes, although it already has a credential.
- Evidence: `remote-access/services/remote-access-pairing-service.ts` (`exchangePairingCode` builds the record from the session only); `design-spec.md`, Ownership Map; `ui-ux-spec.md`, VIS-054 and `removePhone`. Premise: `MP-001`
- Required update: give the field one writer that covers both ways. The fact is there: the exchange itself arrives over the caller socket. A shape that works: the route `pairing-exchanges` reads the caller and passes `{provider, device}` as data to `exchangePairingCode`, which stores it. Then the session needs no new field. Say whether it is also stored for other providers' callers. Also align C6 ("opens the 30 minutes for that phone") with the walk ("no new 30 minutes" for a paired phone).
- Proportionate because: one argument replaces one planned field; no new route or state

### AR-002 — The contract between page, server part and program is missing
- Severity and category: `High`, 2 Data Contract And Persisted Data
- Protects: UC-001 to UC-004, UC-008, UC-009, REQ-014; `DESIGN.md` "data contract first"
- Problem: C1 to C7 do not describe the exchange that carries every screen. It crosses two repositories and three separately built parts, and the program is built first. Missing:
  1. The answer of `page`: device rows and their states ("Reconnecting…", "Old address", "Last seen"), the problem and its data, the port note's facts, the address, the domain provider's state.
  2. Inputs, answers and refusal codes of `start`, `join`, `addComputer`, `makeFile`, `setAddress`, `retry`. `start` has no port, although `vpn-start <port>` must pass one.
  3. The elements of `machines[]` in C4 (the role needs id, name, ip, online), and whether the server is one of them. The probe sent only devices.
  4. Which role `state` each condition gives: not set up, server running, port in use, no address, address changed, on another network, joined, server silent. The switch, the access code's address, Phone Setup and Found all act on that word. Today it is one of `notJoined`, `waitingApproval`, `joined`, `expired`, `signedOut`, `unreachable`.
  5. Phone Setup's text "Check that UDP port {port} is open" has no source: neither `server` in the role status nor C6 carries the port.
- Evidence: `data-contract.md`; `design-spec.md`, Interface Boundary Mapping (names only); `private-network/private-network-role.ts` (strict states); `ui-ux-spec.md`, card states, Problems, `phoneVpn.trouble3`
- Required update: add this contract with one example per case, and one table: condition → card line, role state, page problem. Say what an unknown local network id (container, cloud) means for "on another network".
- Proportionate because: every screen reads these facts; a table and a few examples settle them

### AR-003 — Switching to this VPN turns "visible" off
- Severity and category: `High`, 5 Ownership Overlap And Reuse
- Protects: UC-004, UC-009, D-5; UI spec, Nodes: "on by default for this provider"
- Problem: after a successful switch, `ProviderSwitch` calls `visibility.set({ privateNetwork: false })`, when the new provider is already on. With the planned `NodeVisibility` this writes "off" into this VPN's own setting. An owner who comes from Tailscale gets a node that other computers do not find under "Found on your VPN"; one who installs it without a switch gets a visible node.
- Evidence: `private-network/provider-switch.ts`, `run`, step 5. The design does not mention the call.
- Required update: decide what the switch does to visibility for an `ownerRun` target, draw it in DS-9, and name the one owner of the default. For example: the switch resets only the shared setting, never this provider's own.
- Proportionate because: one condition at an existing line

### AR-004 — On a server without a window, the owner cannot enter an address
- Severity and category: `Medium`, 11 Design Walk
- Protects: UC-001 ("no public address found: the owner enters it"), AC-012
- Problem: the `vpn` command takes only `--name` and `--port`. After `NO_ADDRESS` it stops, and there is no page.
- Evidence: `design-spec.md`, Launcher; `data-contract.md`, C7. Premise: `MP-002`
- Required update: a way to pass the address through the command, C7 and `start`, for example `--address`, named in the error text.
- Proportionate because: one optional value on an existing path

### AR-005 — Two rules for a switch to a VPN that is already set up
- Severity and category: `Medium`, 11 Design Walk
- Protects: UC-009; the existing rule "otherwise the old provider is turned on again"
- Problem: D-5, C5 and DS-9 say an `ownerRun` target is done at once. The Ownership Map says so only for one that needs setup. For a server that is set up and whose port is taken, or a member whose server is silent, one rule reports success without a VPN, and the other goes back to the old provider after 60 s.
- Evidence: `design-spec.md` D-5, DS-9 and `ProviderSwitch` in the Ownership Map; `private-network/provider-switch.ts`, `joinedWithin`; `GLOSSARY.md`, Provider switch. Premise: `MP-003`
- Required update: one rule for both cases, the same in all four places, resting on AR-002's state table.
- Proportionate because: it chooses between two written rules

### AR-006 — How the phone app knows that a VPN is on
- Severity and category: `Medium`, 11 Design Walk
- Protects: UC-005; UI spec: "No VPN on the phone: today's screen at once, no looking"
- Problem: `AddedNodeFinder` "decides whether to look (a VPN is on)", with no rule. Neither app detects a VPN today. Android and iPhone offer different means, and iPhone has no direct question for another app's VPN, so two implementers will build two behaviors.
- Evidence: searched `autobyteus-android` and `autobyteus-ios`: only error texts mention a VPN; `design-spec.md`, Ownership Map
- Required update: one rule for both apps. One that fits: look only when one of the phone's own network interfaces has an address in `10.94.0.0/24`. It needs no permission and also skips phones on another VPN. Check it on both emulators first.
- Proportionate because: one rule for two small classes

### AR-007 — `node-access` would import `private-network`
- Severity and category: `Medium`, 6 Dependency Graph
- Protects: UC-001 (DS-6); `DESIGN.md`, dependency direction
- Problem: `node-access` is a lower module that others build on. `private-network` already reaches it through `remote-access`, so this import closes a cycle through three modules.
- Ownership cause: the socket needs one answer, "advance the VPN start". Who gives it is for the composition to know. The socket already does this for access codes: it declares the one method it asks (`accessCodes.parts()`), and the composition passes the owner.
- Evidence: Dependency Graph Verdict above; `node-access/services/local-control-socket.ts`, constructor; `remote-access/services/phone-credential-verifier.ts:8`
- Required update: the same shape for `vpn-start`: the socket calls one declared method, and `compositions/node-access-composition.ts` passes `HeadlessVpnStart`. The Dependency Rules change to that. Tried in the clone: the check has no note left.
- Proportionate because: it follows the line next to it

### AR-008 — The glossary becomes wrong, and "vpn" means two networks
- Severity and category: `Medium`, 5 Ownership Overlap And Reuse
- Protects: UC-005, UC-010; the project's rule that `GLOSSARY.md` owns domain words
- Problem: the change list leaves out `GLOSSARY.md`. After this change its entries are false: the overlay provider is Tailscale only, "Visible" is off by default, a switch always waits, and the way to connect `vpn` is the user's own VPN. The new words (server and joined computer, device, added phone, `ownerRun`) are missing. The design also does not say which `connectionWay` an added phone's pairing gets, although `createPairingSession` requires one. The approved picture (VIS-055, "Connects through your VPN") points to `vpn`.
- Evidence: `GLOSSARY.md`, Overlay provider, Provider switch, Visible, Way to connect; `remote-access/services/remote-access-pairing-service.ts`; `ConnectedPhones.vue:85`
- Required update: name the value for an added phone, and add `GLOSSARY.md` to the files with the entries to change and add.
- Proportionate because: one value and one document

### AR-009 — "The same bytes as an unknown route"
- Severity and category: `Low`, 7 Interface Boundaries
- Protects: REQ-013
- Problem: a caller without a credential gets 401 for an unknown path, not 404. So the comparison in security rule 4 does not describe what the route should answer.
- Evidence: `api/security/node-route-permissions.ts` (an unlisted path is owner-only). `/rest/remote/info` already answers its own 404.
- Required update: say "the 404 that `/rest/remote/info` gives when the node is not visible".
- Proportionate because: wording only

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | None |
| 2 | `Data Contract And Persisted Data` | 7 | AR-001, AR-002 |
| 3 | `Data-Flow Spines` | 10 | None |
| 4 | `Boundary Encapsulation` | 10 | None |
| 5 | `Ownership Overlap And Reuse` | 7 | AR-003, AR-008 |
| 6 | `Dependency Graph` | 8 | AR-007 |
| 7 | `Interface Boundaries` | 9.5 | AR-009 |
| 8 | `Shared Structures` | 10 | None |
| 9 | `Owner-To-File Mapping` | 10 | None |
| 10 | `Removal And Legacy` | 10 | None |
| 11 | `Design Walk` | 8 | AR-004, AR-005, AR-006 |

Overall: 9.0 / 10. Pass bar: 9.5 in every category.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

Not findings; for the design or implementation to keep in mind.

- **`vpn-start` answers at once.** `ExtensionManager.install()` waits for the catalog, up to 10 s, and refuses a second call as busy; the socket closes after 5 s. `HeadlessVpnStart` must start the installation without waiting and read "busy" as `installing`.
- **`describesSameExtension`** compares a fixed list of description fields: add `ownerRun`.
- **`deviceRemoved(id)`** carries no provider, and `ctx.privateNetwork` is the same object for every extension. The composition must add the calling extension's id.
- **`host()` in a container:** `localNetwork` is `this-computer` without an address there; the contract asks for `null`.
- **A phone paired long before it joins the VPN** has no link either until it pairs again. AR-001's wording should not promise more than Remove can do.
- **A domain name while the server is on another network:** say whether the name is still updated there.
- **Remove of the extension** also revokes its phones; the dialog's text does not say so.
- **834 may still change.** The recheck planned for step 3 is the right place.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.0 / 10; category 2: 7 (AR-001, AR-002); 5: 7 (AR-003, AR-008); 6: 8 (AR-007); 7: 9.5 (AR-009); 11: 8 (AR-004, AR-005, AR-006)
- Notes: AR-002 first: AR-004 and AR-005 follow from its tables.
