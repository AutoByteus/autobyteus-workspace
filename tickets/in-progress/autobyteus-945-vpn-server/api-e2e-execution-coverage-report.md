# API/E2E Execution Coverage Report — autobyteus-945, AutoByteus VPN

**Result: Fail.** The VPN works end to end on a real Docker server, a macOS node, a phone emulator with the official
WireGuard app and kernel WireGuard. Three cases fail:

- **API-29** `vpn` on a node it has to start exits 1 with "turned off" (8 of 9 starts).
- **API-31** after "New code", coming back to Phone Setup makes another code by itself and cuts the repaired phone off.
- **API-24** a Mac with its firewall on asks to allow the VPN program when the first computer joins; the join fails
  until someone answers at the server, and nothing in AutoByteus says why.

One requirement question also goes upstream (API-32): a wrong server name cuts connected computers off for good.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; code review pass `CRR-004`, then `DEC-012` on Windows, then `CRR-005` added during the round
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-24: the second computer is an isolated app on this Mac, not a lab node. The macOS and Linux VMs cannot reach
    each other.
  - API-24: screen and clicks went through the guest's own Screen Sharing. tart's `--vnc-experimental`, tried first,
    listened on all of this Mac's interfaces (port 56282) for about one minute behind tart's random password; I
    stopped the VM at once and did not use it again.
  - API-24: Start in the macOS VM ran the program's normal public-address lookup, so the lookup service saw this
    network's address. It is in no committed file, and it was replaced by the VM's LAN address before any code was made.
  - API-01 became `Reused`. API-13 was redone on a node made by the base launcher (`--name` acts on existing nodes only).
  - The isolated desktop apps' nodes listen on all interfaces, as the shipped app does (a credential is needed). They
    ran only while a case needed them. This is wider than the reviewer's "127.0.0.1 or containers".
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-945-vpn-server/tickets/in-progress/autobyteus-945-vpn-server/evidence`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Not Applicable` (the round failed; no durable test changed)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-0 | `9615d3c144` | macOS arm64 host | my own clones, Node 22 | repository checks, `env -i` |
| ENV-1 | code `286e4de772` (program `0c66797`, extensions `b878fef`); one added node and API-14 on `1db6cbf876` | own Ubuntu 24.04 arm64 VM, Docker 29.1.3 | node images built with `Dockerfile.monorepo`; real launcher | lab catalog, program and CA overrides; address lookup, name server and update provider are stand-ins |
| ENV-2 | desktop build of `cc20fff3ef`, later the build of `9615d3c144` updated in place | macOS host | my isolated app (the joining computer) | installed package `b878fef`, program `0c66797` until API-24 reinstalled `9e0ff5c` / `69d9606` |
| ENV-3 | desktop build of `9615d3c144`; package `9e0ff5c`; program `69d9606` | macOS host | a second isolated app, told it runs in the Windows app | `AUTOBYTEUS_WSL_NETWORKING` `nat`, then `mirrored` |
| ENV-4 | AutoByteus debug app of `cc20fff3ef` | my headless Android emulator | official WireGuard 1.0.20260315 | camera scan replaced by decoding the on-screen QR and importing the file |
| ENV-5 | desktop build of `9615d3c144`; package `9e0ff5c`; program `69d9606` | own macOS 26.6.2 arm64 VM, fresh node | unsigned build | application firewall on with its defaults; lab catalog on loopback; Gatekeeper off in the VM image |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-009 (`settings` group) | server settings | Reused: IMP-19 | | Pass | | | IMP-19 ran the group at `a875668f5f`; no settings code changed since |
| API-02 | AC-009 (`phone` group) | web phone shell | `NUXT_TEST=true pnpm exec vitest run` on the group's web folders | ENV-0 | Pass | `API-02-phone-group.txt` | `Tests  600 passed (600)` | |
| API-03 | AC-003, 009, 010, 012 | server | Reused: IMP-19, IMP-24, IMP-29 | | Pass | | | server code at `07d7736d79` is the code under test |
| API-04 | AC-009, 010; UC-005 | web | Reused: IMP-20, IMP-25, IMP-27, IMP-28, IMP-29; code review's phone specs (33 pass) | | Pass | | | web changes of the Windows addition are covered by IMP-28 and the review |
| API-05 | AC-009, 012 | launcher (fake Docker), program | Reused: IMP-22, IMP-23, IMP-28, IMP-29, IMP-32 | | Pass | | | launcher unchanged; program `69d9606` ran tests and CI |
| API-06 | AC-009; UC-002–009 | extension package | Reused: IMP-26, IMP-29 | | Pass | | | package `9e0ff5c` |
| API-07 | AC-010 | phone apps | Reused: IMP-09–12 | | Pass | | | only a shown name and README lines changed since |
| API-08 | repository rules | repository | `check:module-cycles --base 480382a1bb`; `check:test-catalog` | ENV-0 | Pass | `API-08-repository-checks.txt` | `new reciprocal folder pairs: 0`; `3741 test files in 66 groups` | the two review entries are one edge the code review dispositioned |
| API-10 | build inputs | server image | fresh export; `docker build -f autobyteus-server-ts/docker/Dockerfile.monorepo` | ENV-1 | Pass | `API-10-server-image.txt` | `errors in the build log: 0` | |
| API-11 | build inputs | desktop build | fresh clone; frozen install; release job's macOS arm64 commands | ENV-0 | Pass | `API-11-desktop-build.txt` | `BUILD_DONE`; `PASS terminal runtime` | signing policy step not run: needs the runner's identity; no signing file changed |
| API-12 | UC-001; AC-001 (Linux), 008, 012 | launcher, real Docker | `autobyteus-docker.sh vpn` on a clean server | ENV-1 | Pass | `API-12-launcher-vpn-clean-server.txt` | `Allow UDP port 51820`; `51820/udp -> 0.0.0.0:51820`; no `/dev/net/tun` | |
| API-13 | UC-001; REQ-014 | launcher | `vpn` with UDP 51820 held by another program, then `--port 51821` | ENV-1 | Pass | `API-13-14-launcher-port-and-upgrade.txt` | `UDP port 51820 is already used on this computer`; node unchanged | |
| API-14 | UC-001; persisted data | launcher upgrade | node made by the launcher of `480382a1bb`, then `vpn` | ENV-1 | Pass | `API-13-14-launcher-port-and-upgrade.txt` | `marker: kept-since-before-vpn`; same volumes and port 8004 | |
| API-15 | UC-004; AC-002, 012 | desktop app, relay, two nodes | join, add the server by access code over the VPN, open its window, pair | ENV-1, 2 | Pass | `API-15-*` | the form filled `10.94.0.1:8000`; paired server and node B | |
| API-16 | UC-004; REQ-005 | join with the port closed | drop UDP 51820; join; open it; join with the same code | ENV-1 | Pass | `API-16-join-port-closed.txt` | `"refused":"NO_ANSWER"`, then `"state":"member"` | driven through the page's action calls |
| API-17 | UC-005; AC-010; REQ-009, 010, 013 | real WireGuard app, phone app | add phone, import, switch on, one tap; refused devices; 5 server restarts | ENV-1, 4 | Pass | `API-17-phone-journey.txt`, `API-17-*.png` | `404` for three devices; `phone back 1 s after health` | a phone added over 30 minutes ago: repository tests only |
| API-18 | UC-005 "New code" | page, phone | New code after a port change; old key tried on the same path | ENV-1, 2, 4 | Pass | `API-18-phone-new-code.txt`, `API-18-*.png` | old key `handshake=no`, control `handshake=yes`; no pairing asked | the fault it led to is API-31 |
| API-19 | UC-006, 007; AC-004 | WireGuard file, kernel WireGuard | random packets; `wg-quick up`; reach nodes; Remove; try again | ENV-1 | Pass | `API-19-wireguard-file.txt` | `datagrams sent: 50; replies received: 0`; `after remove, node-0: 000` | |
| API-20 | UC-008; AC-005 | restart and sleep | 20 `docker restart` with idle devices; member paused 5 minutes | ENV-1 | Pass | `API-20-restarts-and-sleep.txt` | 20 rows, at most 2.2 s after health; `back after 3 s` | idle file computer: 4 s after container start |
| API-21 | UC-011; AC-011; REQ-014, 015 | page port change | one computer connected, one off; 51820 → 51830 | ENV-1, 2 | Pass | `API-21-port-change.txt`, `API-21-port-changed.png` | connected Mac moved by itself; `Old address`; back under its row after New code | the `vpn` run in it failed: API-29 |
| API-22 | UC-003, 008; AC-006 | name server, update provider | save a name; move the public address; time the member | ENV-1, 2 | Pass | `API-22-domain-name-move.txt`, `API-22-name-saved.png` | updated `38 s after the move`; back `8 s after losing the old address` | |
| API-23 | UC-004; AC-003 | codes and logs | used, made-up and expired codes; search all logs | ENV-1, 2 | Pass | `API-23-codes-and-logs.txt` | `CODE_USED`, `CODE_WRONG`, `CODE_EXPIRED`; `exact=0 pattern=0` | |
| **API-24** | UC-002, 004, 008; AC-001 (macOS); design Risks row | macOS desktop app as server, firewall on | Install; Start; join from another computer; Allow; join again; quit and reopen | ENV-5, 2 | **Fail** | `API-24-macos-firewall.txt`, `API-24-macos-firewall-prompt.png`, `API-24-macos-join-refused.png`, `API-24-macos-allowed-connected.png` | the dialog `accept incoming network connections?`; `did not answer. Check that it is on and that UDP port 51820 is open there`; help with three checks, none about the firewall | AC-001 holds: no password, no interface, route, DNS or service change. Back 20 s after reopening, no second prompt |
| API-25 | UC-009; AC-009 | switch dialog | this VPN → Tailscale (stand-in) → back | ENV-1, 2 | Pass | `API-25-provider-switch.txt`, `API-25-*.png` | `did not connect within 60 s` and back to VPN; `Visible on my VPN: On` | |
| API-26 | UC-007; REQ-006 | page Remove, phone | remove the paired phone | ENV-1, 2, 4 | Pass | `API-26-remove-phone.txt`, `API-26-*.png` | health `no answer` 3 s later; `Revoked` in History | phone app header: FU-012 |
| API-27 | UC-002, 004; AC-014 | Windows-app mode | both modes: page, start asked anyway, join behind NAT | ENV-1, 3 | Pass | `API-27-windows-app-joins-only.txt`, `API-27-*.png` | `"refused":"CANNOT_START"`; `canStart":false` | |
| API-28 | UC-005; AC-014 | Phone Setup on a joined computer | usual code used by the phone on the VPN | ENV-1, 3, 4 | Pass | `API-28-windows-app-phone-setup.txt`, `API-28-*.png` | `health -> 200` to `10.94.0.6`; `Connected` | first time a phone used this code |
| **API-29** | UC-001, 011; AC-011, 012; REQ-011 | launcher on a node it has to start | `vpn` after the port change; `docker stop` then `vpn`, 8 times | ENV-1 | **Fail** | `API-21-vpn-command-start-race.txt` | `error: AutoByteus VPN is turned off on this node.` then `start: starting` 0.1 s later | exit 0 when the node already runs |
| API-30 | UC-005; AC-014 | Phone Setup while not ready | program made unable to run, page opened, program restored | ENV-1, 2 | Pass | `API-30-phone-setup-recovers.txt`, `API-30-*.png` | `The network program is missing`; usable `3 s` after restore | |
| **API-31** | UC-005, 011; AC-011; REQ-013 | Phone Setup after "New code" | renew, scan, see "is back"; other tab; come back | ENV-1, 2, 4 | **Fail** | `API-31-renew-code-repeats.txt`, `API-31-*.png` | `POST /rest/private-network/phones {"device":"dev_…"}` with nothing pressed; health then unanswered | 2 of 2; way tabs do it too |
| API-32 | UC-011, wrong name | server name a member cannot resolve | save it; correct it; watch the member | ENV-1, 2 | No verdict (no criterion) | `API-32-unresolvable-name.txt` | `does not answer` 90 s and, after an app restart, 24 minutes after the correction | requirement question; see the investigation |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-12, API-24 | Proven (Linux, macOS) | |
| AC-002 | Yes | API-15 | Proven | |
| AC-003 | Yes | API-23, API-24, API-03 | Proven | |
| AC-004 | Yes | API-19, API-26 | Proven | |
| AC-005 | Yes | API-20, API-17 | Proven | |
| AC-006 | Yes | API-22 | Proven (test name server) | |
| AC-007 | Yes | — | Only The User Can Check | API-17 ran the real WireGuard app on an emulator inside the lab. His phone, mobile network and router may not be touched |
| AC-008 | Yes | API-12, API-16, API-19 | Proven | |
| AC-009 | Yes | API-01–08, API-25 | Proven | |
| AC-010 | Yes | API-17 | Proven (emulator); the user's phone: Only The User Can Check | real app on an emulator; his phone and a real iPhone are his |
| AC-011 | Yes | API-21 | Proven (computers) | API-29 and API-31 fail on the steps around it |
| AC-012 | Yes | API-12, 15, 16; fails in API-29 | **Not Proven** | proven on a clean server; on a node the command has to start it gives neither code |
| AC-013 | Yes | — | Not Proven | needs the published releases: Delivery |
| AC-014 | Yes | API-27, API-28, API-30 | Proven (node told it runs in the Windows app); a real Windows PC: Accepted Unverified Risk (`DEC-012`, `SR-012`) | no PC was used; accepted by the Solution Designer until the beta |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 50% | 75% | API-12–28 | AC-012 fails on a node to start; AC-013 waits for releases | fix API-29 |
| Changed-boundary execution directness | 50% | 95% | real program, Docker, launcher, apps, WireGuard | Windows path simulated | a real Windows PC |
| Cross-boundary integration realism and mock gap | 50% | 90% | API-12–24 | no real router, domain provider, phone or cloud | the beta |
| Environment, configuration, identity, and fixture fidelity | 50% | 90% | ENV-1–5 | unsigned build, lab catalog, no Docker Desktop | release build |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 75% | API-13, 16, 19, 20, 22–24, 29–32 | three faults found in restart, return and first-connect paths | fixes and rerun |
| User-surface, browser, and desktop-shell confidence | 50% | 75% | API-15, 18, 21, 24–28, 30, 31 | API-31, API-24 | fixes and rerun |
| Durable regression coverage quality and relevance | 90% | 75% | API-01–08 | no test catches the start race (API-29) or the remount making a code (API-31) | tests with the fixes |

- Overall post-repository confidence: 59%
- Overall final confidence: 82%
- Calculation method: simple average
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No` (AC-012, AC-013)
- Any final applicable category below `90%`: `Yes` — requirement proof, failure and lifecycle, user surface, durable coverage
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: the three failures; no real phone, router, domain or Windows PC; signed macOS
  build and a second firewall prompt after a program update not tried

## Broader Validation Decision (Mandatory)

- Decision: `Required` (ran)
- Execution mode: `CLI`, `Live API`, `Project Desktop Validation`, `Lifecycle`, `Worker or Distributed`
- Confidence gap or residual risk it addresses, and the expected gain: the repository tests replace the program,
  Docker, the phone and the second computer; only real ones show whether they connect
- Browser validation needed, and why or why not: the pages were driven inside the running desktop app
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: isolated apps of my own builds; the macOS VM for
  the server role
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web: API-18, 21, 25,
  26, 30, 31; shell and lifecycle: API-15 (relay proxy), API-24 (program started and stopped with the app), API-27
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: signed and notarized build, Gatekeeper, a real Windows
  app

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `network.json` not affected; `paired-devices.json` directly usable; new visibility
  key; optional launcher `VPN_PORT`
- Representative existing data used: a node made by the launcher of `480382a1bb` with an access code, data and volumes
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: API-14; API-03 (paired records)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none seen

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| None | | | |

- Added or updated paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: —

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Public address lookup | lab stand-in (ENV-1) | the user's address may not be used | the real service's answers |
| Domain update provider, name server | DynDNS2 stand-in, VM name server | the user's domain may not be used | a provider's delays and refusals |
| Tailscale | stand-in program | no account | the switch's Tailscale side |
| Phone | Android emulator, official WireGuard app, file import | his phone may not be used | camera scan, mobile network, iPhone |
| Windows app | environment variable on a macOS node | no Windows PC | the program on WSL |
| Router, cloud firewall | NAT and drop rules in the VM; LAN address typed on the macOS server | the user's router may not be used | carrier NAT, port forwarding |
| Extension catalog and program download | lab site, lab signing key | nothing is released yet | AC-013 |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Linux lab VM, its Docker, registry, nodes | Yes | `limactl delete -f` | gone |
| macOS VM `api945-mac` | Yes | `tart stop`, `tart delete` | gone |
| Other agents' VMs (`e834-n`, `mac-c`, `sd-n` and its VNC listener on all interfaces) | No | not touched | — |
| Isolated desktop apps | Yes | `isolated-app stop` | stopped |
| Android emulator and AVD | Yes | stopped; AVD deleted | gone |
| Clones, builds, lab keys, codes, unmasked screenshots, app data, my app logs (45 GB) | Yes | deleted | only `/private/tmp/945-api.lTDZya/scripts` kept for a rerun |
| One screenshot my script wrote into the main checkout | Yes | moved out, deleted | gone |

## Preliminary Classification (On `Fail`)

- What each failing case's test really held, delayed or scripted:
  - API-24: the server's address was typed as the VM's LAN address; the dialog was left unanswered for about 70 s, as
    by an owner who is at the other computer. Nothing else held.
  - API-29: nothing; the node was stopped with `docker stop` in the 8 repeat runs.
  - API-31: first time real buttons, camera scan replaced by file import; repeat: the renew view opened by its
    address, then real buttons.
  - The three match their Reality Checks rows.
- API-29: `Local Fix` — implementation engineer. `headless-vpn-start.ts` asks the extension before
  `extensions.startEnabled()` has run, and `vpn.sh` ends on any `error` answer; DS-6 expects the launcher to repeat
  until running.
- API-31: `Local Fix` — implementation engineer. `VpnPhoneSetup.vue` `onMounted` makes a code whenever the route still
  says `way=vpn&renew=…`.
- API-24: `Design Impact` — Solution Designer. The design's Risks row expects the help to name the prompt; the screens
  have no such sentence, and signing the released program might avoid the prompt.
- API-32: `Requirement Gap` — Solution Designer.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): not proven:
  AC-012, AC-013. User only: AC-007, AC-010 on his phone. Accepted unverified: a real Windows PC (`DEC-012`)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: API-29, API-31 `Local Fix` (implementation engineer); API-24
  `Design Impact` and API-32 `Requirement Gap` (Solution Designer)
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes: follow-ups added: `FU-011`, `FU-012`, `FU-013`
