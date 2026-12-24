# Code Review Report — autobyteus-945, AutoByteus WireGuard VPN (finished parts)

This is a review of parts, as SR-008 asks. The node, the extension package, the web app and the documents are not built yet. **This Pass does not start API/E2E.** The full review follows when those parts are built.

**Result: Pass (round 2, CRR-002).** The four findings of round 1 are fixed in the program at `db78824`. No new finding.

| Finding | Severity in round 1 | Status | Checked with |
| --- | --- | --- | --- |
| CR-945-01, a changed port counted as proven at once | High | Resolved | Code, `portproof_test.go`, mutation M1, probe Q1 |
| CR-945-02, a server elsewhere took the foreign address | High | Resolved (SR-009) | Code against C8, `lookup_test.go`, mutation M2, probe Q2 |
| CR-945-03, one key in two rows | Medium | Resolved (SR-009) | Code, `renewal_test.go`, mutation M3, IMP-04 |
| CR-945-04, the WireGuard library known outside `tunnel` | Medium | Resolved | `go list` import graph |

## Review Round Meta

- Review Entry Point: `Implementation Review` (finished parts)
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md`; the approved screens `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md`; `product-design-review.md`
- Relevant Solution Revision IDs: SR-006, SR-007, SR-008, SR-009
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003, ARCH-REV-004
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002, IR-003
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): `git diff ac9a642..db78824` holds the four fixes and their tests, 19 files. The launcher and the phone apps are unchanged since round 1
- Trigger: request from `/implementation_engineer`, IR-003
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None. A new program listens on the internet, and a phone gets its credential in a new way.

## Review Scope

- Changed implementation and behavior reviewed:
  1. The VPN program: `autobyteus-tailscale`, `git diff c0ab487..ac9a642` (round 1) and `git diff ac9a642..db78824` (round 2)
  2. The launcher's `vpn` command: workspace commit `df626dc18c`
  3. The phone apps' one-tap flow: workspace `git diff df626dc18c..5ea971deba -- autobyteus-android autobyteus-ios`
- Files / areas reviewed: all non-test source of these three changes, the release workflow, README changes, and the changed tests
- Explicit exclusions: node, extension package, web app, owner's guide and glossary (not built)
- Paths starting with `internal/` or `cmd/` are in `autobyteus-tailscale` at `db78824`.

**Checks this round ran**, in a scratch copy of `db78824` on macOS arm64, on loopback only. Source: `evidence/CRR-002-probes.go.txt`.

| Check | Question | Result |
| --- | --- | --- |
| Q1 `TestReview2PortChangeWhileConnected` | A computer from outside is connected while the port changes | Pass: not proven right after the change; proven 1 s later, when the computer had connected on the new port |
| Q2 `TestReview2ReportsAndSavesTogether`, with the race detector | Reports, saves, codes and page reads at the same time for 8 s, the address and the network changing | Pass: no race, no deadlock, the right address at the end |
| M1 to M3 | Do the new tests fail when a fix is taken out (any handshake proves the port; the next report's network ignored; no refusal)? | Yes, each |

IMP-01 to IMP-04 were run on `db78824` by the implementation and were reused. So was IMP-15, round 1's probes: all pass there. The note on R3 "localHost first" is right: as I wrote it, it relied on the clock that SR-009 removed. Round 1's own probes are in `evidence/CRR-001-probes.txt`.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes
- Design spec's use cases and production paths verified against the implementation: Yes, for the built parts
- Design review report and round confirmed: round 3, Pass
- Behavior-basis status: `Confirmed`. The approved behavior is clear; SR-009 made the rule for a looked-up address exact.
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed (launcher and program) | launcher `vpn` → `start_node` with the UDP port → control socket `vpn-start` → codes printed | The node's answer is not built |
| UC-002 | Confirmed (program) | `start` → `Create` → lookup, listen, save | — |
| UC-003 | Confirmed (program) | report → `keeper.go` `check` → `update` → `address.Send`; only an address that counts is sent | — |
| UC-004 | Confirmed (program) | code → one-time tunnel → `admit` → `enrolLocked` → own key; a code for another computer is refused by name and stays unused | The page's text for it is not built |
| UC-005 | Confirmed (program and apps) | list shown or app back → finder → offer → one tap → `NodeConnectionFlow` | The node's two routes are not built |
| UC-006 | Confirmed (program) | `makeFile` | — |
| UC-007 | Confirmed (program) | `remove` takes the peer and the row away | Revoking the phone on the node is not built |
| UC-008 | Confirmed (program) | saved endpoints, member's 3 s check; a server elsewhere keeps its home address in both orders of report and lookup | — |
| UC-009 | Confirmed (program) | `stop`, `leave` | The provider switch is not built |
| UC-010 | Confirmed | the relay takes its network as an argument; Tailscale passes its own values | — |
| UC-011 | Confirmed (program) | `setAddress` → `move` → acknowledged by joined computers; the port note returns until a device connects on the new port | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-011; C1 `outsidePort`; C8 `portProven` | User | Owner of a home server | Uses another port | The page's address and port form | Normal | `setAddress` → `move` → `noteLocked` → `page` | The note names the port to open until a device connects on it | ui-ux-spec line 92: "Shown until a device has connected from outside, then never again unless the port changes." | Supported Normal Scenario | Use |
| SC-2 | UC-008; C8 `anotherNetwork`; MP-004, AR-010 | System | A laptop that runs the server wakes on another network | It must be recognised as away from home | Sleep and wake, or a start elsewhere | Explicit Edge | `keep` → `check` → `look` → `Seen` | `anotherNetwork`; address and home left alone; no domain update | data-contract line 171; AR-010 resolved in SR-006 | Supported Explicit Edge Scenario | Use |
| SC-3 | UC-004, UC-008, UC-011; C1 devices | User | Owner with two computers | Both need a new code | "New code" in a device's row | Normal, with one mistake | `NewJoinCode(device)` → `admit` → `enrolLocked` → `rekeyLocked` | A computer that is told it joined stays on the VPN | UC-011 names computers that need new codes | Supported Normal Scenario | Use |
| SC-4 | Design "Boundaries" | Contract | — | `Tunnel` hides the WireGuard library | — | — | — | Only `tunnel` imports it | design-spec line 258 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-1 | A handshake from before the port change proves the new port | SC-1 | Every owner who changes the port after a device was once connected from outside. No coincidence | The page hides the one instruction he needs; devices cannot get in | R1 | Promote | This ticket | CR-945-01, resolved in round 2 |
| CAND-2 | The lookup is credited to a network id that is out of date | SC-2 | A server on a laptop that is carried to another place. One coincidence: the program's timer fires before the node's | Wrong home, wrong problem text, codes with a foreign address, domain name sent there | R3, R3b | Promote | This ticket | CR-945-02, resolved in round 2 |
| CAND-3 | One key in two device rows | SC-3 | An owner renewing two computers mixes up two codes. One coincidence, his mistake | The computer is told it joined, then is cut off | R2, R2b | Promote | This ticket | CR-945-03, resolved in round 2 |
| CAND-4 | `server` and `member` import `wireguard/conn` | SC-4 | N/A, engineering contract | The library's type is part of three packages' interfaces | imports below | Promote | This ticket | CR-945-04, resolved in round 2 |
| CAND-9 | A changed address at home counts only with the second report | SC-2 | Every home server whose provider changes its address. No coincidence | About 2 minutes; REQ-008 allows 5 | data-contract C8; `lookup_test.go` | Reject | — | Approved in SR-009 |
| CAND-10 | A lookup elsewhere, sleep before the next report, wake at home: the foreign address is taken until the second report after that | SC-2 | Needs a late network report and the lid closed within a minute | Corrects itself in one or two minutes | SR-009, ARCH-REV-004 | Reject | — | Accepted there |
| CAND-11 | A path that the server's own packets opened in the router could prove a port that is not forwarded | SC-1 | A device that was connected at the change, and a router that allows it | The contract says "a device has connected from outside on this port", which is then true | Q1: a joined computer opens a new connection from a new socket, so such a path is not kept for it | Reject | — | Named in the handoff; see Residual Risks |
| CAND-5 | A taken new port closes the old one, and joined computers are not told | UC-011 | — | — | The approved text says every device then needs a new code; `TestATakenPort` asserts it | Reject | — | Approved behavior |
| CAND-6 | Closing a tunnel while the library still sends could panic | — | — | — | Two stress tests, no panic | Reject | — | Not shown |
| CAND-7 | A tap for which the computer gives no link returns to the list without a message | UC-005 | A phone whose 30 minutes just ended | The list looks again | Recorded in the handoff; the screens have no text for it | Reject | — | Recorded deviation, reason holds |
| CAND-8 | The launcher writes a port that the node answered into a file that is later sourced | UC-001 | A hostile node | Docker refuses anything but a number before the file is written | `bash/vpn.sh:23-30`, `docker-runtime.sh:293` | Reject | — | Not reachable |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | The delta traced: report → lookup → wait → next report; save; start elsewhere; port change; refused code | — |
| Approved behavior-defining supplements | 1 | Pass | ui-ux-spec line 92 is met. Phone screens match the text, order and layout of VIS-080 to 087 | — |
| Data contract followed | 2 | Pass | One key, one row. `otherDevice`, `CODE_OTHER {name}` and the report rule are built as C4 and C8 say, with AR-016's three sentences | — |
| Approved persisted-data transition decision | 2 | Pass | `network.json` is new; `VPN_PORT` is optional and enters the configuration hash only when set | — |
| Reusable owned structures | 2 | Pass | Shared shapes in `internal/vpn` and `wgkey` | — |
| Shared-structure tightness | 2 | Pass | No overlapping shapes | — |
| Data-flow spine preserved | 3 | Pass | DS-1, 2, 4, 5, 7, 8 run through the planned owners | — |
| Off-spine concern clarity | 3 | Pass | Address, domain and watch loops sit beside the server's main line | — |
| Task design health assessment | 4 | Pass | The relay takes its ranges from its program, as planned | — |
| Ownership boundary preservation | 4 | Pass | The server part's report is the only clock for the lookup; `address` decides what counts | — |
| Existing capability reuse | 4 | Pass | `control`, `handover`, `callersocket`, `relay`; apps reuse `NodeConnectionFlow` | — |
| Repeated coordination ownership | 4 | Pass | The port check is in `start_node`, so every command has it | — |
| No unjustified duplication | 4 | Pass — deviation recorded, reason holds | The bash and PowerShell launchers, and the two phone apps, are twins by design; a test compares the launchers' client text | — |
| Empty indirection | 4 | Pass | `AddedNodeSource` is a test seam; `AddedNodeOffer` owns the 3 s and the state | — |
| Authoritative Boundary Rule | 4 | Pass | Only `tunnel` and its test helper `tunnel/tunneltest` import wireguard-go | — |
| Dependency graph | 5 | Pass | `go list` import graph: no cycle; `server` and `member` never import each other; nothing under `vpn/` imports Tailscale or `membership`. `vpnprogram` now imports `tunnel` for the socket type it hands to both sides, which is what the starting place of the program is for. Workspace: IMP-14, no new folder pair | — |
| Visible dependencies | 5 | Pass | Dependencies are passed in through `Env` and constructors | — |
| Interface clarity | 6 | Pass | One subject per action; refusals are codes | — |
| Separation of concerns | 7 | Pass | See size audit | — |
| File placement | 7 | Pass | As the design's file list; two extra packages recorded | — |
| Flat-vs-over-split layout | 7 | Pass | — | — |
| Naming quality | 8 | Pass | Terms match the glossary additions planned | — |
| Patch-on-patch complexity | 9 | Pass | — | — |
| Test scenarios clear and requirement-aligned | 11 | Pass | AC-003, 004, 005, 011 are each driven through the program's actions. The new tests fail without their fix (M1 to M3) | — |
| Test fixtures reusable | 11 | Pass | Launcher tests share one fake Docker | — |
| No stale or compatibility-only tests | 11 | Pass | — | — |
| Tests outside the picked groups | 11 | Pass | None. Changed groups: `build-release`, `android-app`, `ios-app`. The program's repository has no catalog | — |
| Added tests' folder and name | 11 | Pass | All in their group's folder | — |
| Catalog entries | 11 | Pass | None needed; the check is OK (IMP-14) | — |
| API/E2E readiness | 11 | N/A | A review of parts does not start API/E2E | — |

## Source File Size And Structure Audit

Counted as non-empty lines, comments included, at the base and at the latest reviewed commit. The table lists every changed source file above 220 lines. All others are below 220. No file is above 500.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `internal/relay/relay.go` | 253 | 260 | Pass | Pass | One owner | Pass | None | None |
| `internal/vpn/member/member.go` | new | 256 | Pass | Pass | One owner | Pass | None | None |
| `internal/vpn/server/server.go` | new | 246 | Pass | Pass | One owner | Pass | None | None |
| `internal/vpn/server/devices.go` | new | 229 | Pass | Pass | One owner | Pass | None | None |
| `autobyteus-android/…/MainActivity.kt` | 420 | 449 | Pass | Pass | Only wiring added | Pass | None | None now; the next change should take something out |
| `scripts/…/bash/docker-runtime.sh` | 429 | 435 | Pass | Pass | Calls into `vpn.sh` | Pass | None | None |
| `scripts/…/powershell/DockerRuntime.ps1` | 423 | 432 | Pass | Pass | Calls into `Vpn.ps1` | Pass | None | None |
| `scripts/…/bash/commands.sh` | 377 | 390 | Pass | Pass | Option parsing only | Pass | None | None |
| `scripts/…/powershell/Commands.ps1` | 317 | 329 | Pass | Pass | Option parsing only | Pass | None | None |
| `autobyteus-ios/…/StartViewController.swift` | 224 | 323 | Pass | Pass | One screen | Pass | None | None |
| `autobyteus-ios/…/AppShellCoordinator.swift` | 223 | 263 | Pass | Pass | Only wiring added | Pass | None | None |
| `scripts/public/docker/autobyteus-docker.sh` | 245 | 245 | Pass | Pass | Revision and module list | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | A node too old for the VPN is told to update |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Pass | The lookup clock and `LookEvery` are gone, with their tests' use. Exported Go names were searched by text in round 1: the only two without a caller are methods the library's interface requires |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new product feature. The READMEs of the program, the launcher and both apps are updated and match the code.
- Files or areas likely affected: `docs/private_vpn.md` and `GLOSSARY.md`, both planned and not built yet. `data-contract.md` and `design-spec.md` are updated for SR-009.

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-004 | Confirmed | A server does move to another network. With SR-009 its answer holds in both orders |
| MP-007 | Confirmed | A server laptop wakes on another network: `lookup_test.go` walks the orders of events |
| MP-005 | Confirmed | The launcher checks the port before it touches the container |

New or reclassified premises: None beyond the gate above.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | — |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 10 / 10. Categories 1, 2 and 4 were raised because their findings are resolved and checked in the code. Categories 5 and 11 were scored again for the delta. The others are carried from CRR-001; the delta gives no reason to change them.

## Findings

None open. How round 1's four findings were resolved is in `code-review-revision-record.md`, CRR-002.

## Follow-ups

- Follow-ups this review added: None

## Classification

None. The review passes cleanly.

## Recommended Recipient

- `/solution_designer`, as the request and SR-008 say. It is not a handoff to API/E2E.

## Residual Risks

- The program relies on the server part's reports: every 60 s, and right before each `start` and `setAddress`. Without them it never notices a new address. This is the first thing to check when the node is built, together with an unknown gateway being passed as unknown (ARCH-REV-004).
- `portProven` says that a device connected on the port, not that the router forwards it. Only a real router can show whether the two ever differ.
- Nothing ran on Windows, Windows PowerShell 5.1 or Docker Desktop.
- The iPhone app's read of the VPN address (D-11) was not run on a real iPhone.
- The launcher and the apps were checked against stand-ins; the node's routes and `vpn-start` do not exist yet.
- No check used a real router, a real domain provider or the internet.
- `FU-003` still fails on the base and is not part of this ticket.

## Latest Authoritative Result

- Review Decision: `Pass` (finished parts)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 / 10; no category below 10
- Failure Origin: N/A
- Recommended Recipient: `/solution_designer`
- Notes: this Pass does not start API/E2E; the full review follows when the other parts are built.
