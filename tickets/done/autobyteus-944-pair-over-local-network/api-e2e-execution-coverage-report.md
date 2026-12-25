# API/E2E Execution Coverage Report

**Result: Pass. Final confidence 94%.** Two packaged desktop apps on separate network stacks did what the requirements ask: both Found lists, Pair and Control over the clicked row's network, one-click Pair with and without the allow prompt, and Add node with a typed local address. No product defect was found. Not shown here, and only the user can check: the same on his own two computers (real Tailscale, his operating systems, his Wi-Fi).

`<worktree>` is the assigned worktree. Evidence paths below are inside `evidence/` in the ticket folder.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; code review pass CRR-001
- Prior round reviewed: none
- Base merged since the prior round: `No` (`origin/personal` was `3060fe3960` at review)
- Deviations from the investigation's plan, and why: the lab's private-network interfaces were given real WireGuard tunnels and the pairing journeys rerun; the reused test relay was given the plain HTTP forwarding the real relay has; J-14 and J-15 were added. All are recorded in the plan. The Independent Group Pick was not blind, as recorded there.
- Evidence folder: `<worktree>/tickets/in-progress/autobyteus-944-pair-over-local-network/evidence/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not Applicable` (this round changed no durable test)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `5998a3e0bd` (source `fb94197a58`) | Throwaway Ubuntu 24.04 arm64 VM (no mounts, no port forwards); each "computer" a network namespace with its own interfaces, hostname and HOME | Packaged desktop app 1.5.21-beta.2 (`linux-arm64-unpacked`, Chromium sandbox kept) on computers a, b, e; built server on c and d | Home LAN `10.77.0.0/24`, second LAN `10.88.0.0/24`; `tailscale0` = WireGuard, listed before the LAN interface; private network = the repository's stand-in extension and fake relay; no OS keychain; invented accounts; en and zh-CN |
| ENV-2 | same | `ubuntu:24.04` container inside the VM | Built server | `/.dockerenv` present, listens on all addresses |
| ENV-3 | same | The macOS arm64 host | Offline launcher tests; read-only interface classification | Temporary HOME, fake Docker; nothing announced, no node started |

## Cases

For `Reused` rows the environment, files and lines to look for are in the named check's row of `implementation-handoff.md`; all ran on `fb94197a58`, the source commit validated here.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | UC-001 to UC-007; AC-001, 002, 005, 008, 010, 011, 013, 014 | Server unit | IMP-11 | - | Pass | - | - | Reused: same source |
| C-02 | AC-001, 003, 006, 007, 009 to 013 | Web specs | IMP-07 | - | Pass | - | - | Reused: same source |
| C-03 | AC-004; preserved pairing and routes | Built-server e2e | IMP-12, IMP-13, IMP-14 | - | Pass | - | - | Reused. IMP-12's one failed suite (test package not built) passed in IMP-14. PN-11 asserts no relay is asked |
| C-04 | AC-010 | Web against two built servers | IMP-16 | - | Pass | - | - | Reused; "accepted" is supplied there, J-06 uses the real answer. Asserts no relay is asked |
| C-05 | AC-014 | Real multicast on one computer (macOS) | IMP-19 | - | Pass | - | - | Reused |
| C-06 | Gates | Catalog, guards, typecheck, codegen, build, cycles, licensing | IMP-05g, 06, 08, 09, 10, 20 | - | Pass | - | - | Reused |
| C-07 | Preserved page behavior; AC-001, 003 | Conversation order; browser probes | IMP-15, 17, 18 | - | Pass | - | - | Reused |
| C-08 | Build-input change | Fresh-start desktop release build | IMP-21 | - | Pass | - | - | Reused: same commit, fresh clone |
| C-09 | UC-011 | Docker launcher, offline | `python3 -m unittest discover -s scripts/tests -p 'test_public_docker_launcher_*.py'` | ENV-3 | Pass | `API-C-09-launcher-tests.log` | `Ran 75 tests`, `OK (skipped=3)` | Skips: no `pwsh` (2), no `docker` on the restricted PATH (1) |
| S-00 | All journeys | Native build | `lab/build.sh`, `lab/build2.sh` | ENV-1 | Pass | `API-S-00-build.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` | Packaging needed a dummy updater repository name |
| S-01 | All journeys | Lab check | `lab/net.sh`, `lab/s01.sh` | ENV-1 | Pass | `API-S-01-J-01-found-lists.log` | `uplink: 0 packets with a lab address or AutoByteus name` | Environment proof |
| J-01 | UC-001, 005, 010; AC-001, 002, 003, 013 | Nodes page, four computers | A opens Manage Nodes; B on both networks, C private only, D local only | ENV-1 | Pass | `API-S-01-J-01-found-lists.log`, `screenshots/API-J-01-a-both-lists-en.png`, `...-zh.png` | `"private-network:computer-b":210` ... `"local-network:computer-b":217`; screenshots: computer-b in both lists with `100.64.0.2` and `10.77.0.x:29695`, computer-c only above, computer-d only below | The log is the zh-CN run; screenshots retaken later, after B's address had changed |
| J-02 | UC-002, 006; AC-004, 005; REQ-008 | Two apps, Pair on the local row | `lab/j02.sh`, `lab/j02b.sh`: fresh A; Pair, Cancel, Pair, Allow; B accepts | ENV-1 | Pass | `API-J-02-pair-local-row.log`, `screenshots/API-J-02-a-allow-prompt-list.png` | `b -> http://10.77.0.11:29695/rest/remote-access/status: 403` (before Allow); offered `"addresses":["http://10.77.0.11:29695",...` although `tailscale0 100.64.0.1` is listed before `eth0`; both records `"address":"http://10.77.0.1x:29695","machine":null`; `POST /rest/remote/pair`, `pair-accepted`, `pair-confirm` and signed requests both ways on the home LAN | |
| J-03 | UC-002; AC-004 alternate | Two apps | `lab/j04.sh`, `lab/j03c.sh`: cancel; decline; Accept after cancel | ENV-1 | Pass | `API-J-03-J-04-J-05-rows-and-requests.log` | `computer-b at 10.77.0.12:29695 \| Its owner declined \| Control \| Pair again`; `This node did not ask to pair, or withdrew it.`; `b peers: []` | |
| J-04 | UC-007; AC-012 | Two apps | `lab/j04.sh`: Pair on one row, then on the other, both ways | ENV-1 | Pass | same | `Waiting ... Cancel` in the row clicked last only; `b pending:` holds one entry, its address following the last row | |
| J-05 | UC-009 | Two apps, private row | Pair on the private row; B accepts | ENV-1 | Pass | same | both records `"address":"http://100.64.0.x:8000","machine":"machine-..."` | |
| J-06 | UC-003, 004, 006; AC-006, 008, 010, 011; QR-002 | Two apps, Control then one-click Pair | `lab/j06.sh` | ENV-1 | Pass | `API-J-06-control-then-pair.log` | code `"address":"100.64.0.2:8000","otherAddresses":["10.77.0.12:29695"]`; `setup-exchanges` on the home LAN; prompt, Cancel `peers=[] localAllowed=false`, Allow `"address":"http://10.77.0.12:29695","machine":null` | B left both Found lists after Control |
| J-07 | UC-004; AC-010, 011 | Two apps, Pair and Pair again on the entry | `lab/j07.sh` | ENV-1 | Pass | `API-J-07-pair-again.log` | `paired after 317 ms; allow prompt: (absent)`; with the network off, `Pair again` shows the prompt; Cancel changes nothing; Allow, then `Finish connecting computer-b?`, pairs over the LAN | "Try again" is the same call; not clicked in the app |
| J-08 | UC-004; AC-010 alternate | Two apps, A on another network | `lab/j08.sh` | ENV-1 | Pass | `API-J-08-other-network.log` | `paired after 344 ms; allow prompt: (absent)`; record `"address":"http://100.64.0.2:8000","machine":"machine-b"`; `pairing requests that crossed the LAN addresses` `none` | |
| J-09 | UC-008; AC-009; QR-002 | Add node, computer without a private network | `lab/j09.sh`, `lab/rowadd.mjs`, `lab/formshot.mjs` | ENV-1 | Pass | `API-J-09-add-node.log`, `screenshots/API-J-09-*.png` | default `100.64.0.2:8000` with join first, Add disabled; typed local first or after: `Add enabled: true`, no join first; unnamed address refused naming both, no request to it; added node row `10.77.0.12:29695` | A row added by local address also connected with the code. The leftover error message is FU-003 |
| J-10 | UC-003; AC-007; QR-002 | Two apps, old code after an address change | `lab/j10.sh 10.77.0.22 10.77.0.32` | ENV-1 | Pass | `API-J-10-J-11-changed-address.log`, `screenshots/API-J-10-a-refusal-row.png` | `This access code doesn’t include 10.77.0.32:29695. Create a new one on computer-b while it is on this local network.`; `requests A sent to 10.77.0.32 on the home LAN:` `none`; the same code then accepted on the private row: `FORWARD POST 100.64.0.2:8000/rest/node-access/setup-exchanges 201`, `setup exchanges over the home LAN:` `none` | Also shows Control on the private row connects over the private network |
| J-11 | UC-001; AC-014; REQ-011 | Real mDNS between computers | B's address changes while running; then `lab/j11.sh`: kill B, change, start | ENV-1 | Pass | `API-J-10-J-11-changed-address.log`, `API-J-11-lost-goodbye.log` | `40 s after the change: [... "computer-b at 10.77.0.32:29695"]`; lost goodbye: `10 s after the change: [... "computer-b at 10.77.0.42:29695"]`, the old address gone | While B was down A still listed the old address |
| J-12 | UC-005; AC-013; QR-001 | Lossy link; built browser and app | `lab/j12a.sh`, `lab/j12b.sh`, `lab/j12c.sh` | ENV-1 | Pass | `API-J-12-packet-loss.log` | 20% loss each way: `listed within look 1: 37, ... 5: 60; never: 0`; 40%: `5: 53; never: 7`; `local list showed it at 10.77.0.42 after 3982 ms (no click)`; page left at 1.9 s: packets `115 1119` only | A measurement under emulated loss, not his Wi-Fi |
| J-13 | UC-006, 011; AC-008 | Real container; launcher's client | `lab/j13.sh` | ENV-2, ENV-1 | Pass | `API-J-13-container.log` | in the container `address=10.77.0.1:8001 otherAddresses=null`; same build outside: `address=100.64.0.3:8000 otherAddresses=["10.88.0.13:34597"]` | |
| J-14 | Supports AC-005, 008 on macOS | Interface classification | `lab/mac-classify.mjs` | ENV-3 | Pass | `API-J-14-macos-interfaces.log` | `local network (offered in this order): en0` with `bridge100` present and left out | No Tailscale interface was up on the host |
| J-15 | UC-006; AC-008 alternate | Real admission state | `lab/disallow.mjs`, `lab/code.mjs`, `lab/setallow.mjs on`, `lab/code.mjs` | ENV-1 | Pass | `API-J-15-unaccepted-network-code.log` | not accepted: `"otherAddresses":null`; accepted: `["10.77.0.11:29695"]` | |

`lab/...` scripts are kept under `evidence/lab/` (account paths replaced). `API-J-02-J-09-J-10-screenshots.log` is the record of the retaken screenshots.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | J-01, C-01, C-02 | Proven | |
| AC-002 | Yes | J-02, J-06, C-01, C-02 | Proven | |
| AC-003 | Yes | J-01, C-02, C-07 | Proven | |
| AC-004 | Yes | J-02, J-03, C-03 | Proven | |
| AC-005 | Yes | J-02, C-01 | Proven | The "on none of its networks" alternate is unit proof |
| AC-006 | Yes | J-06, C-02 | Proven | |
| AC-007 | Yes | J-10, C-02 | Proven | |
| AC-008 | Yes | J-06, J-13, J-15, C-01 | Proven | "Not listened on" is unit proof |
| AC-009 | Yes | J-09, C-02 | Proven | |
| AC-010 | Yes | J-06, J-07, J-08, C-01, C-04 | Proven | "Try again" and the own-address and loopback alternates are component and integration proof |
| AC-011 | Yes | J-06, J-07, J-08, C-01, C-02 | Proven | "Accepted by configuration" and VPN alternates are unit proof |
| AC-012 | Yes | J-04, C-02 | Proven | |
| AC-013 | Yes | J-12, C-02 | Proven | |
| AC-014 | Yes | J-11, C-05, C-01 | Proven | |
| QR-001 | No | J-12; investigation F-6 | Proven | The requirement's verification is F-6, which measured the same asking pattern on his Wi-Fi (60/60, 59/60). The built product ran only under emulated loss |
| QR-002 | Yes | J-06, J-09, J-10 | Proven | |
| QR-003 | Yes | Review of this round's files | Proven | Invented addresses and accounts only. Ticket documents name local worktree paths, as the repository's ticket documents commonly do |
| His own two computers | - | - | Only The User Can Check | Tried: two packaged apps on separate stacks with real tunnels, packet loss, this Mac's interface classification, the macOS multicast check. Still needs his machines and Tailscale account: both lists, Control and Pair from the local row, one-click Pair |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 97% | All J cases, C-01 to C-05 | A few alternates rest on unit or component proof | - |
| Changed-boundary execution directness | 75% | 95% | J-02 to J-11, J-13, J-15 | Linux builds only | A run on his computers |
| Cross-boundary integration realism and mock gap | 70% | 93% | Real mDNS, admission, signed peer requests, desktop main process | The private network and its relay are stand-ins; the lab added the relay's HTTP forwarding | A real tailnet |
| Environment, configuration, identity, and fixture fidelity | 75% | 93% | Fresh installs, separate hostnames and HOMEs, real container | Namespaces, not machines; no OS keychain; no Windows | His computers |
| Failure, edge-case, lifecycle, and recovery evidence | 80% | 96% | Decline, cancel, one request, old code, address change, lost goodbye, loss, other network, container | - | - |
| User-surface, browser, and desktop-shell confidence | 78% | 95% | Packaged app, en and zh-CN, screenshots, IMP-17/18 | Linux window only; macOS app built (IMP-21), not driven | A macOS run |
| Durable regression coverage quality and relevance | 90% | 90% | Suites updated with the change (C-01 to C-05) | No durable test drives two computers; the real "accepted" answer is supplied in C-04 | A two-namespace harness, which needs root on Linux |

- Overall post-repository confidence: 78%
- Overall final confidence: 94%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94%). The gap is the user's operating systems and real Tailscale, which only his computers can show, and the lack of a durable two-computer test. No further run here would close either.
- Confidence-limiting residual risks: macOS or Windows computers as the two nodes; the real Tailscale program; multicast loss on a particular Wi-Fi.

## Broader Validation Decision

- Decision: `Required` (done)
- Execution mode: `Project Desktop Validation`, `Worker or Distributed` (two computers)
- Confidence gap it addressed: what one computer cannot show: a node on another computer, admission refusing and then accepting it, one-click Pair's real route answer, multicast between hosts, the packaged app's requests.
- Browser validation needed: no separate run. The packaged app is the renderer; IMP-17 and IMP-18 cover the page in a browser.

## Desktop Application Validation

- Approach executed: the packaged Linux arm64 app in separate network namespaces on an owned Xvfb display, driven over Chromium remote debugging. Deviations are listed under Round.
- Web-equivalent behavior: J-01 to J-12. Shell-specific behavior: J-06, J-09, J-10 (the main process's credential on Add node and Control requests; its private-address proxy in J-10).
- Effect on any already-running desktop application: `None`; everything ran inside the VM.
- Behavior not directly proven: macOS and Windows app builds were not driven.

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: none needed; peer records written in J-02 to J-08 keep their shape.
- Approved transition followed without an unnecessary migration: `Yes`
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none

## Compatibility / Legacy Scope Check

- Backward compatibility introduced or ambiguous in the requirements or design: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage added or retained only for compatibility: `No`
- Reroute classification: none
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`
- Added or updated paths attached for test-code review: `Not Applicable`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Private network (Tailscale) | Repository stand-in extension and fake relay, plus HTTP forwarding as in `autobyteus-network/internal/relay` | No tailnet account for tests | The real program's behavior is not shown |
| Its tunnels | WireGuard between namespaces | Same | - |
| Several computers | Network namespaces in one VM | No spare machines; the user's are not to be changed | One kernel, one OS |
| Another network reaching home | Second bridge with a source-NAT subnet router (J-08) | Same | A node refuses other subnets without it |
| Lossy Wi-Fi | `netem` loss on B's link | His network is not to be used | Loss pattern differs from radio |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Lima VM `av944`, its apps, servers, namespaces, container, access codes and keys | Yes | `limactl delete -f av944` | Deleted; no lab process left |
| Lab folder under `/private/tmp` (Lima download, VM home, archive) | Yes | Removed | Removed |
| Lab scripts and logs | Yes | Kept under `evidence/` | Kept |
| The user's running app, data and nodes; other VMs on the host | No | Not used or changed | - |

## Preliminary Classification (On `Fail`)

N/A: no case failed.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: no criterion. Only the user can check the behavior on his own two computers.
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: `/code_reviewer`
- Notes:
  - CR-001 (Low, a doc comment above the wrong type in `autobyteus-web/types/remoteAccess.ts`) is still open for implementation; no behavior depends on it.
  - By design, worth telling the user: a node controlled or paired through its local row is saved at the local address, so it is reached only where that address works. The app does not switch or fall back to the private network. For a node he wants to reach away from home, the private row is the one.
  - Three behaviors that predate this change are in `follow-ups.md` (FU-001 to FU-003), none urgent.
  - No release was made or started.
