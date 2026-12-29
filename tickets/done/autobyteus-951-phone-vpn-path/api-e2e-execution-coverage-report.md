# API/E2E Execution Coverage Report — autobyteus-951, connecting a phone over AutoByteus VPN

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-003`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 3, delivery's release failure: the release job of `private-network-autobyteus-v1.1.0`
  (autobyteus-extensions `dbd64c6a`) failed at its Test step. Investigation, "Round 3"
- Prior round reviewed: 2 (`API-REV-002`, `Pass` 95%)
- Base merged since the prior round: `No` — the ticket is merged and tagged; extension `origin/main` is `dbd64c6a`
- Deviations from the investigation's plan, and why:
  - Round 3: my runtime was replaced after the runs of API-53 finished in the VM and before I read them. I read their
    logs afterwards; nothing was rerun for that. Round 3's progress rows were also written after its runs.
  - Round 2: the application restarted while the fresh node of API-20 was starting; I started that step again.
  - Round 1: API-40's first-time user was `gpt-5.5` in my own loop (the test vault's Anthropic key was over its limit);
    API-28's computer code had its made-up local address rewritten to 127.0.0.1.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-951-phone-vpn-path/tickets/done/autobyteus-951-phone-vpn-path/evidence` (files named `API-*`; round 3's are `API-50`–`API-53`)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` — round 3 changed one durable test file (below)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 (round 1, previous release) | AutoByteus `8fe116875f`, extension 1.0.0 as released, program `vpn-v0.1.0` | macOS 26, arm64 | node built from a clone; web app in headless Chrome with a stand-in desktop shell; my Android 35 emulator; WireGuard 1.0.20260315; AutoByteus 1.5.20 release APK | own data folder on `127.0.0.1`, `env -i`, made-up computer name "Home Mac" and LAN address; test catalog on loopback signed with a throwaway key |
| ENV-2 (round 1, this ticket before the merge) | AutoByteus `8438cb6123`, extension `a2e9622` (1.1.0, contract 8), program `00d00b5` | same | node from the worktree; debug APK of this branch; app 1.5.20 where named | same; second node ("Spare Mac") for API-28, third for API-40 |
| ENV-3 (round 2, previous release) | AutoByteus tag `v1.5.21-beta.13` (`422c4228d3`, the newest release), extension 1.0.0 as released (checksum equal to the public catalog's), program `vpn-v0.1.0` | same | node built from a fresh clone; same browser and emulator setup (new AVD); AutoByteus 1.5.21-beta.13 release APK | same as ENV-1; VPN UDP 52995 |
| ENV-4 (round 2, merged) | AutoByteus `0d040ee112` (product code of merge `1b482c607b`), extension `1689baa` (1.1.0, contract 9), program `00d00b5` | same | node built from the worktree; debug APK of this branch (app sources unchanged by the merge) | API-11/12 on ENV-3's data; API-20 on a fresh data folder, VPN UDP 52996 |
| ENV-5 (round 3) | autobyteus-extensions `dbd64c6a`, fix `d2067fe`, main before the ticket `8c817ef` | Ubuntu 24.04.5 arm64 VM (no host folders, no forwarded ports) | Node 22.24.0 (undici 6.29.2), checksum-verified | fresh clones from a git bundle; the runner itself is x64 |
| ENV-6 (round 3) | the same commits | macOS 26, arm64 | Node 22.24.0 and 22.23.1 (undici 6.27.0) | fresh clones, `env -i`, own HOME and TMPDIR |

The node and the phone talked over real WireGuard: the emulator's WireGuard app to the real program on this Mac (UDP, spare
port, address `10.0.2.2` = the host as seen from the emulator).

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-006–008 | program | Reused `IMP-01` | | `Pass` | | | stands: program unchanged since `00d00b5` |
| API-02 | AC-001, 006, 008 | extension server part and page | Reused `IMP-13` | | `Pass` | `IMP-13` in the handoff | 260 pass, 0 fail, 1 skipped | rerun by implementation on the merged `1689baa` |
| API-03 | AC-001, 002, 004, 007, 008 | node | Reused `IMP-13` | | `Pass` | `IMP-13` in the handoff | 302 passed, 7 skipped | rerun by implementation at the merge |
| API-04 | AC-001, 002, 008, 010 | web | Reused `IMP-13` | | `Pass` | `IMP-13` in the handoff | 946 passed, 5 skipped | rerun by implementation at the merge |
| API-05 | AC-003, 005 | Android, iPhone | Reused `IMP-05`, `IMP-07`, `IMP-08` | | `Pass` | | | stands: the merge changed no app file |
| API-06 | repository rules | repository | Reused `IMP-12` | | `Pass` | `IMP-12` in the handoff | test catalog check OK, typecheck, guards | rerun at the merge |
| API-10 | UC-001; D-6 | released state on beta 13, then 1.1.0 offered to it | round 2: install 1.0.0, add a phone, pair the beta 13 app; publish 1.1.0 | ENV-3 | `Pass` | `API-10-r2-previous-release-stage.txt`, `API-10-r2-app-beta13-connected.png`, `API-10-r2-old-node-needs-newer.png` | "1.1.0 needs a newer AutoByteus", no Update button; extension stays 1.0.0 | round 1's `API-10-*` files are the merge-base run |
| API-11 | UC-002; D-7 | merged node over extension 1.0.0 | round 2: start the merged node on ENV-3's data; Phone Setup, app, Extensions | ENV-4 | `Pass` | `API-11-r2-upgrade.txt`, `API-11-r2-phone-setup-update-first.png`, `API-11-r2-app-still-connected.png`, `API-11-r2-extensions-update-offered.png` | "Update AutoByteus VPN first. After that, phones are added on its page."; `outdated: true` | paired phone still connects; "Open AutoByteus VPN" goes to the card |
| API-12 | UC-007; REQ-007; Persisted Data | update to 1.1.0 (contract 9), then a node restart | round 2: press "Update to 1.1.0"; quit and start the node | ENV-4 | `Pass` | `API-12-r2-upgrade.txt`, `API-12-r2-extensions-after-update.png`, `API-12-r2-phone-setup-after-update.png`, `API-12-r2-app-after-update.png`, `API-12-r2-app-after-restart.png` | `outdated: false`, the same phone `connected`, paired; unused "Phone" gone; app reconnects with no new code, also after the restart | program from the development override |
| API-20 | UC-001; AC-001 | page → program → merged node → WireGuard → app | round 2: add a phone on a fresh node up to a listed phone | ENV-4 | `Pass` | `API-20-r2-add-a-phone.txt`, `API-20-r2-panel-on-the-vpn.png`, `API-20-r2-app-offer.png`, `API-20-r2-app-connected.png`, `API-20-r2-phone-setup-connected.png` | phones answer: the real phone `connected`, `paired: false` then `true`; page moved on 2.0 s after the switch | round 1: 1.7 / 1.4 / 0.4 s (`API-20-*` without `-r2-`) |
| API-21 | UC-002; AC-002 | Phone Setup | no phone; then node and page restarted after the WireGuard scan, Phone Setup opened by clicks | ENV-2 | `Pass` | `API-21-phone-setup-first.txt`, `API-21-phone-setup-no-phone.png`, `API-21-reopened-before-press.png` | one blue "Show QR code"; one press shows "Step 2 of 2" | run in round 1, stands: the code it exercises is unchanged by the merge |
| API-22 | UC-003; AC-003 | Android app | WireGuard code by camera, share and "Paste a link", off and on the VPN; device log | ENV-2 | `Pass` | `API-22-wireguard-code-in-autobyteus.txt`, `API-22-off-vpn-scan.png`, `API-22-off-vpn-share.png`, `API-22-on-vpn-wireguard-scan-offer.png`, `API-22-on-vpn-one-more-code.png` | "This code is for the WireGuard app"; one tap "Connect to Home Mac"; 0 "PrivateKey" in the log | the `autobyteus://` link is iPhone only: `IMP-07`; run in round 1, stands: the code it exercises is unchanged by the merge |
| API-23 | UC-001; AC-004 | app 1.5.20 | Add a phone, WireGuard, Next, code by camera | ENV-2 | `Pass` | `API-23-app-1.5.20.txt`, `API-23-app-1.5.20-connected.png`, `API-23-phone-setup-after.png` | "Home Mac, Connected" | run in round 1, stands: the code it exercises is unchanged by the merge |
| API-24 | UC-004; AC-005 | Android app | saved Tailscale-range connection, phone on our VPN and off it | ENV-2 | `Pass` | `API-24-old-saved-connection.txt`, `API-24-tailscale-entry-on-our-vpn.png`, `API-24-tailscale-entry-vpn-off.png`, `API-24-vpn-entry-vpn-off.png`, `API-24-vpn-entry-no-answer.png`, `API-24-after-scan-connected.png` | "This connection uses Tailscale, and WireGuard is on instead…", Scan first, no "Open Tailscale" | run in round 1, stands: the code it exercises is unchanged by the merge |
| API-25 | UC-005; AC-006 | extension page | warning, How to open it, Change the port in the panel | ENV-2 | `Pass` | `API-25-port-never-reached.txt` | warning sentence; panel stays with a new code for the new port | "gone after outside" by tests only; run in round 1, stands: the code it exercises is unchanged by the merge |
| API-26 | UC-007; AC-007 | page, program | three codes, one used; two phones of one model | ENV-2 | `Pass` | `API-26-names-and-unused-codes.txt` | one phone listed; "… (2)" | run in round 1, stands: the code it exercises is unchanged by the merge |
| API-27 | UC-006; AC-008 | page, app | port changed; "New code" for a phone never connected in AutoByteus, then for a connected one | ENV-2 | `Pass` | `API-27-new-code.txt`, `API-27-renewed-app-connected.png`, `API-27-phone-setup-after-new-code.png`, `API-27-back-on-your-vpn.png` | first ends with the app connected; second "is back on your VPN", Close only | run in round 1, stands: the code it exercises is unchanged by the merge |
| API-28 | UC-008 | joined computer | second node joins with a computer code; its Phone Setup; the phone scans its code | ENV-2 | `Pass` | `API-28-joined-computer.txt`, `API-28-joined-phone-setup.png`, `API-28-app-on-joined-computer.png` | "The phone must be on your VPN. Add it on Home Mac first."; "Spare Mac, Connected" | run in round 1, stands: the code it exercises is unchanged by the merge |
| API-29 | UC-002; UIS-003 rows 2, 3 | Phone Setup | old-address phone; phone with its switch off; Remove question | ENV-2 | `Pass` | `API-29-31-phone-setup.txt`, `API-29-old-address-row.png`, `API-29-switch-off-row.png` | the two sentences and their main button | run in round 1, stands: the code it exercises is unchanged by the merge |
| API-30 | UC-007; REQ-007 | program, page | a code left unused for 30 minutes with its panel open (real clock) | ENV-2 | `Pass` | `API-30-code-expired.txt`, `API-30-code-expired.png` | "The code expired." with "New code"; the unused entry gone | run in round 1, stands: the code it exercises is unchanged by the merge |
| API-31 | UC-009; AC-010 | Phone Setup | widths 1440, 1000, 800, 390 | ENV-2 | `Pass` | `API-29-31-phone-setup.txt`, `API-31-phone-setup-{1440,1000,800,390}.png` | switch beside the title, or under the subtitle and aligned; page overflow 0 | other tabs: `IMP-04`; run in round 1, stands: the code it exercises is unchanged by the merge |
| API-32 | UC-002; UIS-003 row 3 | Phone Setup | Revoke in "Connected phones", then that phone's WireGuard off | ENV-2 | `Pass` | `API-32-revoked-phone.txt`, `API-32-revoked-phone.png` | "… is not on your VPN now. Turn on the switch in WireGuard on it." | as the spec is written; the advice cannot help a revoked phone: FU-005; run in round 1, stands: the code it exercises is unchanged by the merge |
| API-40 | UC-001–004; AC-009 | whole path | clean model, two screen tools, "Connect your phone"; clean node; phone with an old saved connection | ENV-2 | `Pass` | `API-40-first-time-user.txt`, `API-40-offer.png`, `API-40-phone-connected.png`, `API-40-computer-after.png` | 4 min 28 s; one camera scan (`wireguard-code` in WireGuard); tap "Connect to Home Mac" | a model, one run. The phone had no Tailscale app: with one, its first tap "Open Tailscale" would have opened it, and what follows then was not observed; run in round 1, stands: the code it exercises is unchanged by the merge |
| API-50 | AC-012 | release job, Test step | `npm test` on a fresh clone of `dbd64c6a` | ENV-5, ENV-6 | `Fail` (reproduced; the reason for the round) | `API-50-release-failure-reproduced.txt` | `parser.deref`, `not ok 4`, exit status 1; 10 of 10 with forced collections | test code, not the product: see the file's mechanism probe |
| API-51 | AC-012 | release job, Test step | `npm test` on a fresh clone of `d2067fe`; guard with the old order | ENV-5, ENV-6 | `Pass` | `API-51-fix-verified.txt` | 261 of 261 (Linux), 4 of 4 runs and one more with exit status 0; the guard fails only test 17 on both Node versions | |
| API-52 | AC-012 | release job, Pack step | `node scripts/pack.mjs private-network-autobyteus --expect-version 1.1.1` | ENV-6 | `Pass` | `API-52-package-1.1.1.txt` | 6 files; only the version line differs from 1.1.0 | Publish step not run: needs the tag and the repository's token |
| API-53 | — | the suite on main before the ticket | 15 full runs of `8c817ef`; test 177 alone 30 times | ENV-5 | `Fail` on the base (pre-existing; not this change) | `API-53-timing-dependent-tests.txt` | base run 7: `not ok 164 - a stop during start leaves no program running` | out of scope: FU-007, FU-008 |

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
| AC-001 | Yes | API-20 (again at version 9), API-40, API-04 | `Proven` | |
| AC-002 | Yes | API-21, API-04 | `Proven` | |
| AC-003 | Yes | API-22, API-05 | `Proven` | |
| AC-004 | Yes | API-23; API-10, API-11 (beta 13's app) | `Proven` | |
| AC-005 | Yes | API-24, API-05 | `Proven` | Android on screen; iPhone by its unit and screen tests, as the criterion's method asks |
| AC-006 | Yes | API-25, API-01, API-02 | `Proven` | "gone after a phone came in from outside" needs a public source address, so tests only: `TestAPortIsProvenOnlyByADeviceThatReachedIt` (program) and the page tests with `portProven: true` (extension) |
| AC-007 | Yes | API-26, API-01 | `Proven` | |
| AC-008 | Yes | API-27, API-04 | `Proven` | |
| AC-009 | Yes | API-40 | `Proven` | one observed run with a model, as the criterion's method asks |
| AC-010 | Yes | API-31, API-04 | `Proven` | |
| AC-011 | Yes | — | `Only The User Can Check` | his own phone, network and VPN; I may not use them |
| AC-012 | No | API-50–52 (the package's release steps before publishing) | `Not Proven` | after publishing; Delivery's |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 95% | round 1's journeys; API-10, 11, 12, 20 again on the merged tree | AC-009 is one run with a model; "gone after outside" by tests | the user's trial (AC-011) |
| Changed-boundary execution directness | 85% | 97% | real program, merged node, pages, WireGuard app, phone app at contract 9 | release pins and downloads not real yet | the release |
| Cross-boundary integration realism and mock gap | 80% | 95% | real phone state read by the merged node; update from the newest release's state | emulator, not a phone; no NAT, router or mobile network; no iPhone on a VPN | a real phone away from home |
| Environment, configuration, identity, and fixture fidelity | 80% | 92% | ENV-3, ENV-4 | test catalog, local program build, stand-in desktop shell, Tailscale imitated without its app | the published beta |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | API-11, API-12 (with node restart), API-21, 25, 30, 32 | the domain provider's refusal under the panel's port form was not rendered (tests only) | — |
| User-surface, browser, and desktop-shell confidence | 85% | 96% | API-10–12, 20–31, IMP-06, IMP-08, IMP-09 | the iPhone's "VPN is off" screen not rendered (rule and text unit tested) | a real iPhone |
| Durable regression coverage quality and relevance | 95% | 95% | IMP-12, IMP-13, IMP-05/07; no stale test found | the joined journeys need a real program, phone app and camera and are not durable tests | — |

- Overall post-repository confidence: 85% (round 2; before the reruns)
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no real phone, iPhone on a VPN, or network from outside; the release's own program
  pins and catalog (placeholders until release).

Round 3, the release fix only (the product code is unchanged, so the table above stands for it):

| Confidence Category | Score | What Supports It | Residual Uncertainty |
| --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | the job's Test and Pack commands pass on the fix (API-51, 52) | Publish runs only on the pushed tag |
| Changed-boundary execution directness | 100% | the job's own commands, the runner's Node, Linux | — |
| Cross-boundary integration realism and mock gap | 95% | the real HTTP client and test runner; probe of the mechanism | — |
| Environment fidelity | 90% | Ubuntu 24.04 and Node 22.24.0 | arm64 VM, the runner is x64 |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | forced collections: 10 of 10 failed before, 0 of 10 after | — |
| User-surface, browser, and desktop-shell confidence | N/A | no product code or page changed | — |
| Durable regression coverage quality and relevance | 95% | the guard fails the old order on 22.23.1 and 22.24.0 | it covers this test file only; `TESTING.md` states the rule for new ones |

- Round 3 overall: 95% (simple average of the six applicable categories)
- Release risk that is not the fix's: tests that already fail now and then on main can fail the job again (FU-007, FU-008)

Not tested, and why:

- iPhone's "Turn on the switch in WireGuard." screen: it needs a saved VPN address, which a simulator sharing this Mac's
  network would send toward the user's router. The rule and the text are unit tested (`IMP-07`).
- A router, NAT, cloud firewall or domain name; "a phone came in from outside" on a live node: the user's network may not be
  used.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Live API`, `Browser` (headless Chrome against built nodes), Android emulator with the real WireGuard app and the real VPN program; a clean agent as first-time user (API-40)
- Confidence gap it addresses: the implementation's tests mock the program, the phone apps or the browser; the joined run did not scan by camera, time the step, use the released app, update an installed extension or render a joined computer
- Round 2: `Required` for two things no check had done at contract 9: the merged node reading a real phone's state, and
  the update from extension 1.0.0 to 1.1.0 with a paired phone (API-10, 11, 12, 20)
- Round 3: `Required` — the job runs on Linux with a newer Node than the one the suite had passed on; run in a throwaway
  Ubuntu VM with that Node (API-50, API-51). No browser or app run: no product code changed
- Browser validation needed: yes — the changed surfaces are pages (sandboxed extension page, Phone Setup) and the links between them

## Desktop Application Validation (When Applicable)

- Approach executed: the web renderer against a built test node; no Electron code changed. The isolated desktop app cannot install an unreleased extension (no test catalog or local program build), as the plan says
- Effect on any already-running desktop application: `None`
- Behavior not directly proven: none that depends on the desktop shell

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: the 0.1.0 `network.json` is directly usable; one optional field added
- Representative existing data used: a file written by the released 0.1.0 program with a paired phone and an unused entry
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving it: API-12 (live update, again in round 2 on beta 13's data), API-01 (`TestAFileOfTheFirstVersion`, two equal names)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none material

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (contracts 6 and 7 stay readable by design K3, so an older installed extension keeps working)
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`, in autobyteus-extensions, branch
  `codex/autobyteus-951-release-test` (local, not pushed):
  - `561784c` — `tests/private-network-autobyteus.test.mjs` updated (download before faking timers; a guard that refuses
    the other order on every Node version); `TESTING.md` states the rule and the release job's newer Node
  - `d2067fe` — `private-network-autobyteus/extension.json` version 1.1.0 → 1.1.1 (not a test; the 1.1.0 tag is never moved)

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
| round 1: test nodes, VPN programs, web and catalog servers, emulator `api951`, test sharing node, scratch folder | Yes | stopped and deleted | done |
| round 2: beta 13, merged and fresh nodes with their VPN programs, web and catalog servers | Yes | stopped through each harness | no listener on their ports |
| round 2: emulator `api951r2` (`emulator-5580`) | Yes | `adb -s emulator-5580 emu kill` | `adb devices` empty |
| round 2: untracked `autobyteus-application-backend-sdk/dist`, `autobyteus-application-sdk-contracts/dist` (from my server build) | Yes | deleted | gone |
| round 2: scratch folder (beta 13 clone, node data, AVD, downloads, codes) | Yes | deleted | gone |
| the user's AutoByteus and VPN | No | not touched | still listening on its own port |
| round 3: VM `rel` (Lima, inside the scratch folder) | Yes | `limactl delete -f rel` | deleted, no instance left |
| round 3: scratch folder `/private/tmp/951-rel.E7HPTV` (Node and Lima downloads, clones, logs) | Yes | deleted | gone, no process left |

One slip in round 1: while preparing API-40 a stray `pbcopy` in one of my commands replaced the Mac's clipboard with the
letter "x". It could not be restored; nothing else of the user's was changed.

Probe scripts kept for review: `probes/api-e2e/` (harness, the model's two tools and its loop). Also seen: my emulator's
Chrome loaded public web pages when the first-time user pressed "Open Tailscale" (the app was not installed).

## Latest Authoritative Result

- Result: `Pass` (round 3, the release fix, extensions `d2067fe`). The released commit `dbd64c6a` fails (API-50,
  reproduced); the fix turns the job's Test and Pack steps green. The product is unchanged, so rounds 1 and 2 stand
- Origin, for the reviewer to confirm: test code. The test order is older than this ticket; the ticket's longer test
  file makes it fail in a normal run
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-011 (only the user); AC-012 (Delivery, after publishing)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Local Fix`, test code; already applied by API/E2E
- Next recipient from `get_handoff_rules`: `/code_reviewer`, then `/delivery_engineer`
- Notes: publish as 1.1.1. Tests that also fail on main can fail the release job now and then: FU-007, FU-008
