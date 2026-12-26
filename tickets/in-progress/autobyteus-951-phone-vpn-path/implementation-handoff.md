# Implementation Handoff — autobyteus-951: connecting a phone over AutoByteus VPN

Status: **back to code review after `CRR-001`** (IR-002). 2026-12-26.

Short names used below:

| Name | Path | Branch | Change since | Head |
| --- | --- | --- | --- | --- |
| `W` (AutoByteus) | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-951-phone-vpn-path` | `codex/autobyteus-951-phone-vpn-path`, target `personal` | `5d49ccd301` | product code `e88aea7451`..`1623e3391a`; documents after it |
| `E` (extension) | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-951-phone-vpn-path` (`AutoByteus/autobyteus-extensions`) | `codex/autobyteus-951-phone-vpn-path`, target `main` | `3fead52` | `a2e9622` |
| `P` (VPN program) | `/Users/normy/autobyteus_org/autobyteus-network-worktrees/autobyteus-951-phone-vpn-path` (`AutoByteus/autobyteus-tailscale`) | `codex/autobyteus-951-phone-vpn-path` | `316b242` | `00d00b5` |
| `T` (ticket folder) | `W/tickets/in-progress/autobyteus-951-phone-vpn-path` | | | |

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large, High) and passed, 10/10, no open finding (ARCH-REV-003 on SR-007, reviewed at `5d49ccd301`).
- Requirements doc: `T/requirements-doc.md`
- Investigation notes: `T/investigation-notes.md`
- Solution revision record: `T/solution-revision-record.md`
- Design spec: `T/design-spec.md`
- Supplemental task artifacts: the binding UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-vpn-path-951/ui-ux-spec.md` (pictures in `visual-references/` beside it); `T/evidence/SD-02-phone-codes.txt` and `T/probes/phone-codes/`; `T/evidence/SD-01-wireguard-inside-the-app.txt`; `T/follow-ups.md`
- Design review report: `T/design-review-report.md`
- Architecture review revision record: `T/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `T/code-review-report.md`, `T/code-review-revision-record.md` (CRR-001), `T/evidence/CRR-001-probes.txt`

## Current Implementation Summary

The WireGuard code moved from Phone Setup to the VPN extension's page. All of the design is built in the three repositories.

- **Program:** draws the phone's code itself and returns it as rows; a code lasts 30 minutes and an unused phone is dropped; a phone with an unused code is `old`; two phones never share a name; the state `phones` answers replaces `onNetwork`.
- **Extension 1.1.0, contract 8:** "Add a phone" and "New code" open a panel on the page; the server part tells core `phoneAdded(device)` and adds `paired` from `connectedPhones()`; `add=phone` / `renew=` links.
- **Node:** version 8 with the two functions; core no longer makes a WireGuard code; `POST /rest/private-network/phones` is removed; `GET` answers `outdated`, `state`, `paired`.
- **Web app:** Phone Setup's VPN tab says the next step and shows only AutoByteus's code; D-7's "Update first"; the store binds to the window's node at every read.
- **Phone apps (Android, iPhone):** recognise a WireGuard code (yes or no only), look for the computer from the scan and from "Can't reach", advise by the kind of address; the iPhone share sheet keeps and shows nothing of such a code.
- **Documents:** `W/docs/private_vpn.md` ("Add a phone", "When a device does not connect"), `W/GLOSSARY.md` (*Added phone*), module docs, app READMEs, extension and program READMEs.

- Implementation cycle: `Rework` (IR-002: the two findings of CRR-001, extension only)
- Implementation revision record: `T/implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-007`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: CR-951-01, CR-951-02

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: design spec, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: three repositories and five programs; the frozen extension contract gained version 8; the place that opens a phone's one-time offer moved. Neither escalation trigger fired: no further field in the contract between core and extension, and core knows no WireGuard key.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Add a phone on the extension's page; then AutoByteus's code in Phone Setup | `E` `ui/phone.js` → `server/index.mjs` `addPhone` → `P` `internal/vpn/server/devices.go` (drawn by `internal/vpn/codes/qr.go`) → `ctx.privateNetwork.phoneAdded` → `autobyteus-server-ts/src/private-network/private-network-phones.ts`; Next → `autobyteus-web/components/settings/phone/VpnPhoneSetup.vue` | Built; walked in IMP-09 with the real WireGuard app |
| UC-002 | Phone Setup first: its code is the main action when a phone waits for AutoByteus | `GET /rest/private-network/phones` → `stores/vpnPhonesStore.ts` → `utils/phoneAccess/vpnPhoneStep.ts` (one rule) → `VpnPhoneSetup.vue` | Built; unit cases for each sentence; most walked in IMP-09 |
| UC-003 | WireGuard code given to AutoByteus: offer, or what to do; key never shown or kept | `WireGuardCode` + `VpnGuide` + `NodeConnectionFlow` in both apps; iPhone `SharedText.swift`, `ShareViewController.swift` | Built; Android in IMP-06/09 (text shared to the app), iPhone in IMP-08 (share sheet, and shared text and a scan result through the UI-test hooks). Typing or pasting into the address field and a camera scan were not exercised on screen |
| UC-004 | Older saved connection: offer first, advice by the kind of address | `ConnectionWay`, `ConnectionDiagnosticMapper` / `ConnectionDiagnostic`, `CantReach*`, `ConnectionAdvice`, `AddedNodeOffer` | Built. See "Important Assumptions" 1 and 2 |
| UC-005 | Port never reached: the page names the likely cause | `E` `ui/page.js`, `ui/phone.js`, from `portProven`; a new port makes a new code at once | Built; amber warning seen in IMP-02/09 |
| UC-006 | New code in the phone's row; Next if AutoByteus was never connected | `ui/page.js` row link → `ui/phone.js` (`renew`) → `P` `devices.go`, `view.go` (`old` until used) | Built; walked in IMP-09 |
| UC-007 | Every row can be told apart; an unused code leaves no phone | `P` `internal/vpn/server/{devices,watch,view}.go`, `state/state.go` (`codeUntil`) | Built; program tests (IMP-01) |
| UC-008 | A joined computer shows AutoByteus's code, new words | `VpnPhoneSetup.vue` (`server.here` false) | Built; component spec only, page not rendered for a joined computer |
| UC-009 | Other ways unchanged; "Can't reach" follows D-10 | other tabs untouched; `ConnectionWay` in both apps | Preserved; web specs and both apps' tests |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `P`: `internal/vpn/server/{devices,view,watch,server}.go`, `internal/vpn/codes/qr.go`, `internal/vpn/state/state.go`, `internal/vpnprogram/phonecodes_test.go`
- `E`: `private-network-autobyteus/server/index.mjs`, `ui/phone.js` (new), `ui/page.js`, `ui/texts.js`
- `W` node: `src/private-network/{private-network-phones,private-network-role}.ts`, `src/extensions/server-parts/server-part-host.ts`, `src/extensions/domain/extension-description.ts`, `src/api/rest/private-network.ts`, `src/compositions/private-network-composition.ts`
- `W` web: `components/settings/phone/{VpnPhoneSetup,PhonesPanel,PhoneCodeBlock}.vue`, `utils/phoneAccess/vpnPhoneStep.ts`, `stores/{vpnPhonesStore,extensionsStore}.ts`, `types/vpnPhones.ts`, `components/settings/{ExtensionsManager,extensions/ExtensionPageFrame}.vue`, `services/extensions/extensionPageBridge.ts`
- `W` apps: new `VpnGuide`, `WireGuardCode`, `ConnectionWay`, `ConnectionAdvice` in each; `MainActivity.kt`, `AppShellCoordinator.swift`

## Important Assumptions

Choices made during implementation; please check them.

1. **The apps look for the computer on every unanswered kind of address when the phone is on the VPN**, VPN addresses included. The design spec says so; the design reference page skips the look after a failure of a VPN address. The design spec was followed.
2. **iPhone keeps `offersTailscale`** (only for "Tailscale is off"): the iPhone app can only open Tailscale. Android offers the app that fits the address.
3. **The extension's `page` answer has one field more than K4 names:** `node` (this computer's VPN name, from the role's `status`), for the sentence "{phone} is connected to {node}". It is between the page and its own server part, not the contract with core.
4. Amber port warning whenever `!portProven`. On a Mac, "How to open it" includes the line "This Mac may then ask…".
5. Changing the port in the panel makes a new code at once; the panel closes if the saved port is in use. On another network the panel offers no port change: what is saved there would become the computer's home (`P` `internal/vpn/server/address.go`, `setPublic`), and no phone is added from there. While the domain provider refuses the password the program takes no change, so the form opens and the save shows that refusal under it, with the code kept. A renew panel closes if its device disappears.
6. A port that another program holds stays reported as "not running" until the VPN is turned off and on or the port is changed, as with 0.1.0 (IMP-09 step 14).

## Known Risks

- **Release placeholders (for Delivery):** `E` `server/index.mjs` pins the program's five checksums as `'not-released-yet'`, which refuses to install. The pin test was strict (each a SHA-256) and now also allows the placeholder: `tests/private-network-autobyteus.test.mjs`, "the package's own pins are five, of v0.2.0". **Put the real checksums in after `vpn-v0.2.0` and restore the strict assertion.** The catalog entry still says 1.0.0.
- **File sizes near the limit:** `E` `server/index.mjs` 498 non-empty lines (was 481), `ui/page.js` 461; `W` `MainActivity.kt` 494 (was 449). The next change to any of these needs a split.
- **Base moved:** `origin/personal` was at `6a9444ac13` when fetched for IR-002. `git merge-tree` is clean; only `GLOSSARY.md` is changed on both sides. Not merged. Its contract versions are still 1–7; read them again right before the merge (design, Change Sequence 2).
- The joined run used a build of the program whose two address services point at a closed local port. No router, NAT, cloud firewall or domain name was part of any check.

## Task Design Health Assessment Implementation Check

The design spec has no section under this name; the reviewed assessment is the verdict in `T/design-review-report.md` ("Task Design Health Assessment Verdict").

- Reviewed change posture: behavior change that moves an ownership (the WireGuard code belongs to the extension).
- Reviewed root-cause classification: the code was in Phone Setup, away from its owner (DEC-004; F-20, F-22).
- Reviewed refactor decision: `Refactor Needed Now` (the code moves now); FU-001 deferred.
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: Removal Plan carried out (below); `VpnPhoneSetup.vue` is smaller (+86/−164).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. `onNetwork` is still accepted from extensions of contract 6 and 7, and `openPage`'s `device` is still accepted and ignored, both as the design says (K3, D-7): the frozen contract, not a second path added here.
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the design's Removal Plan checked by search: role call `addPhone` in core, the POST route, `vpnPhonesStore.add`, `AddedPhoneCode`, the `renew` query in Phone Setup, the unread `phoneVpn.*` texts, `qrText` in the program's answer)
- Dead code found elsewhere, added to `follow-ups.md`: None (FU-003 is a display fault, not dead code)
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle: `None`
- Changed source implementation files stayed within size guardrails: `Yes` (none above 500; see Known Risks)

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: "Persisted Data"
- Implementation follows the approved decision: `Yes`. `network.json` has one optional field, `codeUntil`. Paired phones and saved connections on phones are unchanged; a connection's kind is derived from its address.
- Direct-use evidence: `P` `internal/vpnprogram/phonecodes_test.go`, `TestAFileOfTheFirstVersion` (IMP-01): a 0.1.0 file without `codeUntil`, with two equal names and an unused phone.
- Deviation: `None`

## Environment Or Dependency Notes

- New Go dependency `rsc.io/qr` (BSD), in the notices list.
- **The user's own AutoByteus VPN program is running on this Mac** (under `/Users/normy/.autobyteus/server-data/extensions/`). Do not stop or touch it, and do not end programs by name. Use your own data folder and a spare port.
- Android unit tests had one failure before this ticket (`MainActivityManifestTest`: `RECORD_AUDIO` missing from its list); fixed in its own commit, `1b5268f539`.
- On the emulator, Android does not deliver a second shared text to an app that is already open (unchanged launch rules): force-stop the app before sharing again (`T/probes/joined-run/README.md`).
- The node needs the built SDK packages' `dist/` folders; without them it does not start.

## Test Impact Plan

Written before the AutoByteus code changed, from `TEST-CATALOG.md`; rows added as the change grew are marked "added".

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `extensions` | contract version 8, two server-part host functions, settings page, page bridge, extensions store | 3 |
| `remote-collaboration` | `private-network` role, phones service, REST routes | 3 |
| `remote-access` | Phone Setup's VPN tab (`components/settings/phone/`) | 3 |
| `phone` | new `utils/phoneAccess/vpnPhoneStep.ts` | — |
| `web-shell` | localization catalogs | — |
| `android-app` | Android app changes | 3 |
| `ios-app` | iPhone app and share extension changes | 3 |
| `others` | every ticket | — |

Unaffected areas:

- No change to computers or desktop control; their tests take the newest contract version from the code, or use a version that stays supported: `computers`, `desktop-control`.
- No route is added and the route table names none of the removed ones: `node-access`.
- The composition gains two functions on an existing object; no startup order, migration or constructor input of a server owner outside `private-network` changes: `server-lifecycle`, `migrations`, `projects`, `app-runtime`, the runtime groups, `agent-runs`, `teams`, `orgs`, `collaboration`, `run-history`.
- No shared GraphQL type, run status, prompt, tool list or storage owner changes: every other group.

Search (in the repository, `tickets/` left out):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `addPhone`, `AddedPhoneCode`, `PhoneCode`, `onNetwork`, `qrText`, `VpnPhones`, `useVpnPhonesStore`, `VpnPhoneSetup`, `openPage`, `connectExtensionPage`, `ExtensionPageFrame`, `useExtensionsStore` | `git grep -nowE "<names>" -- '*.test.ts' '*.spec.ts' '*.mjs' '*.py'` | the server and web tests below |
| `SUPPORTED_CONTRACT_VERSIONS`, the version list | `git grep -nE "SUPPORTED_CONTRACT_VERSIONS\|contractVersion"` | only computed uses (`max + 1`) and fixtures at supported versions |
| `private-network/phones`, `deviceRemoved` | `git grep -n` | `added-phone-routes.e2e`, `extension-parts.test`, `extension-manager.test` |
| `AddedNodeOffer`, `CantReach*`, `offersTailscale`, `pageLoadFailed`, `webViewLoadFailed`, `SharedTextAction`, `NodeConnectionFlow`, `ConnectionDiagnostic` | `git grep -nE` in the two apps' test folders | the app tests below |

Hits that are only a name in common, left alone: `runtime-translations.test.ts` (Codex `openPage`), `peer-pairing.test.ts` and `peer-client.test.ts` (a local `onNetwork`), `TokenUsageRunDetailsView.spec.ts`, `application-listing-probe.mjs`, `integrations-page-probe.mjs`, `controlled-node-pair-record.integration.test.ts` (a local `openPage`), `PhonesPanel.spec.ts` and `phoneAccessStore.spec.ts` (`qrText` of AutoByteus's own code).

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/private-network/private-network-role.test.ts` | `remote-collaboration` | Needs Update | AC-007, AC-008 | `addPhone` leaves core; `phones` answers `state` from version 8, `onNetwork` before |
| `…/tests/unit/private-network/private-network-phones.test.ts` | `remote-collaboration` | Replace (`add` cases) / Add | AC-001, AC-002 | `added` and `connectedPhones`, `outdated`, pairing with an older extension |
| `…/tests/unit/private-network/{found-nodes,node-info}.test.ts` (added) | `remote-collaboration` | Needs Update | — | their phone fakes lose `add` |
| `…/tests/e2e/private-network/added-phone-routes.e2e.test.ts` | `remote-collaboration` | Needs Update | AC-001, AC-002, AC-004 | the window opens without the POST route; new GET shape |
| `…/tests/unit/extensions/extension-parts.test.ts` | `extensions` | Needs Update / Add | AC-001 | the two functions, bound to the calling extension |
| `…/tests/unit/extensions/extension-manager.test.ts` | `extensions` | Needs Update | — | its access fake must stay complete for the type gate |
| `…/tests/unit/extensions/extension-availability.test.ts`, `…/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` | `extensions` | Still Valid | — | compute the newer version |
| `…/tests/unit/application-platform/application-required-extension-service.test.ts`, `…/tests/e2e/applications/app-pages/application-required-extensions.e2e.test.ts` | search hit | Still Valid | — | compute the newer version |
| `autobyteus-web/components/settings/phone/__tests__/VpnPhoneSetup.spec.ts` | `remote-access` | Replace | AC-001, AC-002, AC-008 | the tab no longer makes a WireGuard code; UIS-003 states |
| `autobyteus-web/components/settings/phone/__tests__/PhonesPanel.spec.ts` | `remote-access` | Still Valid / Add | AC-010 | other tabs unchanged; the switch's place |
| `autobyteus-web/utils/phoneAccess/__tests__/vpnPhoneStep.spec.ts` | `phone` | Add | AC-002 | the one rule for what the tab says |
| `autobyteus-web/services/extensions/__tests__/extensionPageBridge.spec.ts` | `extensions` | Needs Update | AC-001 | `openPage.device` ignored; first message carries `open` |
| `autobyteus-web/components/settings/extensions/__tests__/ExtensionPageFrame.spec.ts` | `extensions` | Add | AC-008 | `add` / `renew` read once, by the named extension's frame only |
| `autobyteus-web/components/settings/__tests__/extensions/ExtensionsManager.spec.ts` | `extensions` | Needs Update / Add | AC-001 | a link with `add=phone` or `renew=` |
| `autobyteus-web/stores/__tests__/extensions/extensionsStore.spec.ts` | `extensions` | Needs Update / Add | AC-008 | the store binds to the window's node at every read |
| `ExtensionCard`, `ExtensionDialogs`, `NodeRow`, `OwnVpn`, `OwnerRunVpn`, `PrivateNetworkCard`, `EngineRestartDialog`, `WindowsSetup`, `managedComputersStore` specs | search hits | Still Valid | — | consumers of the extensions store; run because the store changes |
| `autobyteus-web/stores/__tests__/phone/phoneAccessStore.spec.ts` | `phone` | Still Valid | AC-010 | AutoByteus's own code is unchanged |
| Android `ConnectionDiagnosticMapperTest`, iOS `CantReachReasonTests` | app groups | Needs Update | AC-005 | advice by the kind of address |
| Android `AddedNodeOfferTest`, iOS `AddedNodeOfferTests` | app groups | Needs Update / Add | AC-003 | `NotOnVpn` |
| Android `NodeConnectionFlowTest`, iOS `NodeConnectionFlowTests` | app groups | Needs Update / Add | AC-003 | a WireGuard code; the attempt goes with a failure |
| Android `NodeReachabilityTest`, `OpenPageStateTest`, `AutoByteusMobileShellSmokeTest`; iOS `NativeNodeNameReadsTests`, `AutoByteusMobileUITests` | app groups | Still Valid | — | use the changed types only in passing; all ran |
| Android `MainActivityManifestTest` (added) | `android-app` | Needs Update | — | baseline fault: `RECORD_AUDIO` |
| iOS `SharedTextActionTests` | `ios-app` | Needs Update / Add | AC-003 | `wireGuardCode` without text |
| New: `WireGuardCode`, `ConnectionWay`, `VpnGuide` tests, both apps | app groups | Add | AC-003, AC-005 | new owners |
| `P` `internal/vpnprogram/*_test.go`, `internal/vpn/codes/codes_test.go` | outside the catalog | Needs Update / Add | AC-006–008 | the program's own repository |
| `E` `tests/private-network-autobyteus.test.mjs` | outside the catalog | Needs Update / Add | AC-001, AC-008 | the extension's own repository |
| `E` same file: "Change the port" from a phone's panel under each problem (added, CRR-001) | outside the catalog | Add | AC-006 | CR-951-01: no case had a problem set; the panel's button also gets its own id, so the existing port case changes |
| `E` same file: the phone removed while its new code stands in its row (added, CRR-001) | outside the catalog | Needs Update | AC-008 | CR-951-02: the steps asserted nothing |

- Selected to run: IMP-01 to IMP-11

### Added for CRR-003: the base took contract version 8 (written before the merge)

Merge `origin/personal` `422c4228d3` into `W` and `origin/main` `8c817ef` into `E`; this ticket's part becomes version 9. The base changed no file under `autobyteus-android/` or `autobyteus-ios/`, no lockfile, and nothing of `P`. Its catalog adds `tests/integration/extensions/` to `extensions` and drops the group `desktop-control`.

| Test Path Or Case | Group | Decision | Plan Group | Reason |
| --- | --- | --- | --- | --- |
| `…/tests/unit/extensions/`, `…/tests/integration/extensions/`, `…/tests/e2e/extensions/` (live suites stay gated) | `extensions` | Needs Update (`extension-parts.test`) / Still Valid | 2, 4 | description and parts resolved by hand; the version list ends at 9 |
| `…/tests/unit/private-network/`, `…/tests/e2e/private-network/` | `remote-collaboration` | Needs Update (version 8 → 9) | 3 | the role reads the version; the base changed the package fixtures |
| web `components/settings/__tests__/extensions/`, `components/settings/extensions/`, `stores/__tests__/extensions/`, `services/extensions/` | `extensions` | Needs Update (store spec, resolved by hand) | 2, 3 | store and manager changed on both sides |
| web specs elsewhere that reach a changed web source (`vitest related`) | several | Still Valid | 4 | the incoming specs that use the extensions store |
| web `components/settings/phone/`, `utils/phoneAccess/` | `remote-access`, `phone` | Still Valid | 3 | Phone Setup reads the extensions store |
| `E` `tests/*.test.mjs` and `pack.mjs` | outside the catalog | Needs Update / Add | 2, 3 | version 9; the pack rules changed on main |
| New: the released 1.5.21-beta.13 code is given the packed 1.1.0 package and must refuse it | outside the catalog | Add (probe), plus the version pin in `E`'s test | CR-951-03 | D-6: "Needs a newer AutoByteus" |

## Checks Run

Evidence files are in `T/evidence/`. These are implementation checks, not API/E2E sign-off.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `go test ./... -count=1`; gofmt, vet (3 OSes), 5 cross builds; CI | `P` `00d00b5` | macOS arm64, Go 1.27.4; CI ubuntu, macos, windows | the program | AC-006–008 | Pass | `IMP-01-program.txt` | `go test ./... -count=1  -> exit 0`; CI run 51854081229 success |
| IMP-02 | `npm test`; `node scripts/pack.mjs private-network-autobyteus --expect-version 1.1.0`; page rendered with made-up data | `E` `a2e9622` (rerun after CRR-001; first run on `59f9159`) | macOS, Node 22.23.1 | extension server part and page | AC-001, AC-002, AC-008 | Pass | `IMP-11-extension-port-form.txt` (rerun), `IMP-02-extension.txt` | `# tests 253   # pass 252   # fail 0   # skipped 1` |
| IMP-11 | Page tests red before the fix; removed-phone case against a copy without its rule; the fixed panel rendered with made-up data | `E` `a2e9622` | macOS, Node 22.23.1, browser | extension page: a phone's panel | AC-006, AC-008 | Pass | `IMP-11-extension-port-form.txt`, `IMP-11-port-form-in-panel.png` | `# tests 30   # pass 28   # fail 2` before; the form inside "New code for Pixel 9" in the picture |
| IMP-03 | `vitest run` on the extensions and private-network unit and e2e tests (full command in the file); server typecheck | `W` `43070e0317` | macOS, `env -i` | server: extensions, private-network | AC-001, AC-002, AC-004, AC-007, AC-008 | Pass | `IMP-03-server.txt` | `Tests  230 passed \| 2 skipped (232)`; `production errors: 0` |
| IMP-04 | `pnpm -C autobyteus-web test:nuxt` on the changed folders; typecheck; web guards | `W` `43070e0317` (typecheck, guards and the 191-file run before `861c7e6440`, no web source change after) | macOS, `env -i` | web app | AC-001, AC-002, AC-008, AC-010 | Pass | `IMP-04-web.txt` | `Tests  229 passed (229)`; `1574 passed \| 8 skipped`; typecheck `PASS` |
| IMP-05 | `./gradlew :app:testDebugUnitTest :app:assembleDebug :app:assembleDebugAndroidTest --rerun-tasks`; `connectedDebugAndroidTest` | `W` `43070e0317` (instrumented: sources of `a3178704d1`) | macOS; emulator API 35 `-read-only` | Android app | AC-003, AC-005 | Pass | `IMP-05-android-tests.txt` | `172 tests, 0 failures`; `25 tests, 0 failures, 7 skipped` |
| IMP-06 | Debug app on an emulator, made-up text shared to it | sources of `a3178704d1` | emulator API 35 `-read-only` | Android screens | AC-006, AC-007 | Pass | `IMP-06-android-screens.{txt,png}` | `the made-up key text appears 0 times in logcat and in the screens' view dumps` |
| IMP-07 | `xcodebuild test`: core tests, existing screen tests; `ios-release-contract-check.py` | `W` `43070e0317` | simulator iPhone 17, iOS 26.1 | iPhone app and share extension | AC-003, AC-005 | Pass | `IMP-07-ios-tests.txt` | `Executed 129 tests, with 1 test skipped and 0 failures`; `Executed 10 tests, with 0 failures` |
| IMP-08 | `probes/ios-phone-screens/run.sh`: new screens, then the share sheet from Safari | `W` `43070e0317` | simulator iPhone 17, iOS 26.1 | iPhone screens, share sheet | AC-006–008 | Pass | `IMP-08-ios-screens-and-share-sheet.txt`, `IMP-08-ios-screens-{1,2}.png`, `IMP-08-ios-share-sheet.png` | `Screens: 15 of 15 passed`; `Share sheet … 4 of 4 passed`; `0 with "PrivateKey"` |
| IMP-09 | Program, packed extension, built node, web app, Android app and the real WireGuard app, joined (`probes/joined-run/`) | `W` `1623e3391a`, `E` `59f9159`, `P` `00d00b5` | macOS; one test-owned node; emulator API 35 | the whole path | AC-001, AC-002, AC-003, AC-005, AC-008, AC-010 | Pass | `IMP-09-joined-run.txt`, `IMP-09-phone.png`, `IMP-09-web-{1,2,narrow}.png` | `Steps and results (all passed)`; `hold no line with a configuration or a key` |
| IMP-10 | `pnpm check:test-catalog`; `pnpm check:module-cycles --ticket`; `bash scripts/check_secrets.sh origin/personal..HEAD` | `W` `25c8c9255b` | macOS, `env -i` | repository rules | — | Pass | `IMP-10-repository-checks.txt` | `3778 test files in 67 groups … OK`; `new reciprocal folder pairs: 0`; `PASS (no secrets found)` |

- Base merged this round: `No`
- Reuse after CRR-001: only the extension's page and its test changed. IMP-01 and IMP-03 to IMP-08 stand. IMP-09 stands: it changed the port only from outside a phone's panel (step 10 leaves the row's "New code" to press), and what the page says to its server part is unchanged.
- The secret gate passed on `476049d3e9` (IR-001); the handoff message of IR-002 gives its result on the head of this round. `E`: `gitleaks git --log-opts="origin/main..HEAD" --redact .` on `a2e9622`, no leaks.
- The `W` and `E` branches are not pushed. The `P` branch is pushed, for its CI on three operating systems.
- Not run, and why:
  - A camera scanning a code (emulator and simulator have no real camera picture of one).
  - A WireGuard code typed or pasted into the address field, on screen.
  - iPhone in a joined run, and the real WireGuard app on an iPhone (a simulator has no VPN of its own); a real phone; iPad layout.
  - AC-004 with phone app 1.5.20.
  - AC-001's 5 seconds: not timed.
  - A router, NAT, cloud firewall or domain name (the design's limit: nothing of the user's is touched).
  - Updating an installed extension 1.0.0 to 1.1.0, and D-7's "Update first" in a running app (component spec only).
  - Web Electron specs and web probes (no Electron code changed); iOS media and real-node suites (not touched).
  - AC-009 (first-time user, before release), AC-011 (the user), AC-012 (after publishing).

## Frontend Rendered-Result Check

- Affected surfaces / journeys: the VPN extension's page and its panel; Phone Setup's VPN tab; Android and iPhone connect, "Can't reach", list and share screens.
- Approved references: the ui-ux-spec and its pictures; the design's sentences D-7, D-9, D-10.
- Existing design system and adjacent surfaces: the settings pages' shared components and the other Phone Setup tabs; the apps' existing shell styles and screens.
- Surfaces used: extension page with made-up answers in a browser; web dev server against a built test node in headless Chrome; Android emulator; iOS simulator.
- States inspected: see IMP-06, IMP-08, IMP-09, IMP-11; 390 px wide in English and Chinese for the web. The refusal sentence under the panel's port form (`domainRefused`) was not rendered.
- Found and corrected: the screen change right after "Looking" began ended that look (now a `showing` flag in `VpnGuide`, both apps); on the iPhone, closing the scanner over a running look left a spinner (the look starts again).
- Remaining unverified: the iPhone's "VPN is off" address screen was not rendered; the `VPN not running` tab needs a reload to come back after a change made in another window (the tab list is built as before). Seen and not from this change: the iPhone node row's "more" button draws "≡" (FU-003).

## Downstream Coverage Hints / Suggested Scenarios

Each is an ordinary first-time or everyday use of this feature.

- AC-004: phone app 1.5.20 with the new extension, scanning AutoByteus's code on the emulator (users update the phone app later than the computer).
- AC-001: time the page's step from "switch on" to "on your VPN".
- A camera scan of both codes on a real or virtual camera (the normal way in).
- UC-008: Phone Setup on a joined computer, rendered.
- D-7 and the upgrade: install extension 1.0.0, then the new AutoByteus, then update the extension (every beta user with the VPN goes through it).
- iPhone on a real device with the WireGuard app, if one is available.
- Reusable: `T/probes/joined-run/` (whole path), `T/probes/ios-phone-screens/` (iPhone screens and share sheet).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. The checks above are implementation-scoped. Independent group pick, coverage design and execution, and the verdict on AC-001 to AC-008 and AC-010 are still to be done.
