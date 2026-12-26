# Code Review Report — autobyteus-951: connecting a phone over AutoByteus VPN

Names: `W` the AutoByteus worktree, `E` the extensions worktree, `P` the VPN program's worktree, `T` this ticket folder.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `T/requirements-doc.md`
- Investigation Notes Reviewed As Context: `T/investigation-notes.md`
- Solution Revision Record Reviewed As Context: `T/solution-revision-record.md`
- Design Spec Reviewed As Context: `T/design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `ui-ux-spec.md` of `phone-vpn-path-951` (design repository), `T/design-review-report.md`, `T/implementation-handoff.md`
- Relevant Solution Revision IDs: SR-007
- Relevant Implementation Revision IDs: IR-001, IR-002, IR-003
- Code Review Revision Record: `T/code-review-revision-record.md`
- Current Code Review Revision ID: CRR-004
- Current Review Round: 3
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): since round 2 the merges of both bases and the contract number only: `W` `690a44f3e1..3de237791a` (merge `1b482c607b`, read as a remerge diff), `E` `a2e9622..1689baa`, `P` unchanged. The ticket's difference to its base is the same 88 files as before the merge; no ticket logic changed except the number. The results of rounds 1 and 2 stay valid for everything else
- Trigger: CR-951-03 fixed (IR-003), after CRR-003 (`api-e2e-test-review-report.md`)
- Prior Review Round Reviewed: 2 (CRR-002, Pass), and CRR-003 (Fail, CR-951-03)
- Latest Authoritative Round: 3
- API/E2E, delivery and failure-origin fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. Four programs in three repositories; the extension contract gets version 8; a stored file gets a field; keys are handled

## Review Scope

- Changed implementation and behavior reviewed: `P` `316b242..00d00b5`; `E` `3fead52..a2e9622` (round 2: `59f9159..a2e9622`); `W` `5d49ccd301..f257b76360` without `tickets/`; round 3: the merges with `origin/personal` `422c4228d3` and the extension's `main` `8c817ef`, and version 9
- Files / areas reviewed: every changed source file of the program, the extension (server part, page, texts), the node, the web app, the Android and the iPhone app with its share extension; the changed documents; the changed tests against their criteria
- Explicit exclusions: `tickets/`; code not on a changed path. Recorded checks IMP-01 to IMP-15 were not run again (the code they exercise did not change after them; IMP-02 was rerun on `a2e9622` by the implementer)

## Use Cases And Behavior Basis

- Approved requirements basis understood: each code has one home (DEC-004); the page notices the phone and leads on; an unused code leaves no phone; the phone app names the WireGuard code and gives advice that fits the address
- Design spec's use cases and production paths verified against the implementation: DS-1 to DS-7, K1 to K5
- Design review report and round confirmed: ARCH-REV-003, Pass, no open finding
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `newPhone` (`E ui/phone.js:79`) → `addPhone` (`server/index.mjs`) → `Server.AddPhone` (`P server/devices.go`) → `phoneAdded` awaited → `PrivateNetworkPhones.added` → answer. `followPhone` ignores an answer asked before the code (`since`). A failing `phoneAdded` fails the action; the next code replaces the unseen one | |
| UC-002 | Confirmed | `GET phones` → `vpnPhoneStep` → sentence and one button; the link opens the panel through `ExtensionPageFrame.takeOpen`, once | |
| UC-003 | Confirmed | Both apps: `WireGuardCode.matches` first in `NodeConnectionFlow.connect` → `VpnGuide.afterWireGuardCode`; iPhone share sheet: `keepsText` false, nothing stored or shown | |
| UC-004 | Confirmed | `ConnectionWay` + on the VPN or not → `CantReachReason.unanswered`; offer first; Tailscale named for Tailscale addresses only | |
| UC-005 | Confirmed | Amber box and "How to open it" in the panel; `changePhonePort` opens the form there whatever the page reports; `savePort` → `newPhone` makes the new code | |
| UC-006 | Confirmed | `renew` → `newPhone(id)` in the row; `old` until the new code is used (`CodeUntil`), then `back`, or `on` with Next when never paired | |
| UC-007 | Confirmed | `freeNameLocked`; `dropPhonesLocked` and `dropEndedPhonesLocked`, after the handshakes are noted; `Unused()` keeps every phone that connected once | |
| UC-008 | Confirmed | `elsewhere` step; `phones` is `[]` on a joined computer | |
| UC-009 | Confirmed | Other tabs and `PhoneCodeBlock`'s other layout unchanged; refusals that are answers go the old way (`answeredReasonFor`) | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal Or Event | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-005, UC-006, REQ-006, UIS-001 | `User` | Owner | Give a phone a code, and take another port because the router's is taken | The phone's panel: How to open it › Change the port | `Normal` | Address changed or the domain provider does not answer → the page says so and still offers Add a phone / New code → the panel shows the amber box, since no device came in from outside → Change the port | The port form in place, then a new code | UIS-001 "Change the port, in place"; UXJ-008; AC-006; the page offers the buttons in these states by design (`openAsked`, `server()`) | `Supported Explicit Edge Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CG-1 (round 1) | "Change the port" in a phone's panel closes the panel and opens nothing while the page reports a problem | SC-1 | The owner, while his domain provider is not answering or after his home address changed. One condition; after that he presses only what the page offers him | `changePort` takes the in-panel way only without any problem; else `openForm('', 'port', 'port')` closes the phone's panel, and the port form is drawn only in the blue note, which is hidden in these states | `T/evidence/CRR-001-probes.txt` 1 | `Promote` | This ticket | CR-951-01, resolved |
| CG-2 | A test's last steps assert nothing | Engineering contract: tests prove what they say (`TESTING.md`) | N/A | The comment names a case (the phone removed while its new code is open) that the test neither sets up nor checks | `E tests/private-network-autobyteus.test.mjs:579-581` | `Promote` | This ticket | CR-951-02, resolved |
| CG-3 | A finished "is back on your VPN" panel hides the two Add buttons when the phone is removed in another window | UC-006 | Needs a second window on the same settings page, and the finished panel left open in the first | The panel has no row to stand in; a reload brings the buttons back | Same probe harness | `Reject` | | Too unlikely for a rule of its own |
| CG-4 | "Phone is connected to …" may keep the old name "Phone" | UC-001 | Needs the page's question to fall into the few milliseconds between pairing and naming | A wrong name in a sentence until Close; the list is right after 2 s | Read in `private-network-phones.ts` `paired`, `followPhone` | `Reject` | | A timing coincidence |
| CG-6 | On another network the open panel offers no port change | UC-005, REQ-006 | The owner takes his laptop away while a phone's code is open | A save there would make that network the computer's home and pin the address (`P server/address.go`, `setPublic`); the page adds no phone from there. The box at the top says why, the instructions stay | Read in `P`; page test "a problem that comes up…" | `Reject` | | The right answer: offering it would do harm |
| CG-7 | While the domain provider refuses the password, a saved port makes no new code | UC-005, REQ-006 | The owner changed the password at his provider and now wants another port | `SetAddress` sends the update first and refuses the whole save (`DOMAIN_REFUSED`), as in 0.1.0. The sentence stands under the form, the code stays valid, and the box at the top offers "Enter password" | Read in `P server/address.go:108-111`; page test with `domainRefused` | `Reject` | | He is told the reason and has the way on beside it |
| CG-8 (round 3) | From version 8 an extension may bring agents tools and skills: does AutoByteus VPN at 9 now turn up on the agent pages? | UC-009, D-6 | Every owner of the VPN who opens an agent's page | No. The rows need at least one tool or skill (`bringsAgentKit` in `autobyteus-web/utils/extensionKit.ts`); the package has neither, so its kit is empty and no row shows | `AgentExtensionsField.vue` `rows`; `extension-description.ts:166`; `packaged-skill-folders.ts:46` | `Reject` | | The two versions do not touch each other |
| CG-9 (round 3) | The store's `readList()` now only calls `refresh()` | UC-002, and the base's agent pages | Every owner who opens an agent's page | `refresh()` binds to the window's node first, so the three agent-page callers get what the base gave them; `readList` keeps its name and its meaning (no catalog fetch, no polling) | `extensionsStore.ts`; IMP-13 | `Reject` | | One owner of the binding instead of three copies |
| CG-5 | The extension's checksums are placeholders | Release contract | N/A | Install refuses instead of taking an unchecked program | `server/index.mjs` `programSource`; test "the package's own pins" | `Reject` (as a finding) | | Known and safe; a release step, see Residual Risks |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Pass` | All paths traced above hold, refusals and failing steps included; CR-951-01 resolved | |
| Matches approved supplemental artifacts | 1 | `Pass` | Texts of UIS-001 to UIS-007, D-7, D-9 and D-10 compared in both languages: equal. "Change the port, in place" holds, picture IMP-11 | |
| Data contract followed | 2 | `Pass` | Version 9 in both repositories (design, release order step 2); the base's 8 keeps its meaning, checked line by line in code, tests and documents; versions 6 to 8 answer `onNetwork`. K1 `state.go`; K2 `Phone`, `PhoneState`; K3 `PrivateNetworkContext`, `phoneOf`; K4 `followPhone`; K5 `PhoneSetupPhones`. `node` on the page's answer is between the page and its own server part | |
| Persisted-data decision followed | 2 | `Pass` | `codeUntil,omitempty`; a 0.1.0 file is read as it is; `namePhonesApart` at open; no migration | |
| Reusable owned structures | 2 | `Pass` | `types/vpnPhones.ts`, `ConnectionWay` in each app | |
| Shared-structure tightness | 2 | `Pass` | One `state` instead of `onNetwork`; `VpnPhoneStep` has a kind and its phones | |
| Data-flow spines preserved | 3 | `Pass` | DS-1 to DS-7 in the design's order; the end of a look sits in one place per app (`leaveCurrentScreen`; `setRoot` and `presentScanner`) | |
| Off-spine concerns | 3 | `Pass` | `codes/qr.go`, `ConnectionAdvice` | |
| Design health assessment preserved | 4 | `Pass` | No second owner appeared | |
| Ownership boundaries | 4 | `Pass` | The program owns keys, names and the code's end; core owns the offer's 30 minutes; the page owns the panel's state | |
| Existing capability reuse | 4 | `Pass` | `portSteps`/`portForm` shared by note and panel; `AddedNodeOffer` stays the only look | |
| Repeated coordination | 4 | `Pass` | `VpnGuide` serves both UC-003 and UC-004 | |
| No unjustified duplication | 4 | `Pass` | Android and iPhone keep twins by the apps' convention | |
| Empty indirection | 4 | `Pass` | None added | |
| Authoritative Boundary Rule | 4 | `Pass` | The web app uses the node's route only; the node asks the role only | |
| Dependency graph | 5 | `Pass` | Module checker: 0 new reciprocal pairs, also after the merge (IMP-12). The design's forbidden edges read one by one: none exists; `utils/phoneAccess` imports a type only | |
| Visible dependencies | 5 | `Pass` | The two new `ctx.privateNetwork` functions reject until the node is composed | |
| Interface clarity | 6 | `Pass` | `phoneAdded(device)`, `connectedPhones()`, `phoneDevices()`, `statesPhones()` | |
| Separation of concerns | 7 | `Pass` | The panel got its own `phone.js`; the advice left the coordinators | |
| File placement | 7 | `Pass` | | |
| Layout | 7 | `Pass` | | |
| Naming | 8 | `Pass` | GLOSSARY "Added phone" follows the change | |
| Patch-on-patch control | 9 | `Pass` | Clean replacement | |
| Test scenarios and assertions | 11 | `Pass` | The port change in the panel is tested under every value of `problem` that shows it, `portInUse` and `anotherNetwork` coming up with the panel open included; the removed phone is set up and asserted | |
| Test fixtures and structure | 11 | `Pass` | One page harness, extended | |
| No stale tests | 11 | `Pass` | `add` and POST cases replaced | |
| Test plan: changed tests outside the picked groups | 11 | `Pass` | None | |
| Test plan: folder and name of new tests | 11 | `Pass` | `ExtensionPageFrame.spec.ts` (`extensions`), `vpnPhoneStep.spec.ts` (`phone`), the apps' new tests | |
| Test plan: catalog | 11 | `Pass` | IMP-12, after the merge: 3797 files in 66 groups, OK | |
| API/E2E readiness | 11 | `Pass` | The probes in `T/probes/` can be used again | |

## Source File Size And Structure Audit (If Applicable)

Files over 220 changed lines, or near 500:

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `E server/index.mjs` | 481 | 498 | `Pass` | `Pass` (40) | One self-contained module, by contract | Good | None | The next addition needs a second file |
| `E ui/page.js` | 411 | 461 | `Pass` | `Pass` | Panel split out | Good | None | None |
| `E ui/phone.js` | new | 92 | `Pass` | `Pass` | One panel | Good | None | None |
| `W MainActivity.kt` | 449 | 494 | `Pass` | `Pass` (92) | Screens only; decisions are in `VpnGuide` and `ConnectionAdvice` | Good | None | The next screen needs a split |
| `W AppShellCoordinator.swift` | 263 | 353 | `Pass` | `Pass` (149) | The scanner's rule has its design-given home here | Good | None | None |
| `W VpnPhoneSetup.vue` | 236 | 160 | `Pass` | 250 changed lines (86 added, 164 removed); judged: no split needed | One tab, one rule in `vpnPhoneStep` | Good | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | Reading `onNetwork` of versions 6 and 7 to find a pairing phone is the approved K3 |
| No legacy old-behavior retention in changed scope | `Pass` | POST route, core's `addPhone` and the old texts are gone |
| Dead code removed in the touched files and modules | `Pass` | Removed names searched: no reader left; every `phoneVpn.*` text is used |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done with the change
- Why: contract version 8, the new path for a phone
- Files or areas likely affected: `extensions.md`, `private_network.md`, `remote_access.md`, `settings.md`, `docs/private_vpn.md`, the apps' and the program's README; read and correct

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | `Confirmed` | Handled in `SharedTextAction` and `ShareViewController` |
| MP-002 | `Confirmed` | Texts changed in both apps, harmless |
| MP-003 | `Confirmed` | `scannerClosedWithoutCode` |

New or reclassified: None.

## The Implementer's Questions

1. His choices under "Important Assumptions": all six are accepted. (1) follows the design and UIS-006. (2) an iPhone app can open no WireGuard. (3) the field stays between the page and its own server part. (4) follows REQ-006. (5) is accepted, now with the two limits of IR-002 (CG-6, CG-7). (6) is the behavior of 0.1.0.
2. Release placeholders: safe, an install refuses. The pin test accepts them only while no full set is there.
3. Sizes: inside the limit; see the audit.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 10 / 10, no open finding. Pass bar 9.2 in every category: met. CR-951-01 to CR-951-03 are resolved in the current code.

## Findings

No open finding.

### Prior findings, resolved

- **CR-951-01** (High, category 1), "Change the port" in a phone's panel closed the panel and showed nothing while the page reported a problem: **Resolved**. The panel's link has its own id and action (`E ui/page.js`, `changePhonePort`), without a condition on the page's problem; `portSteps` gets the id from its caller, so the note and the "port in use" box keep `changePort`. The form cannot stand twice on the page: `openForm` closes a phone's panel and `newPhone` closes every other
- **CR-951-02** (Low, category 11), a test ended with steps that check nothing: **Resolved**. The phone is removed under its open new code; the case asserts that the panel is gone and both Add buttons are back, and fails without the rule (IMP-11)
- **CR-951-03** (High; the base took contract version 8): **Resolved** in round 3. This ticket's part is version 9 in both repositories. The released beta 13's own extension manager refuses Install and Update of the packed 1.1.0 and keeps 1.0.0; the merged one offers it (`evidence/IMP-14-version-9-refusal.txt`). The six conflicts are resolved with both sides kept, and the merge's rerun plan covers the four places where the sides meet (IMP-12 to IMP-15)

## Follow-ups

- Follow-ups this review added: None

## Classification

N/A (`Pass`)

## Recommended Recipient

- `/api_e2e_engineer`

## Residual Risks

- Delivery puts the five real checksums in after `vpn-v0.2.0` and makes the pin test strict again; the catalog entry goes to 1.1.0 with it. **Before the merge the contract number is read again**, in `origin/personal` and in the extension's `main`: it was taken once already. At `41c3abd729` and `8c817ef` it is free, and a trial merge is clean.
- Not run yet at version 9: the way with a phone (IMP-15 had none, so the node read an empty list), and the update from 1.0.0 to 1.1.0. API/E2E proved both at version 8.
- Only on the user's side: a real phone, an iPhone on the VPN, a connection from outside.
- The design spec still says "version 8" in K3 and D-6; its release order step 2 is what holds.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10 / 10, every category 10
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: all findings are resolved; the package may go on to API/E2E for what the merge's rerun plan reaches
