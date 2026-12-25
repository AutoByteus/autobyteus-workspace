# API/E2E Execution Coverage Report — autobyteus-945, AutoByteus VPN

**Result: Pass.** Round 1's three failures and its requirement question are fixed and proven on the real system:

- **API-24** (`AC-015`): the Mac's page says before the first join that macOS may ask; after **Deny** the help's path
  leads to the blocked entry; after Allow the join works.
- **API-29** (`AC-012`): `vpn` on a node it has to start exits 0 (10 of 10).
- **API-31**: one press makes one code; leaving and reloading make none.
- **API-32** (`AC-016`): a wrong server name no longer cuts a joined computer off.

`AC-017` (the computer's name) is proven. **macOS did not ask again after a program update** (API-34, API-36), so
nothing goes to the Solution Designer for that. `AC-013` can only be shown on the published releases (the design's
release order gives it to Delivery); `AC-007` and the user's own phone are his to check.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 2; code review pass `CRR-007` on `IR-007`
- Prior round reviewed: 1 (`API-REV-001`, `Fail`)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - Added during the round: API-36 (the unsigned Intel build), API-21 again (a joined computer's choice of address
    changed, so round 1's run no longer stood), API-37 (the PowerShell launcher's cases, which had always been skipped).
  - Added when the report was checked: API-38. `AC-005` asks for 20 restarts in a row and is verified as
    "Automated"; my real run this round (API-20) did 5.
  - API-21: the port was changed with the action the page's Save calls, not by clicking; the page's own port change was
    clicked in API-32.
  - API-24: the second computer is an isolated app on this Mac, as in round 1. This time the public-address lookup was
    stood in for, and no real lookup left the VM.
  - API-32: the access code of the lab node was re-encoded to the SSH tunnel's address so my app could add the node.
  - The isolated desktop apps' nodes listen on all interfaces, as the shipped app does (a credential is needed). They
    ran only while a case needed them.
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-945-vpn-server/tickets/in-progress/autobyteus-945-vpn-server/evidence`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: requested by the route; **no durable test code was added, changed or removed
  by API/E2E** in either round

## Tested Builds And Environments

Workspace `9040f2c0ea` (later commits are documents only), program `316b242`, extensions `209cd1f` (package 1.0.0).

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-0 | `9040f2c0ea` | macOS arm64 host | my own clones, Node 22 | `env -i`; no real Docker on the path |
| ENV-1 | all three | own Ubuntu 24.04 arm64 VM, Docker 29.1.3, computer name `studio-server` | node image of `Dockerfile.monorepo`; real launcher | lab catalog, program and CA overrides; address lookup, name server and update provider are stand-ins; the joined node behind its own NAT router |
| ENV-2 | `9040f2c0ea` | macOS host | my isolated desktop app (joining computer; window of the lab server) | extension 1.0.0, program `316b242` |
| ENV-4 | `9040f2c0ea` | my headless Android 15 emulator | AutoByteus debug app; official WireGuard 1.0.20260315 | camera scan replaced by decoding the on-screen QR and importing the file |
| ENV-5 | all three | own macOS 26.6.2 arm64 VM, no `~/.autobyteus` before | unsigned desktop build (API-11) | application firewall on with its defaults; lab catalog on loopback; lookup answers `203.0.113.50` |

## Cases

Cases run or reused in round 2:

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-03 | AC-009, 012 | server | Reused: IMP-33, IMP-38; code review round 7 (176 pass) | | Pass | | | server unchanged since |
| API-04 | UC-005; AC-009 | web | Reused: IMP-34, IMP-38; code review round 7 (549 pass) | | Pass | | | web unchanged since `3d4595432b` |
| API-05 | AC-016, 017 | program, launcher (fake Docker) | Reused: IMP-35, IMP-37; review's race check on `316b242`; program CI `51676854106` (success) | | Pass | | | |
| API-06 | AC-015 | extension package | Reused: IMP-36 (`209cd1f`) | | Pass | | | |
| API-08 | repository rules | repository | Reused: IMP-38; code review round 7 | | Pass | | | |
| API-10 | build inputs | server image | fresh export of the commit; `docker build -f …/Dockerfile.monorepo` | ENV-1 | Pass | `API-10-r2-server-image.txt` | `exit 0`; `extension-starts.js` in the image | |
| API-11 | build inputs | desktop build | fresh clone; frozen install; release job's macOS arm64 commands | ENV-0 | Pass | `API-11-r2-desktop-build.txt` | `BUILD_DONE`; `PASS terminal runtime` | signing steps need the runner's secrets |
| API-12 | UC-001; AC-001 (Linux), 008, 012 | launcher, real Docker | `autobyteus-docker.sh vpn` on a clean server | ENV-1 | Pass | `API-12-r2-vpn-clean-server.txt` | join and access code, `Allow UDP port 51820` | |
| API-14 | UC-001; persisted data | launcher upgrade | node made by the launcher of `480382a1bb`, then `vpn` | ENV-1 | Pass | `API-14-r2-launcher-upgrade.txt` | same volumes and port; `kept-since-before-vpn` | |
| API-20 | UC-008; AC-005 | restart | 5 restarts of the server container, joined node idle | ENV-1 | Pass | `API-20-r2-restarts.txt` | 1.0 to 1.6 s after health | |
| API-21 | UC-011; AC-011 | port change | one computer connected, one quit; change, `vpn`; start it again; new code | ENV-1, 2 | Pass | `API-21-r2-port-change.txt` | `2 s after vpn finished`; `"state":"old"`; same name after the new code | |
| API-22 | UC-003; AC-006 | name server, update provider | save a name; move the server's public address | ENV-1, 2 | Pass | `API-22-r2-server-moves.txt` | update `16 s` after the move, back after `21 s` | |
| API-23 | UC-004; AC-003 | logs | scan both lab nodes' logs, later the Mac server's | ENV-1, 5 | Pass | `API-23-r2-logs.txt`, `API-24-r2-macos-firewall.txt` | `join codes 0; access codes 0`; private key `0 of 1` | round 1 ran used, made-up and expired codes; unchanged |
| **API-24** | UC-002, 004, 008; AC-001 (macOS), AC-015; REQ-018 | macOS app as server, firewall on | Install; Start; join; Deny; follow the help; Allow; join; quit and reopen; Chinese | ENV-5, 2 | Pass | `API-24-r2-macos-firewall.txt`, `API-24-r2-start-note-help.png`, `-macos-prompt.png`, `-join-refused.png`, `-firewall-blocked.png`, `-firewall-allowed.png`, `-joined.png`, `-zh.png` | the sentence in the note from Start; `Block incoming connections` at the help's path; joined after Allow; no question on reopening | AC-001: no password; interfaces, routes, DNS, services unchanged |
| **API-29** | UC-001, 011; AC-011, 012; REQ-011 | launcher on a node it has to start | `vpn` after a port change; `docker stop` then `vpn`, 10 times | ENV-1 | Pass | `API-29-r2-vpn-start.txt` | `10 of 10 exit 0`; never `turned off` | |
| API-30 | UC-005; AC-014 | Phone Setup while not ready | program unable to run; restore | ENV-1, 2 | Pass | `API-30-r2-phone-setup-recovers.txt`, `API-30-r2-*.png` | usable `4 s` after restore, no request | |
| **API-31** | UC-005, 011; AC-011; REQ-013 | Phone Setup after "New code" | three presses; 30 steps of leaving, returning and reloading | ENV-1, 2, 4 | Pass | `API-31-r2-one-press-one-code.txt`, `API-31-r2-back-on-vpn.png` | `3 presses, 3 requests`; phone health 200 | |
| **API-32** | UC-011; AC-016; REQ-015 | joined node behind a router that drops unknown packets; real page | wrong name, then right; with a restart; with a new port in the same Save | ENV-1, 2 | Pass | `API-32-r2-wrong-name.txt`, `API-32-r2-*.png` | back over the old address in about 7 s; corrected name taken alone | |
| API-33 | UC-001, 005; AC-017; REQ-013 | real `--hostname`, joined node, phone app | names after `vpn`, and after the container was made anew | ENV-1, 4 | Pass | `API-33-server-name.txt`, `API-33-phone-offer.png` | `studio-server` on node, phone and new container | |
| API-34 | UC-002; REQ-018; design "Risks" | extension update on that Mac | publish 1.0.1 with another arm64 build; Update; second computer calls from a new port | ENV-5, 2 | Pass | `API-34-r2-update-firewall.txt`, `API-34-r2-no-question.png` | `KNOWN APP FLOW … verdict: 1`; no dialog | |
| API-35 | AC-016 (the lab can see the fault) | the same lab | joined node on round 1's program; wrong name, then corrected | ENV-1 | Pass | `API-35-lab-shows-the-fault.txt` | cut off and stays cut off; `0` probe packets arrive | control, not a product check |
| API-36 | UC-002; REQ-018; design "Risks" | unsigned program, updated | darwin/amd64 0.1.2 (Allow), update to 0.1.3, call in | ENV-5, 2 | Pass | `API-36-r2-unsigned-update.txt` | asked at the first install; after the update `Found app with path`, no dialog | Rosetta stands for an Intel Mac |
| API-37 | AC-017; D-16 | PowerShell launcher | the launcher's VPN tests with PowerShell 7.7.1 | ENV-0 | Pass | `API-37-r2-powershell-launcher.txt` | `Ran 26 tests` `OK`; `--hostname CLOUD-BOX` | fake Docker |
| API-38 | AC-005, AC-011 | program tests | `go test` of the 20-crash restart test and the new-port test | ENV-0 | Pass | `API-38-r2-program-tests.txt` | `20 crashes:` joined computer back within 1.12 s | loopback; also run by CI `51676854106` |

Round 1 cases that still stand (no code they exercise changed; reasons in the investigation):

| Case ID | Criteria | What It Proved | Evidence Files (round 1) |
| --- | --- | --- | --- |
| API-01, API-02, API-07 | AC-009, 010 | settings group; web phone shell (600 pass); phone apps | `API-02-phone-group.txt` |
| API-13 | UC-001; REQ-014 | `vpn` with the port held; `--port` | `API-13-14-launcher-port-and-upgrade.txt` |
| API-15 | AC-002, 012 | join, add by access code over the VPN, control and pair | `API-15-*` |
| API-16 | REQ-005 | join with the port closed, then open | `API-16-join-port-closed.txt` |
| API-17 | AC-005, 010 | real WireGuard app and phone app; refused devices; restarts | `API-17-*` |
| API-18 | UC-005 | "New code": the old key is refused | `API-18-phone-new-code.txt` |
| API-19, API-26 | AC-004 | WireGuard file and kernel client; Remove cuts off | `API-19-wireguard-file.txt`, `API-26-*` |
| API-25 | AC-009 | provider switch and back | `API-25-*` |
| API-27, API-28 | AC-014 | the Windows app's node joins only; Phone Setup there | `API-27-*`, `API-28-*` |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-12, API-24 | Proven (Linux, macOS) | |
| AC-002 | Yes | API-15, API-21, API-24 | Proven | |
| AC-003 | Yes | API-23, API-24, API-03 | Proven | |
| AC-004 | Yes | API-19, API-26 | Proven | |
| AC-005 | Yes | API-38, API-20, API-17 | Proven | |
| AC-006 | Yes | API-22 | Proven (test name server) | |
| AC-007 | Yes | API-17 (in the lab only) | Only The User Can Check | the real WireGuard app on an emulator; his phone, mobile network and router may not be touched |
| AC-008 | Yes | API-12, API-16, API-19 | Proven | |
| AC-009 | Yes | API-01–08, API-25 | Proven | |
| AC-010 | Yes | API-17, API-31, API-33 | Proven (emulator); the user's phone: Only The User Can Check | real apps on an emulator; his phone and a real iPhone are his |
| AC-011 | Yes | API-38, API-21, API-29 | Proven | |
| AC-012 | Yes | API-12, 29, 15, 16 | Proven | |
| AC-013 | Yes | — | Not Proven; comes from the release step | needs the published releases. The design's "Release order" checks it after publishing (Delivery) |
| AC-014 | Yes | API-27, API-28, API-30 | Proven (node told it runs in the Windows app); a real Windows PC: Accepted Unverified Risk (`DEC-012`, `SR-012`) | no PC was used; accepted until the beta |
| AC-015 | Yes | API-24, API-06 | Proven | the note going away once a device connects from outside was not produced on a Mac (a computer on the same network is not outside); the page test covers it |
| AC-016 | Yes | API-32, API-35, API-05 | Proven (lab router) | |
| AC-017 | Yes | API-33, API-37 | Proven (Linux Docker; PowerShell on the fake Docker) | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | API-12–36 | `AC-013` waits for the releases | Delivery's release check |
| Changed-boundary execution directness | 50% | 95% | real program, Docker, launcher, apps, macOS firewall, WireGuard | Windows path simulated | a real Windows PC |
| Cross-boundary integration realism and mock gap | 50% | 95% | API-12–36 | outside services and router are stand-ins | the beta |
| Environment, configuration, identity, and fixture fidelity | 50% | 92% | ENV-1–5 | unsigned app, lab catalog and key, Rosetta for Intel | release builds |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | API-13, 16, 20–24, 29–36 | | |
| User-surface, browser, and desktop-shell confidence | 50% | 95% | API-24, 30, 31, 32, 34 | | |
| Durable regression coverage quality and relevance | 90% | 93% | API-01–08, API-37 | the Mac firewall itself cannot be tested automatically | — |

- Overall post-repository confidence: 63%
- Overall final confidence: 94%
- Calculation method: simple average
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified
  risk: `No` — `AC-013`, which only the published releases can show and the design gives to Delivery's release check
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94%). The gap is what only a release can show (the published
  catalog and packages, the release builds); no further run before release would close it
- Confidence-limiting residual risks: no real phone, router, domain provider, Windows PC or Intel Mac; the release's own
  builds

## Broader Validation Decision (Mandatory)

- Decision: `Required` (ran)
- Execution mode: `CLI`, `Live API`, `Project Desktop Validation`, `Lifecycle`, `Worker or Distributed`
- Confidence gap or residual risk it addresses, and the expected gain: the repository tests replace the program, Docker,
  the firewall, the phone and the second computer; only real ones show whether they connect
- Browser validation needed, and why or why not: the pages were driven inside the running desktop app
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: isolated apps of my own build; the macOS VM for
  the server role, clicked through its own Screen Sharing
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web: API-30, 31, 32;
  shell and lifecycle: API-24 (program started and stopped with the app, firewall), API-34, API-36 (update)
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: signed and notarized app, Gatekeeper, a real Windows app,
  macOS in Chinese (only the app was switched)

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `network.json` not affected; `paired-devices.json` directly usable; new visibility
  key; optional launcher `VPN_PORT`. The joined computer's new `lastAnswered` field is in a format not yet released
- Representative existing data used: a node made by the launcher of `480382a1bb` with data and volumes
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

- Added or updated paths attached for proportional test-code review: `Not Applicable` (none)
- Diff or repository evidence supplied for removed paths: —

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Public address lookup | lab stand-ins (ENV-1, ENV-5) | the user's address may not be used | the real service's answers |
| Domain update provider, name server | DynDNS2 stand-in, VM name server | the user's domain may not be used | a provider's delays and refusals |
| Home router | NAT that drops unknown packets; LAN address typed on the macOS server | the user's router may not be used | carrier NAT, port forwarding |
| Phone | Android emulator, official WireGuard app, file import | his phone may not be used | camera scan, mobile network, iPhone |
| Intel Mac | darwin/amd64 build under Rosetta | none available | Intel hardware's firewall |
| Extension catalog and program download | lab sites, lab signing key | nothing is released yet | `AC-013` |
| Windows app, Tailscale | round 1's stand-ins (API-25, 27, 28) | no PC, no account | as in round 1 |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Linux lab VM with its Docker, registry, nodes; SSH tunnel | Yes | `limactl delete -f`; tunnel closed | gone |
| macOS VM `945-r2-mac` | Yes | `tart stop`, `tart delete` | gone |
| Isolated desktop app instances; lab catalog server on loopback; request recorder; emulator | Yes | stopped | gone |
| PowerShell 7.7.1 download (API-37) | Yes | deleted | gone |
| Other agents' VMs and isolated-app records | No | not touched | — |
| Clones, builds, lab keys, codes, unmasked screenshots, app data, AVD (`/private/tmp/945-r2.*`) | Yes | deleted | only my scripts are kept in `/private/tmp/945-api.lTDZya` |

## Observations (Not Failures)

- After a join from the same network the port note stays, and still says "The first device that connects shows that it
  works." This follows the data contract (`portProven`: a device from outside) and is the approved text.
- macOS knows the program to its firewall by Go's default identifier, `a.out`, which other Go programs share; after the
  update it matched the new version "by signing identifier" (API-34). Whether another program's rule could then apply to
  it was not tried. Relevant to `FU-014` (signing).

## Preliminary Classification (On `Fail`)

Not applicable.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): not proven
  before release: `AC-013` (Delivery's release check). User only: `AC-007`, `AC-010` on his phone. Accepted unverified: a
  real Windows PC (`DEC-012`)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: none
- Next recipient from `get_handoff_rules`: `/code_reviewer`
- Notes: no new follow-up this round
