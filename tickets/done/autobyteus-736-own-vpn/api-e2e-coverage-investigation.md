# API/E2E Coverage Investigation — autobyteus-736 (Your VPN routed provider, and switching providers)

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved 2026-12-07; DEC-736-01…06)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (Verification Intent, line 238)
- Supplemental Task Artifacts: `product-design-request.md`; `probes/` (wg736, ovpn736, the macOS probe workflow)
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IMP-01…15)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-002 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: N/A (no delivery re-entry)
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: `/code_reviewer` CRR-002 Pass (2026-12-07), Large / High
- Prior Investigation Reviewed: none (first round)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

Your VPN (`private-network-own-vpn`, extension contract v2, `networkKind: "routed"`, `needsHostNetwork`) is a network provider for a VPN the computer is already on. The server reads the host's VPNs (`vpn-facts.ts`, `vpn-routes.ts`: interfaces without a hardware address, the range from the prefix or the routes, accepted ranges never public and never another interface's subnet, CR-001). "Use this network" admits that range at once (no restart) and remembers it by range. The access code carries `<VPN address>:<port>`. Visible nodes answer discovery from the VPN, and "Found on your VPN" scans /24-or-smaller ranges. A pair over the VPN records `provider: private-network-own-vpn` with `machine: null` (C-4). The provider switch (C-6) is validated first, holds a routed provider's ranges while it waits, polls an overlay for `joined` up to 60 s, and rolls back on failure. It keeps `lastSwitch`, and turns visibility off on success. In a container the provider is `notAvailableHere/container` (REQ-007). Removing it stops using it and turns visibility off (REQ-008).

The requirements' Acceptance Criteria section holds no AC IDs ("written with the design"). Proof is mapped to REQ-001…008 and to the design's Verification Intent items.

## Supported Scenarios And Real Usage

- Designer scenarios covered: SCN-001…007 (UC-001…006). Network-level parts are covered here. UI wording and layout are covered by IMP-06/07/12.
- Real-use scenarios added:
  - The VPN app restarts on the node's side, as OpenVPN's server restart and the clients' ping-restart do (O06).
  - A wg-quick-style full tunnel in its own routing table 51820 with `suppress_prefixlength 0` (W08). This is the shape a real wg-quick `AllowedIPs = 0.0.0.0/0` makes, not just a default route in `main`.
  - The phone bundle (`build:mobile-web`) carries the new stores and localization (API-05). The Docker package build skips it, and the phone shares the web's stores.
  - The verbatim WireGuard for Windows routes, which include a broadcast `/32` through the tunnel (API-04 → durable unit case).
- Technically possible but unsupported (not tested): Docker nodes using Your VPN themselves (out of scope: C3), layer-2 VPNs, VPNs that block client-to-client, the phone over the VPN.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 admission of the VPN range without a restart | Added | REQ-001/002, C-1/C-2 | Real WireGuard + OpenVPN, built server (W01/W02, O01/O02) |
| BEH-002 access code carries the VPN address | Changed | REQ-003 | W03, O03 (REST create, address decoded in-container) |
| BEH-003 visible / found on the VPN | Added | REQ-004 | W04, O04 |
| BEH-004/006 pair over the VPN records the provider without a machine | Changed (contract) | REQ-005, C-4 | W05, O05 |
| BEH-005 the provider switch, hold, rollback, `lastSwitch` | Added | REQ-006, C-6 | W09–W11 with a VPN client watching |
| REQ-007 container node | Added | `runsInContainer` | W00 |
| REQ-008 removal while on and visible | Added | UC-001 | W12 |
| VPN facts per OS (macOS netstat, Windows `Get-NetRoute`, Linux `ip route`) | Added | C-1, DEC-736-03, CR-001 | API-03 (macOS 15 runner), API-04 (Windows runner), Linux via W/O |
| Extension contract v2 accepted | Changed | `SUPPORTED_CONTRACT_VERSIONS = [1, 2]` | Existing E2E EXT-01b used 2 as "newer": stale, updated (API-01b) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | vpn-facts, vpn-routes, admission, switch, pairing | IMP-03/05/14 unit + integration | real interfaces and routes | Real VPNs in containers |
| API / transport / contract | Yes | GraphQL `privateNetwork.vpn`, `useVpnNetwork`, `foundNodes`, REST provider-switch, peer `provider` | unit resolvers | the built server over a real VPN | Built server in containers |
| Frontend component / state | Yes | NodeManager, PrivateNetworkCard, VpnFoundCard, ProviderSwitchDialog, ownVpnStore | IMP-06/07/12 | phone bundle build | API-05 |
| Browser integration / user journey | Yes | Manage Nodes Your VPN modes | IMP-07 layout probe 60/60 (fixture page) | a live node behind the page | reused; see report |
| Authentication / session / permissions | Yes | network admission by range, credential still required | unit | real source addresses | W/O status checks (unauthenticated → admission answer) |
| Desktop renderer / web-equivalent UI | No change beyond the web | — | — | — | — |
| Desktop shell / Electron-specific | No | — | — | — | — |
| Process / lifecycle | Yes | VPN off/on, switch wait, server restart residual | unit | the real 60 s and a real tunnel going away | W06/W09, O06 |
| Persisted-data transition | Yes (small) | `choice.json` in the extension data, removed with it | extension tests IMP-08/15 | — | W12 |
| Worker / queue / distributed | No | — | — | — | — |
| External integration | Yes | the OS's interfaces and routing table | parsers' unit fixtures | macOS / Windows real output | GitHub runners (DEC-736-05/06) |

## Project Execution Discovery

- Assigned worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-736-own-vpn`, branch `codex/autobyteus-736-own-vpn` @ `34552db31f`. Extensions: `autobyteus-736-extensions` @ `ad34684`.
- Project type: pnpm monorepo. Server: Node 22 / Fastify / Prisma. Web: Nuxt. Extensions: a separate repository.
- Testing guideline: `TESTING.md` at the root. Docker server nodes: plain `docker run` on names of the run's own, before/after listings, no `--all`, label filters or prune, never the launcher. Also cheap gates, then whole suites.
- Conflicts: none. The real Docker daemon was used only under DEC-736-04, with its exact names.
- Changed build inputs: the extension contract and web operations (`generated/graphql.ts`, the demo's operation list). The Linux package was built fresh from `git archive 34552db31f` with the Dockerfile.monorepo builder steps (API-00), and the phone bundle fresh (API-05).
- Secrets: none needed. Owner launch credentials and WireGuard/OpenVPN keys were made inside the containers and never printed. Access codes were decoded in-container and only their address was printed.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` (Docker server nodes, Rules, Evidence and cleanup) | project testing guideline | plain `docker run` by own names; listings before/after; `set -e`; `env -i` servers |
| `requirements-doc.md` DEC-736-04/05/06 | evidence decisions | names `wg736-*`/`ovpn736-*`; `macos-15`; Windows branch (a) first |
| `Dockerfile.monorepo` | how the release image builds the server package | replayed by `harness/build_linux_package.py` |
| `autobyteus-server-ts/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` header | the signed-catalog override env | `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` / `_PUBLIC_KEY` for the throwaway catalog |

## Coverage Plan

| Case ID | What | Where |
| --- | --- | --- |
| API-00 | build this commit's Linux server package | container `wg736-a` (removed after) |
| API-01 | the whole server E2E suite (live gates off) | host, `env -i` |
| API-W00…W12 | WireGuard hub-and-spoke network, built server + Your VPN from a signed throwaway catalog | `wg736-a/b/c`, `wg736-net` |
| API-O01…O06 | OpenVPN 2.6 subset | `ovpn736-a/b/c`, `ovpn736-net` |
| API-03 | macOS VPN facts on real `utun` (wireguard-go) | GitHub `macos-15`, throwaway branch |
| API-04 | Windows `Get-NetRoute` with WireGuard for Windows | GitHub windows runner, same branch |
| API-05 | the phone bundle | host, `env -i` |
| API-06 | durable coverage changes rerun + typecheck | host, `env -i` |

Reused (implementation checks, same code; `34552db31f` after them changes docs and evidence only): IMP-03, IMP-05, IMP-06/12, IMP-07, IMP-08/15, IMP-09, IMP-10, IMP-13, IMP-14.

## Existing Coverage Decisions

- `extension-signed-catalog.e2e.test.ts` EXT-01b: "a newer contract" was hard-coded as `contractVersion: 2`. This ticket makes 2 supported, so the assertion is stale. Updated to one past `SUPPORTED_CONTRACT_VERSIONS`. The intent is unchanged, and the test now follows the next contract bump by itself.
- `vpn-facts.test.ts`: its Windows fixture is hand-written. Added a case on the verbatim runner output (API-04), as the macOS fixture already is.
- The container harness stays ticket-owned (`evidence/api-e2e/harness/`): it needs the real Docker daemon with `NET_ADMIN`, which only an evidence decision allows. It is not a repository suite.
- TESTING.md: no change. The Docker rule this run followed already exists, and nothing here applies to every future task.
