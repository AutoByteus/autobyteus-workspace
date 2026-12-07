# Requirements Document — autobyteus-736: the "Your VPN" network provider, and switching providers

## Document Status

- **Status:** Approved (2026-12-07). The founder delegated the approval ("you are validate okay after you're validate okay then you will implement"). The Solution Designer validated the Product Team's design with C1–C9 resolved, and the Product Team reported it approved and integrated (design repository `personal` @ `28f89215`). The acceptance criteria are completed with the design (SR-001).
- **Current solution revision ID:** SR-001 (being written).
- **Package identifier:** `autobyteus-736-own-vpn`.
- **Request / ticket:** Project Task autobyteus-736 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`).
- **Requested by:** `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), from the founder's conversation with the Solution Designer.
- **Requirements owner:** Solution Designer.
- **Date:** 2026-12-07.
- **Behavior-defining supplement (approved, normative):**
  - the UI/UX specification `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/own-vpn-736/ui-ux-spec.md` (UXJ-001–007, UIS-001–007, TR-001–012, its state table with exact copy, its contract boundaries);
  - the final references `…/visual-references/VIS-001…VIS-054` (1440 px, 390 px VIS-045–049, zh-CN VIS-050–054; the spec's inventory names what is illustrative);
  - decisions D1–D14 in `…/product-ticket.md`;
  - the exact texts in the design repository: `localization/messages/{en,zh-CN}/ownVpn.ts` and `extensions.ts` (`notAvailableNode`, `notAvailableContainer`), plus `VPN_TEXT` in `prototype/nodes/private-network-world.mjs`.
  - The source pin is `autobyteus-web` `032c69e8e1`.

## Problem And Desired Outcome

- **Problem:** someone who already runs a VPN cannot use AutoByteus over it without effort. Alex runs WireGuard, with his Mac mini at home and his computer abroad. Today he would have to:
  - type a network range into a hidden setting on every node, then restart it;
  - make access codes in a terminal;
  - type addresses by hand.

  Finding nodes on the VPN does not exist at all. This was proven on real WireGuard and OpenVPN networks (investigation notes, 2026-12-07).
- **Desired outcome:** a network provider **"Your VPN"** (`private-network-own-vpn`). Once it is installed and used, the node:
  - accepts its VPN with one click: no typing, no restart;
  - can be found on the VPN, when its owner allows;
  - makes access codes that carry its VPN address;
  - can be controlled (with the access code) or paired (with the owner's Accept) from another node on the VPN.

  Plus switching between installed providers (Tailscale ↔ Your VPN) in one safe step on the node.
- **Not "switch on and everything works"** (the founder). The steps are: install it, "Use this network" on each node, and one access code, once.

## Relevant Current And Desired Behavior

| ID | Kind | Current (evidence) | Desired | Preserved |
| --- | --- | --- | --- | --- |
| BEH-001 | System | Connections over the VPN are refused until `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` is typed and the node restarted (T1/T3, O1/O2) | While Your VPN is in use, the node accepts its VPN's range immediately, and stops when Your VPN is not in use | A credential is still required for every request (node access model). The setting `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` keeps working for operators |
| BEH-002 | User | The app's access code has no VPN address (F1, T6a) | While Your VPN is in use, the access code carries `<VPN address>:<listen port>` | The code's rules: 30 minutes, one use, never logged |
| BEH-003 | User | No way to be found on a VPN: "Visible on my local network" is refused (F4), and mDNS does not cross the VPN | "Visible on my VPN": the node answers `POST /rest/remote/info` to callers from its VPN. "Found on your VPN" asks every address of a range of /24 or smaller, on the known ports | Only visible nodes answer, with their name and node ID only |
| BEH-004 | User | Pairing by a typed VPN address works once both nodes accept the range (P1–P5) | Pair from "Found on your VPN" (the other owner Accepts), or Control with the access code | Pairing never gives control |
| BEH-005 | System | One provider on per node (`EXTENSION_ROLE_TAKEN`) | Switching between installed providers is one step on the node, and it finishes even when the window that asked loses the node | One provider on at a time |
| BEH-006 | Contract | A peer row carries `provider` only together with a `machine` (737) | A pair made over Your VPN records `provider: private-network-own-vpn` without a machine (C4) | Rows paired over Tailscale are unchanged |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| UC | Use case | Scenarios |
| --- | --- | --- |
| UC-001 | Install Your VPN (Extensions → Network providers) and use the VPN the computer is on | SCN-001, SCN-002 |
| UC-002 | Be visible on the VPN, and find other visible nodes | SCN-003 |
| UC-003 | Control a found node with its access code; pair with a found node | SCN-004 |
| UC-004 | Make an access code that carries the VPN address | SCN-005 |
| UC-005 | The VPN app off, then on again; a different VPN; no VPN; a Docker node; a large range; several VPNs | SCN-006 |
| UC-006 | Switch between Tailscale and Your VPN on a node | SCN-007 |

### Out Of Scope

- A provider that runs WireGuard itself ("WireGuard": hosting a network, or importing a configuration). Kept on 660.
- The phone over the VPN (no device proof).
- Layer-2 VPNs whose interface has a hardware address (OpenVPN tap, ZeroTier).
- VPNs that block traffic between clients.
- Discovery of nodes on non-default ports: they are added by access code.
- Docker nodes using Your VPN themselves. They cannot see the computer's VPN and get their own message (C3).
- Any change to Alex's Mac mini, its WireGuard or the home router.

### Non-Goals

- Zero-step setup.
- Discovery of ranges larger than /24.

### Preserved Behavior Boundary

- The node access model's admission and credential rules.
- 737's provider role, names and migrations.
- Tailscale's behavior.
- Pairing by address, and access codes, for everything else.

### Prerequisites

None known.

### Review Authority

As in the template.

## Requirements (draft; the UI wording follows the approved design)

| ID | Requirement | Behavior | Feasibility |
| --- | --- | --- | --- |
| REQ-001 | The node detects each connected routed VPN on its computer: an interface with a private IPv4 address and no hardware address, excluding Tailscale's. It shows the VPN's address and range. The range comes from the interface's prefix, or, when the prefix is /32, from the routes through that interface (C1). | BEH-001 | Linux: proven (W, O). macOS: proof running on a GitHub macOS runner. Windows: unproven |
| REQ-002 | "Use this network" makes the node accept connections from that range immediately, and remembers the choice by its range. While that VPN is disconnected, the card says so; when the same range returns, the node uses it again by itself. A different range is offered, never used silently (C6). With several VPNs, there is one offer each (C7). | BEH-001 | The mechanics are proven (admission by range) |
| REQ-003 | While Your VPN is in use, "Create access code" (in the app and in the CLI) carries the VPN address and the node's listen port. | BEH-002 | The code path is known (`reachableAddressFor`) |
| REQ-004 | "Visible on my VPN" (the card's visibility switch) makes the node answer discovery from its VPN. "Found on your VPN" asks every address of the range, on ports 29695 and 8000, when the range is /24 or smaller. It lists the visible nodes (name, address), each with Control and Pair. For larger ranges it shows guidance instead. | BEH-003 | Proven: 254 addresses in about 1.6 s |
| REQ-005 | A pair made over Your VPN records its provider, and the Paired list shows "Paired over Your VPN". While Your VPN is not in use, such peers are unavailable, with the reason. | BEH-006 | A contract change (design) |
| REQ-006 | Switching providers is one operation on the node: the old provider off, the new one on (with the VPN chosen), visibility off. It finishes on the node even if the window that asked loses the node. With several VPNs connected, the switch requires one chosen (`VPN_NOT_CHOSEN` otherwise, C9/D14); with none connected, switching to Your VPN is refused (`VPN_NOT_CONNECTED`). The dialog lists what changes: the peers paired over the old provider, the controlled nodes reached over Tailscale, and this window losing the node. | BEH-005 | Design (DEC-737-11) |
| REQ-007 | A node in a container shows that Your VPN is for AutoByteus running directly on a computer (C3). | UC-005 | Known (`runsInContainer`) |
| REQ-008 | Removing Your VPN stops using it and turns visibility off. | UC-001 | — |

## Acceptance Criteria

Written with the design (SR-001). Each REQ gets its ACs. They are verified on throwaway WireGuard and OpenVPN networks (Linux) and on macOS (a CI runner), never on the founder's or Alex's machines.

## Decisions

| ID | Question | Decision | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-736-01 | The name | "Your VPN", `private-network-own-vpn`; "WireGuard" is reserved | Solution Designer; the founder agreed ("okayyy i agree with your naming") | Decided |
| DEC-736-03 | Accepting a VPN whose range is unknown (/32, or a full tunnel) | Accept private source addresses whose route back goes through that VPN interface. Never public addresses, and never the home LAN. | Solution Designer (C1 answer; macOS proof) | Decided, proof pending |
| DEC-736-02 | The approval route | The founder delegated the design approval to the Solution Designer's validation of the Product design revision | Founder | Decided |

### Evidence decisions (2026-12-07, API/E2E request)

| ID | Criterion / question | Decision | Untested scope | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-736-04 | Real WireGuard/OpenVPN networks for admission across a real VPN interface (REQ-001/002/004/006; NAS-64…67; full tunnel; LAN refusal) | **Arrange a safe environment:** the Docker daemon with the rules proposed by API/E2E (from DEC-012). Only the names `wg736-a/b/c`, `ovpn736-*`, `wg736-net`/`ovpn736-net`, created and removed by exact name; image `node:22-bookworm`; **this branch's built server** mounted read-only; `docker ps -a` / `volume ls` / `network ls` recorded before and after; `set -euo pipefail`; no prune, `--all` or label filters; never the Docker launcher; the founder's nodes and volumes off-limits; keys made inside containers and never printed; access codes never printed whole | — | Solution Designer | Decided |
| DEC-736-05 | macOS VPN facts on a real `utun` | **Arrange:** API/E2E may push a throwaway branch `api736-macos-probe` holding only the probe workflow and the parser under test, run it (`macos-15`), then delete the branch. The Solution Designer did the same in the investigation (run 47911413890) | the official WireGuard app (Network Extension) versus `wireguard-go` | Solution Designer | Decided |
| DEC-736-06 | Windows `Get-NetRoute` with a real WireGuard tunnel | **Try the safe environment first:** a Windows job on the same throwaway branch installs WireGuard for Windows on the runner (winget or the MSI by its official URL) and brings a tunnel up with no real peer. **If the install or the tunnel is refused on the hosted runner: accept unverified**, with the parser's unit tests built on a real `Get-NetRoute` output captured on that runner. The LAN refusal (CR-001) holds either way; full-tunnel recognition on Windows is the untested part | full-tunnel recognition on Windows, if (a) fails | Solution Designer | Decided |
