# Code Review Report — autobyteus-945, AutoByteus WireGuard VPN (finished parts)

This is a review of parts, as SR-008 asks. The node, the extension package, the web app and the documents are not built yet. **Neither a Pass nor this result starts API/E2E.** The full review follows when those parts are built.

**Result: Fail.** Four findings, all in the VPN program. The launcher and the phone apps have none.

| Finding | Severity | In one line | Owner |
| --- | --- | --- | --- |
| CR-945-01 | High | After a port change, the new port counts as proven at once, so the note "open this port" never comes back | Implementation |
| CR-945-02 | High | A server laptop that moves to another network can take that network's address as its own home address | Solution Designer |
| CR-945-03 | Medium | A renewal code used on the wrong computer gives two devices the same key, and one is cut off later | Implementation |
| CR-945-04 | Medium | Server and Member import a WireGuard library type that only Tunnel may know | Implementation |

## Review Round Meta

- Review Entry Point: `Implementation Review` (finished parts)
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md`; the approved screens `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md`; `product-design-review.md`
- Relevant Solution Revision IDs: SR-006, SR-007, SR-008
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review` of the finished parts
- Review Scope Evidence (round >1): N/A
- Trigger: request from `/implementation_engineer`, IR-002, at SR-008's request
- Prior Review Round Reviewed: None
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None. A new program listens on the internet, and a phone gets its credential in a new way.

## Review Scope

- Changed implementation and behavior reviewed:
  1. The VPN program: `autobyteus-tailscale`, `git diff c0ab487..ac9a642`
  2. The launcher's `vpn` command: workspace commit `df626dc18c`
  3. The phone apps' one-tap flow: workspace `git diff df626dc18c..5ea971deba -- autobyteus-android autobyteus-ios`
- Files / areas reviewed: all non-test source of these three changes, the release workflow, README changes, and the changed tests
- Explicit exclusions: node, extension package, web app, owner's guide and glossary (not built)
- Paths starting with `internal/` or `cmd/` are in `autobyteus-tailscale` at `ac9a642`.

**Checks this review ran**, in a scratch copy of `ac9a642` on macOS arm64, on loopback only. Source and output: `evidence/CRR-001-probes.go.txt`, `evidence/CRR-001-probes.txt`. The implementation's recorded checks (IMP-01 to IMP-14) cover unchanged code and were reused, not rerun.

| Probe | Question | Result |
| --- | --- | --- |
| R1 `TestReviewPortProven` | Is a new port unproven until a device uses it? | Fail: proven at once, and still 3 s later |
| R2 `TestReviewSwappedCodes` | Two renewal codes used the wrong way round | Fail: a computer that was told it joined gets no answer 25 s later |
| R2b `TestReviewWrongComputer` | A renewal code used on another computer of the VPN, then a server restart | Fail: works before the restart, no answer 25 s after it |
| R3 `TestReviewLookBeforeLocalHost` | The address lookup comes before the node reports the new network | Fail: `addressChanged` with the foreign address. In the other order it passes |
| R3b `TestReviewStartElsewhere` | The program starts on another network | Fail: `anotherNetwork`, but the address is already the foreign one |
| Stress, two tests of 60 s | Closing a tunnel right after a connection, and under traffic | Pass: 23 and 7451 rounds, no panic |

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes
- Design spec's use cases and production paths verified against the implementation: Yes, for the built parts
- Design review report and round confirmed: round 3, Pass
- Behavior-basis status: `Confirmed`. The approved behavior is clear; CR-945-01 to 03 are places where the program does not give it.
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: how the program is to know that its network id is out of date (CR-945-02)

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed (launcher and program) | launcher `vpn` → `start_node` with the UDP port → control socket `vpn-start` → codes printed | The node's answer is not built |
| UC-002 | Confirmed (program) | `start` → `Create` → lookup, listen, save | — |
| UC-003 | Confirmed (program) | `keeper.go` `update` → `address.Send` | See CR-945-02 for a server away from home |
| UC-004 | Confirmed (program) | code → one-time tunnel → `admit` → `enrolLocked` → own key | See CR-945-03 for a renewal code on another computer |
| UC-005 | Confirmed (program and apps) | list shown or app back → finder → offer → one tap → `NodeConnectionFlow` | The node's two routes are not built |
| UC-006 | Confirmed (program) | `makeFile` | — |
| UC-007 | Confirmed (program) | `remove` takes the peer and the row away | Revoking the phone on the node is not built |
| UC-008 | Confirmed (program) | saved endpoints, member's 3 s check | See CR-945-02 |
| UC-009 | Confirmed (program) | `stop`, `leave` | The provider switch is not built |
| UC-010 | Confirmed | the relay takes its network as an argument; Tailscale passes its own values | — |
| UC-011 | Confirmed (program) | `setAddress` → `move` → acknowledged by joined computers | See CR-945-01 for the port note |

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
| CAND-1 | A handshake from before the port change proves the new port | SC-1 | Every owner who changes the port after a device was once connected from outside. No coincidence | The page hides the one instruction he needs; devices cannot get in | R1 | Promote | This ticket | CR-945-01 |
| CAND-2 | The lookup is credited to a network id that is out of date | SC-2 | A server on a laptop that is carried to another place. One coincidence: the program's timer fires before the node's | Wrong home, wrong problem text, codes with a foreign address, domain name sent there | R3, R3b | Promote | This ticket | CR-945-02 |
| CAND-3 | One key in two device rows | SC-3 | An owner renewing two computers mixes up two codes. One coincidence, his mistake | The computer is told it joined, then is cut off | R2, R2b | Promote | This ticket | CR-945-03 |
| CAND-4 | `server` and `member` import `wireguard/conn` | SC-4 | N/A, engineering contract | The library's type is part of three packages' interfaces | imports below | Promote | This ticket | CR-945-04 |
| CAND-5 | A taken new port closes the old one, and joined computers are not told | UC-011 | — | — | The approved text says every device then needs a new code; `TestATakenPort` asserts it | Reject | — | Approved behavior |
| CAND-6 | Closing a tunnel while the library still sends could panic | — | — | — | Two stress tests, no panic | Reject | — | Not shown |
| CAND-7 | A tap for which the computer gives no link returns to the list without a message | UC-005 | A phone whose 30 minutes just ended | The list looks again | Recorded in the handoff; the screens have no text for it | Reject | — | Recorded deviation, reason holds |
| CAND-8 | The launcher writes a port that the node answered into a file that is later sourced | UC-001 | A hostile node | Docker refuses anything but a number before the file is written | `bash/vpn.sh:23-30`, `docker-runtime.sh:293` | Reject | — | Not reachable |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | CR-945-01, CR-945-02. All other built paths, with their refusals, traced without a defect | Fix both |
| Approved behavior-defining supplements | 1 | Fail | ui-ux-spec line 92 not met (CR-945-01). Phone screens match the text, order and layout of VIS-080 to 087 | As CR-945-01 |
| Data contract followed | 2 | Fail | CR-945-03: a device's key identifies it, and two rows can hold one key. The other fields of C1 to C4, C7 and C8 follow the contract | Fix |
| Approved persisted-data transition decision | 2 | Pass | `network.json` is new; `VPN_PORT` is optional and enters the configuration hash only when set | — |
| Reusable owned structures | 2 | Pass | Shared shapes in `internal/vpn` and `wgkey` | — |
| Shared-structure tightness | 2 | Pass | No overlapping shapes | — |
| Data-flow spine preserved | 3 | Pass | DS-1, 2, 4, 5, 7, 8 run through the planned owners | — |
| Off-spine concern clarity | 3 | Pass | Address, domain and watch loops sit beside the server's main line | — |
| Task design health assessment | 4 | Pass | The relay takes its ranges from its program, as planned | — |
| Ownership boundary preservation | 4 | Pass | One owner per timer and file | — |
| Existing capability reuse | 4 | Pass | `control`, `handover`, `callersocket`, `relay`; apps reuse `NodeConnectionFlow` | — |
| Repeated coordination ownership | 4 | Pass | The port check is in `start_node`, so every command has it | — |
| No unjustified duplication | 4 | Pass — deviation recorded, reason holds | The bash and PowerShell launchers, and the two phone apps, are twins by design; a test compares the launchers' client text | — |
| Empty indirection | 4 | Pass | `AddedNodeSource` is a test seam; `AddedNodeOffer` owns the 3 s and the state | — |
| Authoritative Boundary Rule | 4 | Fail | CR-945-04 | Fix |
| Dependency graph | 5 | Pass | `go list` import graph: no cycle; `server` and `member` never import each other; nothing under `vpn/` imports Tailscale or `membership`. The one bypass is scored in category 4. Workspace: IMP-14, no new folder pair | — |
| Visible dependencies | 5 | Pass | Dependencies are passed in through `Env` and constructors | — |
| Interface clarity | 6 | Pass | One subject per action; refusals are codes | — |
| Separation of concerns | 7 | Pass | See size audit | — |
| File placement | 7 | Pass | As the design's file list; two extra packages recorded | — |
| Flat-vs-over-split layout | 7 | Pass | — | — |
| Naming quality | 8 | Pass | Terms match the glossary additions planned | — |
| Patch-on-patch complexity | 9 | Pass | — | — |
| Test scenarios clear and requirement-aligned | 11 | Pass | AC-003, 004, 005, 011 are each driven through the program's actions. The findings' fixes name the cases to add | — |
| Test fixtures reusable | 11 | Pass | Launcher tests share one fake Docker | — |
| No stale or compatibility-only tests | 11 | Pass | — | — |
| Tests outside the picked groups | 11 | Pass | None. Changed groups: `build-release`, `android-app`, `ios-app`. The program's repository has no catalog | — |
| Added tests' folder and name | 11 | Pass | All in their group's folder | — |
| Catalog entries | 11 | Pass | None needed; the check is OK (IMP-14) | — |
| API/E2E readiness | 11 | N/A | A review of parts does not start API/E2E | — |

## Source File Size And Structure Audit

Counted as non-empty lines, comments included, at the base and at the reviewed commit. The table lists every changed source file above 220 lines. All others are below 220. No file is above 500.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `internal/relay/relay.go` | 253 | 260 | Pass | Pass | One owner | Pass | None | None |
| `internal/vpn/member/member.go` | new | 256 | Pass | Pass | One owner | Pass | None | None |
| `internal/vpn/server/server.go` | new | 250 | Pass | Pass | One owner | Pass | None | None |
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
| Dead code removed in the touched files and modules | Pass | Exported Go names searched by text: the only two without a caller are methods the library's interface requires |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new product feature. The READMEs of the program, the launcher and both apps are updated and match the code.
- Files or areas likely affected: `docs/private_vpn.md` and `GLOSSARY.md`, both planned and not built yet. If CR-945-02 changes the contract, also `data-contract.md`.

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-004 | Confirmed | A server does move to another network. AR-010's answer holds only when the node's report arrives before the lookup (CR-945-02) |
| MP-005 | Confirmed | The launcher checks the port before it touches the container |

New or reclassified premises: None beyond the gate above.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-945-01, CR-945-02 |
| 2 | `Data Contract And Data-Model Tightness` | 8 | CR-945-03 |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 8 | CR-945-04 |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 9.4 / 10. Categories 1, 2 and 4 are below the bar of 9.2.

## Findings

### CR-945-01 — A changed port counts as proven before any device used it
- Severity and category: `High`, category 1
- Protects: UC-011, UC-002; C1 `outsidePort`, C8 `portProven`; ui-ux-spec line 92. Gate: CAND-1
- Problem: the note that names the port to open must come back when the port changes. `internal/vpn/server/watch.go:56-64` looks only at whether a device has ever had a handshake, not when. So the last handshake on the **old** port marks the **new** port as used within a second. `internal/vpn/server/view.go:136` then answers `portProven: true`, and the owner is never told to open the new port, while no device can get in.
- Evidence: R1. The phone was switched off before the change, and the new port was still "proven".
- Required action: count only a handshake made after the server began to listen on the present port. Add a test: connect from outside, change the port, `portProven` is false until a device connects on it.
- Classification and owner: `Local Fix`, implementation engineer

### CR-945-02 — A server away from home can take the foreign address as its home address
- Severity and category: `High`, category 1
- Protects: UC-008, UC-003; C8 `anotherNetwork` ("no domain update is sent and the address is left alone"); MP-004, AR-010. Gate: CAND-2
- Problem: the program looks up the public address every 60 s. The node reports the local network every 60 s, on a timer of its own. `internal/vpn/server/server.go:100-112` credits the lookup to the network the node reported last. When a laptop wakes elsewhere and the lookup comes first, `internal/vpn/address/keeper.go:55-75` sees "same network, new address". It overwrites the home address and the server's address. When the node's report arrives, the two addresses are equal, so `anotherNetwork` (`keeper.go:21-24`) can no longer be recognised.
- What the owner gets: "the address changed" and a request for new codes, instead of "this computer is on another network". Codes carry the foreign address, and by the code a domain name would be pointed there too (not run).
- At a start on another network there is a related case: the first lookup changes the address before the first report. `anotherNetwork` is then shown, but the address is wrong (R3b).
- How often: which timer fires first after waking is a matter of chance. From the two equal intervals I expect about half of such moves; I did not measure it.
- Evidence: R3 fails when the lookup is first and passes when the report is first; R3b.
- Why this goes to the design: the contract gives the program no way to know that its network id is out of date, since `localHost` is passed only on a change (data-contract line 186).
- Required action: decide how the program knows which network a lookup belongs to before it takes a changed address. Possible answers, none prescribed:
  - take a changed address only after a node report that is newer than the lookup;
  - let the program check the computer's own addresses (`Env.OwnAddresses` exists);
  - at a start with a known home, wait for the first report.

  Then test both orders, and the start elsewhere.
- Classification and owner: `Design Impact`, Solution Designer

### CR-945-03 — A renewal code on the wrong computer puts one key in two rows
- Severity and category: `Medium`, category 2
- Protects: UC-004, UC-008, UC-011; C1, where a device is recognised by its key. Gate: CAND-3
- Problem: for a renewal code, `internal/vpn/server/codes.go:181-206` takes the row the code was made for and does not look whether the joining computer already has another row. Both rows then hold the same key.
  - Two codes used the wrong way round: the second join removes the key of its row from the tunnel (`internal/vpn/server/sessions.go:51-58`), and with it the first computer, which was told it had joined.
  - One code on another computer of the VPN: it works until the server restarts. Then `internal/vpn/server/server.go:138-165` sets one peer per row, the last row wins, and the computer is cut off.
- Why Medium: it needs one mistake by the owner, and further new codes repair it.
- Evidence: R2, R2b.
- Required action: make sure that a key never stands in two rows, for example by clearing the other row or refusing the code. Test both sequences, the second with a restart.
- Classification and owner: `Local Fix`, implementation engineer. If the answer is a refusal, its text needs the Solution Designer.

### CR-945-04 — Server and Member know the WireGuard library
- Severity and category: `Medium`, category 4 (Authoritative Boundary Rule)
- Protects: design-spec "Boundaries", line 258: `Tunnel` hides wireguard-go; "importing them in Server or Member" is what callers must not do. Gate: CAND-4
- Problem: `internal/vpn/server/env.go:10,20` and `internal/vpn/member/join.go:11,26` import `golang.zx2c4.com/wireguard/conn` for the type of `NewBind`, and `internal/vpnprogram/program.go:20,42` passes it on. A change of the library's type reaches three packages outside its owner. The handoff does not record this as a deviation.
- Required action: let `tunnel` offer the type, for example `tunnel.Bind`, and use that. No behavior changes.
- Classification and owner: `Local Fix`, implementation engineer

## Follow-ups

- Follow-ups this review added: None

## Classification

- CR-945-02: `Design Impact`
- CR-945-01, CR-945-03, CR-945-04: `Local Fix`

## Recommended Recipient

- `/solution_designer`, as the request and SR-008 say. The three local fixes are for the implementation engineer and do not depend on CR-945-02 or on autobyteus-834.

## Residual Risks

- Nothing ran on Windows, Windows PowerShell 5.1 or Docker Desktop.
- The iPhone app's read of the VPN address (D-11) was not run on a real iPhone.
- The launcher and the apps were checked against stand-ins; the node's routes and `vpn-start` do not exist yet.
- No check used a real router, a real domain provider or the internet.
- `FU-003` still fails on the base and is not part of this ticket.

## Latest Authoritative Result

- Review Decision: `Fail` (finished parts)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.4 / 10; category 1 = 7 (CR-945-01, CR-945-02), category 2 = 8 (CR-945-03), category 4 = 8 (CR-945-04)
- Failure Origin: N/A
- Recommended Recipient: `/solution_designer`
- Notes: a later Pass of these parts does not start API/E2E; the full review follows when the other parts are built.
