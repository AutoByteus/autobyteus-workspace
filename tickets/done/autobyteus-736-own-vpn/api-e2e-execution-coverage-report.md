# API/E2E Execution Coverage Report — autobyteus-736

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: not kept as a file. The cases ran as scripted batches whose logs are the progress record (`API-W-wireguard-cases.log`, `API-O-openvpn-cases.log`).
- Round and trigger: round 1, CRR-002 Pass from `/code_reviewer` (2026-12-07)
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - The investigation was written to file at the end of the round. The plan was fixed before execution in the DEC-736-04/05/06 requests and the harness scripts.
  - W08's VPN-client half was repeated as W08b. The first try hit a harness transport state, not an admission decision (see W08).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-736-own-vpn/tickets/in-progress/autobyteus-736-own-vpn/evidence/api-e2e/`. Harness scripts are in `harness/`; the runner workflow and parser driver in `runner-probe/`.

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (two durable test files changed)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `34552db31f` (+ API/E2E test changes for API-01b/API-06) | macOS 26.5 host | Node 22, `env -i`, scratch HOME, built clone `/tmp/736-api/clone` | live gates off; `--maxWorkers=2` |
| ENV-2 | `34552db31f` Linux server package (API-00); extension `private-network-own-vpn` 1.0.0 from extensions `ad34684` | Docker Desktop, `node:22-bookworm` ×3 on `wg736-net` | kernel WireGuard (`wireguard-tools`), hub `wg736-a` 10.77.0.1 (+ node), `wg736-b` 10.77.0.2 (node), `wg736-c` 10.77.0.3 (client only) | `/.dockerenv` removed so a node is "on a computer" (kept for W00); `NET_ADMIN`; signed throwaway catalog on the host (`host.docker.internal:47360`); owner credentials made in-container |
| ENV-3 | as ENV-2 | as ENV-2 on `ovpn736-net` | OpenVPN 2.6, tun, `topology subnet`, `client-to-client`; server `ovpn736-a` 10.88.0.1 (+ node), `ovpn736-b` 10.88.0.2 (node), `ovpn736-c` 10.88.0.3 | PKI made in `ovpn736-a`, never printed |
| ENV-4 | parser bundled from `34552db31f` `vpn-facts.ts` / `vpn-routes.ts` (esbuild) | GitHub `macos-15` | wireguard-go + wg-quick, two tunnels (utun4 /32 with its /24 routed, utun5 /24) | throwaway branch `api736-macos-probe`, run 47938128285 (valid) and 47937535806 (its Windows job superseded); branch and runs deleted |
| ENV-5 | as ENV-4 | GitHub windows-latest | WireGuard for Windows 0.5.3 (MSI), tunnel `wgA` 10.77.0.2/32, AllowedIPs 10.77.0.0/24 | the same run; DEC-736-06 branch (a) |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-00 | setup | Linux package build | `harness/docker-build.sh` (builder stage of Dockerfile.monorepo replayed from `git archive 34552db31f`) | ENV-2 | Pass | `API-00-linux-package-build.excerpt.log` | "BUILT /out/server-package" | the mobile web build is skipped here; API-05 builds it |
| API-01 | preserved behavior | whole server E2E suite | `env -i … vitest run tests/e2e --maxWorkers=2` | ENV-1 | Fail → fixed (API-01b) | `API-01-server-e2e-suite-summary.txt` | "Test Files  1 failed \| 146 passed \| 191 skipped (338)"; "- "newer:notAvailableHere:newerAutoByteus"" / "+ "newer:notInstalled:"" | the one failure is a stale test that this ticket's contract v2 invalidated, not a product defect |
| API-01b | contract v2 accepted; a newer contract still refused | `extension-signed-catalog.e2e.test.ts` | the test updated (one past `SUPPORTED_CONTRACT_VERSIONS`), file rerun | ENV-1 | Pass | `API-01b-ext-signed-catalog-rerun.log` | "Tests  7 passed (7)" | |
| API-W00 | REQ-007 | built server in a container | `vpn-wg.sh start wg736-b container`; `extensions(refreshCatalog:true)` | ENV-2 | Pass | `API-W-wireguard-cases.log` | `"id":"private-network-own-vpn","state":"notAvailableHere",…"notAvailableReason":"container"` | |
| API-W01 | REQ-001, REQ-002 (offer) | VPN facts + admission before Use | install from the catalog; `privateNetwork{vpn}`; client c `GET /rest/remote-access/status` at 10.77.0.1 | ENV-2 | Pass | same | `"state":"offer","vpns":[{"address":"10.77.0.1","range":"10.77.0.0/24","interface":"wg0"}]`; `{"http":403,"code":"NODE_NETWORK_REFUSED"}` | |
| API-W02 | REQ-002, BEH-001 | Use → admitted, no restart | `useVpnNetwork(address:"10.77.0.1")`; c over WireGuard and over the Docker LAN | ENV-2 | Pass | same | "V02 c->a over WireGuard after Use: {"http":200,"code":"nodeId"}"; "over the Docker LAN (192.168.0.2): {"http":403,"code":"NODE_NETWORK_REFUSED"}" | same server process throughout |
| API-W03 | REQ-003 | access code | `GET /rest/node-access/access-codes/address`; `POST /rest/node-access/access-codes` decoded in-container | ENV-2 | Pass | same | `{"address":"10.77.0.1:8000"}`; `{"status":201,"address":"10.77.0.1:8000"}` | the code itself never printed; the CLI path is covered by the same `accessCodes` service (IMP-03) |
| API-W04 | REQ-004 | visible / found | both nodes Use + `setNodeVisibility(privateNetwork:true)`; b `foundNodes` | ENV-2 | Pass | same | `"nodes":[{…"name":"wg736-a","address":"http://10.77.0.1:8000","provider":"private-network-own-vpn"}]` | |
| API-W05 | REQ-005, BEH-006 (C-4) | pair over the VPN | b `pairWithNode(address:"http://10.77.0.1:8000")`; a `acceptPairRequest`; both `peerNodes`; b `peerNodeAvailability` | ENV-2 | Pass | same | `"provider":"private-network-own-vpn","machine":null,"paired":true` on both sides; `"available":true` | |
| API-W06 | REQ-002 (off/on) | VPN app off, then on | `ip link del wg0` on a; then the same tunnel back | ENV-2 | Pass | same | `"state":"vpnOff",…"previous":{"range":"10.77.0.0/24","address":null}`; b→a `"refusalCode":"PEER_UNREACHABLE"`; then `"state":"inUse"` and c `{"http":200,…}` and b→a `"available":true` | `previous.address` null is by design (the choice is kept by range) |
| API-W07 | REQ-002 (C6) | a different range | a's tunnel on 10.79.0.1/24, then back | ENV-2 | Pass | same | `"state":"vpnChanged","vpns":[{"address":"10.79.0.1","range":"10.79.0.0/24"…}],"inUse":null`; back: `"state":"inUse"` | offered, never used |
| API-W08 | NAS-66, CR-001, DEC-736-03 | full tunnel on b | wg-quick shape: peer `0.0.0.0/0`, `default dev wg0 table 51820`, `suppress_prefixlength 0`, fwmark | ENV-2 | Pass (LAN half); VPN-client half → W08b | same | b routes "default dev wg0 table 51820"; c over the LAN `{"http":403,"code":"NODE_NETWORK_REFUSED"}` | the first VPN-client try got `EHOSTUNREACH`: the hub's ICMP, after W06/W07 rebuilt a's `wg0` and the hub briefly had no endpoint for b. It is not an admission answer. |
| API-W08b | NAS-66 | full tunnel, VPN client | `harness/v08b.sh`: b re-handshakes, then the same full tunnel | ENV-2 | Pass | `API-W08b-full-tunnel-rerun.log` | "full tunnel, c->b over WireGuard (10.77.0.2): {"http":200,"code":"nodeId"}"; "full tunnel, c->b over the Docker LAN: {"http":403,"code":"NODE_NETWORK_REFUSED"}" | |
| API-W09 | REQ-006, C-6 | switch Your VPN → never-joining overlay (`pn-never`), the real 60 s, rollback; client watching | preview; `POST /rest/private-network/provider-switch {"to":"pn-never"}`; c polls a over WireGuard every 500 ms for 80 s | ENV-2 | Pass | `API-W-wireguard-cases.log`, `API-W09-client-watch.jsonl.txt` | `{"samples":159,"by":{"200 nodeId":159}}`; `"lastSwitch":{"to":"pn-never","outcome":"failed","reason":"Never Joins Overlay did not connect within 60 s: …","at":"2026-12-07T23:19:29.151Z"}`; then `"state":"inUse"` | the switch started ≈23:18:29Z (watch start + 1 s), failed at 23:19:29.151Z: 60 s. The hold kept every check admitted. |
| API-W10 | REQ-006 | switch → joining overlay (`pn-joins`) | POST `{"to":"pn-joins"}` | ENV-2 | Pass | `API-W-wireguard-cases.log` | `"lastSwitch":{"to":"pn-joins","outcome":"switched"…}`; `"nodeVisibility":{"privateNetwork":false,…}`; c `{"http":403,"code":"NODE_NETWORK_REFUSED"}` | the hold is released after success |
| API-W11 | REQ-006 (overlay → Your VPN) | switch to Your VPN with an address, client watching | POST `{"to":"private-network-own-vpn","address":"10.77.0.1"}`; c polls 25 s | ENV-2 | Pass | same, `API-W11-client-watch.jsonl.txt` | `{"samples":50,"by":{"403 NODE_NETWORK_REFUSED":1,"200 nodeId":49}}`; `"lastSwitch":{"to":"private-network-own-vpn","outcome":"switched"…}` | the one 403 is the first sample, before the switch took effect. The stand-in overlay has no real network, so "a client watching over the overlay" is watched from the VPN side. |
| API-W12 | REQ-008 | remove while on and visible | visibility on; `removeExtension` | ENV-2 | Pass | `API-W-wireguard-cases.log` | `"privateNetwork":true` → `"privateNetwork":false`; c `{"http":403,"code":"NODE_NETWORK_REFUSED"}`; extension data dir gone | |
| API-O01…O05 | REQ-001…005 on OpenVPN | as W01–W05 | `harness/vpn-ovpn.sh cases` | ENV-3 | Pass | `API-O-openvpn-cases.log` | `"range":"10.88.0.0/24","interface":"tun0"`; 403 → Use → 200; LAN 403; code `"address":"10.88.0.1:8000"`; found `"provider":"private-network-own-vpn"`; pair `"machine":null` | |
| API-O06 | REQ-002 (off/on) | OpenVPN server restart | `pkill openvpn` on a, restart; wait for the clients' ping-restart | ENV-3 | Pass | same | `"state":"vpnOff"` → `"state":"inUse"`; "O06b c->a over OpenVPN after the client reconnected (+5s): {"http":200,"code":"nodeId"}" | the first check at +15 s timed out before c's `--ping-restart` (keepalive 5 30) reconnected, which is in c's OpenVPN log. That is a transport state. |
| API-03 | REQ-001 (macOS), DEC-736-03 | `readHostVpns` on real `utun` + `netstat` | probe workflow on `macos-15` | ENV-4 | Pass | `API-03-04-runner-probe-excerpt.txt`, `API-03-04-runner-run-47938128285.log.gz` | `vpns=[{"interface":"utun4","address":"10.77.0.2","range":"10.77.0.0/24","acceptedRanges":["10.77.0.0/24"]},{"interface":"utun5",…`; `wgB-down` lists only utun4 | /32 → routed /24; /24 direct; down/up tracked |
| API-04 | REQ-001 (Windows), DEC-736-06 (a) | `Get-NetRoute` with WireGuard for Windows | MSI install, `wgA` tunnel, parser | ENV-5 | Pass | `API-03-04-runner-probe-excerpt.txt`, `API-04-windows-get-netroute-tunnel.json.txt`, `API-04-windows-get-netroute-baseline.json.txt` | "API736 tunnels platform=win32 vpns=[{"interface":"wgA","address":"10.77.0.2","range":"10.77.0.0/24","acceptedRanges":["10.77.0.0/24"]}]" | full tunnel not tried: its kill switch would cut the runner off. The cold baseline read `routesRead=0` (a PowerShell start over 6 s); CR-001 keeps the LAN out then. |
| API-05 | UI ships to the phone | `build:mobile-web` | `env -i … pnpm -C autobyteus-web build:mobile-web`; grep the bundle | ENV-1 | Pass | `API-05-phone-bundle.txt` | "The /mobile build holds no demo code."; `useVpnNetwork`, `provider-switch`, "Use this network" and "使用此网络" found | |
| API-06 | durable coverage | the new Windows runner unit case; EXT-01b | `vitest run vpn-facts.test.ts extension-signed-catalog.e2e.test.ts`; `node ./scripts/typecheck.mjs` | ENV-1 | Pass | `API-06-durable-tests-and-typecheck.log` | "Tests  20 passed (20)"; "test-file errors: 924 in 291 files (baseline 924 in 291 files)" | |
| Reused IMP-03/05 | all REQ, preserved | whole server unit + integration suites | IMP-03, IMP-05 (+IMP-11, IMP-13/14 after CR-001) | — | Pass (reused) | — | — | `34552db31f` after them changes docs/evidence only |
| Reused IMP-06/07/12 | UIS-001…007 | web suite, layout probe 60/60 | IMP-06 (+IMP-12), IMP-07 | — | Pass (reused) | — | — | same |
| Reused IMP-08/15 | C-2, UIS-003 | extension tests | IMP-15 (`ad34684`, 37/37) | — | Pass (reused) | — | — | the extension commit tested here |

## Acceptance-Criteria Proof

The requirements hold no AC IDs, so proof is mapped to the requirements and to the Verification Intent.

| Criterion | Critical | Proven By Case IDs | Result | Notes |
| --- | --- | --- | --- | --- |
| REQ-001 detection, address, range | Yes | W01, O01, API-03, API-04 | Proven | Linux (WireGuard, OpenVPN), macOS 15, Windows. Untested: the official macOS WireGuard app (Network Extension) vs `wireguard-go` (DEC-736-05). |
| REQ-002 Use at once; remembered; off/on; a different range offered; several VPNs | Yes | W02, W06, W07, O02, O06; API-03 (two VPNs listed) | Proven | several VPNs: the parser lists both on macOS (API-03). The one-offer-each UI and `VPN_NOT_CHOSEN` are reused from IMP-03/07. |
| REQ-003 access code carries the VPN address | Yes | W03, O03 | Proven | |
| REQ-004 visible / found | Yes | W04, O04 | Proven | the >/24 guidance is UI (IMP-07) |
| REQ-005 provider recorded; unavailable with the reason | Yes | W05, O05, W06 | Proven | the reason while Your VPN is not on at the asking node is unit-proven (`peer-connector.test.ts` C-4, IMP-03/14) |
| REQ-006 the switch | Yes | W09, W10, W11 | Proven | `VPN_NOT_CONNECTED`/`VPN_NOT_CHOSEN` refusals: unit (`provider-switch.test.ts`) |
| REQ-007 container | Yes | W00 | Proven | |
| REQ-008 removal | Yes | W12 | Proven | |
| NAS-66 / CR-001 full tunnel; LAN never | Yes | W08, W08b, O02, W02 | Proven (Linux) | Windows full tunnel: Accepted Unverified Risk (DEC-736-06) |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 70% | 95% | W00–W12, O01–O06, API-03/04 | REQ-002 multi-VPN choice and REQ-005's off-reason only by unit + parser | two VPNs in one container |
| Changed-boundary execution directness | 65% | 96% | built server over real tunnels; real OS route tables | — | — |
| Cross-boundary integration realism and mock gap | 60% | 93% | real WireGuard/OpenVPN, real extension from a signed catalog | overlays are stand-ins (not Tailscale); "computers" are containers without `/.dockerenv` | a real Tailscale switch (737's scope) |
| Environment, configuration, identity, and fixture fidelity | 70% | 92% | Linux kernel WG, OpenVPN 2.6, macOS 15, Windows WG 0.5.3 | macOS app variant; no Windows full tunnel | a macOS/Windows desktop with the official apps (not on the founder's or Alex's machines) |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | VPN off/on, OpenVPN restart, rollback at the real 60 s, removal | a restart during the 60 s wait (accepted residual) | — |
| User-surface, browser, and desktop-shell confidence | 90% | 91% | IMP-06/07/12 reused; phone bundle API-05 | no live page against a node on a real VPN | a browser on a container node |
| Durable regression coverage quality and relevance | 90% | 94% | unit suites (IMP), the new verbatim Windows case, EXT-01b made version-proof | the network harness stays ticket-owned | — |

- Overall post-repository confidence: 74%
- Overall final confidence: 94%
- Calculation method: the mean of the seven categories, rounded
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No`. It is limited by the accepted platform residuals (DEC-736-05/06) and stand-in overlays, not by an open defect.
- Confidence-limiting residual risks: Windows full-tunnel recognition depends on routes being read; the official macOS WireGuard app is untested; a restart during the switch's wait loses the hold (accepted).

## Broader Validation Decision (Mandatory)

- Decision: `Required`, and executed
- Execution mode: `Other` (real VPN networks in throwaway containers on the real Docker daemon, DEC-736-04) + `Worker or Distributed` (GitHub runners, DEC-736-05/06) + `CLI` (phone bundle)
- Confidence gap it addresses: admission across a real VPN interface with the built server and the real extension; the real 60 s; real OS route output
- Browser validation: not repeated. The UI's states are covered by the layout probe (IMP-07) and component specs; the network behavior is what was unproven.
- Cases that exercise the real changed boundary: W00–W12, O01–O06, API-03, API-04

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce backward compatibility in scope: `No` (`AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` is preserved operator behavior, not a compatibility layer)
- Compatibility-only behavior observed in implementation: `No`
- Durable coverage added only for compatibility: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` (EXT-01b) | Updated | API-01, API-01b, API-06 | "newer" was `contractVersion: 2`, now supported. Now `Math.max(...SUPPORTED_CONTRACT_VERSIONS) + 1`. |
| `autobyteus-server-ts/tests/unit/remote-access/vpn-facts.test.ts` | Added a case | API-04, API-06 | verbatim WireGuard for Windows `Get-NetRoute` (with the broadcast /32 through the tunnel). Ethernet's MAC is a placeholder. |

- Added or updated paths attached for proportional test-code review: `Yes`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| A computer running AutoByteus directly | a container with `/.dockerenv` removed, `NET_ADMIN` | never on the founder's or Alex's machines | the host's own network stack is Linux in a VM |
| Overlay providers (Tailscale-like) | stand-in extensions `pn-joins` (joined) / `pn-never` (notJoined) from the throwaway catalog | the switch logic is provider-agnostic; Tailscale is 737's scope | no real overlay traffic during the switch |
| The extensions catalog | a throwaway signed catalog (throwaway ed25519 key) via the developer override | the published catalog does not hold this branch's extension | none for behavior |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| containers `wg736-a/b/c`, network `wg736-net` | Yes | `docker rm -f` / `docker network rm` by exact name | removed |
| containers `ovpn736-a/b/c`, network `ovpn736-net` | Yes | same | removed |
| build container `wg736-a` (API-00) | Yes | removed by name after the build | removed |
| Docker listings | — | `API-docker-listing-before-after.txt` | founder's `autobyteus-server-0/1/2` and their 15 volumes unchanged. Between the listings another team's container `autobyteus-cmp_d5c9c0b196` (739 image) and three anonymous volumes went away. This run never ran `docker volume rm`, `-v` or prune, and never named that container. |
| throwaway catalog server (127.0.0.1:47360) and its key | Yes | process stopped; the key stays in `/tmp/736-api/catalog` (not in evidence) | stopped |
| GitHub branch `api736-macos-probe` and its runs | Yes | deleted (DEC-736-05) | `git ls-remote` shows none |
| `/tmp/736-api` (clone, package, logs) | Yes | kept until delivery; the evidence is committed | kept |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, user-only, or accepted as unverified risk: Windows full-tunnel recognition (DEC-736-06, accepted); the official macOS WireGuard app (DEC-736-05, untested scope)
- Evidence decisions requested: DEC-736-04, -05, -06 (all decided 2026-12-07)
- Next recipient: `/code_reviewer` (Large / High Pass; two durable test files for proportional review)
- Notes: no base red found. API-01's one failure came from this ticket and was fixed in the test. No new follow-ups.
