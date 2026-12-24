# Implementation Handoff — autobyteus-945: AutoByteus VPN (IR-005: the full review's two findings fixed)

Everything in the design is built: the program, the phone apps, the launcher command, the node, the extension package,
the web app and the documents. The full code review (`CRR-003`) passed all but two findings, now fixed. API/E2E has not started.

Nothing is released. Releases are Delivery's (design-spec "Release order").

## This Round: CRR-003's Two Findings

A targeted review is enough (`CRR-003`): workspace `git diff 3af8e0cc66..HEAD`, extensions `git diff feddd17..b878fef`.
The program did not change.

| Finding | Fix | Where | Proof |
| --- | --- | --- | --- |
| CR-945-05 (High): the VPN tab waited for ever while the VPN program did not run | Without a list and after a failed question the tab shows "not ready" with the extension's line, or the node's answer where that line reports no problem. It asks again every 2 s until a phone can be added, and reads the extension's line and the ways again: after a restart the node can answer before it is on the VPN | `stores/vpnPhonesStore.ts` (`failure`), `VpnPhoneSetup.vue` (`recover`) | two new cases in `VpnPhoneSetup.spec.ts`, failing without the fix (IMP-25); the running app, en and zh-CN, 1440 and 390 (IMP-27) |
| CR-945-06 (Low): the document limited the address lookup to home | The sentence now gives `Due`'s rule, and says that only taking an address over and updating the domain name are limited to home | `docs/modules/private_network.md` | read against `internal/vpn/address/keeper.go` |

Also done, in the extension's server part:

- The reviewer's suggestion: after a failed start the package no longer says `needsSetup`, so the card is amber "Not
  ready", not grey "Not set up", as Tailscale's is.
- A fault found on the way: while the program could not start, every question from the page or the node added another
  permanent retry of the program (a waiting retry was not cleared before the next). The new tab asks every 2 s, so it
  mattered here. One retry waits now (IMP-26). Tailscale's released package has the same fault: `FU-006`.

## What To Review, And From Which Base

| Repository | Worktree / branch `codex/autobyteus-945-vpn-server` | Review range | Pushed |
| --- | --- | --- | --- |
| `autobyteus-workspace` | this worktree | `git diff 480382a1bb..HEAD` (merge `15edf41b37` of `origin/personal`, which holds autobyteus-834's `a2b36d98ca`) | Yes |
| `autobyteus-extensions` | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-945-vpn-server` | `git diff b3ec7c6..b878fef` (merge `feddd17` of `origin/main`, which holds `445864b`), 14 files | **No** |
| the program (`AutoByteus/autobyteus-tailscale`, public; `autobyteus-network` only redirects to it) | `/Users/normy/autobyteus_org/autobyteus-network-worktrees/autobyteus-945-vpn-server` | `git diff c0ab487..0c66797`, 54 files | Yes |

834's code is in neither range. `origin/personal` (`674938a23c`) has since gained four commits (25 files, none changed
by this ticket, no extension contract code; a trial merge is clean). They are not merged.

**Already passed (`CRR-002`):** the program up to `db78824`, the launcher at `df626dc18c`, the phone apps at
`5ea971deba`. Since then: the name "AutoByteus VPN" in help texts, comments and READMEs, the launcher's revision hash
(revision stays 2) and one line of the program's README. Nothing else of those parts changed.

**New for this review:** the node, the extension package, the web app, the documents.

## Upstream Artifact Package

Paths are relative to this folder unless given in full.

- Upstream review applicability and handoff-rule result: independent architecture review selected (`Large`, `High`) and
  passed, `ARCH-REV-003` on `SR-006`, `ARCH-REV-004` on `SR-009`
- Requirements doc: `requirements-doc.md` (`SR-007`; the name by `SR-010`)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md`, with `data-contract.md`
- Supplemental task artifacts: the approved screens,
  `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Earlier code review: `code-review-report.md`, `code-review-revision-record.md` (`CRR-001`, `CRR-002`)

## Current Implementation Summary

| Part (design's order) | Where | State for this review |
| --- | --- | --- |
| 1. Program `autobyteus-vpn` | program repository: `cmd/autobyteus-vpn`, `internal/{vpnprogram,vpn,relay}` | Passed by `CRR-002` |
| 2. Phone apps | `autobyteus-android`, `autobyteus-ios` | Passed by `CRR-002` |
| 3. Node | `autobyteus-server-ts/src` | New (`f4f354a970`) |
| 4. Extension package `private-network-autobyteus` 1.0.0 | extensions repository | New (`209a359`, `1944a77`) |
| 5. Web app; launcher `vpn` | `autobyteus-web`; `scripts/public/docker` | Web new; launcher passed by `CRR-002` |
| 6. Documents | `docs/private_vpn.md`, `GLOSSARY.md`, server and web docs, extensions `README.md` | New |

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-005`
- Related solution revision IDs: `SR-006` (design), `SR-007` (releases), `SR-009`, `SR-010` (name), `SR-011` (on 834)
- Related architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-004`
- Related code-review revision IDs: `CRR-001`, `CRR-002`, `CRR-003`. API/E2E, delivery: `N/A`
- Triggering finding IDs: `CR-945-05`, `CR-945-06`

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
  new contract version (6)
- Selected route: `Code Review` (full review)
- Lightweight implementation self-review: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

"Server part" is `private-network-autobyteus/server/index.mjs`; "page" is its `ui/`. "Join" is the run of IMP-18.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One command starts the VPN on a server without a window | launcher `vpn` (`bash/vpn.sh`, `powershell/Vpn.ps1`), `-p PORT:PORT/udp` → control socket `vpn-start` (`node-access/services/local-control-socket.ts`) → `private-network/headless-vpn-start.ts` → install, switch on, server part `start` → program | Built. Join step 1; the launcher's own `docker run` is covered only against the fake Docker |
| UC-002 | Owner starts at home: Install, Start | `ExtensionsManager.vue`, `ExtensionCard.vue` (`needsSetup`, settings open) → page → server part → program; port note and address problems | Built. Page states by IMP-17 |
| UC-003 | Domain name kept current | page → server part `setAddress` → program `internal/vpn/address` | Built. Program and page tests with stand-ins; no real provider |
| UC-004 | Join by code | page or Nodes → server part → program `member`; `private-network-role.ts`, `node-info-responder.ts`; `PrivateNetworkCard.vue`, `VpnFoundCard.vue`, `privateNetworkNodesStore.ts` | Built. Join steps 3–5 |
| UC-005 | One scan, then one tap on the phone | `PhonesPanel.vue`, `VpnPhoneSetup.vue`, `vpnPhonesStore.ts` → `POST /rest/private-network/phones` → `private-network-phones.ts` → server part `addPhone`; the app → `GET`/`POST /rest/remote-access/added-phone` → pairing | Built. Join steps 6, 7, 9 (Android) |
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
  `utils/phoneAccess/ownNetworkAddress.ts`, `utils/download/saveTextFile.ts`, `localization/messages/*/autobyteusVpn.ts`
- Extension: `private-network-autobyteus/{extension.json,server/index.mjs,ui/{index.html,page.js,texts.js}}`,
  `scripts/lib/extension-package.mjs` (the `ownerRun` rule)

## Where To Look First (Security And The Reviewers' Notes)

| Design security rule / note | Where | Test |
| --- | --- | --- |
| Rule 4: only the just-added phone, over the VPN, with Phone Access on, is answered; everyone else 404 | `private-network-phones.ts` `isJustAdded`; `api/rest/remote-access.ts`; `api/security/node-route-permissions.ts` (the two routes are `EXEMPT`) | `e2e/private-network/added-phone-routes.e2e.test.ts` NAS-102, NAS-103; `e2e/node-access/phone-list-surface.e2e.test.ts` |
| Rule 5: codes and the phone list are `no-store` | `api/rest/private-network.ts`, `api/rest/remote-access.ts`; the page's actions go through `api/rest/extensions.ts`, unchanged and already `no-store` | NAS-102 asserts it for the four new answers |
| Rules 1–3, 6, 7 (program) | passed by `CRR-002` | — |
| The report every 60 s, and before `start` and `setAddress` | server part `REPORT_MS`, `report(ctx)` | extensions `tests/private-network-autobyteus.test.mjs` |
| A gateway that can't be read is unknown, not `this-computer` | `compositions/private-network-composition.ts` (`id: ""`) | `unit/private-network/private-network-host.test.ts` (IMP-24; added at the end of this round) |
| The page's words for `CODE_OTHER {name}` | `ui/texts.js` | IMP-17 |
| No install while a program SHA-256 is a placeholder | server part, at the top | IMP-16 |

Behaviour worth knowing:

- `POST /rest/private-network/phones` for a phone that is already paired answers `expiresAt: null`.
- A failure inside an added-phone route answers 502 with one fixed message.
- `NodeVisibility.state()` is now async and `changed` no longer passes the state.

Differences from the approved screens (none changes what the user decides):

- The extension page's cloud command wraps in a text field, so the whole command shows.
- A node found on this VPN uses the "Found on your VPN" card (the "mine" card needs an account, which this VPN has not).
- A pair request names the node by its address alone, for the same reason.
- No "expired" state for the phone's WireGuard code: the screens have none.
- The switch dialog's cause sentences and the address-not-found text are the contract's texts; no screen shows them.

## Important Assumptions

- The node's side of C6, C7 and C8 is now built; the join exercised the phone apps' two calls and the launcher's
  `vpn-start` question against the real node.
- The extension contract of autobyteus-834 in `personal` is the one the design was read against: no contract code
  differs between `a2b36d98ca` and `origin/personal` `28945f94a9` (C5 rechecked).

## Known Risks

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
- After a failed question the VPN tab asks every 2 s until a phone can be added; on a node never set up that means for
  as long as the tab stays open.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `Missing Invariant` (which addresses belong to the provider in use)
- Reviewed refactor decision: `Refactor Needed Now`, limited to two places
- Implementation matched the reviewed assessment: `Yes`. Both done: the relay takes its ranges from its program; the
  web's `isPrivateNetworkAddress(address, range)` takes the provider's range
- If challenged, routed as `Design Impact`: `N/A`
- Where the build differs from the design's file list or wording:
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
  `VpnPhoneSetup.vue` (one screen and its states), the extension's server part (481 lines: one provider's server part,
  as the other packages have it) and page script (407), and the program's `member.go`, `server.go`, `devices.go`
- Follow-ups: `FU-001` to `FU-008` (`follow-ups.md`); `FU-003` and `FU-004` are sent, none of the rest is urgent

## Persisted Data Transition Check (When Applicable)

- Approved decision: `network.json` `Not Affected` (new); `paired-devices.json` `Directly Usable — No Migration`;
  visibility: a new key, absent = visible for an `ownerRun` provider; launcher `VPN_PORT` optional
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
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
web rows before that code changed (base `86c6d9d81a`; extensions `445864b`). "Decision" shows what turned out. The
program repository has its own tests and no catalog. The extensions repository has no catalog either.

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `build-release` | the launcher's scripts change; the web's build-release specs check texts and GraphQL operations | — |
| `android-app`, `ios-app` | the start screen looks for a computer on the VPN and offers it | — |
| `remote-access` | the added-phone routes, the paired record's `privateNetworkDevice`, the Phone Setup tab | 3 |
| `remote-collaboration` | private-network role, phones, visibility, provider switch, headless start, Nodes page | 3, 5, 9 |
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
| `unit/private-network/private-network-host.test.ts` | `remote-collaboration` | `Add` | UC-008 | `host()`: an unreadable gateway is unknown |
| `unit/node-access/{local-control-socket,access-code}.test.ts` | `node-access` | `Needs Update` | AC-012 | third input, `vpn-start`, 512 bytes |
| `e2e/node-access/phone-list-surface.e2e.test.ts` | `node-access` | `Needs Update` | AC-010 | its list of routes reached without a permission gains the exempt route (found by running it) |
| `unit/node-access/node-route-permissions.test.ts`, `e2e/node-access/node-access-model.e2e.test.ts`, `unit/remote-access/{pairing-auth-service,paired-phone-host}.test.ts` | `node-access`, `remote-access` | `Still Valid` (planned `Needs Update`) | AC-009, 010 | pass unchanged; the new behaviour is asserted in the two files above |
| `e2e/{remote-access,node-desktop,private-network,remote-collaboration}` route and two-server tests | several | `Still Valid` | AC-009 | new inputs are optional for them |
| web `ExtensionCard`, `ExtensionDialogs`, `ExtensionsManager`, `extensionPageBridge`, `extensionsStore` specs | `extensions` | `Needs Update` | UC-002, 009 | "Not set up", settings open, Remove text, `openPage`, `saveFile` |
| web `components/settings/phone/__tests__/VpnPhoneSetup.spec.ts` | `remote-access` | `Add` | AC-010 | the VPN tab, through `PhonesPanel` with the real `vpnPhonesStore` (no separate store spec) |
| web `VpnPhoneSetup.spec.ts`, two new cases | `remote-access` | `Add` | UC-005 | the node cannot list the phones; then it can (`CRR-003`) |
| extensions `private-network-autobyteus.test.mjs`, one new case | — | `Add` | UC-002 | a program that cannot start |
| web `phoneConnectionWays.spec.ts` | `remote-access` | `Needs Update` | AC-009 | the VPN way |
| web `components/settings/nodes/__tests__/remote-collaboration/OwnerRunVpn.spec.ts` | `remote-collaboration` | `Add` | AC-002, 009 | this provider's card, found nodes, pair request |
| web `OwnVpn.spec.ts`, `NodeManager.spec.ts`, `privateNetworkNodesStore.spec.ts`, `ownVpnStore.spec.ts` | `remote-collaboration` | `Needs Update` | AC-009 | texts by provider, address range, switch cause |
| web `PhonesPanel.spec.ts`, `ConnectedPhones.spec.ts`, `PrivateNetworkCard.spec.ts`, `ThisNodeCard.spec.ts`, `NodeRow.spec.ts` | `remote-access`, `remote-collaboration` | `Still Valid` | AC-009 | other providers keep their words |
| web gates over texts, operations and components | `build-release`, `web-shell` | `Still Valid` | — | run |
| extensions `tests/private-network-autobyteus.test.mjs` | — | `Add` | UC-001–007, 009 | the new package (17 tests) |
| extensions `tests/{private-network-tailscale,private-network-own-vpn}.test.mjs` | — | `Needs Update` | AC-009 | `needsSetup`, `ownerRun` rule |
| extensions, the other test files | — | `Still Valid` | AC-009 | not changed |

- Selected to run: IMP-16 to IMP-27; earlier results reused as listed below.

## Checks Run

Evidence files are in `evidence/`. "ws" is this worktree, "ts" the program repository, "ext" the extensions repository.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-16 | `node --test --test-concurrency=1 "tests/*.test.mjs"` | ext `1944a77` (same tree as `feddd17`) | macOS, Node 22, scripted programs | all packages | AC-009 and the package's behavior | Pass, with two timing flakes in other packages' tests (`FU-004`) | `IMP-16-extension-tests.txt` | runs 3 and 4: `tests 180, pass 180, fail 0` |
| IMP-17 | `IMP-17-page-harness.mjs`: the page in a sandboxed frame with the node's CSP, actions scripted | ext `1944a77` | headless Chrome | the page | UC-002–007, VIS-002–023 | Pass | `IMP-17-extension-page.txt`, `IMP-17-page-harness.mjs` | 56 `PASS`, no `FAIL` |
| IMP-18 | the built parts joined: launcher, two container nodes, web app, `wg` container, Android emulator | ws `8e612adc21`, `4793cb8b97` from step 5; ext `feddd17`; ts `0c66797` | own engine VM, 127.0.0.1 | whole chain | UC-001, 004, 005, 007, 009; AC-002, 008, 010 | Pass after two fixes | `IMP-18-joined-run.txt`, `IMP-18-*.png` | ten `PASS` steps; two `FOUND` lines, both fixed |
| IMP-19 | the picked groups' server tests (unit, integration, architecture, e2e); server typecheck | ws `a875668f5f`; the fix's two files and typecheck `be639ce08d` | macOS, loopback | `autobyteus-server-ts` | AC-003, 009, 010, 012 | Pass after one test update | `IMP-19-server-checks.txt` | `2000 passed \| 3 skipped`; e2e `154 passed`, then `9 passed` for the updated files |
| IMP-20 | `vitest run components/settings services/extensions stores utils/phoneAccess localization`; web typecheck | ws `da27226b86` | macOS, Node 22 | `autobyteus-web` | AC-009, 010 | Pass | `IMP-20-web-checks.txt` | `2068 passed (2068)`; `[typecheck] PASS` |
| IMP-21 | module cycles `--ticket`, test catalog, licensing, hygiene, secret gates, web guards, codegen check | ws `da27226b86` (three of them `be639ce08d`); ts `0c66797`; ext `feddd17` | macOS | repository rules | — | Pass | `IMP-21-repository-gates.txt` | `new reciprocal folder pairs: 0`; two review entries, accepted there |
| IMP-22 | `python3 -m unittest discover -s scripts/tests -p 'test_public_docker_launcher_*.py'` | ws `da27226b86` | macOS, fake Docker, no pwsh | bash launcher | UC-001, AC-009, 012 | Pass | `IMP-22-launcher-tests.txt` | `Ran 99 tests` … `OK (skipped=9)` |
| IMP-23 | CI: `docker-launcher-windows.yml`; the program's `ci.yml` | ws `da27226b86`; ts `0c66797` | GitHub runners (Windows, Ubuntu, macOS) | PowerShell launcher; program | UC-001, AC-012; program | Pass | `IMP-23-ci-runs.txt` | Windows 40 `PASS`, `All launcher access-code checks passed.`; program jobs `success` |
| IMP-24 | the new `host()` test, with and without the rule; server typecheck; test catalog | ws `1445659ae9` | macOS, Node 22 | `private-network-composition.ts` | UC-008 | Pass | `IMP-24-host-test.txt` | `3 passed (3)`; without the rule `1 failed`; `[typecheck] PASS` |
| IMP-25 | the VPN tab spec with and without the fix; phone, phone-access and store specs; web typecheck and guards; module cycles | ws `57bf4ae5e5` | macOS, Node 22 | `VpnPhoneSetup.vue`, `vpnPhonesStore.ts` | UC-005 | Pass | `IMP-25-vpn-tab-fix.txt` | without the fix `2 failed`; with it `11 passed`; 142 files (1485 tests); `[typecheck] PASS` |
| IMP-26 | the new extension case before and after; the package's tests; the whole suite | ext `b878fef` | macOS, Node 22, scripted program | the server part's `status` and restart | UC-002 | Pass | `IMP-26-extension-start-failure.txt` | before: `actual 5, expected 4`; after: `tests 181 … pass 181` |
| IMP-27 | built server, web dev server, a program that exits with 3 and then runs; the pages left open | ws `57bf4ae5e5`; ext `b878fef` | macOS, 127.0.0.1, headless Chrome | the whole path of CR-945-05 | UC-005 | Pass | `IMP-27-vpn-tab-running-app.txt` | the reason with "Open AutoByteus VPN", then the three steps within 2 s; `page errors: []` |

Earlier results that still stand (their code has not changed beyond the name in help texts and comments):

| Check ID | What | Commit Tested | Result |
| --- | --- | --- | --- |
| IMP-01, 02, 03, 15 | program tests, race, builds, the review's probes | ts `db78824` | Pass (the CI run of IMP-23 reran the tests on `0c66797`) |
| IMP-04, 05 | the program in a container; the UDP port answers of Docker | ts `db78824`; ws `d7183b3af5` | Pass |
| IMP-07 | PowerShell smoke under pwsh on macOS | ws `df626dc18c` | Pass (superseded by IMP-23 on Windows) |
| IMP-08, 09, 10 | Android: interface read, unit and device tests, one-tap flow | ws `115e1fadd5`, `00dd326345`, `4a3d3537de` | Pass except `FU-003` (fails on the base too) |
| IMP-11, 12 | iPhone core tests and UI smoke | ws `5ea971deba` | Pass |
| IMP-13 | release workflow rehearsal | ts `cf6b3de` | Pass |

- Base merged this round: `Yes`, rerun plan:
  - `86c6d9d81a` brought 834 (`a2b36d98ca`) before any node, package or web code was written.
  - `15edf41b37` (`origin/personal` `480382a1bb`) brought 834's merge, documents, the version and another ticket's
    application-SDK chat styles and probes. The two sides meet in documents only (one conflict, in
    `node_access_model.md`, both texts kept). IMP-19 to IMP-22 all ran after it. Nothing else is owed.
  - `feddd17` changed no file of the extensions branch's tree.
- After `CRR-003`'s fixes: reran what they reach (IMP-25, IMP-26). IMP-16 is covered again by IMP-26. IMP-17 stands (the
  page and its texts are unchanged), IMP-18 stands for the working-VPN path (the fix acts only after a failed question,
  and the tab's specs pass), and the server, launcher, program and phone results stand (no code of theirs changed).
- Not run, and why:
  - A real iPhone or Android phone with the WireGuard app; a real router, the internet, a domain provider (need the
    user's yes; AC-006 has a test stand-in only, AC-007 is his phone).
  - AC-013: needs the published releases (Delivery).
  - A node on macOS or Windows outside a container; Docker Desktop; Windows PowerShell 5.1; firewall prompts.
  - The whole web, server and `autobyteus-ts` suites outside the picked groups.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces: the extension's own page; Extensions (card, dialogs); Nodes (this node's card, found nodes, pair
  request); Phone Setup (the VPN tab, Connected phones); the phone apps' first screen and saved list.
- References: `ui-ux-spec.md` and its visual references.
- Existing components: the Settings pages' own cards, buttons, tabs and dialogs; `PhoneCodeBlock` for the usual code.
- Rendered surfaces: the page harness (IMP-17); the web app on two real nodes (IMP-18); own emulator and simulator.
- Inspected: the page's states in en and zh-CN at 1440 and 390 (VIS-002–023); Nodes and the server card (VIS-007, 041,
  043) in en 1440, zh-CN 1440, en 390; Phone Setup VIS-050–056; the turn-off and Remove questions; the phone apps'
  states (VIS-080–087, IMP-10, IMP-12).
- Found and corrected: the page did not redraw at once after an action and cut the cloud command; a pair request read
  "added by , wants to pair"; Connected phones stayed empty after a one-tap connect; on the phones, two questions at
  Android's start and a long name wrapping left-aligned on iPhone.
- This round (IMP-27): the VPN tab while the program cannot start and after it can, in en and zh-CN at 1440 and en at
  390; the card while it cannot. Seen and not changed, both older than this ticket: the panel's header is cut at 390 px
  (`FU-008`), and the card keeps the start failure after a recovery (`FU-007`).
- Not verified in the running app: the switch dialog (VIS-032–034) and a phone's new code (VIS-058, 059), both covered
  by specs; iPad and tablet layouts; very large system text; screen readers; real devices.

## Downstream Coverage Hints / Suggested Scenarios

Each is a thing a real user does that no check here did for real.

- `vpn` on a clean server with a real Docker, then both codes from another computer (AC-012); the access code must name
  `10.94.0.1:8000`, not `127.0.0.1`.
- A node installed as the desktop app (macOS, Windows) starts the VPN and another node joins: no password, no interface
  added (AC-001).
- Change the port with one computer connected and one off (AC-011), through the real page.
- "New code" for a phone, and a "New code" pasted on the wrong computer: the page's words, and the code still works on
  the right one.
- Switch between this VPN and Tailscale while nodes are paired; visibility of each keeps its own setting.
- On the user's iPhone, first: does the app see the VPN's address (D-11).

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of it. This role's checks above are implementation-scoped.
