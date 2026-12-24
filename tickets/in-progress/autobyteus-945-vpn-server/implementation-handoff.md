# Implementation Handoff — autobyteus-945: AutoByteus VPN (IR-006: the Windows addition)

Everything in the design is built, now with the Windows addition (`SR-012`, `SR-013`): **the Windows app joins a VPN and
does not offer to run one**, because its node runs in WSL, where other devices usually can't reach it. Code review passed
what was there before (`CRR-004`). API/E2E is running on `cc20fff3ef`, which does not have this round.

Nothing is released. Releases are Delivery's (design-spec "Release order").

## This Round: No Start In The Windows App

| Design item | Built | Proof |
| --- | --- | --- |
| Node, C5: `host()` gains `inWindowsApp` | True when `wslNetworking` is not null, both network modes. Only the Windows app's WSL start script sets it, always to `nat` or `mirrored` | `private-network-host.test.ts` (IMP-28) |
| Program, C8 | `page` answers `canStart` in the state `new`; `start` is refused with `CANNOT_START` after the `ALREADY_SET_UP` check | `TestAComputerInTheWindowsApp` (IMP-28) |
| Package page | `windowsTitle` and `windowsText` in place of Start, en and zh-CN; "On a cloud server?" and Join stay; `CANNOT_START` shows the same sentence | IMP-30 (Windows), IMP-31 (Start elsewhere) |
| Phone Setup, `nat` | `VpnPhoneSetup` stands above the WSL card while an `ownerRun` provider is on; the panel selects `vpn` after every load and the card's reload, ready or not; the VPN's name is heading and accessible label. `mirrored` keeps the tabs. `phoneAccessStore.load()` unchanged | 7 cases in `VpnPhoneSetup.spec.ts` (IMP-28), IMP-30 |
| Documents | `docs/private_vpn.md` (Windows; a node in Docker on Windows), `autobyteus-web/docs/remote_access.md`; also the server's `extensions.md` and `private_network.md`, the program's and the extensions' READMEs | — |

**Two things that go beyond the design's words, for your judgement:**

1. **The VPN block asks again while no phone can be added**, not only after a failed question as `IR-005` did. Without it,
   a VPN that is still starting when the panel opens never becomes usable there. It replaces `IR-005`'s `recovering`
   flag (`follow()` in `VpnPhoneSetup.vue`). Without the new condition three cases fail, `IR-005`'s recovery among them.
2. **The block is as wide as the WSL card** (`max-w-2xl` when it has a heading). The first render showed it across the
   whole panel above a narrower card.

## What To Review, And From Which Base

| Repository | Worktree / branch `codex/autobyteus-945-vpn-server` | Review range of this round | Pushed |
| --- | --- | --- | --- |
| `autobyteus-workspace` | this worktree | `git diff cc20fff3ef..873982349d -- . ':!tickets'`, 11 files (commits `07d7736d79`, `873982349d`) | Yes |
| `autobyteus-extensions` | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-945-vpn-server` | `git diff b878fef..9e0ff5c`, 4 files | **No** (Delivery's) |
| the program (`AutoByteus/autobyteus-tailscale`, public; `autobyteus-network` only redirects to it) | `/Users/normy/autobyteus_org/autobyteus-network-worktrees/autobyteus-945-vpn-server` | `git diff 0c66797..69d9606`, 5 files | Yes |

`origin/personal` (`674938a23c`) is still four commits ahead of the merged base; a trial merge is clean. They are not
merged. The `API-*` files in this folder are API/E2E's, still uncommitted and left alone.

## Upstream Artifact Package

Paths are relative to this folder unless given in full.

- Upstream review applicability and handoff-rule result: independent architecture review selected (`Large`, `High`) and
  passed, `ARCH-REV-006` on `SR-012` and `SR-013` (round 5 failed on `AR-017`, `AR-018`; both resolved)
- Requirements doc: `requirements-doc.md` (`SR-012`: REQ-017, AC-014, DEC-012)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md` (`SR-013`, D-13), with `data-contract.md` (C5, C8)
- Supplemental task artifacts: the approved screens,
  `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md` (they have no
  Windows state)
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Earlier code review: `code-review-report.md`, `code-review-revision-record.md` (`CRR-001` to `CRR-004`)

## Current Implementation Summary

| Part (design's order) | Where | State |
| --- | --- | --- |
| 1. Program `autobyteus-vpn` | program repository: `cmd/autobyteus-vpn`, `internal/{vpnprogram,vpn,relay}` | Reviewed; `69d9606` is new |
| 2. Phone apps | `autobyteus-android`, `autobyteus-ios` | Reviewed; unchanged |
| 3. Node | `autobyteus-server-ts/src` | Reviewed; `07d7736d79` is new |
| 4. Extension package `private-network-autobyteus` 1.0.0 | extensions repository | Reviewed; `9e0ff5c` is new |
| 5. Web app; launcher `vpn` | `autobyteus-web`; `scripts/public/docker` | Reviewed; web has `07d7736d79`, `873982349d` new; launcher unchanged |
| 6. Documents | `docs/private_vpn.md`, `GLOSSARY.md`, server and web docs, extensions `README.md` | Reviewed; `07d7736d79`, `9e0ff5c` add the Windows text |

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-006`
- Related solution revision IDs: `SR-006` (design), `SR-007` (releases), `SR-009` to `SR-011`, `SR-012`, `SR-013` (Windows)
- Related architecture-review revision IDs: `ARCH-REV-003` to `ARCH-REV-006`
- Related code-review revision IDs: `CRR-001` to `CRR-004`. Delivery: `N/A`
- Triggering finding IDs: `N/A` (an approved addition; no finding is open)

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
  new contract version (6). This round adds a field to that contract and a refusal to the program
- Selected route: `Code Review` (of this round's change)
- Lightweight implementation self-review: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

"Server part" is `private-network-autobyteus/server/index.mjs`; "page" is its `ui/`. "Join" is the run of IMP-18.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One command starts the VPN on a server without a window | launcher `vpn` (`bash/vpn.sh`, `powershell/Vpn.ps1`), `-p PORT:PORT/udp` → control socket `vpn-start` (`node-access/services/local-control-socket.ts`) → `private-network/headless-vpn-start.ts` → install, switch on, server part `start` → program | Built. Join step 1; the launcher's own `docker run` is covered only against the fake Docker |
| UC-002 | Owner starts at home: Install, Start | `ExtensionsManager.vue`, `ExtensionCard.vue` (`needsSetup`, settings open) → page → server part → program; port note and address problems | Built. Page states by IMP-17, IMP-31 |
| UC-002 on the Windows app (AC-014, REQ-017) | No Start; the page says where to start it; a start asked for anyway is refused | `private-network-composition.ts` `host()` → server part (passes it whole) → program `Host.CanStart`, `page`, `start` → page `notSetUp` | Built. IMP-28, IMP-30 in both network modes |
| UC-003 | Domain name kept current | page → server part `setAddress` → program `internal/vpn/address` | Built. Program and page tests with stand-ins; no real provider |
| UC-004 | Join by code, also from the Windows app | page or Nodes → server part → program `member`; `private-network-role.ts`, `node-info-responder.ts`; `PrivateNetworkCard.vue`, `VpnFoundCard.vue`, `privateNetworkNodesStore.ts` | Built. Join steps 3–5; IMP-30 |
| UC-005 | One scan, then one tap on the phone | `PhonesPanel.vue`, `VpnPhoneSetup.vue`, `vpnPhonesStore.ts` → `POST /rest/private-network/phones` → `private-network-phones.ts` → server part `addPhone`; the app → `GET`/`POST /rest/remote-access/added-phone` → pairing | Built. Join steps 6, 7, 9 (Android) |
| UC-005 on a joined Windows computer (AC-014) | Phone Setup offers the code for a phone that is on the VPN | `PhonesPanel.vue` `open()` selects `vpn`; the block above `WslNetworkSetupCard.vue` → Phone Setup's own code with the VPN address | Built. IMP-28, IMP-30: the code's address is `http://10.94.0.2:8000`, way `vpn` |
| UC-006 | WireGuard file for a computer | page → program `makeFile`; bridge `saveFile` (`extensionPageBridge.ts`, `utils/download/saveTextFile.ts`) | Built. IMP-16, IMP-17 |
| UC-007 | See and remove devices | page → server part `remove`: first `host().deviceRemoved` (`server-part-host.ts`) → the phone's paired record is revoked (`paired-device-service.ts`, `privateNetworkDevice`) → program | Built. Join step 8 |
| UC-008, UC-011 | Come back after restart, sleep, new address or port | program `internal/vpn/{server,member}`; server part's 60 s `localHost` report and the one before `start` and `setAddress` | Built. Join step 10 (restart); address and port changes by program tests |
| UC-009 | Stop, switch provider, remove | `turnOffWarning`, `removeWarning`, `provider-switch.ts` (`cause`), `ProviderSwitchDialog.vue`; the program ends when its stdin closes | Built. Join step 10 (turn off, on, the Remove question); the switch dialog by specs only |
| UC-010 | "Your VPN" and Tailscale as before | contract additions are optional; the two packages gain `needsSetup` only | Picked server, web, extension and program tests pass |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Node, new: `private-network/{private-network-phones,headless-vpn-start}.ts`. Changed: the files of
  `git diff --stat 480382a1bb..HEAD -- autobyteus-server-ts/src`
- Web, new: `VpnPhoneSetup.vue`, `vpnPhonesStore.ts`, `utils/privateNetwork/ipv4.ts`,
  `utils/phoneAccess/ownNetworkAddress.ts`, `utils/download/saveTextFile.ts`, `localization/messages/*/autobyteusVpn.ts`.
  This round also changes `PhonesPanel.vue`
- Extension: `private-network-autobyteus/{extension.json,server/index.mjs,ui/{index.html,page.js,texts.js}}`,
  `scripts/lib/extension-package.mjs` (the `ownerRun` rule)
- Program, this round: `internal/vpn/shapes.go`, `internal/vpnprogram/{actions,roles}.go`

## Where To Look First (Security And The Reviewers' Notes)

| Design security rule / note | Where | Test |
| --- | --- | --- |
| Rule 4: only the just-added phone, over the VPN, with Phone Access on, is answered; everyone else 404 | `private-network-phones.ts` `isJustAdded`; `api/rest/remote-access.ts`; `api/security/node-route-permissions.ts` (the two routes are `EXEMPT`) | `e2e/private-network/added-phone-routes.e2e.test.ts` NAS-102, NAS-103; `e2e/node-access/phone-list-surface.e2e.test.ts` |
| Rule 5: codes and the phone list are `no-store` | `api/rest/private-network.ts`, `api/rest/remote-access.ts`; the page's actions go through `api/rest/extensions.ts`, unchanged and already `no-store` | NAS-102 asserts it for the four new answers |
| Rules 1–3, 6, 7 (program) | passed by `CRR-002` | — |
| D-13: the refusal holds for every way to start, not only the hidden button | program `roles.go` `start` | `TestAComputerInTheWindowsApp`; IMP-30 asks over the node's action route |
| The report every 60 s, and before `start` and `setAddress` | server part `REPORT_MS`, `report(ctx)` | extensions `tests/private-network-autobyteus.test.mjs` |
| A gateway that can't be read is unknown, not `this-computer` | `compositions/private-network-composition.ts` (`id: ""`) | `unit/private-network/private-network-host.test.ts` (IMP-24) |
| No install while a program SHA-256 is a placeholder | server part, at the top | IMP-16 |

Behaviour worth knowing:

- `POST /rest/private-network/phones` for a phone that is already paired answers `expiresAt: null`.
- A failure inside an added-phone route answers 502 with one fixed message.
- `NodeVisibility.state()` is now async and `changed` no longer passes the state.
- `host()` carries `inWindowsApp` in containers too, always false there: the network report answers no WSL mode in a
  container.

Differences from the approved screens (none changes what the user decides):

- The extension page's cloud command wraps in a text field, so the whole command shows.
- A node found on this VPN uses the "Found on your VPN" card (the "mine" card needs an account, which this VPN has not).
- A pair request names the node by its address alone, for the same reason.
- No "expired" state for the phone's WireGuard code: the screens have none.
- The switch dialog's cause sentences and the address-not-found text are the contract's texts; no screen shows them.
- The Windows state of the page and of Phone Setup follows the design and `data-contract.md` C8; the screens have none.

## Important Assumptions

- The node's side of C6, C7 and C8 is built; the join exercised the phone apps' two calls and the launcher's
  `vpn-start` question against the real node.
- "In the Windows app" is read from `AUTOBYTEUS_WSL_NETWORKING`, as the design says: only
  `docker/wsl/layer/autobyteus-wsl-start` sets it.

## Known Risks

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
  address change; no node on macOS or Windows outside a container.
- The UDP port check ran on a Linux engine, not on Docker Desktop. macOS and Windows firewall prompts: not tried.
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
- Implementation matched the reviewed assessment: `Yes`. Both done: the relay takes its ranges from its program; the
  web's `isPrivateNetworkAddress(address, range)` takes the provider's range. This round adds no owner: the node reports
  the fact, the program decides, the page says it (D-13)
- If challenged, routed as `Design Impact`: `N/A`
- Where the build differs from the design's file list or wording:
  - This round: the two points under "This Round".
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
  `VpnPhoneSetup.vue` (230: one screen and its states), the extension's server part and page script (409: one
  provider's parts, as the other packages have them), and the program's `member.go`, `server.go`, `devices.go`
- Follow-ups: `FU-001` to `FU-010` (`follow-ups.md`); `FU-003` and `FU-004` are sent, none of the rest is urgent

## Persisted Data Transition Check (When Applicable)

- Approved decision: `network.json` `Not Affected` (new); `paired-devices.json` `Directly Usable — No Migration`;
  visibility: a new key, absent = visible for an `ownerRun` provider; launcher `VPN_PORT` optional
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes` (this round stores nothing new)
- Evidence: a paired record without `privateNetworkDevice` is read as "not from this VPN"
  (`paired-device-service.ts` `privateNetworkDevicesOf`); existing remote-access tests pass unchanged (IMP-19). The
  launcher puts `VPN_PORT` into the configuration hash only when set, so existing containers are not recreated (IMP-22)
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

The extensions repository has no test of the page's script; its states are checked by the harness (IMP-31) and the
joined run (IMP-30).

- Selected to run: IMP-28 to IMP-32 this round; earlier results reused as listed below.

## Checks Run

Evidence files are in `evidence/`. "ws" is this worktree, "ts" the program repository, "ext" the extensions repository.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-28 | the new tests before and after: server host test, program tests, `VpnPhoneSetup.spec.ts`; the spec without the re-check | ws `873982349d`; ts `69d9606` | macOS | the Windows addition | AC-014 | Pass | `IMP-28-windows-tests.txt` | before: `4 failed`, two `--- FAIL`, `6 failed`; without the re-check `3 failed`; after `5 passed`, `33 passed` |
| IMP-29 | suites and gates: program, extensions, server (private-network and extensions tests, typecheck, build), web (typecheck, guards), catalog, module cycles | ws `873982349d` (server checks `07d7736d79`); ts `69d9606`; ext `9e0ff5c` | macOS, loopback | all three repositories | AC-009, 014 | Pass | `IMP-29-windows-gates.txt` | `pass 181`; `184 passed \| 3 skipped`; two `[typecheck] PASS`; `3741 test files`; `new reciprocal folder pairs: 0` (the two review entries of IMP-21, accepted there) |
| IMP-30 | built node told it runs in WSL (`nat`, then `mirrored`), real program on loopback, a VPN server, the package, web dev server | ws `07d7736d79` (widths `873982349d`); ts `69d9606`; ext `9e0ff5c` | macOS, 127.0.0.1, headless Chrome | the whole chain on a joined computer | AC-014 | Pass | `IMP-30-windows-joined-run.txt`, `IMP-30-wsl-card-en-390.png` (FU-010) | `"refused":"CANNOT_START"`; `Start buttons: 0`; `"serverBaseUrl":"http://10.94.0.2:8000","connectionWay":"vpn"`; `page errors: []` |
| IMP-31 | the page harness of IMP-17 again, with `canStart: true` | ext `9e0ff5c` | headless Chrome | the page, Start on other computers | UC-002 | Pass | `IMP-31-page-states.txt`, `IMP-31-start-en-1440.png` | 56 `PASS`; `Start leads to the server` |
| IMP-32 | secret scans; the program's CI on the pushed branch | ws `99d305a450` (the later commit adds this row and IMP-32, scanned before the push); ts `69d9606`; ext `9e0ff5c` | macOS; GitHub runners (Ubuntu, macOS, Windows) | repository rules; program | — | Pass | `IMP-32-secret-gates-and-ci.txt` | `no leaks found`; `secret gate: PASS`; CI run `51648957591`, attempt 2 `success` (in attempt 1 GitHub never assigned the macOS job a runner) |

Earlier results that still stand:

| Check ID | What | Commit Tested | Result, and what this round does to it |
| --- | --- | --- | --- |
| IMP-01, 03, 15 | program tests, builds, the review's probes | ts `db78824` | Pass. Tests rerun on `69d9606` (IMP-29); CI builds every platform |
| IMP-02 | program race check | ts `db78824` | Pass. Not rerun: no concurrency code changed |
| IMP-04, 05 | the program in a container; the UDP port answers of Docker | ts `db78824`; ws `d7183b3af5` | Pass, stands |
| IMP-07 to 12 | PowerShell smoke, Android, iPhone | ws `df626dc18c` to `5ea971deba` | Pass except `FU-003`; their code is unchanged |
| IMP-13 | release workflow rehearsal | ts `cf6b3de` | Pass, stands |
| IMP-18 | the joined run on two container nodes and an emulator | ws `8e612adc21`, `4793cb8b97`; ext `feddd17`; ts `0c66797` | Pass. Not repeated: without WSL the panel's choice of way is as before |
| IMP-19, 20 | picked server groups; web components, stores, localization | ws `a875668f5f`, `da27226b86` | Pass. This round's reach rerun (IMP-28, 29) |
| IMP-21, 22, 23 | repository gates; bash launcher; Windows PowerShell launcher and program CI | ws `da27226b86`; ts `0c66797` | Pass. Launcher unchanged. Cycles, catalog, web guards, secret scans and program CI rerun (IMP-29, 32); licensing, hygiene and codegen not reached (no dependency, file or GraphQL change) |
| IMP-24, 25, 26 | `host()` test; the VPN tab fix; the extension's start failure | ws `57bf4ae5e5`; ext `b878fef` | Pass, rerun inside IMP-28, 29 |
| IMP-27 | the VPN tab in the running app while the program cannot start and after | ws `57bf4ae5e5`; ext `b878fef` | Pass. The recovery code changed since; its spec passes, the running-app case was not repeated |

- Base merged this round: `No`
- Not run, and why:
  - A real Windows computer, WSL, iPhone or Android phone with the WireGuard app; a real router, the internet, a domain
    provider (need the user's yes; AC-006 has a test stand-in only, AC-007 is his phone).
  - AC-013: needs the published releases (Delivery).
  - A node on macOS or Windows outside a container; Docker Desktop; Windows PowerShell 5.1; firewall prompts.
  - The whole web, server and `autobyteus-ts` suites outside the picked groups.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces: the extension's own page; Extensions (card, dialogs); Nodes (this node's card, found nodes, pair
  request); Phone Setup (the VPN tab or block, Connected phones); the phone apps' first screen and saved list.
- References: `ui-ux-spec.md` and its visual references; the design's Windows section for this round.
- Existing components: the Settings pages' own cards, buttons, tabs and dialogs; `PhoneCodeBlock` for the usual code;
  the block takes the WSL card's width.
- Rendered surfaces: the page harness (IMP-17, IMP-31); the web app on real nodes (IMP-18, IMP-30); own emulator and
  simulator.
- This round: Phone Setup joined, in `nat` and in `mirrored`, and the page's Windows state, each in en 1440, zh-CN 1440
  and en 390; in `nat` also before joining and with the code shown, en 1440 only; Start in en and zh-CN at 1440 and 390.
- Found and corrected this round: the block ran across the whole panel above the narrower WSL card. Widths now 672/672
  and 242/242.
- Seen and not changed: the WSL card's lead under the VPN block ("Known Risks"); its cut code block at 390 px (`FU-010`).
- Earlier rounds: see IMP-17, IMP-18, IMP-27; `FU-007`, `FU-008`.
- Not verified in the running app: the switch dialog (VIS-032–034) and a phone's new code (VIS-058, 059), both covered
  by specs; iPad and tablet layouts; very large system text; screen readers; real devices.

## Downstream Coverage Hints / Suggested Scenarios

Each is a thing a real user does that no check here did for real.

- On a Windows PC (the beta): the page shows no Start; join; a phone on the VPN scans Phone Setup's code; then the WSL
  card's steps and "Restart WSL", after which the VPN's code must still be there.
- `vpn` on a clean server with a real Docker, then both codes from another computer (AC-012); the access code must name
  `10.94.0.1:8000`, not `127.0.0.1`.
- A node installed as the macOS desktop app starts the VPN and another node joins: no password, no interface added
  (AC-001).
- Change the port with one computer connected and one off (AC-011), through the real page.
- "New code" for a phone, and a "New code" pasted on the wrong computer: the page's words, and the code still works on
  the right one.
- Switch between this VPN and Tailscale while nodes are paired; visibility of each keeps its own setting.
- On the user's iPhone, first: does the app see the VPN's address (D-11).

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E has started, on `cc20fff3ef`. This round's changes are not in what it tests: the node's `host()`, the program's
`page` and `start`, the extension page's not-set-up state, and Phone Setup (`PhonesPanel.vue`, `VpnPhoneSetup.vue`),
whose re-check also reaches every platform. This role's checks are implementation-scoped.
