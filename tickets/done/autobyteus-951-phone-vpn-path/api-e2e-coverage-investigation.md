# API/E2E Coverage Investigation — autobyteus-951, connecting a phone over AutoByteus VPN

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-004, approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (SR-007)
- Supplemental Task Artifacts: `ui-ux-spec.md` (design repository, `tickets/done/phone-vpn-path-951/`)
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-003)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-003)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-004, Pass)
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md` (created after the first result)
- Current API/E2E Revision ID: `API-REV-003`
- Current Investigation Round: 3
- Trigger: delivery's release failure, 2026-12-26: the release job of the extension package
  `private-network-autobyteus-v1.1.0` (autobyteus-extensions `dbd64c6a`, run 51891634812) failed twice at its Test step.
  Rounds 1 and 2: `CRR-002`, `CRR-004`
- Prior Investigation Reviewed: rounds 1 and 2 (this file)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A phone's WireGuard code is shown only on the VPN extension's page; Phone Setup shows only AutoByteus's code. The page
notices the phone and offers one next step. An unused code leaves no phone and no two phones share a name. While the
port was never reached from outside, the page says so. Both phone apps recognise a scanned WireGuard code and give
advice that fits the saved connection's kind of address. The extension contract goes to version 9 (extension 1.1.0,
program `vpn-v0.2.0`; version 8 is the base's: extensions bring agent tools and skills). The UI spec is binding for every state and sentence. The task ends with a beta release.

## Round 3: The Extension Release Failed At Its Test Step

The runner runs `npm test` on a fresh clone with the newest Node 22 (22.24.0); the suite had passed before release on
22.23.1. The error ("Cannot destructure property 'socket' of 'parser.deref(...)'") comes from Node's HTTP client.
Guideline read: `TESTING.md`, `RELEASE.md` of autobyteus-extensions; `.github/workflows/release-extension.yml`
(checkout, Node 22, `npm test`, `node scripts/pack.mjs <id> --expect-version <v>`, publish; no install step).

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-50 | AC-012 (release of the parts) | No user sequence | the release job's Test step | Build proof, reproduce | fresh clone of `dbd64c6a`, `npm test` with Node 22.24.0 on Linux and macOS; compare 22.23.1 and main before the ticket | find the cause from a fresh start |
| API-51 | AC-012 | No user sequence | the same step, with the fix and its guard | Build proof | the same on the fix; the guard with the old order put back | the fix, and a check that fails before merge |
| API-52 | AC-012 | No user sequence | the release job's Pack step | Build proof | pack 1.1.1, diff against 1.1.0 | same package under the next version |
| API-53 | — | No user sequence | the same suite on main before the ticket (`8c817ef`) | Measurement | 15 full runs, test 177 alone 30 times | did this ticket cause the second failing test |

Durable coverage: `tests/private-network-autobyteus.test.mjs` `Needs Update` (one test faked `setTimeout` before a
download; add a guard that refuses it on every Node version). Extensions `TESTING.md`: the rule, and the release job's
newer Node. No product code changes. `private-network-autobyteus/extension.json`: version 1.1.0 → 1.1.1, because the
1.1.0 tag is pushed and is never moved.

## Round 2: After The Base Merge And Contract Version 9

Merged: AutoByteus `422c4228d3` (tag `v1.5.21-beta.13`) as `1b482c607b`, only documents after it; extension
`origin/main` `8c817ef` as `8393c80`, then `1689baa`; program `00d00b5` unchanged. The merge's rerun plan is recorded in
`implementation-handoff.md` (Checks Run, "Merge rerun plan"); I use it (`reusing-test-results.md`, "After a merge").

What the merge reaches of round 1's journeys (`git diff 8438cb6123 HEAD`, `git diff a2e9622 1689baa`,
`git diff 8fe116875f 422c4228d3`):

| Changed By The Merge | Reaches | Consequence |
| --- | --- | --- |
| server extension host and manager (agent kits), node composition, tool loader | install, update, start and reading of the VPN's server part on a live node | API-10, 11, 12, 20 again |
| `PHONE_STATE_CONTRACT_VERSION` 8 → 9 (server), `contractVersion` 9 (package) | whether the node reads the phones with their state | API-11 (6: outdated), API-12 and API-20 (9) again |
| `ExtensionCard`, `extensionsStore`, `ExtensionsManager` | the VPN's card: update offer and update | seen in API-11, 12 |
| package layout (all of `server/**`, `skills/**`) | what 1.1.0 packs | API-12, 20 install the new package |
| Phone Setup, `utils/phoneAccess/`, the VPN page, phone apps, program | unchanged (page frame and server part: a number in a comment) | API-21 to API-32 and API-40 stand |
| migrations, Prisma | none added by the base | — |

Round 2 cases (IDs reused):

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-10 | UC-001; D-6 | UC-001, as written | released node state | Journey, rerun | node of `v1.5.21-beta.13` (what users run now), released extension 1.0.0, program 0.1.0; add a phone, pair app 1.5.20; publish 1.1.0 to it | the state the update starts from |
| API-11 | UC-002; D-7 | Passed (round 1) | merged node on that data | Journey, rerun | start the merged node on the same data; Phone Setup, Extensions, the phone | contract 6 read by a node that reads 1 to 9 |
| API-12 | UC-007; REQ-007; Persisted Data | Passed (round 1) | update to 1.1.0 (contract 9) | Journey, rerun | press Update; phones, tunnel, saved connection; then quit and start the node again, as every app restart does | the update path at version 9 |
| API-20 | UC-001; AC-001 | UC-001, as written | page, program, merged node, WireGuard, app | Journey, rerun | fresh node: Add a phone, both codes by camera; phones list and program state | a real phone's state has not been read by the merged node |

Standing from round 1 (not rerun): API-21 to API-32 and API-40 (the code they exercise is unchanged, table above).
API-01 to API-06 now rest on IMP-01 (program), IMP-13 (server, web and extension tests at the merge), IMP-05/07/08
(apps unchanged) and IMP-12 (whole-tree checks, test catalog).

No durable coverage change is planned.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-009
- Real-use scenarios added from the design: the update (AutoByteus new, extension still 1.0.0; D-7), an older AutoByteus
  offered extension 1.1.0 (D-6), a 0.1.0 `network.json` opened by the new program (Persisted Data), a panel opened by a
  link and then reloaded (D-8), a WireGuard configuration pasted or shared instead of scanned (D-9)
- Scenarios that fit no listed use case: None
- Scenarios the designer rejected: an owner who reads two codes from two pages on purpose

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 add a phone | Changed | REQ-001, 002; UIS-001 | the whole path on a real node, real program, real WireGuard and phone apps |
| UC-002 Phone Setup first | Changed | REQ-003; UIS-003 | each of the five states and the three other states |
| UC-003 WireGuard code scanned in AutoByteus | Changed | REQ-004; D-9 | both apps; scan, paste, share, link; no key shown or logged |
| UC-004 old saved connection | Changed | REQ-005; D-10 | both apps; advice by kind of address |
| UC-005 port never reached | Changed | REQ-006 | warning, fix in place, gone after an outside connection |
| UC-006 new code | Changed | D-4; UIS-002 | with and without AutoByteus connected before |
| UC-007 device list | Changed | REQ-007; D-3 | unused dropped, unique names, old file |
| UC-008 joined computer | Changed (words) | UIS-003 | rendered on a joined node; code connects a phone |
| UC-009 other ways | Passing through | AC-010 | other tabs unchanged; Phone access switch placement |
| Contract 8 / update path | New | D-6, D-7, K3, K5 | update of an installed 1.0.0; old/new mixes |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | program's phones; `PrivateNetworkPhones` | Go tests, server unit | real handshakes and timing | real program and node |
| API / transport / contract | Yes | K2, K3, K5 | server unit and e2e, extension tests | old/new version mixes | update on a real node |
| Frontend component / state | Yes | Phone Setup, extension page frame and page | web specs, extension tests | rendered states, the sandboxed page | isolated app / browser |
| Browser integration / user journey | Yes | page to page links, `add=`/`renew=` | web specs | reload, back, focus | isolated app |
| Authentication / session / permissions | Yes | where the one-tap offer's 30 minutes open | server tests | offer only to that phone | emulator |
| Desktop renderer / web-equivalent UI | Yes | as above | web specs | 1440 and 390 px, Chinese | isolated app |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | Yes | program restart, unused phones once a second | Go tests | node restart with a real program | real node |
| Persisted-data transition | Yes | `network.json` one optional field | Go tests | a file written by 0.1.0 | real 0.1.0 then 0.2.0 |
| Worker / queue / distributed coordination | Yes | joined computer's Phone Setup | web specs | a real joined node | two nodes |
| External integration | Yes | WireGuard app; phone apps | app unit tests | the real apps | emulator, simulator |

## Project Execution Discovery

- Assigned task worktrees: AutoByteus `…/autobyteus-worktrees/autobyteus-951-phone-vpn-path` (`8438cb6123`, product code
  up to `1623e3391a`), extension `…/autobyteus-extensions-worktrees/…` (`a2e9622`), program
  `…/autobyteus-network-worktrees/…` (`00d00b5`)
- Project type: Nuxt/Electron desktop app, Node server, Go program, sandboxed extension page, Android and iOS apps
- Project testing guideline: `TESTING.md` (read), catalog `TEST-CATALOG.md`
- Conflicting, missing, or unclear project instructions: None so far
- Changed build-input paths (`git diff --name-only 8fe116875f HEAD`): none of the listed patterns match
- Base: the branch is 107 commits behind `origin/personal`; merging is Delivery's step
- Required secrets: API-40 only, a model key from the test vault (`AUTOBYTEUS_TEST_VAULT`, the sharing node on 127.0.0.1)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | project test rules | `env -i` for anything that starts a server; own emulator and port; isolated instances only; no host Docker; secret gate after commit |
| `AGENTS.md` | repository rules | DESIGN, TESTING, RELEASE; keys only from the test vault |
| request (CRR-002) | safety | the user's VPN runs on this Mac from `~/.autobyteus`: do not touch it, end no program by name, spare ports; no user router, phone, VPN or node; no key in logs or pictures; example addresses only |

## Independent Group Pick

Written from `TEST-CATALOG.md`, the requirements and the design, before reading the implementation handoff.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `remote-collaboration` | private network and own VPN code: phones route, store, role, phones service | 3 (route and field removed), 5, 9 |
| `extensions` | contract 8, server part host, page frame and bridge, extensions store and manager | 3 |
| `remote-access` | Phone Setup components (`components/settings/phone/`) | — |
| `phone` | `utils/phoneAccess/` (new `vpnPhoneStep`) is in its folders | — |
| `android-app` | Android app changed | — |
| `ios-app` | iPhone app and share extension changed | — |
| `web-shell` | English and Chinese texts changed | — |
| `server-lifecycle`, `migrations`, `projects`, `app-runtime` | the private network composition changed | 9 |
| `others` | every ticket | — |

Not picked: runtimes, runs, streaming, conversation and agent groups (no run or prompt change); `node-access` (pairing
unchanged); `settings` (the Settings shell is unchanged; the extension section is `extensions`); `desktop-shell`,
`updates` (no Electron change); `build-release` (no build input changed); contracts, SDK and `ts-*` packages (untouched).

Union, after reading the Test Impact Plan (the implementation picked `extensions`, `remote-collaboration`,
`remote-access`, `phone`, `web-shell`, `android-app`, `ios-app`, `others`):

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `extensions`, `remote-collaboration`, `remote-access`, `phone`, `android-app`, `ios-app`, `web-shell`, `others` | Both | reuse implementation's runs (product code unchanged since); add the journeys below |
| `server-lifecycle`, `migrations`, `projects`, `app-runtime` | API/E2E only | read the composition diff: two functions added to the object handed to server parts, no startup step, order, constructor input or migration. Keep, not run; every live node start below composes it |

## Existing Durable Coverage Inventory

The implementation handoff's "Coverage decisions" table lists each test file. I checked it against the diff and a search
of all three repositories' tests for the removed names (`addPhone`, `onNetwork`, `qrText`, `POST …/phones`, contract
version lists): no stale test is left. The hits that remain are deliberate: the e2e expects `404` for the removed
route, and the role tests read `onNetwork` for contract 6 and 7 (design K3).

| Path / Test | Current Intent | Related | Validity Decision | Action |
| --- | --- | --- | --- | --- |
| program `*_test.go`, `codes_test.go` | code lifetime, dropping, names, old file | AC-006–008 | Still Valid | reuse IMP-01 (`00d00b5`) |
| extension `tests/private-network-autobyteus.test.mjs` | server part, page panel states | AC-001, 006, 008 | Still Valid | reuse IMP-02/IMP-11 (`a2e9622`) |
| server extensions and private-network unit and e2e | contract 8, phones service, routes | AC-001, 002, 004, 007, 008 | Still Valid | reuse IMP-03 |
| web specs (Phone Setup, step rule, frame, store, manager) | UIS-003, DS-7, D-8 | AC-001, 002, 008, 010 | Still Valid | reuse IMP-04 |
| Android and iOS unit, instrumented and screen tests | scan recognition, advice by address | AC-003, 005 | Still Valid | reuse IMP-05, IMP-07, IMP-08 |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-006–008 | No user sequence | program | Reused | IMP-01 | program unchanged since `00d00b5` |
| API-02 | AC-001, 006, 008 | No user sequence | extension | Reused | IMP-02, IMP-11 | `a2e9622` |
| API-03 | AC-001, 002, 004, 007, 008 | No user sequence | node | Reused | IMP-03 | node sources unchanged since |
| API-04 | AC-001, 002, 008, 010 | No user sequence | web | Reused | IMP-04 | web sources unchanged since |
| API-05 | AC-003, 005 | No user sequence | Android, iPhone | Reused | IMP-05, IMP-07, IMP-08 | app sources unchanged since `43070e0317` |
| API-06 | repository rules | No user sequence | repository | Reused | IMP-10 | no test added by me |
| API-10 | UC-001; D-6 | UC-001, as written | released node state | Journey | node of the merge-base, released extension 1.0.0, program 0.1.0; add a phone, pair the released app 1.5.20; then offer 1.1.0 to that old node | the state every beta user has |
| API-11 | UC-002; D-7 | Passed | new node on that data | Journey | start this branch's node on the same data; open Phone Setup and Extensions | the first thing after updating AutoByteus |
| API-12 | UC-007; REQ-007; Persisted Data | Passed | update to 1.1.0 | Journey | publish 1.1.0, Update; phone list, tunnel, saved connection | program replaced under a paired phone |
| API-20 | UC-001; AC-001 | UC-001, as written | page, program, node, WireGuard, app | Journey | fresh node: Add a phone, both codes by camera, time the page's step | the normal way in |
| API-21 | UC-002; AC-002 | UC-002, as written | Phone Setup | Journey | close the app after the first scan; open Phone Setup; with no phone, Add a phone; reload | |
| API-22 | UC-003; AC-003 | UC-003, as written (share and "Paste a link": Passed, D-9 names them) | Android app | Journey | WireGuard code scanned in AutoByteus off and on the VPN; the same text shared to the app and pasted with "Paste a link"; log check. The `autobyteus://…?input=` link is the iPhone's only (no such scheme on Android): reused IMP-07 | |
| API-23 | UC-001; AC-004 | UC-001, as written | app 1.5.20 | Journey | new extension, released app: WireGuard, then Phone Setup's code by camera | |
| API-24 | UC-004; AC-005 | UC-004, as written | Android app | Journey | saved Tailscale connection (address redirected inside my emulator), then the phone on our VPN | |
| API-25 | UC-005; AC-006 | UC-005, as written | panel | Journey | warning, How to open it, Change the port in place | "gone after outside" needs a public source address: covered by API-01/02 |
| API-26 | UC-007; AC-007 | UC-007, as written | page, program | Journey | three codes, one used | |
| API-27 | UC-006; AC-008 | UC-006, as written | page, app | Journey | New code for a phone whose app never connected; and after a port change for a connected one | |
| API-28 | UC-008 | UC-008, as written | joined node | Journey | second node joins with a code; its Phone Setup; a phone connects with its code | not rendered by anyone |
| API-29 | UC-002; UIS-003 rows 2 and 3 | UC-006, as written | Phone Setup | Journey | old address row and switch-off row | |
| API-30 | UC-007; REQ-007 | UC-007, as written | program, page | Journey | leave a code unused for 30 minutes with the panel open | real clock once |
| API-31 | UC-009; AC-010 | No user sequence | web | Journey | Phone Setup at 390 and 1000 px | |
| API-40 | UC-001 to 004; AC-009 | UC-004, as written | whole path | Journey | a clean agent with a test-vault key knows only "connect your phone" and how to see and tap the two screens; phone with an old saved connection (run with `gpt-5.5` and two screen tools: the vault's Anthropic key was over its limit) | the criterion's own method |
| API-32 | UC-002; UIS-003 row 3 (no listed use case: removing a phone) | Passed | Phone Setup | Journey | Revoke a phone in "Connected phones", its WireGuard off; read the VPN tab | noticed while running API-29/30 |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-11 | AutoByteus updates itself; the VPN extension is still 1.0.0; the owner opens Phone Setup to add or check a phone | every beta user with the VPN, right after the app update | none: an extension update is only offered, never made by itself (F-21) | the catalog offers 1.1.0 only after this case, which in real use is the time between the AutoByteus release and the extension release (design, Release order 3 to 4), or until the user looks | Passed | |
| API-12 | the owner presses Update on the extension's card | same | none | a local build stands in for the unreleased program | Passed | |
| API-32 | the owner stops using a phone (sold, lost, replaced), presses Revoke beside it in Phone Setup's "Connected phones"; its WireGuard is off or the phone is gone; the owner looks at the VPN tab again | an owner replacing a phone: "Connected phones" is the list with a Revoke button on the screen he uses | none | the phone's switch is turned off instead of the phone being gone | Passed | |
| API-22-typed (variant) | reads the WireGuard code with a general scanner, copies the text, opens AutoByteus, "Other ways to connect", "Type an address", pastes it into the address field, Connect | no reason: the page shows a picture and says to scan it with WireGuard; the field asks for an address; "Paste a link" sits right below | two: the text is taken out of the code with another scanner, and the address field is chosen instead of "Paste a link" | nothing; the text was put on the clipboard | Drop | It ran before this check. Seen once: "Can't connect. Check the address and try again." (`evidence/API-22-off-vpn-typed.png`); the design's intake list (D-9, DS-4) does not include this field. An observation, not a case |

## Durable Coverage To Add / Update / Remove

None planned.

## Desktop Application Validation Plan

- Behavior is web-equivalent (no Electron code changed). The pages run against a built test node in headless Chrome with a
  stand-in for the desktop shell, as implementation's joined run does. The isolated desktop app cannot be given a test
  catalog or a local program build (its server gets only the system baseline), so it cannot install the unreleased
  extension.
- The user's running AutoByteus and VPN are not touched; own data folders, spare ports.

## Live Environment And Fixture Plan

- Nodes: built from this branch (and one from merge-base `8fe116875f` for API-10), each with its own data folder on
  `127.0.0.1`, `env -i`, made-up computer name and LAN address (`fake-host.mjs`).
- Catalog: test catalog on loopback signed with a throwaway key; the released 1.0.0 package (checksum equal to the public
  catalog's) and 1.1.0 packed from `a2e9622`.
- Program: built from the tag `vpn-v0.1.0` and from `00d00b5`, with the two address services pointed at a closed local
  port.
- Phone: my own AVD (Android 35, `emulator-5580`, virtual camera, token-protected control port); WireGuard
  1.0.20260315 from wireguard.com; AutoByteus 1.5.20 release APK; this branch's debug APK.
- Secrets: codes and keys never printed; pictures of codes only in the scratch folder, deleted after use.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| his own phone (AC-011) | his | — | Yes | Delivery takes it to the user |
| release of the parts (AC-012) | after publishing | — | No | Delivery |
| iPhone's "VPN is off" address screen | a simulator sharing this Mac's network would send a saved VPN address to the router; rule and text unit tested | low | No | — |
| iPhone on the VPN; camera on iPhone | no iPhone; a simulator has no VPN of its own | medium-low: shared rules are unit-tested, screens run | Yes (with a real iPhone) | user's trial |
| router, NAT, public address, domain provider | the user's network may not be used | low for this change (unchanged from 945) | Yes | — |

## Ambiguities Or Reroute Triggers

- `Requirement Gap`, not blocking, sent as follow-up FU-005: no use case covers a phone the owner removes. Revoked in
  "Connected phones" and switched off, it stays on the VPN's list and Phone Setup keeps asking to turn its switch on
  (API-32). It is UIS-003 row 3 as written, against no acceptance criterion.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
