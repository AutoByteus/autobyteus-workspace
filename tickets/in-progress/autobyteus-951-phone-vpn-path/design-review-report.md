# Design Review Report: connecting a phone over AutoByteus VPN (autobyteus-951)

**Result: Fail (Design Impact), 9.8 / 10.** AR-001 to AR-004 are resolved. One new Medium finding, AR-005, comes from the new rule "The end of a look": on the iPhone, opening the scanner ends the look and nothing starts it again, so closing the scanner leaves the list on "Looking for your computer on the VPN…".

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (approved, SR-004)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `ui-ux-spec.md` (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-vpn-path-951/`, merged `cc9e01d7`), `evidence/SD-02-phone-codes.txt`, `probes/phone-codes/program.patch`, `follow-ups.md`, `handoff-architecture-review.md`
- Relevant Solution Revision IDs: `SR-006`, `SR-005`, `SR-004`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: `2`
- Trigger: `SR-006`, the answers to ARCH-REV-001
- Prior Review Round Reviewed: `1` (`ARCH-REV-001`)
- Latest Authoritative Round: `2`
- Current-State Evidence Basis: branch at `1356f41dfe` (documents only since `f6e7ad4146`; the whole difference read). Round 2 redrew DS-4, DS-5 and DS-7 against `AppShellCoordinator.swift`, `StartViewController.swift`, `AddedNodeOffer` and `MainActivity.kt`; the rest is carried from round 1: program at `316b242`; extensions at `3fead52`. Run by me in round 1: the module-cycle checker on the current code and with one planned edge, in a throwaway clone; a Chromium probe of scrolling from a sandboxed frame. Not run: the phone apps, the trial of the program (read, with its recorded output), a real WireGuard app.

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
| 4. The phone apps and the key | Holds since SR-006 for scan, paste, share and link, on both apps. The new rule for the end of a look has one gap: AR-005 |

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes
- Relevant existing behavior and evidence confirmed: yes, opened at the cited lines
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity, if any: none
- Use cases missing from the design: none
- Statements about existing code the design relies on: F-12, F-17 to F-25 true; F-23 corrected in SR-006

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-1, 2, 3) | Confirmed | None |
| UC-002 | Changed | Pass | Pass | Pass (DS-3, 7) | Confirmed | None |
| UC-003 | Changed | Pass | Pass | Pass (DS-4), except closing the iPhone's scanner | Needs Correction | AR-005 |
| UC-004 | Changed | Pass | Pass | Pass (DS-5); the same scanner | Needs Correction | AR-005 |
| UC-005 | Changed | Pass | Pass | Pass (DS-1) | Confirmed | None |
| UC-006 | Changed | Pass | Pass | Pass (DS-1, 7) | Confirmed | None |
| UC-007 | Changed | Pass | Pass | Pass (DS-6) | Confirmed | None |
| UC-008 | Passing through, new words | Pass | Pass | Pass (DS-3) | Confirmed | None |
| UC-009 | Passing through | Pass | Pass | Pass (DS-5) | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `ui-ux-spec.md` | Pass | Pass | Pass | Pass | Pass | None. The share sheet's sentence uses its approved words (D-9) |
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
| K5 node's route | Pass | Pass | Pass | Pass | Pass: its types have one file | Pass |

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
| DS-4 | Primary | Pass | Pass | Pass | Pass | Pass: both programs that classify shared text are drawn | Pass | N/A | Pass |
| DS-5 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-6 | Bounded local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-7 | Primary | Pass | Pass: names whose frame takes the request | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Program | Pass | Pass: the key leaves it only as a picture | Pass | Pass | |
| `PrivateNetworkPhones` | Pass | Pass: the window stays private | Pass | Pass | |
| Extension contract | Pass | Pass | Pass | Pass | |
| `AddedNodeOffer` (phone apps) | Pass | Pass | Pass: says "not on the VPN"; going past it is forbidden | Pass | AR-003 resolved |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tell core about a device | Pass | Pass: beside `deviceRemoved` | N/A | Pass | `node/extensions/server-parts/server-part-host.ts:34` |
| Paired phones | Pass | Pass: `PairedDeviceService.privateNetworkDevicesOf` | N/A | Pass | |
| Lifetime of a code; port forms in the panel | Pass | Pass | N/A | Pass | |
| Drawing in the program | Pass | N/A | Pass | Pass | the notices tool lists the new module's license |
| What shared text is, iPhone | Pass | Pass: `SharedTextAction` extended | N/A | Pass | |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| 30 minutes: code, offer | `ts:server/codes.go:15`; `ADDED_PHONE_WINDOW_MS` in `node/private-network/private-network-phones.ts` | Separate | Pass: a shorter life of a code would not touch the offer | None |
| Is the phone up to date? | program | One owner | Pass | None |
| Paired | core | One owner | Pass | None |
| Name of a phone | program; paired record | Separate | Pass | None. `namePhone` is called once, at pairing, so the number can't grow |
| Which button helps | `vpnPhoneStep`; page | Separate | Pass | None |
| When to look for the computer | `AddedNodeOffer` | One owner | Pass | None |

## Dependency Graph Verdict

Module graph of the current code: `scripts/module-cycles/check.mjs`, at `f6e7ad4146` (documents only since `92485b750e`): 5036 source files in 17 scopes, exit 0. Module pairs that import each other: 75 at folder depth 1, 219 at depth 2, 253 at depth 3; `autobyteus-web` 70 and `autobyteus-server-ts/src` 107 at depth 2. The change adds none.

The planned graph is explicit: `Pass`. The edges to `types/vpnPhones.ts` and from `SharedTextAction` to `WireGuardCode` are listed; `utils/phoneAccess` to any store is forbidden, and none exists today.

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No | `web/types/vpnPhones.ts` imports nothing, and no file in `web/types/` imports `utils/phoneAccess` or a component; `WireGuardCode` is in the same package as `SharedTextAction` | AR-002 resolved | Pass |
| An edge pointing back against a spine whose need none of Principle 11's cases resolves | No | core never calls an extension's action inside `phoneAdded` or `connectedPhones`; written as forbidden | | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No | | | Pass |
| A boundary bypass | No | | | Pass |
| A hidden dependency | No | the two functions join a context that exists | | Pass |
| An edge no spine step uses, or a missing edge where a spine step's owner has no way to get what it needs | No | `VpnGuide` gets "on the VPN" from `AddedNodeOffer` | AR-003 resolved | Pass |

Claims about imports: `N/A`. The design makes none beyond "pure" for `vpnPhoneStep`.

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `phoneAdded(device)`, `connectedPhones()` | Pass | Pass | Pass: device id; the provider is bound by core | Low | Pass |
| `PrivateNetworkPhones.added(provider, device)` | Pass | Pass | Pass | Low | Pass |
| `vpnPhoneStep(answer)` | Pass | Pass | Pass | Low | Pass |
| `VpnGuide.afterWireGuardCode`, `cantReach` | Pass | Pass | Pass | Low | Pass |
| First message's `open` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Program, extension, core, web app | Pass | Pass | Pass | Pass | |
| Phone apps | Pass | Pass | Pass | Pass | |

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
| Files listed | Pass | Pass | Pass | Pass | the share sheet, `SharedText.swift`, both `AddedNodeOffer` and `types/vpnPhones.ts` were added in SR-006 |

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

`Fail` for one walk, AR-005. The paths of the phone apps were walked again in round 2; the others are carried from ARCH-REV-001.

| Path | Result |
| --- | --- |
| UC-001: add, scan, Next, scan; one tap instead; page closed in between; Phone access off; app 1.5.20 | Pass |
| UC-001: core refuses `phoneAdded`; two windows; the address changes while the code shows | Pass |
| UC-002: five sentences, several phones, joined computer, no VPN | Pass |
| UC-003: scan, paste, share and link, both apps | Pass: no text is kept or shown; a text the sheet kept before the update is recognized too |
| UC-003: on the VPN without an offer, against not on the VPN | Pass |
| The user leaves while the app looks: back, opens a saved computer, taps the offer | Pass, both apps: the change of screen ends the look before the next one, or `connect`, begins |
| Scanner opened while the app looks, then closed without a code, Android | Pass: `closeScanner` draws the list again, and the list looks again |
| The same on the iPhone, from the list and from the guide's "Looking" screen | **Fail**: AR-005 |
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
- Review consequence: AR-001, resolved in SR-006

### `MP-002` — the open page fails to load, and the message names Tailscale

- Related approved requirement or established contract: REQ-005
- Relevant use case(s): UC-004
- Initiating basis kind: `System`
- Independent product-supported initiating trigger: none found that does not need a coincidence. The page is loaded right after the computer answered the status question, and nothing in the web app or the apps reloads it later
- Support evidence: `ConnectionDiagnosticMapper.pageLoadFailed` (Android, "Can’t reach …", "Check that Tailscale or your Wi-Fi is on"); `webViewLoadFailed` (iPhone, "connect Tailscale")
- Forward path: the connection has to break between the answer and the page load, or before a press on Retry on the page's own message
- Lifecycle preconditions and material consequence: a sentence that names Tailscale for a computer on the VPN
- Reachability: `Unclear`, unlikely
- Review consequence: no finding. SR-006 changed the sentence anyway (D-10), in files this change edits; harmless

### `MP-003` — the scanner is opened while the app looks for the computer, and closed again

- Related approved requirement or established contract: UIS-005 to UIS-007, state "Looking", whose one action is "Scan"; the offer on the node list (autobyteus-945), preserved
- Relevant use case(s): UC-001, UC-003, UC-004
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the phone is on the VPN; the user opens AutoByteus, taps Scan within the 3 seconds of the look, then closes the scanner with its own button
- Support evidence: Scan is on the list all the time and on the "Looking" screen by design; the scanner has a close button (`QRCodeScannerViewController.close`)
- Forward path: `lookForAddedNode` → `.looking` on the screen → `presentScanner` → by the new rule `addedNodes.cancel()`, which raises the generation and reports nothing → close → `presenter.dismiss` (`AppShellCoordinator.swift:224`), which shows the same screen again and starts nothing
- Lifecycle preconditions and material consequence: the screen below was never replaced. It keeps the spinner and "Looking for your computer on the VPN…", and the offer never comes, until the app goes to the background and back. Today the look goes on under the scanner and ends after 3 seconds
- Reachability: `Reachable` (read in the code, not run)
- Review consequence: AR-005

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### AR-005 (Medium; Design Walk): on the iPhone, closing the scanner leaves "Looking" on the screen

- **Type and scope:** `Design Impact`, `Within Approved Scope`; changes no approved behavior.
- **Protects:** UC-001, UC-003, UC-004, REQ-004; the offer on the node list as it works today.
- **Problem:** "The end of a look" ends the look when the iPhone's coordinator opens the scanner. The scanner lies over the screen there; it does not replace it. When it is closed without a code, or because the camera is not available, the list or the "Looking" screen is back as it was, with a look that will never answer. No rule says who looks again. Android has no such gap: its scanner replaces the screen and `closeScanner` draws the list anew.
- **Evidence:** `ios/AutoByteusMobile/AppShellCoordinator.swift:220-230`; `cancel()` in `ios/AutoByteusMobileCore/AddedNodeOffer.swift`; `ios/AutoByteusMobile/Start/StartViewController.swift:145-150`. Premise MP-003.
- **Required update:** complete the rule for the iPhone. The coordinator, which ends the look when it opens the scanner, also starts it again when the scanner closes without a result (close button, camera problem) and the screen below is the node list or a guide screen: the list looks again, the guide asks the same question again. Add this to the walk. In the same sentence, say what "Back from another app" does while the scanner lies on top: nothing until it closes, otherwise the guide or the repeated attempt would replace the screen and close the scanner under the user's hand.
- **Why proportionate:** one call in the place that already ends the look; it is what Android does today.

AR-001 to AR-004 are resolved; see the revision record.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 (carried from ARCH-REV-001) | None |
| 2 | `Data Contract And Persisted Data` | 10 (carried from ARCH-REV-001) | None |
| 3 | `Data-Flow Spines` | 10 | None |
| 4 | `Boundary Encapsulation` | 10 | None |
| 5 | `Ownership Overlap And Reuse` | 10 (carried from ARCH-REV-001) | None |
| 6 | `Dependency Graph` | 10 | None |
| 7 | `Interface Boundaries` | 10 | None |
| 8 | `Shared Structures` | 10 (carried from ARCH-REV-001) | None |
| 9 | `Owner-To-File Mapping` | 10 | None |
| 10 | `Removal And Legacy` | 10 (carried from ARCH-REV-001) | None |
| 11 | `Design Walk` | 8 | AR-005 (Medium) |

Overall: 9.8 / 10. Pass bar: 9.5 in every category.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

Not findings.

- **"Unless the look itself causes the change":** a look reports "Looking" at once, inside the call. A plain cancel in `setRoot` or `leaveCurrentScreen` would end the look that has just begun. Tests of the guide should cover that first step.
- **A renewed code with a changed address** goes on waiting for up to 30 minutes; accepted in the design.
- **The real WireGuard app** has not been part of any trial; AC-001, AC-003 and AC-008 cover it on the emulator.
- **The iPhone's share sheet** is best tried once with a made-up configuration in the simulator: the sheet's own code has no test of its own today, only `SharedTextAction` has.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.8 / 10; `Design Walk` 8 (AR-005)
- Notes: only the iPhone part of "The end of a look" and its walk need another look, unless something else changes.
