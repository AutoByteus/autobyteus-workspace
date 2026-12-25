# Design Review Report: connecting a phone over AutoByteus VPN (autobyteus-951)

**Result: Fail (Design Impact), 9.4 / 10.** One High, two Medium and one Low finding. The program, the extension, the node and the contract (version 8) hold. The findings are in the phone apps (AR-001, AR-003) and in the web app (AR-002, AR-004). On the iPhone, sharing a WireGuard configuration to AutoByteus would still show and keep its private key.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (approved, SR-004)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `ui-ux-spec.md` (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-vpn-path-951/`, merged `cc9e01d7`), `evidence/SD-02-phone-codes.txt`, `probes/phone-codes/program.patch`, `follow-ups.md`, `handoff-architecture-review.md`
- Relevant Solution Revision IDs: `SR-005`, `SR-004`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: `1`
- Trigger: `/solution_designer`, architecture design complete
- Prior Review Round Reviewed: none
- Latest Authoritative Round: `1`
- Current-State Evidence Basis: branch at `f6e7ad4146`; program at `316b242`; extensions at `3fead52`. Run by me: the module-cycle checker on the current code and with one planned edge, in a throwaway clone; a Chromium probe of scrolling from a sandboxed frame. Not run: the phone apps, the trial of the program (read, with its recorded output), a real WireGuard app.

`ios/` = `autobyteus-ios/`, `android/` = `autobyteus-android/app/src/main/java/org/autobyteus/mobile/`, `web/` = `autobyteus-web/`, `node/` = `autobyteus-server-ts/src/`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: three repositories, five programs; a new version of the frozen extension contract; the place where a phone's one-time offer is opened moves
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The design needs no approval by the user before this review.

## The Points The Handoff Asked About

| Point | Answer |
| --- | --- |
| 1. Contract version 8, both version mixes | Holds. Root `DESIGN.md` rule 9 asks for a new version: 1.1.0 on an older app would find no `phoneAdded`. The stable release supports contracts 1 to 4 only, so 1.0.0 (contract 6) exists on betas only, as D-7 says. The older app shows "Needs a newer AutoByteus" and keeps 1.0.0; the new app with 1.0.0 shows D-7's sentence and never calls `addPhone` |
| 2. Is a phone's offer still only that phone's? | Yes. The window belongs to one provider and one device. `added-phone` is answered only when the caller's address is, by the program's own word, that device, Phone access is on and the provider is still the active one. The device id is used, never the IP address alone, so a reused address opens nothing. A paired phone gets no new window. An extension that names a wrong device opens a window nobody can use |
| 3. When an unused phone is dropped, and "old" | Holds. The watch notes handshakes first and drops afterwards, so a phone that has just connected is never dropped; one that ever connected is never dropped. A renewed phone keeps `lastSeenAt`, so it can't be taken for an unused one. Member lists carry no phones, so nobody else has to be told |
| 4. The phone apps and the key | Not yet. Scan and paste hold. Share holds on Android, not on the iPhone: AR-001. The two answers after a wrong scan can't be told apart from what `AddedNodeOffer` gives: AR-003 |

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. AR-001 is a gap in the design, not in the requirements.
- Approved requirements / intended behavior understood: yes
- Relevant existing behavior and evidence confirmed: yes, opened at the cited lines
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity, if any: none
- Use cases missing from the design: none. One entry form of UC-003 is missing: the iPhone's share sheet (AR-001)
- Statements about existing code the design relies on: F-12, F-17 to F-22, F-24 and F-25 true. F-23 is true but incomplete: on the iPhone, shared text is shown and kept by another program before it reaches "Type an address"

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-1, 2, 3) | Confirmed | None |
| UC-002 | Changed | Pass | Pass | Pass (DS-3, 7); one sentence, AR-004 | Confirmed | AR-004 |
| UC-003 | Changed | Pass | Pass | **Fail** (DS-4) | Needs Correction | AR-001, AR-003 |
| UC-004 | Changed | Pass | Pass | Pass (DS-5), needs AR-003's interface | Needs Correction | AR-003 |
| UC-005 | Changed | Pass | Pass | Pass (DS-1) | Confirmed | None |
| UC-006 | Changed | Pass | Pass | Pass (DS-1, 7) | Confirmed | None |
| UC-007 | Changed | Pass | Pass | Pass (DS-6) | Confirmed | None |
| UC-008 | Passing through, new words | Pass | Pass | Pass (DS-3) | Confirmed | None |
| UC-009 | Passing through | Pass | Pass | Pass (DS-5) | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `ui-ux-spec.md` | Pass | Pass | Pass | Pass | Pass | It has no words for the iPhone's share sheet; AR-001 decides whether any are needed |
| `evidence/SD-02`, `probes/phone-codes/` | Pass | Pass | Pass | Pass | Pass: "a trial, not its code style" | None |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Current-State Read, Intended Change | None |
| Root-cause classification is explicit and evidence-backed | Pass | the code was in Phone Setup, away from its owner (DEC-004); F-20, F-22 | None |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | the code moves now; FU-001 deferred | None |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | Removal Plan, D-7 | None |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| K1 `codeUntil` | Pass | Pass | Pass, run | Pass | Pass | Pass |
| K2 program ↔ server part | Pass | Pass | Pass, run | Pass | Pass | Pass |
| K3 contract version 8 | Pass | Pass | Pass | Pass | Pass | Pass |
| K4 page ↔ server part | Pass | Pass | Pass | Pass | Pass: `paired` has one owner, core | Pass |
| K5 node's route | Pass | Pass | Pass | Pass | Pass. Where the web app declares it: AR-002 | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `network.json` | Directly Usable | Pass | Pass | N/A | Pass | one optional field; a 0.1.0 file is walked, equal names included |
| Paired phones; connections saved on the phone | Not Affected | Pass | Pass | N/A | Pass | the kind of a connection is derived from its address |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-1 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-2 | Return | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-3 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-4 | Primary | Pass | Pass | Pass | Pass | **Fail**: on the iPhone, `ShareViewController` and `SharedTextAction` act before `NodeConnectionFlow` | Pass | N/A | Fail (AR-001) |
| DS-5 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-6 | Bounded local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-7 | Primary | Pass | One sentence missing (AR-004, Low) | Pass | Pass | Pass | Pass | N/A | Pass with Low |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Program | Pass | Pass: the key leaves it only as a picture | Pass | Pass | |
| `PrivateNetworkPhones` | Pass | Pass: the window stays private | Pass | Pass | |
| Extension contract | Pass | Pass | Pass | Pass | |
| `AddedNodeOffer` (phone apps) | Pass | Pass | **Fail**: it doesn't say whether the phone is on the VPN, which `VpnGuide` needs | Fail | AR-003 |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tell core about a device | Pass | Pass: beside `deviceRemoved` | N/A | Pass | `node/extensions/server-parts/server-part-host.ts:34` |
| Paired phones | Pass | Pass: `PairedDeviceService.privateNetworkDevicesOf` | N/A | Pass | |
| Lifetime of a code; port forms in the panel | Pass | Pass | N/A | Pass | |
| Drawing in the program | Pass | N/A | Pass | Pass | the notices tool lists the new module's license |
| What shared text is | **Fail** | the iPhone's `SharedTextAction` was not found | N/A | Counted in AR-001 | |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| 30 minutes: code, offer | `ts:server/codes.go:15`; `ADDED_PHONE_WINDOW_MS` in `node/private-network/private-network-phones.ts` | Separate | Pass: a shorter life of a code would not touch the offer | None |
| Is the phone up to date? | program | One owner | Pass | None |
| Paired | core | One owner | Pass | None |
| Name of a phone | program; paired record | Separate | Pass | None. `namePhone` is called once, at pairing, so the number can't grow |
| Which button helps | `vpnPhoneStep`; page | Separate | Pass | None |
| When to look for the computer | `AddedNodeOffer` | One owner | Pass; what the look answers: AR-003 | |

## Dependency Graph Verdict

Module graph of the current code: `scripts/module-cycles/check.mjs`, at `f6e7ad4146` (documents only since `92485b750e`): 5036 source files in 17 scopes, exit 0. Module pairs that import each other: 75 at folder depth 1, 219 at depth 2, 253 at depth 3; `autobyteus-web` 70 and `autobyteus-server-ts/src` 107 at depth 2. The change adds none of them except the one in the first row below.

The planned graph is explicit: `Fail` for two edges: `vpnPhoneStep` to the type of K5's answer (AR-002), `VpnGuide` to "on the VPN" (AR-003). The rest is listed, with the forbidden shortcuts.

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | Yes | `web/utils/phoneAccess/vpnPhoneStep.ts` → `web/stores/vpnPhonesStore.ts:7-12` (the type), and `web/stores/phoneAccessStore.ts:34` → `utils/phoneAccess`. Measured: 2 new pairs, checker exit 1 | the shape of the node's answer is declared inside a store; it belongs in `web/types/` | Fail (AR-002) |
| An edge pointing back against a spine whose need none of Principle 11's cases resolves | No | core never calls an extension's action inside `phoneAdded` or `connectedPhones`; written as forbidden | | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No | | | Pass |
| A boundary bypass | No | | | Pass |
| A hidden dependency | No | the two functions join a context that exists | | Pass |
| An edge no spine step uses, or a missing edge where a spine step's owner has no way to get what it needs | Yes | `VpnGuide` can't get "on the VPN" | counted once, under Boundary Encapsulation | See AR-003 |

Claims about imports: `N/A`. The design makes none beyond "pure" for `vpnPhoneStep`.

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `phoneAdded(device)`, `connectedPhones()` | Pass | Pass | Pass: device id; the provider is bound by core | Low | Pass |
| `PrivateNetworkPhones.added(provider, device)` | Pass | Pass | Pass | Low | Pass |
| `vpnPhoneStep(answer)` | Pass | Pass | Pass | Low | Pass |
| `VpnGuide.afterWireGuardCode`, `cantReach` | Pass | Pass | Pass | Low | Pass; its source is AR-003 |
| First message's `open` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Program, extension, core, web app | Pass | Pass | Pass | Pass | |
| Phone apps | Pass | Pass | Pass, once AR-001 names the share extension | Pass | |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| "Old" phone in the program | Pass | Pass | Pass | Pass | one method, two readers |
| `WireGuardCode`, `ConnectionWay` | Pass | Pass: `AutoByteusMobileCore` is also what the share extension imports | Pass | Pass | |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| K2/K5 phone | Pass | Pass: `state` replaces `onNetwork` | Pass | Pass | Pass | |

Derived consumers of a changed structure listed with a decision for each: `Pass`. Domain words keep one meaning: `Pass`.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Files listed | Pass | Pass | Pass | Pass | The files missing from the list follow from AR-001 to AR-003 and are counted there |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `codes/qr.go`, `vpnPhoneStep.ts`, the apps' new files | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `addPhone` in core, its route, store function and types; `onNetwork`; `renew` in Phone Setup; old texts; `qrText` | Pass | Pass | Pass | Pass | every reader found by search is on the list |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Extension 1.0.0 on the new app | No | Pass | Pass — deviation recorded, reason holds | Core stops calling a role action that contract 6 has. D-7's reason holds: the only users are on betas, and the old way is the problem being solved |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Seven steps and the release order | Pass | Pass: the gap between app and extension release is named | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Saved phone, node's answer, next step | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Pass` for everything except the two walks below, which are counted under their causes.

| Path | Result |
| --- | --- |
| UC-001: add, scan, Next, scan; one tap instead; page closed in between; Phone access off; app 1.5.20 | Pass |
| UC-001: core refuses `phoneAdded`; two windows; the address changes while the code shows | Pass |
| UC-002: five sentences, several phones, joined computer, no VPN | Pass |
| UC-003: scan and paste, both apps; share on Android | Pass |
| UC-003: share on the iPhone | **Fail**: AR-001. The design's walk says "Fixed" |
| UC-003: on the VPN without an offer, against not on the VPN | **Fail**: AR-003 |
| UC-004, UC-009: old Tailscale entry, another VPN's address, a refusal that is an answer | Pass |
| UC-005: port never proven, changed in the panel | Pass |
| UC-006: renewed, not scanned, closed, opened again | Pass |
| UC-007: expiry, replacement, equal names, a file of 0.1.0 | Pass |
| New app with 1.0.0; 1.1.0 with an older app | Pass |

## Material Premise Validation (Only When Needed)

### `MP-001` — a WireGuard configuration is shared to AutoByteus on an iPhone

- Related approved requirement or established contract: REQ-004 ("It never shows or keeps the key in it", on Android and iPhone); D-9 ("however it came in (scan, paste, share)")
- Relevant use case(s): UC-003
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the user shares the text of a configuration, for example from a message or a note, and picks AutoByteus in the share sheet
- Support evidence: the app ships a share extension for text and links (`ios/AutoByteusMobileShareExtension`, autobyteus-279 UIS-016); the design itself lists share as an entry form of UC-003
- Forward path: share sheet → `ShareViewController.show` → `SharedTextAction.classify` (no demo link, no pairing link → `.typeAddress`) → `store.store(PendingSharedInput(rawText:))` and `preview.text = text` (`ShareViewController.swift:122-126`)
- Lifecycle preconditions and material consequence: runs in the extension's own process, before the app and `NodeConnectionFlow` see anything. The text with the private key is written to the App Group's `UserDefaults` until the app is opened next, and one line of the text is put on the screen. The message says "Saved. Open AutoByteus to use it as an address."
- Reachability: `Reachable` (read in the code, not run). A `.conf` file shared as a file arrives as a file address and carries no key
- Review consequence: AR-001

### `MP-002` — the open page fails to load, and the message names Tailscale

- Related approved requirement or established contract: REQ-005
- Relevant use case(s): UC-004
- Initiating basis kind: `System`
- Independent product-supported initiating trigger: none found that does not need a coincidence. The page is loaded right after the computer answered the status question, and nothing in the web app or the apps reloads it later
- Support evidence: `ConnectionDiagnosticMapper.pageLoadFailed` (Android, "Can’t reach …", "Check that Tailscale or your Wi-Fi is on"); `webViewLoadFailed` (iPhone, "connect Tailscale")
- Forward path: the connection has to break between the answer and the page load, or before a press on Retry on the page's own message
- Lifecycle preconditions and material consequence: a sentence that names Tailscale for a computer on the VPN
- Reachability: `Unclear`, unlikely
- Review consequence: no finding; a suggestion under Residual Risks

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

All are `Design Impact`, `Within Approved Scope`, change no approved behavior, and go to `/solution_designer`.

### AR-001 (High; Data-Flow Spines): the iPhone's share sheet shows and keeps the key

- **Protects:** REQ-004, UC-003, AC-003.
- **Problem:** DS-4 begins at `NodeConnectionFlow`, but on the iPhone shared text is decided earlier, by the share extension, a separate program. Built as designed, a shared WireGuard configuration is still taken for an address: its text, private key included, is written to storage shared with the app, and part of it is shown. D-9 and the walk say share is fixed; neither file is in the file mapping.
- **Evidence:** `ios/AutoByteusMobileShareExtension/ShareViewController.swift:119-129`; `SharedTextAction.classify` and `shareMessage` in `ios/AutoByteusMobileCore/SharedText.swift`; the same function decides again in `ios/AutoByteusMobile/AppShellCoordinator.swift:100-117`, also for `autobyteus://…?input=`. Premise MP-001.
- **Ownership cause:** "what is this shared text" has an owner on the iPhone, `SharedTextAction`, that the design did not find.
- **Required update:** `SharedTextAction.classify` asks `WireGuardCode` first and gets its own outcome that carries no text. Say in the design what each of its two callers does: the share extension stores no text and shows none of it; the coordinator goes on to `VpnGuide`. Decide what the sheet says; the approved words "This code is for the WireGuard app" would fit, and `.nothing`'s sentence would be untrue. Add both files and a test of the share extension's outcome to the mapping, and correct DS-4 and the walk.
- **Why proportionate:** one more case in a function that exists, in the package both programs already import.

### AR-002 (Medium; Dependency Graph): `vpnPhoneStep` closes a new cycle

- **Protects:** UC-002, REQ-003; the project's check for new module cycles must pass before a merge.
- **Problem:** `vpnPhoneStep(answer)` needs the type of K5's answer. Today that type is declared in `web/stores/vpnPhonesStore.ts:7-12`, and the design doesn't say it moves. `web/stores/phoneAccessStore.ts:34-41` already imports `utils/phoneAccess`, so stores and `utils/phoneAccess` would import each other. The checker, run with this one edge added, reports two new pairs and fails.
- **Ownership cause:** the shape of the node's answer sits inside one of its readers.
- **Required update:** give K5's types a file in `web/types/`, as `types/remoteAccess.ts` does for the neighboring route. The store, `vpnPhoneStep` and `VpnPhoneSetup.vue` import it from there. List the file and these edges.
- **Why proportionate:** it moves two declarations that this ticket changes anyway.

### AR-003 (Medium; Boundary Encapsulation): `VpnGuide` can't know whether the phone is on the VPN

- **Protects:** UC-003, UC-004, REQ-004, REQ-005.
- **Problem:** DS-4 and DS-5 both branch on "on our VPN": "This code is for the WireGuard app" when not, "One more code to scan" when on it without an offer; the reason in "Can't reach" too. `VpnGuide` may use only `AddedNodeOffer` and `ConnectionWay`. `AddedNodeOffer.look` gives the same answer, `None` / `nothing`, in both cases (`android/shell/AddedNodeOffer.kt:33`, `ios/AutoByteusMobileCore/AddedNodeOffer.swift:33`). The fact is known only to `AddedNodeSource.onVpn()` behind it, and both files are under "Keep". Implementation would have to go past the boundary or guess.
- **Ownership cause:** the owner of the look throws away a fact its new caller needs.
- **Required update:** let `AddedNodeOffer` say it, as a separate state for "not on the VPN" or as its own question, and move it to Modify in both apps; name what the node list does with it (nothing new). Also say who ends a running look when the user leaves the guide's screens: today only leaving the list, or connecting, calls `cancel()` (`android/MainActivity.kt:403,485`; `ios/AutoByteusMobile/AppShellCoordinator.swift:247`), so a late answer could replace the screen the user went to.
- **Why proportionate:** the fact exists already; it only has to be passed on.

### AR-004 (Low; Data-Flow Spines): DS-7 doesn't say whose frame takes the request

- **Protects:** UC-002, UC-006.
- **Problem:** DS-7 says the frame reads `add` / `renew` once and removes them. More than one extension's settings can be open (`openPages` in `web/stores/extensionsStore.ts` keeps them), and the first frame to load would take the request. The Ownership Map ("asked **its** page to open") and the design reference mean the right thing; the spine doesn't say it.
- **Required update:** one sentence: only the frame of the extension named in `extension=` takes and removes it.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | None |
| 2 | `Data Contract And Persisted Data` | 10 | None |
| 3 | `Data-Flow Spines` | 7 | AR-001 (High), AR-004 (Low) |
| 4 | `Boundary Encapsulation` | 8 | AR-003 (Medium) |
| 5 | `Ownership Overlap And Reuse` | 10 | None |
| 6 | `Dependency Graph` | 8 | AR-002 (Medium) |
| 7 | `Interface Boundaries` | 10 | None |
| 8 | `Shared Structures` | 10 | None |
| 9 | `Owner-To-File Mapping` | 10 | None |
| 10 | `Removal And Legacy` | 10 | None |
| 11 | `Design Walk` | 10 | None |

Overall: 9.4 / 10. Pass bar: 9.5 in every category.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

Not findings.

- **A second message still names Tailscale** when the open page itself fails to load (MP-002). Android's `pageLoadFailed` is in a file this change edits anyway; giving it the same reason by address would be a small suggestion, not a condition.
- **`phones` from contract 6 and 7** still has to be accepted by core for finding a caller's device while pairing, although the list is then empty in Phone Setup. K3's "required from version 8" allows this; the validator must check by version.
- **A link to "Add a phone" while the page can't add one** (port in use, another network): the page hides its own button then. `open` should follow the same condition.
- **The address changes by itself while a renewed code is on the screen:** the panel goes on waiting with the old address for up to 30 minutes. The row says "Old address" and "New code" helps.
- **D-7's reason** could name `DESIGN.md` rule 9 where it says core no longer calls `addPhone` for any version.
- **The real WireGuard app** has not been part of any trial; AC-001, AC-003 and AC-008 cover it on the emulator.

Tried and fine: the page can bring its panel into view from inside its sandboxed frame (Chromium 145, `scrollIntoView` moves the settings column).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.4 / 10; `Data-Flow Spines` 7 (AR-001, AR-004), `Boundary Encapsulation` 8 (AR-003), `Dependency Graph` 8 (AR-002)
- Notes: everything outside the four findings is confirmed and needs no second look unless it changes.
