# API/E2E Coverage Investigation — autobyteus-945, AutoByteus VPN

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (`SR-014`/`SR-015`)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md`, with `data-contract.md`
- Supplemental Task Artifacts: approved screens `autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (`IR-007`)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (round 7)
- Code Review Revision Record: `code-review-revision-record.md` (`CRR-007` pass; round 1: `CRR-004`, `CRR-005`)
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002` (round 1: `API-REV-001`, commit `219e37a8fb`)
- Current Investigation Round: 2
- Trigger: code review pass `CRR-007` on `IR-007`: the fixes for round 1's `API-24`, `API-29`, `API-31`, `API-32`
- Prior Investigation Reviewed: this file as committed in `219e37a8fb`, with the report and revision record there
- Latest Authoritative Investigation: this file

Code under test (round 2): workspace `9040f2c0ea` (later commits change ticket documents only), program `316b242`,
extensions `209cd1f` (not pushed). Round 1 ran `286e4de772`/`1db6cbf876`, program `0c66797`/`69d9606`, extensions
`b878fef`/`9e0ff5c`. No merge of the base since, so no merge rerun plan: the diff since round 1 decides reuse.
Runs and builds happen in my own clones under `/private/tmp/945-r2.*`, never in the ticket worktrees.

Changed since round 1 (18 files outside the ticket folder, plus the other two repositories):
- server: `extension-manager.ts`, new `extension-starts.ts` (an extension that is on is `starting` until the node has
  tried to start it), their tests and `tests/unit/private-network/headless-vpn-start.test.ts`;
- web: `PhonesPanel.vue`, `VpnPhoneSetup.vue` (a press is read once and taken out of the address), their specs;
- launcher (bash, PowerShell, revision, test): `--hostname` for a node with `VPN_PORT`;
- docs: `private_vpn.md`, `remote_access.md`, `extensions.md`, the server's Docker `README.md`;
- program `69d9606..316b242`: `member.go` (keeps the last public address that answered), `view.go` (`onMac`),
  `state.go`, the test bind, new `wrongname_test.go`;
- extensions `9e0ff5c..209cd1f`: `page.js`, `texts.js`, tests (the two Mac sentences).

## Current Requirement And Design Basis

A third network provider, AutoByteus VPN: a WireGuard program the node runs, as server or as member, with no
administrator password and no network setting changed (REQ-001, 002). A server is started from the Extensions page or,
on a computer without a window, with the launcher's `vpn` command (REQ-011). Computers join with a code that works once
for 30 minutes; a phone scans one WireGuard code and then taps once in AutoByteus (REQ-005, 013). The server comes back
after restarts and address, name or port changes (REQ-007, 008, 014, 015). Windows joins only (REQ-017, `DEC-012`).

New in `SR-014`/`SR-015`: a server set up with `vpn` carries the computer's name (REQ-013, `AC-017`, `DEC-015`, D-16);
a joined computer keeps the address that worked until the new one has answered (REQ-015, `AC-016`, `DEC-014`, D-15:
member file `server.lastAnswered`); a Mac's owner is told before macOS asks about incoming connections (REQ-018,
`AC-015`, `DEC-013`, D-14: two sentences shown when `onMac`). The design's Risks row also asks API/E2E to try once, on
a Mac, whether macOS asks again after an update of the unsigned program; if it does and devices stay away until
"Allow", that goes back to the Solution Designer.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-011 (round 2 runs again what the fixes reach).
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): `vpn` on a server
  that already runs a node (API-14); UDP port already in use on the server (API-13); a join while the provider's
  firewall still drops the port (API-16); a Mac with its application firewall on (API-24).
- Scenarios that fit no listed use case: None.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): none recorded.

## Changed Behavior Summary

Round 2 (what the fixes change; the rest of the feature is as round 1 validated it):

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 `vpn` on a node it has to start | Changed | `extension-starts.ts`: an on extension is `starting` until tried | API-29 on a real Docker |
| UC-005 "Add a phone" / "New code" | Changed | `PhonesPanel.vue` reads the press once | API-31 in the running app with a phone's tunnel |
| UC-011 a wrong server name | Changed (REQ-015, `AC-016`) | program `member.go` `lastAnswered` | API-32 behind a router that drops unknown packets |
| UC-002 on a Mac with a firewall | Changed (REQ-018, `AC-015`) | program `onMac`, page sentences | API-24; the update question API-34 |
| UC-001, UC-005 the server's name after `vpn` | Changed (`AC-017`) | launcher `--hostname` | API-33 on a real Docker |

Round 1's table of the whole feature is in this file at `219e37a8fb`.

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

Round 2's pick, written from the changed requirement and design lines and the diff since round 1, **before** opening
`implementation-handoff.md` (round 1's pick: this file in `219e37a8fb`).

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `extensions` | `extension-manager.ts` and the new `extension-starts.ts`; the extension package's page | 3 (what `starting` means changed) |
| `remote-collaboration` | the headless `vpn` start waits while the extension is `starting`; its unit test changed | 3 |
| `remote-access` | `PhonesPanel.vue`, `VpnPhoneSetup.vue` | — |
| `build-release` | launcher bash and PowerShell, launcher revision and test; the server's Docker `README.md` is a fresh-start build input, and server and web sources the builds compile changed | — |
| `others` | every ticket | — |
| Outside this catalog | the program's Go tests; the extension package's tests | — |

Not changed since round 1, so round 1's results for them stand: `node-access` (no route or guard change), `phone`,
`settings`, `web-shell`, `android-app`, `ios-app`, `computers`, `server-lifecycle`, `migrations`, `projects`,
`app-runtime` (the server composition is as in round 1; kind 9 does not apply: `startEnabled()` is called where it was).

Union, after reading the handoff's Test Impact Plan (its rows for this round):

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `extensions`, `remote-collaboration`, `remote-access`, `build-release`, `others` | Both | Reuse IMP-33 to IMP-38 and the code review's round 7 checks; real-system cases below |
| `node-access`, `android-app`, `ios-app`, `computers`, `server-lifecycle`, `migrations`, `projects`, `app-runtime`, `web-shell` | Handoff's whole-ticket list; not in my round 2 pick | Nothing under them changed since round 1, where they were picked and passed. No difference to resolve |

## Existing Durable Coverage Inventory

Round 1's inventory holds for everything unchanged (file at `219e37a8fb`). What this round added or changed:

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| server `unit/extensions/extension-manager.test.ts` (2 cases), `unit/private-network/headless-vpn-start.test.ts` (2 cases) | starting until tried, started once; `vpn-start` on a node just started | UC-001, AC-012 | Still Valid | IMP-33 (fail before, pass after) | reuse |
| web `VpnPhoneSetup.spec.ts` (5 cases), `PhonesPanel.spec.ts` | one press, one code | UC-005 | Still Valid | IMP-34 | reuse |
| launcher `test_public_docker_launcher_vpn.py` | `--hostname` against a fake Docker | D-16, AC-017 | Still Valid; a real Docker not exercised | IMP-37 | reuse; API-33 on a real Docker |
| program `member_test.go`, `wrongname_test.go`, `address_test.go` | order of addresses; a wrong name behind a test router; `onMac` | AC-016, D-14 | Still Valid | IMP-35 (fail on the old `member.go`, and on a mutation) | reuse; API-32 on real network layers |
| extensions `private-network-autobyteus.test.mjs` (1 case) | the Mac sentences on a stand-in frame | AC-015, D-14 | Still Valid | IMP-36 | reuse; API-24 on the real page |

## Planned Cases

Round 2, in the order to run. Case IDs of round 1 are reused. "Round 1 stands" cases are listed after the table.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-03 | AC-009, 012 | No user sequence | server | Reused | IMP-33, IMP-38 (`2673c21adc`); code review round 7: `unit/extensions`, `unit/private-network`, 176 pass | server unchanged since |
| API-04 | UC-005; AC-009 | No user sequence | web | Reused | IMP-34, IMP-38; code review round 7: `components/settings`, 549 pass | web unchanged since `3d4595432b` |
| API-05 | AC-016, 017; program, launcher | No user sequence | program, launcher (fake Docker) | Reused | IMP-35, IMP-37; review's race check on `316b242`; program CI `51676854106` (macOS, Ubuntu, Windows: success, read by me); PowerShell run `51679919953` | the commits under test |
| API-06 | AC-015 | No user sequence | extension package | Reused | IMP-36 (`209cd1f`) | the commit under test |
| API-08 | repository rules | No user sequence | repository | Reused | IMP-38: module cycles, test catalog; code review round 7: module cycles | ran on `9040f2c0ea` |
| API-10 | build inputs; changed server sources | No user sequence | server image | Temporary Probe | fresh export of `9040f2c0ea`, `Dockerfile.monorepo`, in my VM | a real build of this commit; the lab's nodes |
| API-11 | build inputs; changed web sources | No user sequence | desktop build | Temporary Probe | fresh clone, frozen install, release job commands (macOS arm64) | a real build of this commit; the app of API-24 and API-31 |
| API-12 | UC-001; AC-001 (Linux), 008, 012 | UC-001, as written | launcher, real Docker | Journey | `vpn` on a clean server | the launcher's `run` changed |
| API-33 | UC-001, UC-005; AC-017; REQ-013 | UC-001, as written | real `docker run --hostname`, members, phone app | Journey | after `vpn`: the name on the server's page, a joined computer's page and Nodes, the phone's one-tap offer; again after the container was made anew | `--hostname` never ran on a real Docker |
| API-29 | UC-001, UC-011; AC-011, AC-012; REQ-011 | Passed | launcher `vpn` on a node it has to start | Journey | port changed on the page, `vpn`; then node stopped, `vpn`, repeated 10 times; the same answers timed | failed in round 1 (`CR-945-07`) |
| API-14 | UC-001; persisted data | Passed | launcher upgrade | Journey | node made by the base launcher, then `vpn` with this launcher: data kept, name set | the container is now made with another argument |
| API-32 | UC-011; AC-016; REQ-015 | Passed | member behind a router that drops unknown packets; page; restart | Journey | wrong name saved; then right one; again with a member restart; again with a new port in the same Save (then `vpn` publishes it) | failed requirement question of round 1, now `AC-016` |
| API-35 | AC-016 (the lab can see the fault) | No user sequence | the same lab | Temporary Probe | the same wrong name with round 1's program `69d9606` in the member: it must stay cut off; a packet from an unused address must not reach the member | a lab that cannot fail proves nothing |
| API-22 | UC-003; AC-006; REQ-008 | UC-003, as written | name server, update address, member | Journey | after API-32, with the right name saved: move the server's public address; time until the member is back | the member's order of addresses changed |
| API-20 | UC-008; AC-005; REQ-009 | UC-008, as written | restart | Journey | 5 restarts of the server container with the member idle, timed | the member's order of addresses changed |
| API-31 | UC-005, UC-011; AC-011; REQ-013 | Passed | Phone Setup on the VPN's server, real WireGuard app | Journey | New code and Add a phone, then another section tab and back, a way tab and back, reload, back/forward; count codes; the phone's tunnel | failed in round 1 (`CR-945-08`) |
| API-30 | UC-005; AC-014 | Passed | Phone Setup while the VPN is not ready, then ready | Journey | in API-31's set-up: the program unable to run, "Add a phone", restore | the panel's mount changed |
| API-24 | UC-002, UC-004, UC-008; AC-001 (macOS), AC-015; REQ-018 | Passed | desktop app on macOS with the firewall on | Journey | Install, Start; the port note's sentence; a first join: "Don't Allow"; the help's sentence and its path in System Settings; allow; join; sentence gone; quit and reopen; zh-CN | failed in round 1 (`CR-945-09`); the sentences were never seen beside a real question |
| API-34 | UC-002; REQ-018; design "Risks" (try once before release) | Passed | extension update on that Mac | Journey | after API-24: publish 1.0.1 with another build of the program, press Update, let the devices reconnect; does macOS ask, and do they stay away until "Allow"? | not tried anywhere |
| API-36 | UC-002; REQ-018; design "Risks" (the unsigned program after an update); platform darwin-x64 | Passed | extension update with a program that carries no signature at all, on that Mac | Temporary Probe | after API-34: build darwin/amd64 0.1.2 and 0.1.3 from the same source, serve them in the lab catalog under the arm64 file name, take the first one (allow it), update to the second, make the second computer call in; does macOS ask again? | the release leaves the Intel Mac program unsigned (only darwin/arm64 is signed by Go's linker); API-34 updated a signed one. Added during round 2 after API-34 |
| API-21 | UC-011; AC-011; REQ-014, 015 | UC-011, as written | port changed on the server with one computer connected and one off | Journey | lab server; lab member connected; my isolated app joined and then quit; change the port, `vpn`; the member comes back by itself; the app is started again, shows the old address, takes a new code and keeps its name | a joined computer's choice of address changed (D-15, `member.go`); added during round 2, after the other cases |
| API-37 | AC-017; REQ-013 (D-16); PowerShell launcher | No user sequence | PowerShell launcher on the fake Docker | Existing suite | the launcher's VPN tests with PowerShell 7 on the path: its cases were skipped everywhere so far | the Windows CI run checks `vpn` but not the `--hostname` value (code review CRR-007); added during round 2 |
| API-38 | AC-005, AC-011 (both verified as "Automated") | No user sequence | program tests | Existing suite | `TestDevicesComeBackAfterTheServerCrashes` (20 rounds) and `TestANewPort` on `316b242` | AC-005 asks for 20 restarts in a row and API-20 did 5 this round; added when the report was checked |

Round 1 stands (no code it exercises changed): API-01, API-02, API-07; API-13 (the held-port refusal; `vpn.sh`
gained only the name), API-15, API-16, API-17, API-19 (`join.go`, relay, phone apps and the server side of the
program unchanged), API-23 (codes; this round's logs are scanned again), API-25 (on/off and update are covered by
IMP-33's manager tests; API-34 updates in a running app), API-26, API-27, API-28 (Windows mode: only the press
handling of the shared panel changed, covered by its specs, IMP-34).

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-24 | The owner has his Mac's firewall on, installs, presses Start, reads the port note, joins a computer with the code; macOS asks; he clicks "Don't Allow" out of caution; the computer does not get in; he reads the help, goes to the place it names, allows it, joins again; later quits and reopens | An owner who keeps the firewall on and is wary of a program he does not know | One (he declines once) | The server's address is set to the VM's own LAN address in place of a forwarded router port; the public-address lookup is answered by a stand-in. The second computer is on the same virtual network | Passed | |
| API-34 | Weeks later AutoByteus offers an update of the extension; the owner presses Update; his computers reconnect by themselves | The same owner | None: the program is not signed, so every version is another file to macOS | The "next version" is this program built again with another version number, listed in the lab's catalog | Passed | |
| API-36 | As API-34, on an Intel Mac: allowed at the first join, weeks later an update of the extension, computers reconnect | The same owner, with an Intel Mac and its firewall on | None: every Intel build is unsigned | Intel hardware is replaced by the same x86_64 build running under Rosetta in my Apple Silicon VM; the catalog hands it out under the arm64 file name. The firewall entry of the earlier program is removed first, so that the first Intel build is a first install | Passed | |
| API-29 | The owner changes the port on the page, or stops the node, and later runs `vpn` again | The server's owner (`stop` is a launcher command; the design says `vpn` publishes a changed port) | None | The node is stopped with `docker stop` in the repeats | Passed | |
| API-14 | An owner who has run a Docker node for months updates the launcher and types `vpn` | The owner, to reach that node from away | None | The base launcher makes the node first | Passed | |
| API-32 | The owner of a server changes its address to a name with a typo while a computer is connected from another home; sees it drop or stay; restarts that computer's app; corrects the name. Another time he changes the port in the same Save and runs `vpn` (or updates his router) | The owner, moving from a bare IP to a name | One (a typo, or the name entered before its record exists) | The "other home" is a container network whose router passes only answers from where the computer sent; the wrong name is one the lab's name server does not know | Passed | |
| API-31 | The owner changes the port, presses "New code" for his phone, scans, sees it is back, looks at Manage Nodes and comes back, switches the way tabs, reloads the page. Or presses "Add a phone" and does the same | The owner, who has just repaired or added his phone and moves around the same screen | None | The camera scan is replaced by decoding the on-screen QR and importing the file. "New code" shows only while an address is out of date | Passed | |
| API-30 | The owner presses "Add a phone" right after the node (re)starts, while the VPN's program cannot run yet, and waits | The owner adding a phone | One (he presses during the few seconds) | The program is renamed until the page has been opened: it holds "cannot start yet" open | Passed | |

## Durable Coverage To Add

None planned. Revisit if a journey finds a gap the repository could have caught.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron. Testing guideline used: `TESTING.md` (isolated desktop instance).
- Chosen approach: my own fresh build of `9040f2c0ea` in a macOS VM as the server with the firewall on (API-24,
  API-34); an isolated instance of it on this Mac as the joining computer, which only connects outwards and on which
  Start is never pressed. Phone Setup's journey (API-31) on the lab's Docker server through its own web page, or on the
  isolated app, whichever serves the page of that node.
- How the run avoids disturbing an already-running desktop application: own data directory, ports and profile.

## Live Environment And Fixture Plan

- Startup order: my Linux VM with its own Docker → server image (API-10) → lab image (the same plus the three developer
  overrides and the lab CA) → lab services (catalog, packages, program, name server, address lookup and update
  stand-ins) → `vpn` → member behind its own router → phone.
- What differs from a user: the lab image's overrides and CA; "public" addresses from `203.0.113.0/24` on the VM; the
  member's "other home" is a container network with source-filtering NAT; the macOS server uses its LAN address in place
  of a forwarded port, and its lookup is stood in for this time (round 1's deviation).
- Lab certificate authority, keys, codes, access codes: made for the run, deleted with it.
- Owned processes and temporary state to clean up: the Linux VM, the emulator and AVD, the macOS VM, the isolated app,
  keys and `/private/tmp/945-r2.*`.
- One heavy job at a time; `uptime` read before each.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| AC-007: the user's phone on mobile data with Tailscale off | his phone and mobile network | the phone path fails outside a lab | Yes | user, in the beta |
| Real router, real domain provider, real iPhone (D-11), a real Android phone | the user's equipment and accounts; not to be touched | port forwarding, carrier NAT, iOS address visibility | Yes | user, in the beta (`DEC-011`) |
| A real Windows PC and WSL, the card's "Restart WSL" | accepted unproven until the beta (`SR-012`); no PC is used | a Windows member differs from the lab | No | accepted |
| AC-013 | needs the published releases | a release differs from local builds | No | Delivery |
| Docker Desktop; Windows PowerShell 5.1; `--hostname` from PowerShell on a real Docker | not available here safely (CI's Windows runner has a fake Docker) | the launcher differs there | No | Windows CI (`51679919953`) |
| The release build's signing on macOS; Gatekeeper | no signing identity here; Gatekeeper is off in the VM image | the signed app behaves differently | No | Delivery's pipeline |
| A joined Mac that the server calls first after a restart | named "not tried" in the design's Risks row | such a Mac might be asked without having been told | No | design's stated risk |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| Round 1's three open points (Windows as server; the Mac's firewall question; a wrong server name) | **Answered**: `DEC-012`/`REQ-017`; `DEC-013`/`REQ-018`; `DEC-014`/`REQ-015` and `AC-016` | `solution-revision-record.md` `SR-012`, `SR-014` | none further |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: round 1's decision (`Fail`: API-24, API-29, API-31) is in the revision record, `API-REV-001`.
