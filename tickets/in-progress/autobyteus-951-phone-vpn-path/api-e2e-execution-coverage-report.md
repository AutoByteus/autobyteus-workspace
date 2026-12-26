# API/E2E Execution Coverage Report — autobyteus-951, connecting a phone over AutoByteus VPN

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, code review pass `CRR-002`
- Prior round reviewed: N/A
- Base merged since the prior round: `No` (branch is behind `origin/personal`; merging is Delivery's step)
- Deviations from the investigation's plan, and why: 
  - API-40: the first-time user was `gpt-5.5` in my own loop with exactly two screen tools, not a Claude Code CLI. The
    Claude try ended before its first action (test vault's Anthropic key over its usage limit until 2027-01-01).
  - API-32 was added during the round (planned and reality-checked before it ran).
  - API-28: for safety the server address was set to 127.0.0.1 and the computer code's made-up local address rewritten to
    127.0.0.1, so no packet could leave this Mac.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-951-phone-vpn-path/tickets/in-progress/autobyteus-951-phone-vpn-path/evidence` (files named `API-*`)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not Applicable` — no durable test was added, changed or removed by API/E2E

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 (previous release) | AutoByteus `8fe116875f` (merge-base), extension 1.0.0 as released, program `vpn-v0.1.0` | macOS 26, arm64 | node built from a clone; web app in headless Chrome with a stand-in desktop shell; my Android 35 emulator; WireGuard 1.0.20260315; AutoByteus 1.5.20 release APK | own data folder on `127.0.0.1`, `env -i`, made-up computer name "Home Mac" and LAN address; test catalog on loopback signed with a throwaway key |
| ENV-2 (this ticket) | AutoByteus `8438cb6123` (product code `1623e3391a`), extension `a2e9622` (1.1.0, contract 8), program `00d00b5` (0.2.0) | same | node built from the worktree; Android debug APK of this branch; app 1.5.20 where named | same; one fresh data folder for API-20 to API-32; a second node ("Spare Mac") for API-28; a third for API-40 |

The node and the phone talked over real WireGuard: the emulator's WireGuard app to the real program on this Mac (UDP, spare
port, address `10.0.2.2` = the host as seen from the emulator).

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-006–008 | program | Reused `IMP-01` | | `Pass` | | | program unchanged since `00d00b5` |
| API-02 | AC-001, 006, 008 | extension server part and page | Reused `IMP-02`, `IMP-11` | | `Pass` | | | `a2e9622` is what I packed |
| API-03 | AC-001, 002, 004, 007, 008 | node | Reused `IMP-03` | | `Pass` | | | server sources unchanged since `43070e0317` |
| API-04 | AC-001, 002, 008, 010 | web | Reused `IMP-04` | | `Pass` | | | web sources unchanged since |
| API-05 | AC-003, 005 | Android, iPhone | Reused `IMP-05`, `IMP-07`, `IMP-08` | | `Pass` | | | app sources unchanged since |
| API-06 | repository rules | repository | Reused `IMP-10` | | `Pass` | | | API/E2E added no test, so the catalog is as checked |
| API-10 | UC-001; D-6 | released state, old node offered 1.1.0 | pair app 1.5.20 on the previous release; publish 1.1.0 | ENV-1 | `Pass` | `API-10-previous-release-stage.txt`, `API-10-app-1.5.20-connected.png`, `API-10-old-node-needs-newer.png` | "1.1.0 needs a newer AutoByteus"; extension stays 1.0.0 | |
| API-11 | UC-002; D-7 | this build over extension 1.0.0 | start this branch on the same data; Phone Setup, Extensions, phone | ENV-2 | `Pass` | `API-11-12-upgrade.txt`, `API-11-phone-setup-update-first.png`, `API-11-extensions-update-offered.png` | "Update AutoByteus VPN first. After that, phones are added on its page." | paired phone still connects |
| API-12 | UC-007; REQ-007; Persisted Data | update to 1.1.0 / program 0.2.0 | press "Update to 1.1.0" | ENV-2 | `Pass` | `API-11-12-upgrade.txt`, `API-12-extensions-after-update.png`, `API-12-phone-setup-after-update.png` | paired phone kept, unused "Phone" gone, app reconnects with no new code | program from the development override |
| API-20 | UC-001; AC-001 | page → program → node → WireGuard → app | add a phone on a new node, both codes by camera | ENV-2 | `Pass` | `API-20-add-a-phone.txt`, `API-20-panel-on-the-vpn.png`, `API-20-app-offer.png`, `API-20-phone-setup-connected.png` | "✓ The phone is on your VPN. Next: connect AutoByteus" 1.7 / 1.4 / 0.4 s after the switch | |
| API-21 | UC-002; AC-002 | Phone Setup | no phone; then node and page restarted after the WireGuard scan, Phone Setup opened by clicks | ENV-2 | `Pass` | `API-21-phone-setup-first.txt`, `API-21-phone-setup-no-phone.png`, `API-21-reopened-before-press.png` | one blue "Show QR code"; one press shows "Step 2 of 2" | |
| API-22 | UC-003; AC-003 | Android app | WireGuard code by camera, share and "Paste a link", off and on the VPN; device log | ENV-2 | `Pass` | `API-22-wireguard-code-in-autobyteus.txt`, `API-22-off-vpn-scan.png`, `API-22-off-vpn-share.png`, `API-22-on-vpn-wireguard-scan-offer.png`, `API-22-on-vpn-one-more-code.png` | "This code is for the WireGuard app"; one tap "Connect to Home Mac"; 0 "PrivateKey" in the log | the `autobyteus://` link is iPhone only: `IMP-07` |
| API-23 | UC-001; AC-004 | app 1.5.20 | Add a phone, WireGuard, Next, code by camera | ENV-2 | `Pass` | `API-23-app-1.5.20.txt`, `API-23-app-1.5.20-connected.png`, `API-23-phone-setup-after.png` | "Home Mac, Connected" | |
| API-24 | UC-004; AC-005 | Android app | saved Tailscale-range connection, phone on our VPN and off it | ENV-2 | `Pass` | `API-24-old-saved-connection.txt`, `API-24-tailscale-entry-on-our-vpn.png`, `API-24-tailscale-entry-vpn-off.png`, `API-24-vpn-entry-vpn-off.png`, `API-24-vpn-entry-no-answer.png`, `API-24-after-scan-connected.png` | "This connection uses Tailscale, and WireGuard is on instead…", Scan first, no "Open Tailscale" | |
| API-25 | UC-005; AC-006 | extension page | warning, How to open it, Change the port in the panel | ENV-2 | `Pass` | `API-25-port-never-reached.txt` | warning sentence; panel stays with a new code for the new port | "gone after outside" by tests only |
| API-26 | UC-007; AC-007 | page, program | three codes, one used; two phones of one model | ENV-2 | `Pass` | `API-26-names-and-unused-codes.txt` | one phone listed; "… (2)" | |
| API-27 | UC-006; AC-008 | page, app | port changed; "New code" for a phone never connected in AutoByteus, then for a connected one | ENV-2 | `Pass` | `API-27-new-code.txt`, `API-27-renewed-app-connected.png`, `API-27-phone-setup-after-new-code.png`, `API-27-back-on-your-vpn.png` | first ends with the app connected; second "is back on your VPN", Close only | |
| API-28 | UC-008 | joined computer | second node joins with a computer code; its Phone Setup; the phone scans its code | ENV-2 | `Pass` | `API-28-joined-computer.txt`, `API-28-joined-phone-setup.png`, `API-28-app-on-joined-computer.png` | "The phone must be on your VPN. Add it on Home Mac first."; "Spare Mac, Connected" | |
| API-29 | UC-002; UIS-003 rows 2, 3 | Phone Setup | old-address phone; phone with its switch off; Remove question | ENV-2 | `Pass` | `API-29-31-phone-setup.txt`, `API-29-old-address-row.png`, `API-29-switch-off-row.png` | the two sentences and their main button | |
| API-30 | UC-007; REQ-007 | program, page | a code left unused for 30 minutes with its panel open (real clock) | ENV-2 | `Pass` | `API-30-code-expired.txt`, `API-30-code-expired.png` | "The code expired." with "New code"; the unused entry gone | |
| API-31 | UC-009; AC-010 | Phone Setup | widths 1440, 1000, 800, 390 | ENV-2 | `Pass` | `API-29-31-phone-setup.txt`, `API-31-phone-setup-{1440,1000,800,390}.png` | switch beside the title, or under the subtitle and aligned; page overflow 0 | other tabs: `IMP-04` |
| API-32 | UC-002; UIS-003 row 3 | Phone Setup | Revoke in "Connected phones", then that phone's WireGuard off | ENV-2 | `Pass` | `API-32-revoked-phone.txt`, `API-32-revoked-phone.png` | "… is not on your VPN now. Turn on the switch in WireGuard on it." | as the spec is written; the advice cannot help a revoked phone: FU-005 |
| API-40 | UC-001–004; AC-009 | whole path | clean model, two screen tools, "Connect your phone"; clean node; phone with an old saved connection | ENV-2 | `Pass` | `API-40-first-time-user.txt`, `API-40-offer.png`, `API-40-phone-connected.png`, `API-40-computer-after.png` | 4 min 28 s; one camera scan (`wireguard-code` in WireGuard); tap "Connect to Home Mac" | a model, one run. The phone had no Tailscale app: with one, its first tap "Open Tailscale" would have opened it, and what follows then was not observed |

Seen during the run and not defects of this change:

- `API-22-typed` (dropped in the plan: contrived). The WireGuard text typed into "Type an address" answers "Can't connect.
  Check the address and try again." The design's intake list does not include that field.
- The stand-in desktop shell logs one page error on Phone Setup, the same on the merge-base node.
- In headless Chrome with an emulated viewport larger than the window, clicks in the lowest part of a sandboxed extension
  frame are lost. Reproduced with a plain page without any AutoByteus code; gone with a real window size. A test-harness
  effect, not a product one.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-20, API-40, API-04 | `Proven` | |
| AC-002 | Yes | API-21, API-04 | `Proven` | |
| AC-003 | Yes | API-22, API-05 | `Proven` | |
| AC-004 | Yes | API-23, API-10, API-11 | `Proven` | |
| AC-005 | Yes | API-24, API-05 | `Proven` | Android on screen; iPhone by its unit and screen tests, as the criterion's method asks |
| AC-006 | Yes | API-25, API-01, API-02 | `Proven` | "gone after a phone came in from outside" needs a public source address, so tests only: `TestAPortIsProvenOnlyByADeviceThatReachedIt` (program) and the page tests with `portProven: true` (extension) |
| AC-007 | Yes | API-26, API-01 | `Proven` | |
| AC-008 | Yes | API-27, API-04 | `Proven` | |
| AC-009 | Yes | API-40 | `Proven` | one observed run with a model, as the criterion's method asks |
| AC-010 | Yes | API-31, API-04 | `Proven` | |
| AC-011 | Yes | — | `Only The User Can Check` | his own phone, network and VPN; I may not use them |
| AC-012 | No | — | `Not Proven` | after publishing; Delivery's |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | API-01–06, API-10–40 | AC-009 is one run with a model; "gone after outside" by tests | the user's trial (AC-011) |
| Changed-boundary execution directness | 80% | 97% | real program, node, pages, WireGuard app, phone app | release pins and downloads not real yet | the release |
| Cross-boundary integration realism and mock gap | 75% | 95% | API-10–12, API-20–28, API-40 | emulator, not a phone; no NAT, router or mobile network; no iPhone on a VPN | a real phone away from home |
| Environment, configuration, identity, and fixture fidelity | 80% | 92% | ENV-1, ENV-2 | test catalog, local program build, stand-in desktop shell, Tailscale imitated without its app | the published beta |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | API-11, API-12, API-21, API-25, API-30, API-32 | the domain provider's refusal under the panel's port form was not rendered (tests only) | — |
| User-surface, browser, and desktop-shell confidence | 80% | 96% | API-20–31, IMP-06, IMP-08, IMP-09 | the iPhone's "VPN is off" screen not rendered (rule and text unit tested) | a real iPhone |
| Durable regression coverage quality and relevance | 95% | 95% | IMP-01–05, IMP-07; no stale test found | the joined journeys need a real program, phone app and camera and are not durable tests | — |

- Overall post-repository confidence: 81%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no real phone, iPhone on a VPN, or network from outside; the release's own program
  pins and catalog (placeholders until release).

Not tested, and why:

- iPhone's "Turn on the switch in WireGuard." screen: it needs a saved VPN address, which a simulator sharing this Mac's
  network would send toward the user's router. The rule and the text are unit tested (`IMP-07`).
- A router, NAT, cloud firewall or domain name; "a phone came in from outside" on a live node: the user's network may not be
  used.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Live API`, `Browser` (headless Chrome against built nodes), Android emulator with the real WireGuard app and the real VPN program; a clean agent as first-time user (API-40)
- Confidence gap it addresses: the implementation's tests mock the program, the phone apps or the browser; the joined run did not scan by camera, time the step, use the released app, update an installed extension or render a joined computer
- Browser validation needed: yes — the changed surfaces are pages (sandboxed extension page, Phone Setup) and the links between them

## Desktop Application Validation (When Applicable)

- Approach executed: the web renderer against a built test node; no Electron code changed. The isolated desktop app cannot install an unreleased extension (no test catalog or local program build), as the plan says
- Effect on any already-running desktop application: `None`
- Behavior not directly proven: none that depends on the desktop shell

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: the 0.1.0 `network.json` is directly usable; one optional field added
- Representative existing data used: a file written by the released 0.1.0 program with a paired phone and an unused entry
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving it: API-12 (live update), API-01 (`TestAFileOfTheFirstVersion`, two equal names)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none material

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (contracts 6 and 7 stay readable by design K3, so an older installed extension keeps working)
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| phone | own Android 35 emulator, virtual camera that shows a picture of the computer's code | the user's phone may not be used | no real camera optics, no mobile network |
| desktop shell | stand-in `electronAPI` in headless Chrome | the desktop app cannot install the unreleased extension | shell behaviour is unchanged by this ticket |
| released catalog and program download | test catalog on loopback; program built from the source commits (`AUTOBYTEUS_VPN_PROGRAM_URL`) | 1.1.0 and `vpn-v0.2.0` are not released | release pins and published downloads are unproven (AC-012, Delivery) |
| address lookup services | pointed at a closed local port | no public address may be used | "a phone came in from outside" is proven by tests only |
| Tailscale | a made-up address in Tailscale's range, redirected inside my emulator | the user's VPN and tailnet may not be used | the app's rule reads only the kind of address |
| computer's name and LAN address | made up (`fake-host.mjs`) | the user's must appear nowhere | none |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| test nodes (old, new, fresh, joined, first-time) and their VPN programs, web dev servers, test catalog servers | Yes | stopped through each harness | no listener on their ports |
| emulator `api951` (`emulator-5580`) | Yes | `adb -s emulator-5580 emu kill` | `adb devices` empty |
| test sharing node on 127.0.0.1:29780 | Yes (started for API-40) | stopped by its process id | port free |
| untracked `autobyteus-application-backend-sdk/dist`, `autobyteus-application-sdk-contracts/dist` in the worktree (from my server build) | Yes | deleted | gone |
| scratch folder (node data, AVD, downloads, codes, agent files) | Yes | deleted | gone |
| the user's AutoByteus and VPN | No | not touched | still listening on its own port |

One slip: while preparing API-40 a stray `pbcopy` in one of my commands replaced the Mac's clipboard with the letter "x".
It could not be restored; nothing else of the user's was changed.

Probe scripts kept for review: `probes/api-e2e/` (harness, the model's two tools and its loop). Also seen: my emulator's
Chrome loaded public web pages when the first-time user pressed "Open Tailscale" (the app was not installed).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-011 (only the user); AC-012 (Delivery, after publishing)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: `/code_reviewer`
- Notes: for the Solution Designer, two follow-ups this round added: FU-004 (same model names in "Connected phones") and
  FU-005 (a revoked phone keeps a "Turn on the switch" line until removed on the VPN page; no use case covers removal).
  Release step still open: the program's checksums in the extension are placeholders (CG-5).
