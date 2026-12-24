# Implementation Handoff — autobyteus-945: AutoByteus VPN (IR-007: CR-945-07, CR-945-08, D-14, D-15, D-16)

API/E2E round 1 failed; the code review traced the origin (`CRR-006`) and two findings were the implementation's:
`CR-945-07` and `CR-945-08`. The design then answered the other two points (`SR-014`, `SR-015`: D-14, D-15, D-16),
passed by `ARCH-REV-008`. **All five, and the owner's guide, are built and go to code review in one round.**

Nothing is released. Releases are Delivery's (design-spec "Release order").

## This Round

| Item | Built | Proof |
| --- | --- | --- |
| `CR-945-07`: the `vpn` command ended with "turned off" on a node it had to start | In the node, not the launcher: an extension that is on counts as **starting** until the node has tried to start it (`extension-starts.ts`, used by `ExtensionManager`). `vpn-start` then answers `starting`, which the launcher already waits on | IMP-33: the new tests fail before and pass after; five restarts of a built node, `starting` then `running`; with the old rule, five of five "turned off" |
| `CR-945-08`: one press made a code again on coming back | `PhonesPanel.vue` reads the press once, removes `way` and `renew` from the address and hands it to the VPN setup, which says when it has taken it | IMP-34: three new spec cases fail before; in the running app each of four presses made one code; tab away and back, reload, back/forward made none |
| D-14: the Mac's firewall question | `onMac` in the program's `page`; `portMac` after the port note's proof sentence; `helpMac` first in the help; en and zh-CN (C8 "On a Mac") | IMP-35, IMP-36 |
| D-15: a wrong server name no longer cuts a joined computer off | A member writes `lastAnswered` at every answer over a public address, before it takes a new address, and tries the contract's order, each entry once (C1) | IMP-35: `TestAWrongNameDoesNotCutAComputerOff` and `TestAWrongNameAndANewPortInOneSave` fail on the old `member.go`, pass three times, and fail without the entry "address of `lastAnswered` at the present port" |
| D-16: the server's name | Both launchers give a container with `VPN_PORT` `--hostname`: the computer's name, or the node's name when it can't be read or is `localhost`. Not in the configuration hash | IMP-37 (fake Docker; `--hostname` not tried on a real Docker) |
| Owner's guide | `docs/private_vpn.md`: the Mac's question and that macOS may ask again after an update; the server's name; the address a joined computer keeps | — |

**What goes beyond the findings' and the design's words, for your judgement:**

1. **A start already tried is not repeated** (`ExtensionStarts.startThoseOn`). Without it, an extension turned on while
   the node was still starting was started twice; a test showed it.
2. **The start bookkeeping moved out of `ExtensionManager`** into `services/extension-starts.ts` (manager 464 effective
   lines).
3. **A press is not remembered beyond the page.** It is taken out of the address at once and held only until the VPN
   setup takes it. Leaving before the code is made (a VPN still starting, Phone access off) drops it: the person presses
   again.

## What To Review, And From Which Base

| Repository | Worktree / branch `codex/autobyteus-945-vpn-server` | Review range of this round | Pushed |
| --- | --- | --- | --- |
| `autobyteus-workspace` | this worktree | `git diff 7f1805a58d..9040f2c0ea -- . ':!tickets'`, 18 files (my commits `2673c21adc`, `3d4595432b`, `9040f2c0ea`; the others between are the design's documents) | Yes |
| `autobyteus-extensions` | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-945-vpn-server` | `git diff 9e0ff5c..209cd1f`, 3 files | **No** (Delivery's) |
| the program (`AutoByteus/autobyteus-tailscale`, public; `autobyteus-network` only redirects to it) | `/Users/normy/autobyteus_org/autobyteus-network-worktrees/autobyteus-945-vpn-server` | `git diff 69d9606..316b242`, 9 files | Yes |

`origin/personal` (`5aba31aaea`) is four first-parent commits ahead of the merged base (`480382a1bb`); a trial merge is
clean. They are not merged; merging is Delivery's.

**Before the merge (`SR-016`):** autobyteus-60 also plans extension contract version 6. `origin/personal` supports
versions 1 to 5 today (`SUPPORTED_CONTRACT_VERSIONS`), so 6 stands. If it holds 6 right before the merge, ours becomes 7
first, in both repositories, at the places `SR-016` lists.

## Upstream Artifact Package

Paths are relative to this folder unless given in full.

- Upstream review applicability and handoff-rule result: independent architecture review selected (`Large`, `High`) and
  passed, `ARCH-REV-008` on `SR-014` and `SR-015` (10 / 10, no finding open)
- Requirements doc: `requirements-doc.md` (REQ-013, 015, 018; AC-015 to 017; DEC-013 to 015)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (to `SR-016`)
- Design spec (required on every route): `design-spec.md` (D-14, D-15, D-16), with `data-contract.md` (C1, C8)
- Supplemental task artifacts: the approved screens,
  `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md` (they have no
  Windows or Mac state)
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- The failed round: `code-review-report.md`, `code-review-revision-record.md` (`CRR-006`); the failing tests of the two
  findings, `evidence/CRR-006-probes.txt`; the architecture review's probes, `evidence/ARCH-REV-007-probes.txt`
- API/E2E round 1: `API-REV-001` (its own files)

## Current Implementation Summary

| Part (design's order) | Where | State |
| --- | --- | --- |
| 1. Program `autobyteus-vpn` | program repository: `cmd/autobyteus-vpn`, `internal/{vpnprogram,vpn,relay}` | Reviewed; `316b242` is new |
| 2. Phone apps | `autobyteus-android`, `autobyteus-ios` | Reviewed; unchanged |
| 3. Node | `autobyteus-server-ts/src` | Reviewed; `2673c21adc` is new |
| 4. Extension package `private-network-autobyteus` 1.0.0 | extensions repository | Reviewed; `209cd1f` is new |
| 5. Web app; launcher `vpn` | `autobyteus-web`; `scripts/public/docker` | Reviewed; `3d4595432b` (web) and `9040f2c0ea` (launcher) are new |
| 6. Documents | `docs/private_vpn.md`, `GLOSSARY.md`, server and web docs, extensions `README.md` | Reviewed; this round changes the guide, `remote_access.md`, `extensions.md`, the Docker README and the program's README |

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-007`
- Related solution revision IDs: `SR-014`, `SR-015` (D-14 to D-16), `SR-016` (release order only)
- Related architecture-review revision IDs: `ARCH-REV-007`, `ARCH-REV-008`
- Related code-review revision IDs: `CRR-006`. API/E2E: `API-REV-001`. Delivery: `N/A`
- Triggering finding IDs: `CR-945-07`, `CR-945-08` (implementation); `CR-945-09` and `RG-1`, answered by D-14 and by
  D-15 and D-16

**The releases (`SR-007`, REQ-016, AC-013, DEC-011).** Delivery follows "Release order": (1) the program's `vpn-v…`
release, which must not touch Tailscale's `v…` releases; (2) its SHA-256 per platform into the extension's server part;
(3) AutoByteus beta, merge and tag in one session (the merge alone publishes the launcher's `vpn` command); (4) package,
then catalog entry and catalog; (5) check the published parts (AC-013; on a server the beta needs `vpn --tag beta`);
(6) the user tries it, each step with his yes; (7) stable on his word. The user chose the name "AutoByteus VPN"
(`SR-010`), so no permission is pending.

**The program's SHA-256 pins are placeholders** (`private-network-autobyteus/server/index.mjs`, `PROGRAM_SHA256`). With
a placeholder the package refuses to install from a release; tests name their own download with
`AUTOBYTEUS_VPN_PROGRAM_URL`. Step 2 fills them.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: design-spec "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence: three repositories, a new program listening on a UDP port, a new way for a phone to get its credential, a
  new contract version (6). This round adds stored state (`lastAnswered`), changes which addresses a joined computer
  tries, and changes when a node calls an extension starting
- Selected route: `Code Review` (of this round's change)
- Lightweight implementation self-review: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

"Server part" is `private-network-autobyteus/server/index.mjs`; "page" is its `ui/`. "Join" is the run of IMP-18.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One command starts the VPN on a server without a window | launcher `vpn` (`bash/vpn.sh`, `powershell/Vpn.ps1`), `-p PORT:PORT/udp`, `--hostname` → control socket `vpn-start` (`node-access/services/local-control-socket.ts`) → `private-network/headless-vpn-start.ts` → install, switch on, server part `start` → program; `starting` until the node has tried (`extensions/services/extension-starts.ts`) | Built. IMP-33, IMP-37; join step 1; the launcher's own `docker run` is covered only against the fake Docker |
| UC-002 | Owner starts at home: Install, Start | `ExtensionsManager.vue`, `ExtensionCard.vue` (`needsSetup`, settings open) → page → server part → program; port note and address problems, the Mac's sentences (`onMac`) | Built. Page states by IMP-17, IMP-31, IMP-36 |
| UC-002 on the Windows app (AC-014, REQ-017) | No Start; the page says where to start it; a start asked for anyway is refused | `private-network-composition.ts` `host()` → server part (passes it whole) → program `Host.CanStart`, `page`, `start` → page `notSetUp` | Built. IMP-28, IMP-30 in both network modes |
| UC-003 | Domain name kept current | page → server part `setAddress` → program `internal/vpn/address` | Built. Program and page tests with stand-ins; no real provider |
| UC-004 | Join by code, also from the Windows app | page or Nodes → server part → program `member`; `private-network-role.ts`, `node-info-responder.ts`; `PrivateNetworkCard.vue`, `VpnFoundCard.vue`, `privateNetworkNodesStore.ts` | Built. Join steps 3–5; IMP-30 |
| UC-005 | One scan, then one tap on the phone | `PhonesPanel.vue`, `VpnPhoneSetup.vue`, `vpnPhonesStore.ts` → `POST /rest/private-network/phones` → `private-network-phones.ts` → server part `addPhone`; the app → `GET`/`POST /rest/remote-access/added-phone` → pairing | Built. Join steps 6, 7, 9 (Android); one press, one code (IMP-34) |
| UC-005 on a joined Windows computer (AC-014) | Phone Setup offers the code for a phone that is on the VPN | `PhonesPanel.vue` `open()` selects `vpn`; the block above `WslNetworkSetupCard.vue` → Phone Setup's own code with the VPN address | Built. IMP-28, IMP-30: the code's address is `http://10.94.0.2:8000`, way `vpn` |
| UC-006 | WireGuard file for a computer | page → program `makeFile`; bridge `saveFile` (`extensionPageBridge.ts`, `utils/download/saveTextFile.ts`) | Built. IMP-16, IMP-17 |
| UC-007 | See and remove devices | page → server part `remove`: first `host().deviceRemoved` (`server-part-host.ts`) → the phone's paired record is revoked (`paired-device-service.ts`, `privateNetworkDevice`) → program | Built. Join step 8 |
| UC-008, UC-011 | Come back after restart, sleep, new address or port | program `internal/vpn/{server,member}` (a member keeps `lastAnswered`); server part's 60 s `localHost` report and the one before `start` and `setAddress` | Built. Join step 10 (restart); address, port and wrong-name changes by program tests (IMP-35) |
| UC-009 | Stop, switch provider, remove | `turnOffWarning`, `removeWarning`, `provider-switch.ts` (`cause`), `ProviderSwitchDialog.vue`; the program ends when its stdin closes | Built. Join step 10 (turn off, on, the Remove question); the switch dialog by specs only |
| UC-010 | "Your VPN" and Tailscale as before | contract additions are optional; the two packages gain `needsSetup` only | Picked server, web, extension and program tests pass |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Node, new: `private-network/{private-network-phones,headless-vpn-start}.ts`, `extensions/services/extension-starts.ts`
- Web, new: `VpnPhoneSetup.vue`, `vpnPhonesStore.ts`, `utils/privateNetwork/ipv4.ts`,
  `utils/phoneAccess/ownNetworkAddress.ts`, `utils/download/saveTextFile.ts`, `localization/messages/*/autobyteusVpn.ts`
- Extension: `private-network-autobyteus/{extension.json,server/index.mjs,ui/{index.html,page.js,texts.js}}`,
  `scripts/lib/extension-package.mjs` (the `ownerRun` rule)
- This round: `extension-manager.ts`, `extension-starts.ts`; `PhonesPanel.vue`, `VpnPhoneSetup.vue`; launcher
  `bash/{vpn,container-config}.sh`, `powershell/{Vpn,ContainerConfig}.ps1`, `launcher-revision.json` (revision stays 2,
  new digest); `ui/{page.js,texts.js}`; program `internal/vpn/{member/member.go,state/state.go,server/view.go}`,
  `internal/vpn/tunnel/tunneltest/bind.go`

## Where To Look First (Security And The Reviewers' Notes)

| Design security rule / note | Where | Test |
| --- | --- | --- |
| Rule 4: only the just-added phone, over the VPN, with Phone Access on, is answered; everyone else 404 | `private-network-phones.ts` `isJustAdded`; `api/rest/remote-access.ts`; `api/security/node-route-permissions.ts` (the two routes are `EXEMPT`) | `e2e/private-network/added-phone-routes.e2e.test.ts` NAS-102, NAS-103; `e2e/node-access/phone-list-surface.e2e.test.ts` |
| Rule 5: codes and the phone list are `no-store` | `api/rest/private-network.ts`, `api/rest/remote-access.ts`; the page's actions go through `api/rest/extensions.ts`, unchanged and already `no-store` | NAS-102 asserts it for the four new answers |
| Rules 1–3, 6, 7 (program) | passed by `CRR-002` | — |
| D-13: the refusal holds for every way to start, not only the hidden button | program `roles.go` `start` | `TestAComputerInTheWindowsApp`; IMP-30 asks over the node's action route |
| D-15: only an answer over a public address is kept, and it is written before a new address in it is taken | program `member.go` `take` | `member_test.go`; `wrongname_test.go` (a socket behind a router) |
| D-15: the order of addresses changes its length while the program runs; a lost session is still taken up at the same address first | program `member.go` `candidates`, `following` | `member_test.go` |
| The report every 60 s, and before `start` and `setAddress` | server part `REPORT_MS`, `report(ctx)` | extensions `tests/private-network-autobyteus.test.mjs` |
| A gateway that can't be read is unknown, not `this-computer` | `compositions/private-network-composition.ts` (`id: ""`) | `unit/private-network/private-network-host.test.ts` (IMP-24) |
| No install while a program SHA-256 is a placeholder | server part, at the top | IMP-16 |

Behaviour worth knowing:

- `POST /rest/private-network/phones` for a phone that is already paired answers `expiresAt: null`.
- A failure inside an added-phone route answers 502 with one fixed message.
- `NodeVisibility.state()` is now async and `changed` no longer passes the state.
- An extension that is on reports `starting: true` from the node's start until the node's one pass over them; this is the
  item every consumer of the list already reads.
- `host()` carries `inWindowsApp` in containers too, always false there: the network report answers no WSL mode in a
  container.

Differences from the approved screens (none changes what the user decides):

- The extension page's cloud command wraps in a text field, so the whole command shows.
- A node found on this VPN uses the "Found on your VPN" card (the "mine" card needs an account, which this VPN has not).
- A pair request names the node by its address alone, for the same reason.
- No "expired" state for the phone's WireGuard code: the screens have none.
- The switch dialog's cause sentences and the address-not-found text are the contract's texts; no screen shows them.
- The Windows and Mac states follow the design and `data-contract.md` C8; the screens have none.

## Important Assumptions

- The node's side of C6, C7 and C8 is built; the join exercised the phone apps' two calls and the launcher's
  `vpn-start` question against the real node.
- "In the Windows app" is read from `AUTOBYTEUS_WSL_NETWORKING`, as the design says: only
  `docker/wsl/layer/autobyteus-wsl-start` sets it.

## Known Risks

- **`--hostname` was tried on no real Docker** (Docker is off here), and PowerShell is not installed: the PowerShell
  launcher's new cases are skipped.
- **The Mac's sentences follow what is documented about macOS, not a firewall seen here.** Whether macOS asks again after
  a program update is API/E2E's to try once before the release (design-spec "Risks").
- **D-15 is proven against a test router**, not a real one.
- **A click on the VPN page in the instant it redraws can be lost.** Seen once in the browser run: after a port change,
  one scripted click on "New code" reached no handler, while the page was replacing its content. The cause is presumed,
  not proven; two repeats that let the page settle passed. The page's redrawing is older than this round; not changed.
- **Not proven on a real Windows computer, WSL or phone** (accepted in `SR-012` until the beta): the node was told it
  runs in the Windows app, and everything listened on 127.0.0.1.
- **The WSL card still says "For now, Windows lets only this PC reach it"**, directly under the VPN block, whose code a
  phone on the VPN can use. The design keeps the card as it is; seen, not changed.
- A node in Docker on a Windows computer can't tell where it runs and still offers Start (DEC-012; the guide advises
  against it).
- While no phone can be added, the VPN block now asks every 2 s for as long as it is shown, also where the questions
  work: a node that never joined a VPN, and on Windows `nat` any time Phone Setup is open with the provider on.
- The card's "Restart WSL" reload was not run in the app (it needs the desktop's restart); specs cover it.
- **The case `SR-009` leaves:** a server that looks up its address elsewhere, sleeps before the next report and wakes at
  home takes the foreign address until the second report after that.
- **`portProven` says a device from outside reached the server on the present port (C8), not that the router forwards
  it.** A computer connected at the change might get there through a path the server's own packets opened.
- Going back to a port that was proven before shows it as proven (C1).
- No test sends a handshake in the second or less between saving a new port and moving to it.
- **iPhone, D-11 not run on a device:** whether the app sees the WireGuard app's address is proven by unit tests only.
  A simulator has no VPN. It needs the user's phone and his yes.
- **The join used stand-ins** (IMP-18): a container with `wg` for the phone's WireGuard app, a test VpnService on the
  emulator, the fake Docker for the launcher's own `run`. No real WireGuard app, router, NAT, cloud firewall, domain or
  address change. The join ran no node on macOS or Windows outside a container; this round's browser run and restart
  check ran a built node on macOS, on loopback only.
- The UDP port check ran on a Linux engine, not on Docker Desktop. macOS and Windows firewall prompts: not seen.
- Files near the 500-line limit after this change (effective lines): `server-settings-service.ts` 498 (+4),
  `phoneAccessStore.ts` 495 (+4), `PrivateNetworkCard.vue` 457 (+18), `MainActivity.kt` 449. The next change there
  should take something out.
- One Android instrumented case failed once (`WebShellWindowInsetsTest`) and then passed; see IMP-09.
- FU-005: the phone apps' "Can't reach" screen mentions Tailscale to a phone that used this VPN.
- FU-007: after a failed start the card keeps "Could not start: …" even once the program has recovered by itself.
- FU-010: at 390 px the older WSL card's code block is cut (`evidence/IMP-30-wsl-card-en-390.png`).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `Missing Invariant` (which addresses belong to the provider in use)
- Reviewed refactor decision: `Refactor Needed Now`, limited to two places
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Where the build differs from the design's file list or wording:
  - This round: the three points under "This Round". `extension-starts.ts` is not in the design's file list.
  - Program: two more packages, `internal/vpn` and `internal/vpn/wgkey`.
  - A joined computer confirms the first `network` message of every session (C4), which also repairs a lost one.
  - Phone apps: `AddedNodeOffer` owns what the list shows; the apps also look when Switch node shows, and after the app
    was really in the background; a tap with no link returns to the list; iOS Debug builds have
    `AUTOBYTEUS_UI_TEST_VPN_NODE`.
  - The launcher's control-socket variable is renamed: two commands use it now.
  - Web: the IPv4 helpers live in `utils/privateNetwork/ipv4.ts`, which imports nothing. The store's own import of them
    had made a new module cycle between `stores` and `utils/phoneAccess` (IMP-21).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: `None`
- Shared structures remain tight: `Yes` (the new item and status fields are the contract's)
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Source-file size guardrails: `Yes`. No source file over 500 effective lines. Over the 220-line signal and kept whole:
  `VpnPhoneSetup.vue` (236: one screen and its states), the extension's server part and page script (the page script 411:
  one provider's parts, as the other packages have them), and the program's `member.go`, `server.go`, `devices.go`
- Follow-ups: `follow-ups.md`, `FU-001` to `FU-014`; this round adds none. D-16 solves `FU-011` for the `vpn` command; `FU-004`
  showed again (IMP-36)

## Persisted Data Transition Check (When Applicable)

- Approved decision: `network.json` `Not Affected` (new, unreleased; this round adds the member's `lastAnswered`);
  `paired-devices.json` `Directly Usable — No Migration`; visibility: a new key, absent = visible for an `ownerRun`
  provider; launcher `VPN_PORT` optional
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
- Evidence: a member's file without `lastAnswered` is read as it is and gets the field at the first answer over a public
  address; a paired record without `privateNetworkDevice` is read as "not from this VPN"
  (`paired-device-service.ts` `privateNetworkDevicesOf`). `--hostname` is not in the configuration hash, so containers are
  not recreated for it (IMP-37)
- Deviation: `None`

## Environment Or Dependency Notes

- New Go dependency: `golang.zx2c4.com/wireguard` (MIT), with its notice. The Tailscale program links none of it.
- The public address comes from two outside services (D-9); tests use stand-ins.
- The Tailscale package is now 1.2.0 and the "Your VPN" package 1.1.0 (`needsSetup`). Releasing them is Delivery's call.
- `RELEASE.md` has no section for the VPN program's release yet; the file is Delivery's.
- Rules that hold: nothing on the user's computers, router, DNS or phone changed; tests listened on 127.0.0.1 or in
  containers; no domain, address or account of his is in the repositories.

## Test Impact Plan

The launcher and phone rows were written before the workspace code changed (base `d7183b3af5`); the node, package and
web rows before that code changed (base `86c6d9d81a`; extensions `445864b`); the Windows rows with this round's tests,
written and seen failing first. "Decision" shows what turned out. The program repository has its own tests and no
catalog. The extensions repository has no catalog either.

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `build-release` | the launcher's scripts change; the web's build-release specs check texts and GraphQL operations | — |
| `android-app`, `ios-app` | the start screen looks for a computer on the VPN and offers it | — |
| `remote-access` | the added-phone routes, the paired record's `privateNetworkDevice`, Phone Setup | 3 |
| `remote-collaboration` | private-network role, phones, visibility, provider switch, headless start, Nodes page, `host()` | 3, 5, 9 |
| `extensions` | contract version 6, `ownerRun`, `needsSetup`, `removeWarning`, `host`/`deviceRemoved`, Extensions page | 3, 5 |
| `computers` | the extension item and status gain fields; its role tests assert them | 5 |
| `node-access` | two exempt routes, two owner routes, `vpn-start` and the control socket's line limit | 3 |
| `server-lifecycle` | compositions wire the new owners | 9 |
| `migrations` | named by kind 9 | 9 |
| `projects` | named by kinds 5 and 9 | 5, 9 |
| `app-runtime` | named by kind 9 | 9 |
| `web-shell` | new texts in `localization/messages/{en,zh-CN}` | — |
| `others` | every ticket | — |

Unaffected areas:

- No run, turn, tool, prompt or run data changes: every `*-runtime` group, `runtime-management`, `runtime-switch`,
  `agent-runs`, `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction`,
  `token-usage`, `agent-tools`, `mcp-and-tool-lists`, `skills`, `memory`, `memory-sync`, `work-journal`,
  `agent-definitions`, `agent-packages`, `teams`, `orgs`, `collaboration`, `run-history`, `restart-resume`,
  `context-files`, `user-files`
- Not touched: `file-explorer`, `file-shares`, `workspaces`, `terminal`, `app-catalog`, `app-config`, `app-pages`,
  `app-sdks`, `llm-providers`, `updates`, `message-gateway`, `desktop-shell`, `settings` (the changed Settings pages'
  tests belong to `extensions`, `remote-access`, `remote-collaboration`), `phone` (the web's phone shell)
- No `autobyteus-ts` or stream-contract change: `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`,
  `stream-contracts`

Search: every name the change removes or renames, and every owner it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| Launcher files, revision, usage | `git grep -lE 'public/docker\|autobyteus-docker(\.sh\|\.ps1\|\.d)?\|launcher-revision' -- '*test*' '*spec*' 'scripts/tests'` | `test_public_docker_launcher_*.py`, `test_docker_build_context_sources.py`, the Windows smoke, Docker starter tests, `dockerNodeLauncherCommands.spec.ts`, `DockerNodeStartGuideCard.spec.ts`, `NodeAccessNotice.spec.ts`, `NodeServerUpdate.spec.ts`, `node-update-routes.test.ts`, `remote-nodes-page-probe.mjs`, `remove-docker-desktop-computers-live.e2e.test.ts` |
| The control-socket variable, renamed | `git grep -nE 'ACCESS_CODE_SOCKET\|AccessCodeSocket'` | `test_public_docker_launcher_access_code.py` |
| Start screens and phone-app owners | `git grep -lE 'StartScreen\|StartViewController\|ShellUi\|ShellStyle\|ConnectingScreen\|AppShellCoordinator\|SceneDelegate\|MainActivity\b\|TinyHttpServer\|TinyHTTPListener\|fake-mobile-server\|ios-simulator-smoke'` (test paths) | `MainActivityManifestTest.kt`, `NodeMediaHttpTest.kt`, `NodeMediaHTTPTests.swift`, iPhone UI tests, `ios-release-contract-check.py`, `ios-simulator-smoke.sh`, `release-ios.yml` |
| Server owners whose inputs change | `git grep -lE 'new NodeVisibility\(\|new ProviderSwitch\(\|new ServerPartHost\(\|new LocalControlSocket\(\|new PrivateNetworkRole\(\|new RemoteAccessPairingService\(\|new PairedDeviceService\(' -- '*/tests/*'` | `unit/private-network/{local-network,node-info,provider-switch,private-network-role}.test.ts`, `unit/extensions/extension-parts.test.ts`, `unit/node-access/{access-code,local-control-socket}.test.ts`, `unit/remote-access/{paired-phone-host,pairing-auth-service}.test.ts` |
| Route registration and permissions | `git grep -lE 'registerRemoteAccessRoutes\|registerPrivateNetworkRoutes\|routeAccessFor\|pairing-exchanges'` | `unit/private-network/{found-nodes,node-info}.test.ts`, `unit/node-access/{node-route-permissions,access-code}.test.ts`, `unit/api/rest/extensions/*`, `architecture/others/node-access-boundaries.test.ts`, the pairing e2e tests, `node-identity-hold-back.test.ts` |
| Extension description, item and status fields | `git grep -lE 'readExtensionDescription\|describesSameExtension\|needsHostNetwork\|turnOffWarning\|composeExtensions\|ExtensionItemFields'` | `fixtures/extension-packages.ts`, `unit/extensions/*`, `computer-engine-role.test.ts`, `extension-channel-two-server.e2e.test.ts`, web `ExtensionCard`, `ExtensionDialogs`, `ExtensionsManager`, `extensionsStore` specs |
| Web owners | `git grep -lE 'isPrivateNetworkAddress\|phoneConnectionWays\|useOwnVpnStore\|PhonesPanel\|ConnectedPhones\|PrivateNetworkCard\|ProviderSwitchDialog\|connectExtensionPage\|useExtensionsStore\|ExtensionCard\|ExtensionDialogs'` (specs) | the specs below, `nodes-sections-layout.page.vue`, `computer-engine-extensions-page-probe.mjs`, `localizationLiteralAudit.spec.ts`, `app-font-size-fixed-px-audit.integration.test.ts` |
| `host()`'s fields (this round) | `git grep -lE 'PrivateNetworkHost\|privateNetworkHost\|inWindowsApp'` | `private-network-host.test.ts`, `extension-parts.test.ts`; in their repositories, extensions `private-network-autobyteus.test.mjs` and `program_test.go` |
| `PhonesPanel`, `VpnPhoneSetup` (this round) | `git grep -lE 'PhonesPanel\|VpnPhoneSetup'` (specs) | `PhonesPanel.spec.ts`, `VpnPhoneSetup.spec.ts`, `NodeManager.spec.ts` (mocks the panel) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `scripts/tests/test_public_docker_launcher_vpn.py` | `build-release` | `Add` | UC-001, AC-012 | the `vpn` command, the UDP port check |
| `test_public_docker_launcher_{revision,update,shared_workspace,access_code}.py`, `windows/{launcher-access-code-smoke,docker}.ps1` | `build-release` | `Needs Update` | AC-009 | revision 2, the renamed variable, the new files |
| Other launcher hits | several | `Still Valid` | AC-009 | existing commands keep their words |
| Android `AddedNodeFinderTest.kt`, `AddedNodeOfferTest.kt`; iPhone `AddedNodeFinderTests.swift`, `AddedNodeOfferTests.swift`, `AddedNodeUITests.swift`; their test servers | `android-app`, `ios-app` | `Add` / `Needs Update` | AC-010 | the one-tap look |
| `unit/extensions/{extension-parts,extension-manager,extension-availability,voice-input-availability}.test.ts`, `computer-engine-role.test.ts`, `fixtures/extension-packages.ts` | `extensions`, `computers` | `Needs Update` | AC-009 | contract 6, the new item fields |
| `e2e/computers/computer-engine-live.e2e.test.ts` | `computers` | `Needs Update` | AC-009 | "a newer contract" is now 7 |
| `unit/private-network/{provider-switch,private-network-role,node-info,local-network,found-nodes,private-network-resolver}.test.ts`, `integration/private-network/local-network-mdns.integration.test.ts` | `remote-collaboration` | `Needs Update` | AC-008, 009 | async visibility, two resets, `cause`, new fields |
| `unit/private-network/{private-network-phones,headless-vpn-start}.test.ts`, `e2e/private-network/added-phone-routes.e2e.test.ts` | `remote-collaboration`, `remote-access` | `Add` | AC-010, 012 | the new owners and routes (NAS-102, 103) |
| `unit/private-network/private-network-host.test.ts` | `remote-collaboration` | `Add`; this round `Needs Update` | UC-008, AC-014 | `host()`: an unreadable gateway is unknown; `inWindowsApp` in both modes |
| `unit/node-access/{local-control-socket,access-code}.test.ts` | `node-access` | `Needs Update` | AC-012 | third input, `vpn-start`, 512 bytes |
| `e2e/node-access/phone-list-surface.e2e.test.ts` | `node-access` | `Needs Update` | AC-010 | its list of routes reached without a permission gains the exempt route (found by running it) |
| `unit/node-access/node-route-permissions.test.ts`, `e2e/node-access/node-access-model.e2e.test.ts`, `unit/remote-access/{pairing-auth-service,paired-phone-host}.test.ts` | `node-access`, `remote-access` | `Still Valid` (planned `Needs Update`) | AC-009, 010 | pass unchanged; the new behaviour is asserted in the two files above |
| `e2e/{remote-access,node-desktop,private-network,remote-collaboration}` route and two-server tests | several | `Still Valid` | AC-009 | new inputs are optional for them |
| web `ExtensionCard`, `ExtensionDialogs`, `ExtensionsManager`, `extensionPageBridge`, `extensionsStore` specs | `extensions` | `Needs Update` | UC-002, 009 | "Not set up", settings open, Remove text, `openPage`, `saveFile` |
| web `components/settings/phone/__tests__/VpnPhoneSetup.spec.ts` | `remote-access` | `Add` | AC-010 | the VPN tab, through `PhonesPanel` with the real `vpnPhonesStore` (no separate store spec) |
| web `VpnPhoneSetup.spec.ts`, two cases of `IR-005` | `remote-access` | `Add` | UC-005 | the node cannot list the phones; then it can (`CRR-003`) |
| web `VpnPhoneSetup.spec.ts`, seven Windows cases | `remote-access` | `Add` | AC-014 | the block in `nat`, ready late at open and at the card's reload, not joined, `mirrored` |
| web `PhonesPanel.spec.ts`, `ConnectedPhones.spec.ts`, `NodeManager.spec.ts` (this round) | `remote-access`, `remote-collaboration` | `Still Valid` | AC-009 | pass unchanged (`NodeManager.spec.ts` run by itself, 10 passed) |
| extensions `private-network-autobyteus.test.mjs`, one case of `IR-005` | — | `Add` | UC-002 | a program that cannot start |
| web `phoneConnectionWays.spec.ts` | `remote-access` | `Needs Update` | AC-009 | the VPN way |
| web `components/settings/nodes/__tests__/remote-collaboration/OwnerRunVpn.spec.ts` | `remote-collaboration` | `Add` | AC-002, 009 | this provider's card, found nodes, pair request |
| web `OwnVpn.spec.ts`, `NodeManager.spec.ts`, `privateNetworkNodesStore.spec.ts`, `ownVpnStore.spec.ts` | `remote-collaboration` | `Needs Update` | AC-009 | texts by provider, address range, switch cause |
| web `PrivateNetworkCard.spec.ts`, `ThisNodeCard.spec.ts`, `NodeRow.spec.ts` | `remote-collaboration` | `Still Valid` | AC-009 | other providers keep their words |
| web gates over texts, operations and components | `build-release`, `web-shell` | `Still Valid` | — | run |
| extensions `tests/private-network-autobyteus.test.mjs` | — | `Add`; this round `Needs Update` | UC-001–007, 009 | the new package; its `host` stand-in gains the field |
| extensions `tests/{private-network-tailscale,private-network-own-vpn}.test.mjs` | — | `Needs Update` | AC-009 | `needsSetup`, `ownerRun` rule |
| extensions, the other test files | — | `Still Valid` | AC-009 | not changed |
| `unit/extensions/extension-parts.test.ts` (this round) | `extensions` | `Needs Update` | AC-014 | its fake facts gain the field |
| program `internal/vpnprogram/program_test.go` | — | `Add` / `Needs Update` | AC-014 | `TestAComputerInTheWindowsApp`; `page` answers `canStart` |

The extensions repository's one test of the page's script is the Mac case; its other states are checked by the harness
(IMP-31) and the joined run (IMP-30).

This round's additions (same picked groups; no name removed or renamed outside `extension-manager.ts`):

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/extensions/extension-manager.test.ts`, two cases | `extensions` | `Add` | UC-001 | starting until tried; started once |
| `unit/private-network/headless-vpn-start.test.ts`, two cases | `remote-collaboration` | `Add` | UC-001, AC-012 | `vpn-start` on a node that has just started |
| web `VpnPhoneSetup.spec.ts`, five cases | `remote-access` | `Add` | UC-005 | one press, one code |
| web `PhonesPanel.spec.ts` | `remote-access` | `Needs Update` | AC-009 | the panel now uses the router |
| `scripts/tests/test_public_docker_launcher_vpn.py`, two cases and added asserts | `build-release` | `Add` / `Needs Update` | D-16 | `--hostname` |
| program `member_test.go`, `wrongname_test.go`; `address_test.go` | — | `Add`; `Needs Update` | AC-016, D-14 | the order of addresses; a wrong name; `onMac` |
| extensions `tests/private-network-autobyteus.test.mjs`, one case | — | `Add` | D-14 | the page's script, run on a stand-in frame |

- Selected to run: IMP-33 to IMP-38 this round; earlier results reused as listed below.

## Checks Run

Evidence files are in `evidence/`. "ws" is this worktree, "ts" the program repository, "ext" the extensions repository.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-33 | the new manager and `vpn-start` tests before and after; a built node restarted five times, with the new rule and with the old | ws `2673c21adc` | macOS, loopback, scratch data | `CR-945-07` | UC-001, AC-012 | Pass | `IMP-33-node-start.txt` | before `4 failed \| 48 passed`; after `52 passed`; `{"state":"starting"}` then `running`; old rule: `turned off on this node` |
| IMP-34 | the spec before and after; the running app: presses, tab away and back, reload, back/forward | ws `3d4595432b` (spec), `9040f2c0ea` (app); ts `316b242`; ext `209cd1f` | macOS, 127.0.0.1, headless Chrome | `CR-945-08` | UC-005 | Pass | `IMP-34-one-press-one-code.txt` | before `3 failed \| 20 passed`; after `48 passed`; steps 1, 4, 5 and 9 are presses, one code each (the count restarts at 5 and 9); 2, 3 and 6 to 8 add none; `page errors: 0` |
| IMP-35 | the two AC-016 tests on the old and new `member.go` and on a mutation; `go test ./...`, `go vet` three platforms, `gofmt` | ts `316b242` | macOS, loopback | D-14, D-15 | AC-016 | Pass | `IMP-35-program-d14-d15.txt` | before two `--- FAIL`; after six `--- PASS`; mutation two `--- FAIL`; every package `ok` |
| IMP-36 | the package's test file before and after, `npm test`, the engine file alone; the Mac lines in the running app | ext `209cd1f` | macOS, headless Chrome | D-14, page | AC-015 | Pass, with one failure outside the change | `IMP-36-extension-mac.txt` | `pass 19`; `pass 181`, `fail 1` (`computer-engine` case 27, the known `FU-004`), that file alone `pass 86`; `Mac line stands first in the help: true` |
| IMP-37 | launcher VPN suite before and after; all launcher suites | ws `9040f2c0ea` | macOS, fake Docker | D-16 | — | Pass, PowerShell skipped | `IMP-37-launcher-hostname.txt` | before `failures=4`; after `Ran 101 tests` `OK (skipped=8)` |
| IMP-38 | affected server tests, `pnpm build`, server and web typecheck, web guards, module cycles, catalog, secret scans, the program's CI | ws `9040f2c0ea` (server `2673c21adc`, web `3d4595432b`); ts `316b242`; ext `209cd1f` | macOS, loopback | all three repositories | AC-009 | Pass | `IMP-38-gates.txt` | `219 passed \| 1 skipped` (+ `32 passed` after the build); two `[typecheck] PASS`; `new reciprocal folder pairs: 0`; `3741 test files`; `secret gate: PASS`; CI run `51676854106`: Ubuntu, Windows, every platform `success`, macOS job never assigned a runner |

Earlier results that still stand:

| Check ID | What | Commit Tested | Result, and what this round does to it |
| --- | --- | --- | --- |
| IMP-28, 30, 31 | the Windows addition: tests, joined run, page states | ws `873982349d`, `07d7736d79`; ts `69d9606`; ext `9e0ff5c` | Pass. The joined Windows run was not repeated; `VpnPhoneSetup.spec.ts`, its Windows cases included, is rerun (IMP-34) |
| IMP-29, 32 | gates, secret scans, program CI | ws `873982349d`, `99d305a450`; ts `69d9606` | Gates and program CI rerun (IMP-38) |
| IMP-01, 03, 15 | program tests, builds, the review's probes | ts `db78824` | Pass. The program suite is rerun on `316b242` (IMP-35) |
| IMP-02 | program race check | ts `db78824` | Pass on that commit. Not rerun on `316b242` |
| IMP-04, 05 | the program in a container; the UDP port answers of Docker | ts `db78824`; ws `d7183b3af5` | Pass, stands |
| IMP-07 to 12 | PowerShell smoke, Android, iPhone | ws `df626dc18c` to `5ea971deba` | Pass except `FU-003`; phone code unchanged. The PowerShell smoke predates D-16 |
| IMP-13 | release workflow rehearsal | ts `cf6b3de` | Pass, stands |
| IMP-18 | the joined run on two container nodes and an emulator | ws `8e612adc21`, `4793cb8b97`; ext `feddd17`; ts `0c66797` | Pass then. Not repeated on this round's code |
| IMP-19, 20, 27 | picked server groups; web components, stores, localization; the VPN tab in the running app | ws `a875668f5f`, `da27226b86`, `57bf4ae5e5` | Pass. What this round reaches is rerun (IMP-33, 34, 38) |
| IMP-22, 23 | bash launcher; Windows PowerShell launcher and program CI | ws `da27226b86`; ts `0c66797` | Pass then. The launcher changed: bash rerun (IMP-37), PowerShell not |

- Base merged this round: `No`
- Not run, and why:
  - A real Docker (`--hostname`), PowerShell, a real Mac firewall, macOS after a program update (API/E2E's).
  - A real Windows computer, WSL, iPhone or Android phone with the WireGuard app; a real router, the internet, a domain
    provider (need the user's yes; AC-006 has a test stand-in only, AC-007 is his phone).
  - AC-013: needs the published releases (Delivery).
  - The program's race check and its CI's macOS job on `316b242` (run `51676854106`, requested again; the suite ran on
    macOS here); licensing, hygiene and codegen (no dependency, file type or GraphQL change).
  - The whole web, server and `autobyteus-ts` suites outside the affected tests.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces: the extension's own page (port note, help); Phone Setup (the VPN tab).
- References: `ui-ux-spec.md`; `data-contract.md` C8 for the Mac's sentences.
- Existing components: the page's note and help list; the VPN tab unchanged in look.
- Rendered surfaces: the web app on a built node with the program and package of this round, on macOS, headless Chrome
  (IMP-34, IMP-36).
- This round: the Mac's sentences in en (the note and the help, read from the page); zh-CN by the package test's texts
  only, not rendered. The VPN tab after each press, after leaving, reload and back/forward.
- Found and corrected this round: none in look.
- Seen and not changed: the lost click while the page redraws ("Known Risks").
- Earlier rounds: see IMP-17, IMP-18, IMP-27, IMP-30, IMP-31; `FU-007`, `FU-008`, `FU-010`.
- Not verified in the running app: the switch dialog (VIS-032–034) and a phone's new code on a real phone (VIS-058,
  059); iPad and tablet layouts; very large system text; screen readers; real devices.

## Downstream Coverage Hints / Suggested Scenarios

Each is a thing a real user does that no check here did for real.

- `vpn` on a clean server with a real Docker, also against a node that is stopped or has just been recreated: the code
  comes, and the server shows the computer's name on a joined computer (AC-012, D-16). The access code must name
  `10.94.0.1:8000`, not `127.0.0.1`.
- Type a wrong server name, then the right one, with a computer joined (AC-016), and together with a new port.
- On a Mac: what macOS really asks at Start, and whether it asks again after a program update.
- On the VPN page press "New code", switch tabs and reload: one code, and the repaired phone keeps its VPN.
- On a Windows PC (the beta): the page shows no Start; join; a phone on the VPN scans Phone Setup's code; then the WSL
  card's steps and "Restart WSL", after which the VPN's code must still be there.
- A node installed as the macOS desktop app starts the VPN and another node joins: no password, no interface added
  (AC-001).
- Change the port with one computer connected and one off (AC-011), through the real page.
- Switch between this VPN and Tailscale while nodes are paired; visibility of each keeps its own setting.
- On the user's iPhone, first: does the app see the VPN's address (D-11).

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E round 1 (`API-REV-001`) ran on the code before this round. To look at again: `vpn` on a node it has to start
(API-29), "New code" and "Add a phone" after leaving the page (API-31), AC-015, AC-016 and the server's name. This role's
checks are implementation-scoped.
