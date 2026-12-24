# API/E2E Coverage Investigation — autobyteus-945, AutoByteus VPN

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (`SR-012`)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md`, with `data-contract.md`
- Supplemental Task Artifacts: approved screens `autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (`IR-005`)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (`CRR-004` pass; `CRR-005` pass of the Windows addition)
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: code review pass `CRR-004`; then the Solution Designer's answer on Windows (`DEC-012`, `SR-012`); then, during the round, code review pass `CRR-005` of the Windows addition (`IR-006`), added to this round
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

Code under test: workspace `79824ba852` (the code is `286e4de772`; later commits change ticket documents only),
extensions `b878fef`, program `0c66797`. Runs and builds happen in my own clones under `/private/tmp/945-api.*`,
never in the ticket worktrees.

From 2026-12-24 20:27 also: workspace `1db6cbf876` (HEAD `9615d3c144`), extensions `9e0ff5c`, program `69d9606`
(the Windows addition). Its changes: the node reports that it runs in the Windows app; the program's `page` answer
carries `canStart` and refuses `start`; the extension page shows a sentence instead of Start; Phone Setup
(`PhonesPanel.vue`, `VpnPhoneSetup.vue`). No changed file is a build input of `TESTING.md`'s Fresh-Start list, so
API-10 and API-11 hold. Join, devices, address, port, launcher, phone apps and provider switch have no code change, so
API-12 to API-21 hold; Phone Setup results are looked at again on the new build (API-18, 28, 30).

## Current Requirement And Design Basis

A third network provider, AutoByteus VPN: a WireGuard program the node runs, as server or as member, with no
administrator password and no network setting changed (REQ-001, 002). A server is started from the Extensions page or,
on a computer without a window, with the launcher's `vpn` command (REQ-011). Computers join with a code that works once
for 30 minutes; a phone scans one WireGuard code and then taps once in AutoByteus (REQ-005, 013). The server comes back
after restarts and address, name or port changes (REQ-007, 008, 014, 015). Windows joins only (REQ-017, `DEC-012`),
built and reviewed during this round (`AC-014`).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-011.
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): `vpn` on a server
  that already runs a node (API-14); UDP port already in use on the server (API-13); a join while the provider's
  firewall still drops the port (API-16); a Mac with its application firewall on (API-24).
- Scenarios that fit no listed use case: None.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): none recorded.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 server without a window | New | launcher `vpn`, `vpn-start`, `HeadlessVpnStart` | Real Docker, real program, both codes used from another computer |
| UC-002 owner starts at home | New | extension page, program `server` | Install and Start on macOS and Linux nodes |
| UC-003 domain name | New | `address` package | Name update and address change with a test name server |
| UC-004 join by code | New | page/Nodes → `member` | A second node joins, controls and pairs |
| UC-005 phone | New | `added-phone` routes, phone apps | Real WireGuard app on an emulator |
| UC-006 WireGuard file | New | page `makeFile`, `saveFile` | Kernel WireGuard with the page's file |
| UC-007 see and remove | New | page `remove`, `deviceRemoved` | Removed device is cut off |
| UC-008, UC-011 come back | New | program server/member | Restarts, sleep, address, port |
| UC-009 stop, switch, remove | Changed | `provider-switch.ts` `cause`, dialogs | Switch between this VPN and Tailscale in the running app |
| UC-010 "Your VPN" and Tailscale | Passing through | contract additions optional | Existing tests |
| Windows app offers no server | New, built during this round (`CRR-005`) | REQ-017 | `AC-014`: API-27, API-28, API-30 |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | private network role, phones, headless start, extension host v6 | server unit tests | real program behind the role | lab nodes |
| API / transport / contract | Yes | phone routes, `added-phone`, control socket `vpn-start`, extension contract 6 | server e2e, extension tests | calls from real devices over the VPN | lab |
| Frontend component / state | Yes | Phone Setup VPN tab, Nodes, Extensions, extension page | vitest specs | real node answers and timing | running app |
| Browser integration / user journey | Yes | extension page in its sandbox, save file, codes | page harness with scripted actions (IMP-17) | page against a real program | lab pages |
| Authentication / session / permissions | Yes | exempt `added-phone`, pairing of a just-added phone | NAS-102/103 | who is really answered over the VPN | lab |
| Desktop renderer / web-equivalent UI | Yes | same renderer | specs, IMP-18 web app | — | isolated app |
| Desktop shell / Electron-specific integration | Yes (not changed, newly used) | `privateNetworkProxy.ts` sends VPN addresses through the node's relay | none with this VPN | adding and controlling a node over the VPN from the desktop app | isolated desktop app |
| Process / lifecycle | Yes | program started by the node, restart, sleep | program tests | restarts in a real container and app | lab |
| Persisted-data transition | Yes | `privateNetworkDevice`, visibility key, launcher `VPN_PORT` | unit tests | an existing launcher node upgraded by `vpn` | lab |
| Worker / queue / distributed coordination | Yes | server and members across computers | program tests on loopback | real Docker publishing, NAT, name change | lab |
| External integration | Yes | public address lookup, DynDNS2, WireGuard app, Docker | stand-ins | real WireGuard app; real Docker `run` of the launcher | lab, emulator |

## Project Execution Discovery

- Assigned task worktree / workspace: `autobyteus-worktrees/autobyteus-945-vpn-server`
- Project type and runtime stack: pnpm monorepo (Node 22, Fastify/GraphQL server, Nuxt/Electron web, Kotlin, Swift), Go
  program in `autobyteus-tailscale`, extension packages in `autobyteus-extensions`
- Project testing guideline path(s): `TESTING.md` (with `TEST-CATALOG.md`); extensions `TESTING.md`
- Conflicting, missing, or unclear project instructions: none found so far
- Changed build-input paths: `scripts/**`, `autobyteus-ios/scripts/**`, `autobyteus-web/generated/graphql.ts`,
  `autobyteus-server-ts/docker/README.md` → fresh-start cases API-10, API-11
- Required environment variables or secrets available: `N/A` (no provider key is needed; no model call is under test)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `AGENTS.md`, `TESTING.md` | project rules | never run the public launcher against the user's Docker daemon; own isolated instances; one heavy run at a time |
| `TESTING.md` "Fresh-start build" | release proof | fresh clone, `pnpm install --frozen-lockfile`, release job commands |
| code reviewer's and reviewer constraints | safety | never the user's router, domain, phone or real VPN; listen on 127.0.0.1 or in containers/VMs |
| `.github/workflows/release-server-docker.yml`, `release-desktop.yml` | release builds | `Dockerfile.monorepo`; `pnpm build:electron:mac -- --arm64` with its variables |
| program `.github/workflows/release.yml` | program packaging | `go build` flags, archive names, `SHA256SUMS` |
| extensions `scripts/{pack,sign-catalog}.mjs` | package and catalog | own Ed25519 key; node overrides `AUTOBYTEUS_EXTENSIONS_CATALOG_URL`, `..._PUBLIC_KEY`, `AUTOBYTEUS_VPN_PROGRAM_URL` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Linux VM `945-api-lab` with its own Docker | `/private/tmp/945-api.lTDZya` | Lima (own `LIMA_HOME`), vzNAT network | about 6 CPUs, 16 GiB, 60 GiB | `docker info` in the VM | `limactl delete -f` |
| local registry, lab HTTPS/HTTP server, test name server | in the VM | lab scripts | only inside the VM | requests answer | end with the VM |
| isolated desktop app (member) | my fresh-build clone | `pnpm --silent isolated-app start` | own data and ports | `verify` | `isolated-app stop` |
| Android emulator | own AVD, own port | SDK emulator | one heavy job at a time | `adb` boot complete | kill emulator, delete AVD |
| macOS VM | `tart clone` of the cached macOS 26 base image under my name, run headless with the existing wrapper (own `TART_HOME`) | app build copied in; lab package and program served on the VM's loopback | only if a macOS VM slot is free. The tart and Lima guests are isolated from each other, so the second computer is an isolated app on this Mac, which only connects outwards. tart's `--vnc-experimental` listens on all interfaces of the host: not to be used | `tart exec`; browser driver inside the guest; screen and clicks through the guest's own Screen Sharing | `tart stop`, `tart delete` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Extension catalog with this package | own key, `pack.mjs`, `sign-catalog.mjs` | developer override, no release is touched | deleted with the lab |
| Program builds | `go build` as the release job does | lab only | deleted |
| "Public" address | documentation range `203.0.113.0/24` on a VM dummy interface; lookup names answered by the test name server | in the Linux lab the real public address is never asked for. Deviation in API-24: Start in my macOS VM ran the program's normal lookup, so the lookup service saw this network's address and the VM's page showed it. It is in no committed file, and it was replaced by the VM's LAN address before any code was made | with the VM |
| Lab certificate authority | made for the run | trusted only by lab containers and my macOS VM | deleted |
| Node access codes, join codes | made by the lab nodes | throwaway; scrubbed from committed logs (`check_secrets.sh`) | with the VM |

## Persisted Data Transition Coverage Basis

- Approved decision: `network.json` `Not Affected`; `paired-devices.json` `Directly Usable — No Migration`; visibility a
  new key; launcher `VPN_PORT` optional (not in the configuration hash when unset).
- Design-spec and implementation-handoff references: design "Persisted Data / State Transition Decision"; handoff
  "Persisted Data Transition Check".
- Representative existing-data setup and required behavior: a node made by the base launcher (`480382a1bb`) with an
  access code and data, then `vpn` with the new launcher: the node keeps them.
- Evidence planned: API-14; existing remote-access tests (API-03) for the paired record.
- Upstream ambiguity or reroute required: none.

## Independent Group Pick

Written on 2026-12-24 19:2x from the requirements doc, design spec, data contract, approved screens, `TESTING.md`,
`TEST-CATALOG.md` and the changed file list, **before** opening `implementation-handoff.md`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `extensions` | Contract version 6 (`ownerRun`, `needsSetup`, `removeWarning`, `host()`, `deviceRemoved`, `openPage`, `saveFile`): server extensions, the Extensions screen, the page bridge; the extension package itself | 5 (GraphQL types) |
| `remote-collaboration` | Private network: phones, headless start, role, provider switch, visibility, routes; Nodes cards and switch dialog; stores `privateNetworkNodes`, `ownVpn` | 1 (new required inputs), 3 (one-argument address check removed) |
| `remote-access` | Paired-phone record gains `privateNetworkDevice`; pairing exchange; Phone Setup components | — |
| `node-access` | New exempt route `added-phone`; control socket `vpn-start`; `LocalControlSocket` has a new input | "Any new route"; 1 |
| `phone` | `utils/phoneAccess` (in this group's folders): provider tab, this network's address | — |
| `settings` | New predefined server setting (visibility of an owner-run network) | — |
| `web-shell` | New English and Chinese message files | — |
| `build-release` | Public Docker launcher (bash and PowerShell), launcher revision, launcher tests; fresh-start build if build inputs changed | — |
| `android-app` | `autobyteus-android/`: added-node finder and first screen | — |
| `ios-app` | `autobyteus-ios/`: added-node finder and first screen | — |
| `computers` | Shared fixture `extension-packages.ts` and the contract version the engine's live test refuses (6 → 7) | 7 (shared fixtures) |
| `server-lifecycle`, `migrations`, `projects`, `app-runtime` | The server composition changed (`build-studio-server.ts` passes the extensions to node access); the catalog names these four with `remote-collaboration` for that kind. Startup is what can break: their startup E2E files, not the whole groups | 9 |
| `others` | Every ticket | — |
| Outside this catalog | `autobyteus-extensions` package tests; the VPN program's Go tests in `autobyteus-tailscale` | — |

Unaffected: the runtime groups, `agent-runs`, `streaming`, `conversation-view`, `composer`, teams/orgs/collaboration,
memory, history, files, terminal, app SDK/catalog/pages/config, `llm-providers`, `updates`, `desktop-shell` (no
Electron main or preload file changed), `message-gateway`, `ts-*` and the stream contracts (no `autobyteus-ts` or
contract package file changed).

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `extensions`, `remote-collaboration`, `remote-access`, `node-access`, `build-release`, `android-app`, `ios-app`, `computers`, `server-lifecycle`, `migrations`, `projects`, `app-runtime`, `web-shell`, `others` | Both | Reuse IMP-09–12, 19, 20, 22–26 (code unchanged since); add the real-system cases below |
| `settings` | API/E2E only | The implementation put the changed Settings pages' tests under other groups. This group's code list holds `services/server-settings*`, which changed: run its server tests (API-01) |
| `phone` | API/E2E only | `utils/phoneAccess` is one of its folders and `MobilePairedShell.vue` imports from it: run the group's web folders (API-02) |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| server `tests/unit/private-network/**`, `tests/e2e/private-network/added-phone-routes.e2e.test.ts` | phone routes, roles, headless start, switch cause | AC-003, 009, 010, 012 | Still Valid | IMP-19, IMP-24; CRR-004 | reuse |
| server `tests/unit/node-access/**`, `tests/e2e/node-access/phone-list-surface.e2e.test.ts` | exempt route list, control socket | AC-010, 012 | Still Valid | IMP-19 | reuse |
| server `tests/unit/extensions/**`, `fixtures/extension-packages.ts`, computers role and live tests | contract 6 fields | AC-009 | Still Valid (live engine test is gated, not run) | IMP-19 | reuse |
| web specs under `components/settings`, `stores`, `services/extensions`, `utils/phoneAccess`, `localization` | VPN tab, cards, dialogs, texts | UC-002–009 | Still Valid | IMP-20, IMP-25 | reuse |
| `scripts/tests/test_public_docker_launcher_*.py`, Windows smoke | `vpn` command against a fake Docker | AC-009, 012 | Still Valid; real Docker not exercised | IMP-22, IMP-23 | reuse; API-12–15 use a real Docker |
| extensions `tests/*.test.mjs` | package actions against a scripted program | AC-009, UC-002–009 | Still Valid | IMP-26 (181 pass) | reuse |
| program `internal/**/*_test.go` | server, member, codes, restarts, address, port | AC-004, 005, 006, 011 | Still Valid | IMP-23 (three systems) | reuse; lab measures the real thing |
| Android and iPhone tests | added-node finder and offer | AC-010 | Still Valid | IMP-09–12; only the shown name changed since | reuse |

## Planned Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-009 (`settings` group) | No user sequence | server settings | Reused | IMP-19 ran the `settings` group at `a875668f5f`; the two server files changed since (network composition, server-part host) are not its code | my first note said only my pick had this group; IMP-19 did run it |
| API-02 | AC-009 (`phone` group) | No user sequence | web phone shell | Existing Test | the group's web folders, `vitest run` | only in my pick |
| API-03 | AC-003, 009, 010, 012 | No user sequence | server | Reused | IMP-19, IMP-24; for the Windows addition IMP-29 | server code at `07d7736d79` is the code under test |
| API-04 | AC-009, 010; UC-005 | No user sequence | web | Reused | IMP-20, IMP-25, IMP-27; for the Windows addition IMP-28, IMP-29 and the code review's phone specs (33 pass) | the web files changed by the addition are under `components/settings/phone` |
| API-05 | AC-009, 012; program | No user sequence | launcher (fake Docker), program | Reused | IMP-22, IMP-23; for the Windows addition IMP-28, IMP-29, IMP-32 | launcher unchanged; program `69d9606` ran its tests and CI |
| API-06 | AC-009; UC-002–009 | No user sequence | extension package | Reused | IMP-26; for the Windows addition IMP-29 | package `9e0ff5c` ran its tests |
| API-07 | AC-010 | No user sequence | phone apps | Reused | IMP-09–12 | two lines of shown name and README changed since |
| API-08 | repository rules | No user sequence | repository | Existing Test | `pnpm check:module-cycles --ticket`, `pnpm check:test-catalog` in my clone | the guideline asks for it at API/E2E |
| API-10 | build inputs changed | No user sequence | server image | Temporary Probe | fresh export of the commit, `Dockerfile.monorepo`, in my VM | the release job's build; the image is then the lab's node |
| API-11 | build inputs changed | No user sequence | desktop build | Temporary Probe | fresh clone, frozen install, release job commands (macOS arm64) | the app is then the lab's member and macOS server |
| API-12 | UC-001; AC-001 (Linux), 008, 012; REQ-002, 011 | UC-001, as written | launcher, real Docker, node, program | Journey | `vpn` on a clean server VM | a real server, real `docker run`; not a repository test |
| API-13 | UC-001; REQ-014 | Passed | launcher | Journey | `vpn` again; port held by another program; `vpn --port` | real Docker refusal |
| API-14 | UC-001; persisted data | Passed | launcher upgrade | Journey | node made by the base launcher, then `vpn` | existing owners |
| API-15 | UC-004; AC-002, 012; REQ-004, 005, 010 | UC-004, as written | desktop app, Electron proxy, two nodes | Journey | isolated app joins with the code, adds the node with the access code over the VPN, controls it, pairs | the shell path no check has used |
| API-16 | UC-004; REQ-005 | Passed | join while the port is dropped | Journey | firewall drops the UDP port; join; open it | the common mistake the printed line warns about |
| API-17 | UC-005; AC-010; REQ-009, 010, 013 | UC-005, as written | real WireGuard app, AutoByteus app, node | Journey | emulator: add phone, import the code's file, switch on, one tap; a device not just added is refused | real WireGuard app, never tried |
| API-18 | UC-005 "New code" (VIS-058, 059) | UC-005, as written | page, node, phone | Journey | ask a new code for the phone; old and new one tried | covered only by specs |
| API-19 | UC-006, 007; AC-004; REQ-006 | UC-006, as written | page file, kernel WireGuard | Journey | make the file, `wg-quick up`, reach the node, remove, try again; random packets | real WireGuard, not the program's own |
| API-20 | UC-008; AC-005; REQ-007, 009 | UC-008, as written | restart and sleep | Journey | 20 restarts of the server container with idle devices, timed; a member paused and resumed | real container restarts |
| API-21 | UC-011; AC-011; REQ-014, 015 | UC-011, as written | page port change, members | Journey | one computer connected, one off; change port; `vpn` again; new code | reviewer asked; real page |
| API-22 | UC-003, 008; AC-006; REQ-003, 008 | UC-003, as written | name server, update address, member | Journey | enter a name with an update address; move the server; time until the member is back | whole chain never run |
| API-23 | UC-004; AC-003; REQ-005 | UC-004, as written | codes and logs | Journey | a used code; a code after 31 minutes; scan all logs for codes and keys | on the real nodes' logs |
| API-24 | UC-002, UC-004, UC-008; AC-001 (macOS); REQ-002; design Risks row on the macOS firewall | Passed | desktop app on macOS | Journey | macOS VM with its application firewall on: Install, Start, join from another computer, quit and reopen | macOS desktop server never tried outside loopback; the design names the firewall prompt as untried |
| API-25 | UC-009; AC-009 | UC-009, as written | switch dialog, visibility | Journey | switch between this VPN and Tailscale (stand-in program) in the running app | dialog only in specs |
| API-26 | UC-007 (phone part); REQ-006 | UC-007, as written | page Remove, node phones list, phone | Journey | after API-18: remove the paired phone in the VPN page; the phone is cut off and no longer listed or accepted as a connected phone | added in this run: API-19 removed a file device only |
| API-27 | UC-002, UC-004; AC-014; REQ-017 | UC-002, UC-004, as written | app and node told they run in the Windows app (`AUTOBYTEUS_WSL_NETWORKING` `nat`, `mirrored`), extension page, program | Journey | a new isolated app of the new build and a Docker node behind NAT: no Start and the sentence; `start` asked anyway is refused; Join works; both modes | the built change, in a running app |
| API-28 | UC-005 on a joined computer; AC-014; REQ-013, 017 | UC-005, as written | Phone Setup on the joined Windows-mode computer, phone app | Journey | `nat`: the VPN's block above the WSL card with the usual code for the VPN address; the phone on the VPN uses that code and reaches that computer through the server; `mirrored`: tabs as elsewhere | a phone using the code was never run |
| API-29 | UC-001, UC-011; AC-011, AC-012; REQ-011 | Passed | launcher `vpn` on an existing node it has to start | Journey | `vpn` after the port change; `vpn` after the node was stopped | found during API-21 |
| API-30 | UC-005; AC-014 (changed reload behaviour) | Passed | Phone Setup while the VPN is not ready, then ready | Journey | on the new build: open Phone Setup while the VPN's program is down or still starting; it becomes usable by itself | `CRR-005` changed when the panel asks again |
| API-31 | UC-005, UC-011; AC-011; REQ-013 | Passed | Phone Setup on the VPN's server after a phone's new code, phone tunnel | Journey | give a phone a new code, scan it, see it back; look at Manage Nodes; come back to Phone Setup; watch the page's requests and the phone's tunnel | seen once during API-18: returning made a further code and cut the phone off |
| API-32 | UC-011 (a wrong name); no criterion says what should happen | Passed | server address a name a connected computer cannot resolve, then corrected | Temporary probe | after API-22: with the Mac cut off by the unresolvable name, change the server's address back and watch whether the Mac returns by itself | seen during API-22; its result informs a requirement question, it cannot pass or fail a criterion |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-24 | The owner has his Mac's firewall on, installs, presses Start, adds a computer, joins it with the code from the other computer; later quits and reopens the app | An owner who keeps the firewall on, at home | None: the firewall is a standing setting | The server's address is set to the VM's own LAN address, in place of a forwarded router port, so no code carries the real public address. The second computer is on the same virtual network | Passed | |
| API-13 | The owner runs `vpn` again for a new code; on another server another program already listens on 51820, so he reads the message and passes `--port` | The server's owner: codes run out after 30 minutes; 51820 is WireGuard's usual port | At most one (the port is taken) | A small program holds the UDP port, as a WireGuard already running would | Passed | |
| API-14 | An owner who has run a Docker node for months updates the launcher and types `vpn` | The owner, to reach that node from away | None | The base launcher makes the node first | Passed | |
| API-16 | The owner pastes the join code while his provider's firewall still drops UDP, sees the failure, opens the port, tries again | The owner: cloud providers close UDP by default | One (he had not opened it yet) | A firewall rule in the lab, removed when he "opens" it | Passed | |
| API-29 | The owner changes the port on the page, or stops the node, and later runs `vpn` again to publish the port or get codes | The server's owner: the design says `vpn` publishes a changed port; `stop` is a launcher command | None | The node is stopped with `docker stop` in the repeat runs | Passed | |
| API-30 | The owner opens Phone Setup right after the node (re)starts, or after the VPN's program stopped and is being restarted by the extension, and waits | The owner adding a phone | One (he opens the page during the few seconds of the start or restart) | The program process is killed once. A single kill restarts it within 1 s, too fast to open the page in the gap, so my test computer's copy of the program is also renamed until the page has been opened: it holds the "cannot start yet" state open | Passed | |
| API-31 | The owner changes the port, presses "New code" for his phone, replaces the entry in WireGuard by scanning, reads "… is back on your VPN.", looks at another section tab of Nodes (Manage Nodes), then comes back to Phone Setup | The owner, who has just repaired his phone and moves around the same screen, for example to check the node list | None | First time (in API-18): real buttons; the camera scan is replaced by decoding the on-screen QR and importing the file. Repeat: the renew view is opened by its URL in place of the "New code" press, because that button shows only while an address is out of date | Passed | |
| API-32 | The owner changes the server's address to a domain name with a typo (the box "keeps the name up to date" unticked, so nothing checks the name), sees the connected computers drop, and changes the address back | The owner, moving from a bare IP to a name | One (he mistypes the name, or enters it before the record exists) | In the lab the name is one only the lab's name server knows, so the Mac cannot resolve it: the same as a name that does not exist | Passed | |

## Durable Coverage To Add

None planned. Revisit if a journey finds a gap the repository could have caught.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron.
- Testing guideline used: `TESTING.md` (isolated desktop instance).
- Web-equivalent behavior: the Settings pages, the extension page.
- Shell-specific or lifecycle behavior: the node's relay proxy for VPN addresses, the embedded server running the
  program, save-file.
- Chosen validation approach: an isolated instance of my own fresh build as the joining computer; the same build in a
  macOS VM as a server.
- How the run avoids disturbing an already-running desktop application: own data directory, ports and profile. On the
  host the isolated instance only **joins**; Start is never pressed there (it would listen on the real network and ask
  the real lookup services).

## Live Environment And Fixture Plan

- Startup order: VM → Docker and registry → server image (API-10) → lab image (the same plus the three developer
  overrides and the lab CA) → lab services (catalog, packages, program, name server, lookup and update stand-ins) →
  `vpn` → members → phone.
- Environment choices that materially affect the run: the lab image differs from the release image only by the
  overrides and the CA; the Mac reaches the server at the VM's address (`vpn --address`), lab containers at the looked-up
  documentation address.
- Health / readiness checks: the launcher's own answer; node health; program status through the page.
- Seed data: none beyond what the journeys make.
- Evidence to capture: command output, container and port listings, node and program logs, page screenshots, packet
  captures for silence, timings.
- Owned processes and temporary state to clean up: the VM, registry, emulator, AVD, macOS VM clone, isolated app, lab
  keys.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| AC-007: the user's phone on mobile data with Tailscale off | his phone and mobile network | the phone path fails outside a lab | Yes | user, in the beta |
| Real router, real domain provider, real iPhone (D-11), a real Android phone | the user's equipment and accounts; not to be touched | port forwarding, carrier NAT, iOS address visibility | Yes | user, in the beta (`DEC-011`) |
| Joining from a real Windows PC | accepted unproven until the beta by the Solution Designer (message of this round, with `DEC-012`); no PC was used | a Windows member differs from the lab | No | accepted |
| The WSL card's "Restart WSL" reload while a VPN is on | needs Windows with WSL; nothing here can restart WSL | the panel not showing the VPN again after that restart | No | component specs only |
| AC-013 | needs the published releases | a release differs from local builds | No | Delivery |
| Docker Desktop, Windows PowerShell 5.1 | not available here safely | the launcher differs there | No | Windows CI ran PowerShell 7 (IMP-23) |
| The release build's signing on macOS; Gatekeeper | no signing identity here; Gatekeeper is off in the VM image; no signing file changed | the signed app behaves differently from the unsigned build | No | Delivery's pipeline |
| Windows firewall prompt; a macOS firewall prompt again after a program update | no Windows PC; no second program version to update to | a later update could ask again and cut devices off until someone answers at the server (not tried) | No | with the design answer on API-24 |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| A Windows computer as the server cannot be reached | Requirement Gap — **answered**: `DEC-012`, `REQ-017`, built (`IR-006`) and validated | `solution-revision-record.md` `SR-012` | none further |
| A Mac with its application firewall on asks to allow `autobyteus-vpn` when the first device connects; unanswered, the join fails and nothing says why. The design's Risks row expects the page's "doesn't connect?" help to name it, and the approved screens give that help three checks, none about it | Design Impact (approved risk handling not built; the sentence is not designed). Also to decide: whether signing the released program would avoid the prompt | API-24, `evidence/API-24-macos-firewall.txt` and its three screenshots | Solution Designer, after failure-origin review |
| A connected computer that cannot resolve a newly saved server name takes it anyway, is cut off, and stays cut off after the owner corrects the address; it needs a new code (the server lists it "away" at first and "old", which offers New code, when read again at 21:53). No requirement says what should happen (`REQ-015` covers computers that learn a change) | Requirement Gap | API-32, `evidence/API-32-unresolvable-name.txt` | Solution Designer |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- After execution: round result `Fail` (API-24, API-29, API-31); routed to failure-origin review
- Recommended Owner If Reroute Required: `N/A`
- Notes: `AC-001` now means macOS and Linux (`SR-012`).
