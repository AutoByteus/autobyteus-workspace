# Implementation Handoff — autobyteus-945: AutoByteus WireGuard VPN (IR-003: review of parts, after CRR-001)

**This is a review of parts. The implementation is not complete.** A Pass does **not** start API/E2E. The result and any
findings go to the Solution Designer (`/solution_designer`). The full review follows once the node, the extension package
and the web app are built.

CRR-001 failed the built parts with four findings, all in the VPN program. They are fixed (`db78824`). The launcher and
the phone apps had none and are unchanged. The node, the extension package, the web app and the documents still wait for
the prerequisite **autobyteus-834**, which is not in `personal` (checked 2026-12-24: `origin/personal` `cb88731622`
lacks `b5fd55170b`). No end-to-end path works yet: there is no node that knows the VPN.

## What This Review Covers

The program's fixes: program worktree, `git diff ac9a642..db78824`. `internal/` paths:

| Finding | What the program does now | Where | Tests (`vpnprogram` unless a path is given) |
| --- | --- | --- | --- |
| CR-945-01 | A handshake proves the present port only if it was made after the tunnel began to listen on it. `Peers` now reads the handshake time to the nanosecond | `vpn/server/watch.go` `reachedPortLocked`; set in `server.go` `openLocked` and `address.go` `move`; `vpn/tunnel/tunnel.go` | `portproof_test.go` |
| CR-945-02 (`SR-009`, `AR-016`) | No lookup clock of its own: each `localHost` report starts one when due. An address that is not the saved one counts when the next report names the same network; a save counts at once | `vpn/server/keeper.go`; `vpn/server/address.go` `presentLocked` / `countedLocked`; `vpn/address/keeper.go` `OnHome`, `Saved` | `lookup_test.go`; `vpn/address/address_test.go` |
| CR-945-03 (`SR-009`) | A code made for a computer is refused (`CODE_OTHER {name}`) on a computer that has another row, and stays unused | `vpn/server/codes.go` `admit`; `vpn/link/link.go`; `vpn/member/join.go` | `renewal_test.go`; IMP-04 on the built program |
| CR-945-04 | `tunnel.Bind` names the socket type; no other package imports the library | `vpn/tunnel/tunnel.go` | IMP-03 lists the importing packages |

Worth a look:

- **Two addresses, not one.** `public` is the address that counts, `waiting` one that waits for a report. "Another
  network" and the placement read either; saving and the domain update read only the one that counts.
- **An unknown network with a known home network** changes nothing now (C8: "on the home network"). Before, a `found`
  address was replaced there.
- **Tests that relied on the 200 ms lookup clock** now send reports, as the server part does (`untilPage`, `reports`).
- **AR-016:** its three sentences are added to C8 in `data-contract.md` (with "a changed address still waiting is
  dropped" at a save), and built.
- **The review's probes** (IMP-15): all passed in the recorded run, as written. R3 "localHost first" as written is a
  race, because it waits for the removed clock: it failed in an earlier run of the same code. With the next report added
  it no longer depends on the timing.

Where the program's part of the design's "Security rules the code must keep" sits (`internal/` paths):

| Rule | Where | Test |
| --- | --- | --- |
| 1 one UDP port and `127.0.0.1` only | `relay/relay.go` `Listen`; `vpn/server/server.go` `openLocked` (ports 8000 and 8001 exist inside the tunnel only) | IMP-04 lists the container's listeners |
| 2 a one-time ip reaches `10.94.0.1:8001` only; `join` from one-time ips, `hello` from computers | `vpn/server/server.go` `allow`; `vpn/tunnel/hub.go` `Write`; `vpn/server/sessions.go` `serve`, `register` | `TestWhatIsNotAllowedReachesNeitherTheServerNorAnotherDevice`, `TestJoiningAndReachingEachOther` |
| 3 the caller is the WireGuard key that sent the packet | each peer is allowed its one address (`peerOf`); a member takes names from the server's list | `TestDevicesReachTheServerAndEachOther`, `TestPhonesAndFiles` (a forged key gets nothing) |
| 5 codes, texts and the domain password are not logged or given back | `vpn/server/view.go` `PageDomain` | `TestNoCodeOrKeyReachesTheLog` (codes and keys; the password is not in it) |
| 6 domain updates to https only, no redirect, stop on refusal | `vpn/address/{domain,address}.go`, `vpn/server/keeper.go` | `TestDomainUpdateAnswers` (https, redirect), `TestKeepingADomainNameCurrent` (a refused password is not sent again) |
| 7 a join code gives no control | the program issues no credential | — |

Rules 4 and the `no-store` half of 5 are the node's: not built.

## Upstream Artifact Package

Paths are relative to this folder unless given in full.

- Upstream review applicability and handoff-rule result: independent architecture review selected (`Large`, `High`) and
  passed, `ARCH-REV-003` on `SR-006`, `ARCH-REV-004` on `SR-009`
- Requirements doc: `requirements-doc.md` (`SR-007`; unchanged since)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md`, with `data-contract.md`
- Supplemental task artifacts: the approved screens,
  `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `code-review-report.md`, `code-review-revision-record.md`
  (`CRR-001`), `evidence/CRR-001-probes.go.txt`

## Current Implementation Summary

| Part (design's order) | State | Where |
| --- | --- | --- |
| 1. Program `autobyteus-vpn` | Built | repository `autobyteus-tailscale`, worktree `/Users/normy/autobyteus_org/autobyteus-network-worktrees/autobyteus-945-vpn-server`, branch `codex/autobyteus-945-vpn-server`, `eef8553`, `cf6b3de`, `ac9a642`, `db78824` on `c0ab487` |
| 2. Phone apps | Built | this worktree: Android `5243f1b3b3`, `00dd326345`; iPhone `5ea971deba` |
| 5 (part). Launcher `vpn` command | Built, launcher revision 2 | `df626dc18c` |
| 3. Node, 4. Extension package, 5. Web app, 6. Documents and releases | **Not started** (834) | — |

Workspace worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-945-vpn-server`, branch
`codex/autobyteus-945-vpn-server`, base `5f1a68f423`. `origin/personal` has since gained only a version bump and another
ticket's records (no file in common). Nothing is pushed. `autobyteus-extensions` is untouched.

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: `SR-006` (design), `SR-007` (releases), `SR-008` (review of parts), `SR-009`
- Related architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-004`
- Related code-review revision IDs: `CRR-001`. API/E2E, delivery: `N/A`
- Triggering finding IDs: `CR-945-01` to `CR-945-04`; `AR-016` (Low)

**The releases (`SR-007`, REQ-016, AC-013, DEC-011).** This ticket includes them. Nothing is released by this role.
Delivery follows design-spec "Release order": (1) the program's `vpn-v…` release, which must not touch Tailscale's `v…`
releases; (2) its SHA-256 per platform into the extension's server part, no placeholder; (3) AutoByteus beta, merge and
tag in one session (the merge alone publishes the launcher's `vpn` command); (4) package, then catalog entry and catalog;
(5) check the published parts (AC-013; on a server the beta needs `vpn --tag beta`); (6) the user tries it, each step with
his yes; (7) stable on his word. The shown name is settled before step 2 (DEC-005): without the trademark permission it
is "AutoByteus VPN" unless the user decides otherwise.

Of SR-007's two asks: the release workflow keeps `vpn-v…` apart and leaves Tailscale's release "Latest" (`cf6b3de`,
IMP-13). "The package refuses to install on a placeholder SHA-256" belongs to step 4, not built.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: design-spec "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence: three repositories touched or to be touched, a new program listening on a UDP port, a new way for a phone to
  get its credential, a new contract version
- Selected route: `Code Review` of the finished parts again, asked by the Solution Designer. A Pass does not start
  API/E2E; the result and findings return to the Solution Designer. The prerequisite autobyteus-834 stays open
- Lightweight implementation self-review: `Not Applicable`
- New design impact or escalation trigger: `None`. No check that ran gave another answer than the design expects. One of
  the two first checks is only half run (below: the iPhone's interface read on a real device)

## Reviewed Behavior Implementation Trace

"Node" below means the parts not started.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One command starts the VPN on a server without a window | launcher `vpn` (`bash/vpn.sh`, `powershell/Vpn.ps1`) → node with `-p PORT:PORT/udp` → control socket `vpn-start`; program `start` | Partial: the node does not answer `vpn-start` yet; a launcher run today says the node must be updated |
| UC-002 | Owner starts at home | program `start`, port and address problems (`internal/vpn/server`, `internal/vpn/address`) | Program only; page and server part: node |
| UC-003 | Domain name kept current | `internal/vpn/address/{domain,keeper}.go`, `internal/vpn/server/keeper.go` | Program only; only an address that counts is sent |
| UC-004 | Join by code | `internal/vpn/{codes,member,server,link,tunnel}` | Program only; page (with the new `CODE_OTHER` text) and Nodes list: node |
| UC-005 | One scan, then one tap on the phone | program `addPhone`/`namePhone`; Android `connection/AddedNodeFinder.kt`, `shell/AddedNodeOffer.kt`, `ui/start/StartScreen.kt`, `MainActivity.kt`; iPhone `AutoByteusMobileCore/AddedNode{Finder,Offer}.swift`, `Start/StartViewController.swift`, `AppShellCoordinator.swift` | Program and apps; the two routes (C6) and Phone Setup: node |
| UC-006 | WireGuard file for a computer | program `makeFile` | Program only |
| UC-007 | See and remove devices | program `page`, `remove` | Program only; revoking the phone on the node: node |
| UC-008, UC-011 | Come back after restart, sleep, new address or port | `internal/vpn/{server,member}`, saved addresses and the member's 3 s check | Program, on loopback. A server elsewhere keeps its home address; the port note returns after a port change |
| UC-009 | Stop, switch provider, remove | program ends when its stdin closes | Card, warning and switch: node |
| UC-010 | "Your VPN" and Tailscale as before | `relay.New` takes its ranges; `internal/program` passes Tailscale's | Tailscale's program tests pass; node and web untouched |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Program: `cmd/autobyteus-vpn/`, `internal/vpnprogram/`, `internal/vpn/{address,codes,link,member,server,state,tunnel,wgkey}`,
  `internal/relay/relay.go`, `.github/workflows/{ci,release}.yml`, `README.md`, `go.mod`, `tools/notices`
- Launcher: `scripts/public/docker/autobyteus-docker.d/{bash,powershell}`, the two entry scripts, `launcher-revision.json`,
  `scripts/tests/test_public_docker_launcher_vpn.py`, one bullet in `autobyteus-server-ts/docker/README.md`
- Phone apps: the files in the UC-005 row, their tests, `ui/ShellUi.kt`, `ui/connect/ConnectingScreen.kt`,
  `Shell/ShellStyle.swift`, `SceneDelegate.swift`, both READMEs, `scripts/fake-mobile-server.py`,
  `scripts/ios-simulator-smoke.sh`
- Test harness kept in the ticket folder: `probes/{phone-check,port-check,container-check}`

## Important Assumptions

What the node must do so that the built parts work (the contract's C6 and C7, with what the parts rely on):

- `GET /rest/remote-access/added-phone` answers 200 `{name}` only for a phone just added; the apps read anything else as
  "not found".
- `POST` on the same route arrives with `Content-Type: application/json` and body `{}`, and answers `{mobileUrl}`. The
  route must accept that body.
- The control socket reads `vpn-start {…}` as one line, longer than today's 64-byte limit (the design says 512).
- `HeadlessVpnStart` may answer `running` only once the node's own private-network address is the VPN one
  (`10.94.0.1:8000`); before that the access code the launcher prints next would carry `127.0.0.1`.
- The server part sends `localHost` at start, every 60 s whether anything changed or not, and right before each `start`
  and `setAddress` (C8). **Without reports the program looks up its public address only at those two actions, and never
  notices a change.**
- `host()` passes an unknown local network where the node only has the placeholder id `this-computer` (the gateway could
  not be read), also outside a container (architecture review, ARCH-REV-004).
- The page has words for `CODE_OTHER {name}` (C8; the approved screens don't have this case).

## Known Risks

- **The case `SR-009` leaves:** a server that looks up its address elsewhere, sleeps before the next report and wakes at
  home takes the foreign address until the second report after that. The architecture review's 2-minute limit was a
  suggestion and is not built, since `SR-009` accepts the case.
- **`portProven` says a device from outside reached the server on the present port (C8), not that the router forwards
  it.** A computer connected at the change might get there through a path the server's own packets opened in the router.
  This depends on the router and was not tried.
- Going back to a port that was proven before shows it as proven (C1 keeps the port a device was last seen on).
- No test sends a handshake in the second or less between saving a new port and moving to it.
- **iPhone, D-11 not run on a device.** The design puts "both apps see the VPN's address" first in step 2. Android: passed
  (IMP-08). iPhone: the code reads the interfaces and the unit tests pass, but no real iPhone with the WireGuard app was
  used; that needs the user's phone and his yes. A simulator shares the Mac's network and can't stand in. `SR-008`: the
  check does not hold the rest back and the Solution Designer is asking the user for it; if it fails, only REQ-013's
  second step (Phone Setup's code) comes into use. By Apple's TN3179 a VPN is not a local network, so no Local Network
  prompt is expected (`investigation-notes.md`); not tried on a device.
- Nothing ran on Windows. The program's CI runs its tests there once the branch is pushed; the PowerShell launcher ran
  under PowerShell 7 on macOS only.
- The UDP port check ran on a Linux engine, not on Docker Desktop.
- macOS / Windows "allow incoming connections?" with the firewall on: not tried.
- `MainActivity.kt` is at 449 effective lines of 500; the next change there should take something out.
- One Android instrumented case failed once (`WebShellWindowInsetsTest`, keyboard inset) and then passed, also on a clean
  checkout; see IMP-09.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `Missing Invariant` (which addresses belong to the provider in use)
- Reviewed refactor decision: `Refactor Needed Now`, limited to two places
- Implementation matched the reviewed assessment: `Yes` for what is built. Done: the relay takes its ranges from its
  program. Open: the web store's `isPrivateNetworkAddress(address, range)` (web app, 834)
- If challenged, routed as `Design Impact`: `N/A`
- Where the build differs from the design's file list or wording:
  - Program: two more packages, `internal/vpn` (facts and shapes both sides share) and `internal/vpn/wgkey`.
  - A joined computer confirms the first `network` message of every session, not only after a move (C4), which also
    repairs a lost confirmation.
  - Phone apps: one more owner on each, `AddedNodeOffer`, holds what the list shows (looking, found, the 3 s, cancel).
  - The apps also look when the Switch node list shows; "on return" means after the app was really in the background.
  - A tap for which the computer gives no link goes back to the list, which looks again.
  - iPhone Debug builds only: `AUTOBYTEUS_UI_TEST_VPN_NODE` stands in for a VPN (UI test on the simulator).
  - The launcher's control-socket variable is renamed: two commands use it now.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the lookup clock, `LookEvery`, went with `SR-009`)
- Dead code found elsewhere, added to `follow-ups.md`: `None`
- Shared structures remain tight: `Yes`
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Source-file size guardrails: `Yes`. No source file over 500 effective lines. New program files over 220 lines
  (`member/member.go`, `server/server.go`, `server/devices.go`) each hold one concern and were not split
- Follow-ups: `FU-003`, now marked urgent (it also fails on the base)

## Persisted Data Transition Check (When Applicable)

- Approved decision: `network.json` `Not Affected` (new); `paired-devices.json` `Directly Usable — No Migration`;
  visibility key `Not Affected`; launcher `VPN_PORT` optional
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
- Evidence: the launcher puts `VPN_PORT` into the container's configuration hash only when set, so existing containers are
  not recreated (IMP-06). `paired-devices.json` and visibility are node work, not built
- Deviation: `None`

## Environment Or Dependency Notes

- New Go dependency: `golang.zx2c4.com/wireguard` (MIT), with its notice. The Tailscale program links none of it (IMP-03).
- The public address comes from two outside services (D-9); tests use stand-ins.
- Rules that hold: nothing on the user's computers, router, DNS or phone changed; tests listened on 127.0.0.1 or in
  containers; no domain, address or account of his is in the repositories.

## Test Impact Plan

The launcher and phone rows were written before the workspace code changed (base: branch commit `d7183b3af5`) and
updated as the change grew. The program repository has its own tests and no catalog; they are under Checks Run. The node
and web rows are a first pick: their searches run when that work starts, because the code they search is not final.

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `build-release` | the launcher's scripts change; their offline tests are in `scripts/tests/` | — |
| `android-app` | the start screen looks for a computer on the VPN and offers it | — |
| `ios-app` | the same on the iPhone | — |
| `remote-access` | the added-phone route, the paired device's `privateNetworkDevice`, the Phone Setup tab (node) | 3 (shape of a record) |
| `remote-collaboration` | private-network role, phones, visibility, provider switch, Nodes page cards (node) | 3 |
| `extensions` | contract version 6, `ownerRun`, `needsSetup`, `removeWarning`, Extensions page (node) | 3 |
| `node-access` | two new routes and the control socket's `vpn-start` (node) | — |
| `server-lifecycle` | compositions wire the new owners (node) | 9 |
| `migrations` | named by kind 9 | 9 |
| `projects` | named by kind 9 | 9 |
| `app-runtime` | named by kind 9 | 9 |
| `web-shell` | new texts in `localization/messages/{en,zh-CN}` (node) | — |
| `others` | every ticket | — |

Unaffected areas: the groups not picked, gathered under one reason each.

- No run, turn, tool, prompt or run data changes: every `*-runtime` group, `runtime-management`, `runtime-switch`,
  `agent-runs`, `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction`,
  `token-usage`, `agent-tools`, `mcp-and-tool-lists`, `skills`, `memory`, `memory-sync`, `work-journal`,
  `agent-definitions`, `agent-packages`, `teams`, `orgs`, `collaboration`, `run-history`, `restart-resume`,
  `context-files`, `user-files`
- Not touched: `file-explorer`, `workspaces`, `terminal`, `app-catalog`, `app-config`, `app-pages`, `app-sdks`,
  `llm-providers`, `updates`, `message-gateway`, `desktop-shell` (the Electron proxy is kept as it is), `settings`
  (the changed Settings pages' tests belong to `extensions`, `remote-access` and `remote-collaboration`), `phone`
  (the web's phone shell does not change; the native start screen is `android-app` / `ios-app`)
- No `autobyteus-ts` or stream-contract change: `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`,
  `stream-contracts`
- The launcher's existing commands keep their words: `computers` (its web command strings do not change)

Search: every name the change removes or renames, and every owner it changes. A test found is a candidate whatever its group.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| Launcher files, their revision and usage | `git grep -lE 'public/docker\|autobyteus-docker(\.sh\|\.ps1\|\.d)?\|launcher-revision' -- '*test*' '*spec*' 'scripts/tests'` | `scripts/tests/test_public_docker_launcher_{access_code,revision,shared_workspace,stop,update}.py`, `scripts/tests/test_docker_build_context_sources.py`, `scripts/tests/windows/launcher-access-code-smoke.ps1`, Docker starter tests (their messages name `upgrade --all`, unchanged), `dockerNodeLauncherCommands.spec.ts`, `DockerNodeStartGuideCard.spec.ts`, `NodeAccessNotice.spec.ts`, `NodeServerUpdate.spec.ts`, `node-update-routes.test.ts`, `remote-nodes-page-probe.mjs`, `remove-docker-desktop-computers-live.e2e.test.ts` |
| The launcher's control-socket variable, renamed (`ACCESS_CODE_SOCKET` / `$Script:AccessCodeSocket` to `NODE_CONTROL_SOCKET` / `$Script:NodeControlSocket`) | `git grep -nE 'ACCESS_CODE_SOCKET\|AccessCodeSocket'` | `test_public_docker_launcher_access_code.py` (its PowerShell text contract; searched after the rename, when that case failed) |
| Start screens (`StartScreen`, `StartViewController`, their callbacks) | `git grep -nE 'StartScreen\|StartViewController' -- autobyteus-android autobyteus-ios` | none (the Android device tests only share the words "start screen") |
| The other changed phone-app owners and test helpers | `git grep -lE 'ShellUi\|ShellUI\|ShellStyle\|ConnectingScreen\|AppShellCoordinator\|SceneDelegate\|MainActivity\b\|TinyHttpServer\|TinyHTTPListener\|fake-mobile-server\|ios-simulator-smoke' -- '*Test*' '*test*' '*spec*' autobyteus-ios/scripts .github/workflows` | `MainActivityManifestTest.kt`, `NodeMediaHttpTest.kt`, `NodeMediaHTTPTests.swift`, the iPhone UI tests, `ios-release-contract-check.py`, `ios-simulator-smoke.sh`, `release-ios.yml` |

Coverage decisions: the picked groups' tests and the search's hits. A new test goes into its group's folder.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `scripts/tests/test_public_docker_launcher_vpn.py` | `build-release` | `Add` | UC-001, REQ-011, REQ-014, AC-012 | the `vpn` command, the UDP port check, what is left unchanged on refusal |
| `scripts/tests/test_public_docker_launcher_{revision,update}.py` | `build-release` | `Needs Update` | AC-009 | each publishes revision 2 as the newer one; the launcher becomes revision 2 |
| `scripts/tests/test_public_docker_launcher_shared_workspace.py` | `build-release` | `Needs Update` | AC-009 | its fake Docker learns the port check, `port`, `vpn-start` and a stopped container; its module lists gain `vpn.sh` / `Vpn.ps1` |
| `scripts/tests/test_public_docker_launcher_access_code.py` | `build-release` | `Needs Update` | AC-009 | the renamed variable; `Vpn.ps1` in its parse list |
| `scripts/tests/windows/launcher-access-code-smoke.ps1`, `docker.ps1` | `build-release` | `Needs Update` | AC-009, AC-012 | the smoke gains the `vpn` steps; its fake Docker the port |
| `scripts/tests/test_public_docker_launcher_{stop,state_ownership}.py`, `test_docker_build_context_sources.py` | `build-release` | `Still Valid` | AC-009 | existing commands behave as before |
| The other launcher search hits (web, server, starter) | several | `Still Valid` | AC-009 | they read launcher commands that keep their words |
| Android `AddedNodeFinderTest.kt`, `AddedNodeOfferTest.kt` | `android-app` | `Add` | REQ-013, AC-010 | when a look starts, which answers count, the 3 s, the tap |
| iPhone `AddedNodeFinderTests.swift`, `AddedNodeOfferTests.swift`, `AddedNodeUITests.swift` | `ios-app` | `Add` | REQ-013, AC-010 | the same, and the screens on the simulator |
| `TinyHttpServer.kt`, `TinyHTTPListener.swift` | `android-app`, `ios-app` | `Needs Update` | — | test server records the request method |
| `fake-mobile-server.py`, `ios-simulator-smoke.sh` | `ios-app` | `Needs Update` | — | the smoke runs every UI test and fails on a skip, so it starts the fake with `--added-phone-name` |
| `MainActivityManifestTest.kt` | `android-app` | `Still Valid` for this ticket | — | no new permission here; it already fails on the base (`FU-003`) |
| Other existing Android and iPhone tests | `android-app`, `ios-app` | `Still Valid` | AC-009 | no changed contract |

- Selected to run: IMP-06, IMP-07, IMP-09, IMP-10, IMP-11, IMP-12, IMP-14

## Checks Run

Evidence files are in `evidence/`. "ws" is this worktree, "ts" the program's.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `gofmt -l .; go vet ./...` (3 systems); `go test -count=1 ./...` | ts `db78824` | macOS arm64, go1.27.4 | both programs | REQ-001–007, 014, 015; AC-003, 004, 005, 011 | Pass | `IMP-01-program-tests.txt` | 13 `ok` lines, `exit=0`. `member` and `server` are tested through `vpnprogram` |
| IMP-02 | `go test -race -count=1` on the VPN packages and the relay | ts `db78824` | same | VPN program, relay | same | Pass | `IMP-02-program-race.txt` | 8 `ok` lines, `exit=0` |
| IMP-03 | builds of both programs for 5 targets, `go mod verify`, what the Tailscale program links, who imports the library | ts `db78824` | same | build | REQ-002, 011; CR-945-04 | Pass | `IMP-03-program-static.txt` | `darwin: 0 / linux: 0 / windows: 0` in the Tailscale program; only `tunnel` and `tunneltest` import it |
| IMP-04 | `probes/container-check/check.py` (now also a code made for another computer) | ts `db78824` | throwaway Linux engine, container without rights, published UDP port | the built program | REQ-002, 007, 011; AC-001, 008 (in part); CR-945-03 | Pass | `IMP-04-container-check.txt` | `{"refused": "CODE_OTHER", "name": "Member"}`; `the member reached it after 4.3 s` |
| IMP-05 | `probes/port-check/port-check.sh` | ws `d7183b3af5` (engine only) | throwaway Linux engine | Docker's answers the launcher relies on | design "The VPN's UDP port" | Pass | `IMP-05-udp-port-check.txt` | `address already in use` / `port is already allocated`; a stopped holder is `exit=0` |
| IMP-06 | `python3 -m unittest discover -s scripts/tests -p 'test_public_docker_launcher_*.py'` | ws `df626dc18c` | macOS, bash 3.2, pwsh 7.7.1, fake Docker | launcher | UC-001, REQ-011, 014, AC-009 | Pass | `IMP-06-launcher-tests.txt` | `Ran 99 tests` … `OK` |
| IMP-07 | `scripts/tests/windows/launcher-access-code-smoke.ps1` | ws `df626dc18c` | pwsh on macOS | PowerShell launcher | same | Pass | `IMP-07-launcher-smoke-pwsh.txt` | 34 `PASS`, no `FAIL` |
| IMP-08 | `probes/phone-check`: a second app reads the addresses of another app's VPN | ws `115e1fadd5` (test apps) | own Android 15 emulator | Android, design D-11 | REQ-013 | Pass | `IMP-08-android-interface-check.txt` | `tun0` with `10.94.0.5` seen by the viewer app |
| IMP-09 | `:app:testDebugUnitTest`; `:app:connectedDebugAndroidTest` | ws `00dd326345` | same | Android app | REQ-013, AC-009, 010 | Pass except `FU-003` | `IMP-09-android-tests.txt` | unit 154, 1 failed (`theAppHoldsNoNewPermission`, on the base too); device 25, 6 skipped, 0 failed |
| IMP-10 | `probes/phone-check/flow.py`: the app, another app's VPN, a fake node | ws `4a3d3537de` | same | Android one-tap flow | UC-005, AC-010 | Pass | `IMP-10-android-one-tap-flow.txt`, `IMP-10-*.png` | 11 `PASS`, `All cases passed.` |
| IMP-11 | `xcodebuild … -only-testing:AutoByteusMobileCoreTests test` | ws `5ea971deba` | Xcode 26.1.1, own iPhone 17 simulator, iOS 26.1 | iPhone core | REQ-013, AC-009, 010 | Pass | `IMP-11-ios-core-tests.txt` | 106 tests, 1 skipped, 0 failures |
| IMP-12 | `ios-simulator-smoke.sh`; rendered states | ws `5ea971deba` | same, fake node | iPhone app | UC-005, AC-010 | Pass | `IMP-12-ios-ui-smoke.txt`, `IMP-12-*.png` | `Executed 10 tests, with 0 failures` |
| IMP-13 | the release workflow's tag and publish steps, `git` and `gh` stubbed | ts `cf6b3de` | macOS bash 3.2, not a runner | `release.yml` | SR-007 | Pass | `IMP-13-release-workflow-rehearsal.txt` | `[vpn-v1.2.3] … [--latest=false]`; Tailscale stays `v1.2.3` |
| IMP-15 | the review's probes, unchanged, in a scratch copy | ts `db78824` | macOS arm64 | VPN program | CR-945-01 to 04 | Pass | `IMP-15-review-probes.txt` | six probe runs `PASS`; see the note on R3 |
| IMP-14 | `pnpm check:module-cycles --ticket`; `pnpm check:test-catalog`; licensing, artifact hygiene and secret checks | ws `d5f72db7ea` | macOS | repository rules | — | Pass | `IMP-14-repository-gates.txt` (licensing, hygiene, secrets rerun on `569100c087`) | `new reciprocal folder pairs: 0`; `3725 test files in 65 groups … OK`; `Licensing is consistent.`; `secret gate: PASS` |

The new log test (`internal/vpnprogram/log_test.go`) was checked once to fail when the join code is added to a log line.
The new tests and assertions of `IR-003` for CR-945-01 to 03 were each checked to fail with their fix taken out (also
`AR-016`'s "saved address, not the last lookup" and "a save ends the wait"). CR-945-04 has no test: IMP-03 lists who
imports the library.

- Base merged this round: `No`
- Not run, and why:
  - Node, extension, web checks and any end-to-end path: not built.
  - Typechecks of `autobyteus-web` and `autobyteus-server-ts`: no TypeScript changed.
  - Windows (needs a push or a Windows machine), Windows PowerShell 5.1, Docker Desktop, firewalls.
  - A real iPhone and a real Android phone with the WireGuard app; a real router, the internet, a real domain provider
    (need the user's yes; AC-006 has a test stand-in only, AC-007 is his phone).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces: the first screen and the saved-node list of the Android and iPhone apps, and Connecting.
- References: `ui-ux-spec.md` "Phone app", VIS-080–087.
- Existing components: each app's own button, label, row and icon styles; nothing new in the shared style.
- Rendered surfaces: own Android emulator; own iPhone simulator. No web screen changed.
- Inspected: today's screen without a VPN, looking, found, one tap, connecting, the found row above saved nodes, a long
  computer name (iPhone and Android).
- Found and corrected: Android asked twice when the app opened; on the iPhone a long name wrapped left-aligned in the
  button (centred now; the button may also grow past 56 pt for a name that needs more lines).
- Not verified: iPad and tablet layouts, very large system text, TalkBack and VoiceOver (the row has a spoken label),
  real devices. Icons are the apps' own filled monitor, as their node rows use, where the pictures draw an outline one.

## Downstream Coverage Hints / Suggested Scenarios

For the round after the node exists; listed now so they are not lost.

- Join the built parts once on a production install: program, node, page, launcher, phone app. Every part so far was
  checked against a stand-in for its neighbour.
- `vpn` on a clean server, then the printed join code and access code from another computer (AC-012); the access code must
  not carry `127.0.0.1`.
- A phone that was not just added is refused at both routes (AC-010, design security rule 4).
- On the user's iPhone, first: does the app see the VPN's address (D-11).
- A real change of the home address arrives with the second report (about 2 minutes; REQ-008 allows 5).
- A "New code" pasted on the wrong computer: the page's words, and the code still works on the right one.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of it, after the implementation is complete and reviewed. This review of parts does not start it.
